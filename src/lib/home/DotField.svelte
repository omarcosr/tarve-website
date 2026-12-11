<script lang="ts">
  import { onMount } from "svelte";
  import { onThemeChange } from "../theme";

  /**
   * A field of small square cells behind the hero. A slow diagonal wave lights some of them in
   * the accent colour and the pointer lifts the cells around it. The same wave and pointer break
   * the hero's `[data-field-text]` into cells on a subdivision of the field's grid: the text is
   * clipped away where they reach and redrawn as squares on a canvas above it, then returns.
   * `[data-field-cells]` words are always drawn as cells; `[data-field-quiet]` text keeps the
   * field unlit behind it. Drawn only while on screen.
   */
  let back: HTMLCanvasElement | undefined = $state();
  let front: HTMLCanvasElement | undefined = $state();

  const STEP = 18;
  const DOT = 2;
  const REACH = 150;
  const CELLS_PER_EM = 15;
  const SUPER = 4;
  // Per level 1-4: cell size as a share of the grid cell, and how far its colour has moved to the accent.
  const SIZE = [0, 0.86, 0.72, 0.72, 0.58];
  const MIX = [0, 0, 0, 1, 1];
  const STRETCH: Record<string, string> = {
    "50%": "ultra-condensed",
    "62.5%": "extra-condensed",
    "75%": "condensed",
    "87.5%": "semi-condensed",
    "112.5%": "semi-expanded",
    "125%": "expanded",
  };

  function wave(i: number, j: number, t: number) {
    return Math.sin(i * 0.16 - j * 0.27 + t * 2.2) * Math.sin(i * 0.043 + j * 0.09 - t);
  }

  function textNodes(root: Element): Text[] {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) if ((walker.currentNode as Text).data.trim()) nodes.push(walker.currentNode as Text);
    return nodes;
  }

  type Run = { color: string; cells: boolean; strike: boolean };
  type Glyphs = {
    h1: HTMLElement;
    c: number;
    off: number;
    // Canvas origin and the h1's border box, in field coordinates.
    x0: number;
    y0: number;
    hx: number;
    hy: number;
    w: number;
    h: number;
    col: Int16Array;
    row: Int16Array;
    solid: Uint8Array;
    run: Uint8Array;
    runs: Run[];
    colors: string[][];
    cellsTop: number;
  };

  onMount(() => {
    const el = back!;
    const fe = front!;
    const hero = el.parentElement!;
    const g = el.getContext("2d");
    const fg = fe.getContext("2d");
    if (!g || !fg) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    let width = 0;
    let height = 0;
    let scale = 1;
    let ink = "#000";
    let accent = "#f00";
    let px = -1e4;
    let py = -1e4;
    let onScreen = false;
    let request = 0;
    let lastDraw = 0;
    let quiet = new Uint8Array(0);
    let glyphs: Glyphs | undefined;
    let clip = "";
    let introStart = -1;
    let strikeShown = false;
    let measureFrame = 0;
    let selected = false;

    function rgb(color: string): number[] {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = "#000";
      probe.fillStyle = color;
      probe.fillRect(0, 0, 1, 1);
      return Array.from(probe.getImageData(0, 0, 1, 1).data.subarray(0, 3));
    }

    function size() {
      const rect = el.getBoundingClientRect();
      scale = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      el.width = Math.round(width * scale);
      el.height = Math.round(height * scale);
      g!.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function measureQuiet(field: DOMRect) {
      const cols = Math.ceil(width / STEP);
      const rows = Math.ceil(height / STEP);
      quiet = new Uint8Array(cols * rows);
      const range = document.createRange();
      for (const node of Array.from(hero.querySelectorAll("[data-field-quiet]")).flatMap(textNodes)) {
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          const i0 = Math.max(0, Math.floor((r.left - field.left - 8) / STEP));
          const i1 = Math.min(cols - 1, Math.floor((r.right - field.left + 8) / STEP));
          const j0 = Math.max(0, Math.floor((r.top - field.top - 6) / STEP));
          const j1 = Math.min(rows - 1, Math.floor((r.bottom - field.top + 6) / STEP));
          for (let j = j0; j <= j1; j++) quiet.fill(1, j * cols + i0, j * cols + i1 + 1);
        }
      }
    }

    function measureGlyphs(field: DOMRect): Glyphs | undefined {
      const h1 = hero.querySelector<HTMLElement>("[data-field-text]");
      if (!h1) return;
      const box = h1.getBoundingClientRect();
      const fontPx = parseFloat(getComputedStyle(h1).fontSize);
      const c = STEP / Math.max(2, Math.round(STEP / (fontPx / CELLS_PER_EM)));
      const off = (STEP / 2 - c / 2) % c;
      const hx = box.left - field.left;
      const hy = box.top - field.top;
      const x0 = Math.floor(hx / STEP - 1) * STEP;
      const y0 = Math.floor(hy / STEP - 1) * STEP;
      const w = Math.ceil((box.right - field.left) / STEP + 2) * STEP - x0;
      const h = Math.ceil((box.bottom - field.top) / STEP + 1) * STEP - y0;
      const cols = Math.floor((w - off) / c);
      const rows = Math.floor((h - off) / c);

      const raster = document.createElement("canvas");
      raster.width = cols * SUPER;
      raster.height = rows * SUPER;
      const r = raster.getContext("2d", { willReadFrequently: true });
      if (!r) return;
      const k = SUPER / c;
      const cover = new Float32Array(cols * rows);
      const owner = new Uint8Array(cols * rows);
      const runs: Run[] = [];
      const range = document.createRange();
      // Rasterise one run at a time and keep, per cell, the run that covers it most.
      const take = (run: Run) => {
        const data = r.getImageData(0, 0, raster.width, raster.height).data;
        const index = runs.push(run) - 1;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            let sum = 0;
            for (let sy = 0; sy < SUPER; sy++) {
              const base = ((y * SUPER + sy) * raster.width + x * SUPER) * 4 + 3;
              for (let sx = 0; sx < SUPER; sx++) sum += data[base + sx * 4]!;
            }
            const value = sum / (255 * SUPER * SUPER);
            // Later runs paint over earlier ones (the strike over its word), so they win ties.
            if (value > 0 && value >= cover[y * cols + x]!) {
              cover[y * cols + x] = value;
              owner[y * cols + x] = index;
            }
          }
        }
        r.setTransform(1, 0, 0, 1, 0, 0);
        r.clearRect(0, 0, raster.width, raster.height);
      };
      const toX = (clientX: number) => (clientX - field.left - x0 - off) * k;
      const toY = (clientY: number) => (clientY - field.top - y0 - off) * k;

      for (const node of textNodes(h1)) {
        const parent = node.parentElement!;
        const style = getComputedStyle(parent);
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect();
        const text = style.textTransform === "uppercase" ? node.data.toUpperCase() : node.data;
        r.font = `${style.fontWeight} ${parseFloat(style.fontSize) * k}px ${style.fontFamily}`;
        r.fontStretch = (STRETCH[style.fontStretch] ?? "normal") as CanvasFontStretch;
        r.letterSpacing = `${(parseFloat(style.letterSpacing) || 0) * k}px`;
        const metrics = r.measureText(text);
        r.setTransform((rect.width * k) / metrics.width, 0, 0, 1, toX(rect.left), 0);
        r.fillText(text, 0, toY(rect.top) + metrics.fontBoundingBoxAscent);
        take({ color: style.color, cells: !!parent.closest("[data-field-cells]"), strike: false });
      }
      for (const s of h1.querySelectorAll("s")) {
        const bar = getComputedStyle(s, "::after");
        if (bar.content === "none") continue;
        const sr = s.getBoundingClientRect();
        const left = sr.left + parseFloat(bar.left);
        const top = sr.top + parseFloat(bar.top);
        r.fillRect(toX(left), toY(top), (sr.right - parseFloat(bar.right) - left) * k, parseFloat(bar.height) * k);
        take({ color: bar.backgroundColor, cells: false, strike: true });
      }

      // Cells that hold ink, plus one cell around them so the clip never leaves a sliver of a glyph.
      const keep = new Uint8Array(cols * rows);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (cover[y * cols + x]! <= 0.02) continue;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const yy = y + dy;
              const xx = x + dx;
              if (yy >= 0 && yy < rows && xx >= 0 && xx < cols) keep[yy * cols + xx] = 1;
            }
          }
        }
      }
      const count = keep.reduce((sum, v) => sum + v, 0);
      const col = new Int16Array(count);
      const row = new Int16Array(count);
      const solid = new Uint8Array(count);
      const run = new Uint8Array(count);
      let cellsTop = rows;
      let n = 0;
      const fieldCols = Math.ceil(width / STEP);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const at = y * cols + x;
          if (!keep[at]) continue;
          // Under the glyphs the headline's own cells stand in for the field's lit ones.
          if (cover[at]! > 0.02) {
            const i = Math.floor((x0 + off + x * c + c / 2) / STEP);
            const j = Math.floor((y0 + off + y * c + c / 2) / STEP);
            if (i >= 0 && i < fieldCols && j >= 0 && j * fieldCols < quiet.length) quiet[j * fieldCols + i] = 1;
          }
          col[n] = x;
          row[n] = y;
          solid[n] = cover[at]! > 0.42 ? 1 : 0;
          run[n] = owner[at]!;
          if (solid[n] && runs[owner[at]!]!.cells) cellsTop = Math.min(cellsTop, y);
          n++;
        }
      }
      const to = rgb(accent);
      const colors = runs.map((one) => {
        const from = rgb(one.color);
        return MIX.map((m) => `rgb(${from.map((v, i) => Math.round(v + (to[i]! - v) * m)).join()})`);
      });
      return { h1, c, off, x0, y0, hx, hy, w, h, col, row, solid, run, runs, colors, cellsTop };
    }

    function measure() {
      const style = getComputedStyle(el);
      ink = style.getPropertyValue("--ink").trim() || ink;
      accent = style.getPropertyValue("--accent").trim() || accent;
      const field = el.getBoundingClientRect();
      measureQuiet(field);
      glyphs = measureGlyphs(field);
      if (!glyphs) return;
      const heroBox = hero.getBoundingClientRect();
      fe.style.left = `${field.left - heroBox.left + glyphs.x0}px`;
      fe.style.top = `${field.top - heroBox.top + glyphs.y0}px`;
      fe.style.width = `${glyphs.w}px`;
      fe.style.height = `${glyphs.h}px`;
      fe.width = Math.round(glyphs.w * scale);
      fe.height = Math.round(glyphs.h * scale);
      fg!.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function drawField(t: number, still: boolean) {
      g!.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / STEP);
      const rows = Math.ceil(height / STEP);
      // Three alpha buckets for lit cells: one path and one fill each.
      const lit: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
      const base = new Path2D();
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * STEP + STEP / 2;
          const y = j * STEP + STEP / 2;
          let level = 0;
          let near = 0;
          if (!quiet[j * cols + i]) {
            const d = still ? Infinity : Math.hypot(x - px, y - py);
            near = d < REACH ? 1 - d / REACH : 0;
            level = Math.max((wave(i, j, t) - 0.72) / 0.28, near * 1.15 - 0.15);
          }
          if (level > 0) {
            const s = DOT + Math.round(level * 4) + (near > 0.5 ? 2 : 0);
            lit[Math.min(2, Math.floor(level * 3))]!.rect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
          } else {
            base.rect(x - DOT / 2, y - DOT / 2, DOT, DOT);
          }
        }
      }
      g!.fillStyle = ink;
      g!.globalAlpha = 0.16;
      g!.fill(base);
      g!.fillStyle = accent;
      lit.forEach((path, index) => {
        g!.globalAlpha = 0.28 + index * 0.3;
        g!.fill(path);
      });
      g!.globalAlpha = 1;
    }

    function drawGlyphs(t: number, time: number, still: boolean) {
      const glyph = glyphs!;
      const { c, off, x0, y0 } = glyph;
      fg!.clearRect(0, 0, glyph.w, glyph.h);
      const paths = glyph.colors.map(() => [0, 1, 2, 3, 4].map(() => new Path2D()));
      const sizes = SIZE.map((share) => Math.max(1, Math.round(share * c * scale)) / scale);
      const reveal = still ? Infinity : (time - introStart - 200) / 28;
      let holes = "";
      let open = -1;
      let openRow = -1;
      let last = -1;
      const close = () => {
        if (open < 0) return;
        const left = +(x0 + off + open * c - glyph.hx).toFixed(2);
        const top = +(y0 + off + openRow * c - glyph.hy).toFixed(2);
        holes += `M${left} ${top}h${+((last - open + 1) * c).toFixed(2)}v${+c.toFixed(2)}h${-((last - open + 1) * c).toFixed(2)}z`;
        open = -1;
      };
      for (let n = 0; n < glyph.col.length; n++) {
        const x = glyph.col[n]!;
        const y = glyph.row[n]!;
        const run = glyph.runs[glyph.run[n]!]!;
        const cx = off + x * c + c / 2;
        const cy = off + y * c + c / 2;
        let level = 0;
        if (!still) {
          // Every cell inside one field cell takes that field cell's level, so text breaks up in field-cell blocks.
          const i = Math.floor((x0 + cx) / STEP);
          const j = Math.floor((y0 + cy) / STEP);
          const d = Math.hypot(i * STEP + STEP / 2 - px, j * STEP + STEP / 2 - py);
          const near = d < REACH ? 1 - d / REACH : 0;
          level = Math.max((wave(i, j, t) - 0.6) / 0.3, near * 1.15 - 0.15);
        }
        let q = level > 0 ? Math.min(4, Math.ceil(level * 4)) : 0;
        if (run.cells) q = y - glyph.cellsTop < reveal ? Math.max(1, q) : 0;
        if (q && !run.cells) {
          if (open >= 0 && (openRow !== y || last !== x - 1)) close();
          if (open < 0) {
            open = x;
            openRow = y;
          }
          last = x;
        }
        if (!q || !glyph.solid[n] || (run.strike && !strikeShown)) continue;
        const s = sizes[q]!;
        paths[glyph.run[n]!]![q]!.rect(
          Math.round((cx - s / 2) * scale) / scale,
          Math.round((cy - s / 2) * scale) / scale,
          s,
          s,
        );
      }
      close();
      paths.forEach((levels, index) => {
        for (let q = 1; q < 5; q++) {
          fg!.fillStyle = glyph.colors[index]![q]!;
          fg!.fill(levels[q]!);
        }
      });
      const next = holes ? `path(evenodd, "M-1e4 -1e4H1e4V1e4H-1e4z${holes}")` : "";
      if (next !== clip) glyph.h1.style.clipPath = clip = next;
    }

    function draw(time: number) {
      const still = reduce.matches;
      const t = still ? 0 : time * 0.00035;
      drawField(t, still);
      if (!glyphs) return;
      if (selected) {
        fg!.clearRect(0, 0, glyphs.w, glyphs.h);
        if (clip) glyphs.h1.style.clipPath = clip = "";
      } else drawGlyphs(t, time, still);
    }

    // A selection in the headline shows it as plain text, so the highlight reads cleanly.
    function select() {
      const selection = getSelection();
      const next = !!glyphs && !!selection && !selection.isCollapsed && selection.containsNode(glyphs.h1, true);
      if (next === selected) return;
      selected = next;
      glyphs!.h1.toggleAttribute("data-live", !selected);
      redraw();
    }

    const animate = () => !reduce.matches && onScreen && document.visibilityState === "visible";
    const redraw = () => draw(performance.now());

    function loop(time: number) {
      request = 0;
      if (!animate()) return;
      // About 30 frames a second is enough for a wave this slow.
      if (time - lastDraw > 32) {
        lastDraw = time;
        draw(time);
      }
      request = requestAnimationFrame(loop);
    }

    function wake() {
      if (animate()) {
        if (!request) request = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(request);
        request = 0;
        redraw();
      }
    }

    function remeasure() {
      cancelAnimationFrame(measureFrame);
      measureFrame = requestAnimationFrame(() => {
        size();
        measure();
        if (glyphs && introStart < 0) {
          const box = glyphs.h1.getBoundingClientRect();
          const seen = box.bottom > 0 && box.top < innerHeight && document.visibilityState === "visible";
          // The cell words build up row by row once, when the headline is first drawn on screen.
          introStart = seen && !reduce.matches ? performance.now() : 0;
          glyphs.h1.dataset.live = "";
        }
        redraw();
      });
    }

    function move(event: PointerEvent) {
      const rect = el.getBoundingClientRect();
      px = event.clientX - rect.left;
      py = event.clientY - rect.top;
    }
    function leave() {
      px = py = -1e4;
    }
    // A finger lifted is gone; a mouse stays where it stopped.
    function lift(event: PointerEvent) {
      if (event.pointerType !== "mouse") leave();
    }

    size();
    drawField(0, true);
    const strike = document
      .getAnimations()
      .find((animation) => animation instanceof CSSAnimation && animation.animationName === "strike");
    if (strike) void strike.finished.then(() => (strikeShown = true), () => {});
    else strikeShown = true;
    void document.fonts.ready.then(remeasure);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting;
      wake();
    });
    visibility.observe(el);
    const resize = new ResizeObserver(remeasure);
    resize.observe(el);
    const headline = hero.querySelector("[data-field-text]");
    if (headline) resize.observe(headline);
    const stopTheme = onThemeChange(remeasure);
    // The field spans the window, wider than the hero, so the pointer is followed page-wide.
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", wake);
    document.addEventListener("selectionchange", select);
    reduce.addEventListener("change", wake);
    return () => {
      document.removeEventListener("selectionchange", select);
      cancelAnimationFrame(request);
      cancelAnimationFrame(measureFrame);
      visibility.disconnect();
      resize.disconnect();
      stopTheme();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", wake);
      reduce.removeEventListener("change", wake);
      if (glyphs) {
        glyphs.h1.style.clipPath = "";
        delete glyphs.h1.dataset.live;
      }
    };
  });
</script>

<canvas class="dotfield" bind:this={back} aria-hidden="true"></canvas>
<canvas class="dotfield-cells" bind:this={front} aria-hidden="true"></canvas>

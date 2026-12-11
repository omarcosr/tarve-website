<script lang="ts" module>
  /** One frame the live window painted: its number on this page and the times measured around it. */
  export type PaintedFrame = { n: number; ms: number; latency?: number };
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import CodeBlock from "./CodeBlock.svelte";
  import { canvasKeys } from "./home/canvas-keys";
  import StageCells from "./home/StageCells.svelte";
  import { currentTheme, onThemeChange, type SiteTheme } from "./theme";

  let { files, onframe }: { files: { name: string; code: string }[]; onframe?: (frame: PaintedFrame) => void } = $props();

  type Stats = { frames: number; lastMs: number };
  type Line = { id: number; label: string; detail: string; ms: number };

  let figure: HTMLElement | undefined = $state();
  let canvas: HTMLCanvasElement | undefined = $state();
  let stage: HTMLDivElement | undefined = $state();
  let phase = $state<"loading" | "live" | "error">("loading");
  let paused = $state(false);
  let shown = $state(0);
  let frames = $state(0);
  let lastMs = $state(0);
  let painting = $state(false);
  let painted = $state(0);
  let windowTheme = $state<SiteTheme>("dark");
  let busy = $state(false);
  let boot = $state<Line[]>([]);
  let events = $state<Line[]>([]);
  let pending = $state("Loading the JavaScript modules");
  let readyAt = $state<number | undefined>();
  let remount: ((label: string) => Promise<void>) | undefined;
  let nextId = 0;

  const line = (label: string, detail: string, ms: number): Line => ({ id: nextId++, label, detail, ms });
  const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms.toFixed(ms < 10 ? 1 : 0)} ms`);

  function note(entry: Line) {
    events = [...events, entry].slice(-3);
  }

  /** What the browser fetched for the runtime, from Resource Timing (0 when it does not say). */
  function bytes(pattern: RegExp): number {
    return performance
      .getEntriesByType("resource")
      .filter((entry) => pattern.test(entry.name))
      .reduce((sum, entry) => sum + (entry as PerformanceResourceTiming).decodedBodySize, 0);
  }
  const mb = (size: number) => `${(size / 1048576).toFixed(1)} MB`;

  function setWindowTheme(theme: SiteTheme) {
    if (theme === windowTheme || busy) return;
    windowTheme = theme;
    void remount?.(`window theme: ${theme}`);
  }

  function tabKey(event: KeyboardEvent, index: number) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    shown = (index + step + files.length) % files.length;
    (event.currentTarget as HTMLElement).parentElement?.querySelectorAll("button")[shown]?.focus();
  }

  onMount(() => {
    let dispose: (() => void) | undefined;
    let stopped = false;
    let near = false;
    let started = false;
    let queue = Promise.resolve();
    // Mounts, pauses and remounts run one at a time: two in flight both attach to the canvas. A task
    // that fails must not reject the chain, or every pause after it would be skipped.
    const run = (task: () => Promise<void>) =>
      (queue = queue.then(task).catch((error) => {
        console.error(error);
        phase = "error";
      }));
    let stats: Stats | undefined;
    let seen = 0;
    let watch = 0;
    let quiet = 0;
    let input: { at: number; what: string } | undefined;
    windowTheme = currentTheme();
    // A dev server loads hundreds of modules; keep room for the runtime's own entries.
    performance.setResourceTimingBufferSize?.(2000);

    // The bridge counts the frames it paints. They are looked for once per animation frame, only
    // after something could have caused one (input, a mount), and no longer once they stop.
    function check() {
      watch = 0;
      if (!stats) return;
      if (stats.frames !== seen) {
        seen = stats.frames;
        frames = stats.frames;
        lastMs = stats.lastMs;
        painting = true;
        quiet = 0;
        let latency: number | undefined;
        if (input) {
          latency = performance.now() - input.at;
          note(line(`${input.what} → frame ${frames}`, `${fmt(stats.lastMs)} to paint`, latency));
          input = undefined;
        }
        painted += 1;
        onframe?.({ n: painted, ms: stats.lastMs, latency });
      } else if (++quiet > 24) {
        painting = false;
        input = undefined;
        return;
      }
      watch = requestAnimationFrame(check);
    }
    function wake() {
      quiet = 0;
      if (!watch) watch = requestAnimationFrame(check);
    }
    // On the stage, not the canvas: the bridge's own listeners on the canvas run first, so its
    // paint is already requested when this asks for the frame after it.
    function poke(event: Event) {
      if (event.type === "pointerup") input = { at: event.timeStamp, what: "click" };
      else if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) input = { at: event.timeStamp, what: "key" };
      wake();
    }
    const kinds = ["pointermove", "pointerdown", "pointerup", "pointerleave", "wheel", "keydown", "focusin", "focusout"];
    for (const kind of kinds) stage!.addEventListener(kind, poke);
    const stopKeys = canvasKeys(stage!, canvas!);

    async function start() {
      try {
        pending = "Loading the JavaScript modules";
        let t = performance.now();
        const [{ mountExample, loadRuntime }, inbox] = await Promise.all([
          import("./playground/mount"),
          import("./playground/hero/Inbox.tsx?playground"),
        ]);
        boot = [line("JavaScript", "@tarve/core reconciler, Inbox.tsx", performance.now() - t)];
        pending = "Instantiating the WebAssembly runtime";
        t = performance.now();
        await loadRuntime();
        const wasm = bytes(/tarve_web_bg[^/]*\.wasm/);
        const fonts = bytes(/\/fonts\/(InterVariable|JetBrainsMono)\.ttf/);
        boot = [
          ...boot,
          line("WebAssembly", `tarve_web_bg.wasm${wasm ? ` ${mb(wasm)}` : ""}, 2 fonts${fonts ? ` ${mb(fonts)}` : ""}`, performance.now() - t),
        ];
        pending = "Mounting Inbox";

        let mountedTheme: SiteTheme | undefined;
        const mount = async () => {
          if (stopped || !canvas) return;
          dispose?.();
          dispose = undefined;
          const theme = windowTheme;
          const close = await mountExample(canvas, inbox.preview, true, theme);
          // Destroyed while it was mounting: the cleanup has already run.
          if (stopped) return close();
          dispose = close;
          mountedTheme = theme;
          stats = (canvas as HTMLCanvasElement & { tarveStats: Stats }).tarveStats;
          seen = 0;
          frames = 0;
          wake();
        };
        t = performance.now();
        await mount();
        if (stopped || !canvas || !stats) return;
        readyAt = performance.now();
        boot = [
          ...boot,
          line("createApp", "Inbox mounted, app.ready", readyAt - t),
          line("First frame", `${canvas.width}×${canvas.height} px, CPU paint`, stats.lastMs),
        ];
        pending = "";
        phase = "live";
        const timed = async (label: string) => {
          busy = true;
          const begin = performance.now();
          await mount();
          note(line(label, "remounted, first frame painted", performance.now() - begin));
          busy = false;
        };
        remount = (label: string) => run(async () => (paused ? undefined : timed(label)));
        // The page theme changed while the first mount was loading, before there was a remount to call.
        if (mountedTheme !== windowTheme) void remount(`window theme: ${windowTheme}`);
        // The app's state lives in its module, so a remount after a pause shows it as it was left.
        pause = () =>
          run(async () => {
            if (!dispose) return;
            dispose();
            dispose = undefined;
            stats = undefined;
            cancelAnimationFrame(watch);
            watch = 0;
            painting = false;
            paused = true;
          });
        resume = () =>
          run(async () => {
            if (!paused) return;
            paused = false;
            await timed("back in view");
          });
        sync();
      } catch (error) {
        console.error(error);
        phase = "error";
      }
    }

    let pause: (() => Promise<void>) | undefined;
    let resume: (() => Promise<void>) | undefined;
    // Nothing loads until the figure nears the viewport; off-screen or in a hidden tab the app is closed.
    function sync() {
      const wanted = near && document.visibilityState === "visible";
      if (wanted && !started) {
        started = true;
        void start();
      } else if (wanted) void resume?.();
      else void pause?.();
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry!.isIntersecting;
        sync();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(figure!);
    document.addEventListener("visibilitychange", sync);

    // The program is shown as written; the window's theme follows the page unless picked here.
    const stopTheme = onThemeChange((theme) => {
      if (theme === windowTheme) return;
      windowTheme = theme;
      void remount?.(`window theme: ${theme}`);
    });
    return () => {
      stopped = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      stopTheme();
      cancelAnimationFrame(watch);
      for (const kind of kinds) stage?.removeEventListener(kind, poke);
      stopKeys();
      dispose?.();
    };
  });
</script>

<figure class="live" data-phase={phase} bind:this={figure}>
  <div class="live-bar" data-md-skip>
    <span class="live-chrome" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="live-title">Fig. 1 · Mail, running in this page</span>
    <span class="live-status">{phase === "live" ? "live, in this tab" : phase === "error" ? "could not start" : "starting"}</span>
  </div>
  <div class="live-body">
    <div class="live-code">
      {#if files.length > 1}
        <div class="live-files" role="tablist" aria-label="Source files" data-md-skip>
          {#each files as file, i (file.name)}
            <button
              type="button"
              role="tab"
              id="live-tab-{i}"
              aria-selected={shown === i}
              aria-controls="live-file-{i}"
              tabindex={shown === i ? 0 : -1}
              onclick={() => (shown = i)}
              onkeydown={(event) => tabKey(event, i)}>{file.name}</button
            >
          {/each}
        </div>
      {/if}
      {#each files as file, i (file.name)}
        <div class="live-file" class:on={shown === i} id="live-file-{i}" role="tabpanel" aria-labelledby="live-tab-{i}">
          <CodeBlock code={file.code} file={file.name} />
        </div>
      {/each}
    </div>
    <div class="live-run">
      <div class="live-stage" bind:this={stage}>
        <canvas
          bind:this={canvas}
          class="live-canvas"
          tabindex="0"
          aria-label="Mail app window rendered by Tarve. Tab moves through its controls, Enter or Space presses them; Escape returns to the page."
        ></canvas>
        {#if phase !== "live"}
          <p class="live-note" data-md-skip>
            {phase === "error" ? "The WebAssembly runtime could not start in this browser." : "Loading Tarve's runtime (WebAssembly)…"}
          </p>
        {/if}
      </div>
    </div>
  </div>
  <div class="live-foot" data-md-skip>
    <div class="live-log">
      <p class="live-label">Load log <span>measured in this tab</span></p>
      <ol>
        {#each boot as entry (entry.id)}
          <li><span class="ll-ms">{fmt(entry.ms)}</span><b>{entry.label}</b><span class="ll-detail">{entry.detail}</span></li>
        {/each}
        {#if pending && phase === "loading"}
          <li class="ll-pending"><span class="ll-ms">…</span><b>{pending}</b></li>
        {/if}
        {#if readyAt !== undefined}
          <li class="ll-total"><span class="ll-ms">{fmt(readyAt)}</span><b>Live</b><span class="ll-detail">after navigation started</span></li>
        {/if}
        {#each events as entry (entry.id)}
          <li class="ll-event"><span class="ll-ms">{fmt(entry.ms)}</span><b>{entry.label}</b><span class="ll-detail">{entry.detail}</span></li>
        {/each}
      </ol>
    </div>
    <div class="live-side">
      <p class="live-label">Try</p>
      <div class="live-try">
        <div class="chips" role="group" aria-label="Window theme">
          {#each ["light", "dark"] as const as option}
            <button
              type="button"
              class="chip"
              aria-pressed={windowTheme === option}
              disabled={phase !== "live" || busy}
              onclick={() => setWindowTheme(option)}>{option}</button
            >
          {/each}
        </div>
        <button type="button" class="chip" disabled={phase !== "live" || busy} onclick={() => void remount?.("remount")}>remount</button>
      </div>
      <div class="live-meter" aria-live="off">
        <span><b>{frames}</b> frames</span>
        <span>{frames ? `last ${lastMs.toFixed(1)} ms` : "—"}</span>
        <span class="live-state" class:on={painting}>{painting ? "painting" : paused ? "closed while out of view" : "idle, 0 fps"}</span>
      </div>
      <StageCells frame={painted} cells={4} compact />
    </div>
  </div>
  <figcaption class="live-caption">
    Not a screenshot and not HTML. This is Tarve's native layout, text and paint code compiled to WebAssembly, drawing into a
    canvas. It paints only when something changes: open a message, drag the text size, archive one and undo it.
  </figcaption>
</figure>

<script lang="ts">
  import { onMount } from "svelte";
  import type { VNode } from "@tarve/core";
  import { onThemeChange, type SiteTheme } from "../theme";
  import { canvasKeys } from "./canvas-keys";
  import { claim, release, serial } from "./live-tiles";

  type ExampleModule = { preview: () => VNode; fullWindow: boolean };
  const examples = import.meta.env.SSR
    ? {}
    : (import.meta.glob("../docs/examples/*.tsx", { query: "?playground" }) as Record<string, () => Promise<ExampleModule>>);

  let {
    name,
    height,
    theme,
    align,
    stretch,
  }: {
    /** A docs example: src/lib/docs/examples/<name>.tsx, with its renders in public/previews. */
    name: string;
    /** The stage's least height in CSS px: the poster's, so the window shows no more than its padding around the example. */
    height: number;
    /** Runs in this theme instead of the page's. */
    theme?: SiteTheme;
    /** The example is a whole window, so it starts at the top left instead of the centre. */
    align?: "start";
    /**
     * The example spans its window's width, so its right edge follows the stage's; a number limits
     * that to the window's top rows in px (a title bar). Between its left and right content each
     * row of the poster must be one colour, so its two halves meet without a seam.
     */
    stretch?: true | number;
  } = $props();

  let root: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let phase = $state<"poster" | "loading" | "live" | "error">("poster");
  let focused = $state(false);
  /** Whether this tile will go live once on screen; its canvas is a tab stop from then on. */
  let runnable = $state(false);

  const status = $derived(
    focused && phase === "live" ? "Esc to leave" : phase === "live" ? "live" : phase === "loading" ? "starting" : "png",
  );

  onMount(() => {
    const target = canvas;
    const load = examples[`../docs/examples/${name}.tsx`];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let granted = false;
    let failed = !load;
    let destroyed = false;
    let mounted: SiteTheme | undefined;
    let dispose: (() => void) | undefined;
    let queued = false;
    let dwell: ReturnType<typeof setTimeout> | undefined;

    // The colour scheme where the tile sits: the page theme, or dark inside a screen band.
    const scheme = (): SiteTheme => theme ?? (getComputedStyle(root).colorScheme.includes("dark") ? "dark" : "light");
    // Checked again when a slot comes up: other tiles' observers can hand it over before this
    // tile's own observer has reported that it left the viewport.
    const onScreen = () => {
      const box = root.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight;
    };
    const wanted = (): SiteTheme | undefined =>
      !destroyed && visible && granted && !failed && !document.hidden && !reduced.matches && onScreen() ? scheme() : undefined;

    /** Brings the app in line with what is wanted now: mounted, disposed or remounted in another theme. */
    function sync() {
      if (queued) return;
      queued = true;
      void serial(async () => {
        queued = false;
        const want = wanted();
        if (want === mounted) return;
        if (dispose) {
          dispose();
          dispose = undefined;
          mounted = undefined;
        }
        if (!want) {
          phase = failed ? "error" : "poster";
          return;
        }
        phase = "loading";
        try {
          const [{ mountExample }, example] = await Promise.all([import("../playground/mount"), load!()]);
          // What changed meanwhile has queued its own sync.
          if (wanted() !== want) {
            phase = "poster";
            return;
          }
          dispose = await mountExample(target, example.preview, example.fullWindow, want);
          mounted = want;
          phase = "live";
        } catch (error) {
          console.error(error);
          failed = true;
          runnable = false;
          phase = "error";
          release(slot);
        }
      });
    }

    const motionChange = () => {
      runnable = !failed && !reduced.matches;
      sync();
    };
    runnable = !failed && !reduced.matches;

    const slot = {
      grant() {
        granted = true;
        sync();
      },
    };

    function setVisible(next: boolean) {
      if (visible === next) return;
      visible = next;
      if (next) {
        claim(slot);
      } else {
        granted = false;
        // Queued before the slot is handed on, so the next tile mounts after this one is gone.
        sync();
        release(slot);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]!;
        if (!entry.isIntersecting) {
          clearTimeout(dwell);
          dwell = undefined;
          setVisible(false);
        } else if (entry.intersectionRatio >= 0.25 && !visible && !dwell) {
          // A tile that only flies past during a fast scroll is not worth a mount.
          dwell = setTimeout(() => {
            dwell = undefined;
            setVisible(true);
          }, 150);
        }
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(root);

    const focus = () => (focused = true);
    const blur = () => (focused = false);
    const stopKeys = canvasKeys(root, target);
    target.addEventListener("focus", focus);
    target.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", motionChange);
    const stopTheme = onThemeChange(() => {
      if (!theme) sync();
    });

    return () => {
      destroyed = true;
      clearTimeout(dwell);
      observer.disconnect();
      stopTheme();
      reduced.removeEventListener("change", motionChange);
      document.removeEventListener("visibilitychange", sync);
      stopKeys();
      target.removeEventListener("focus", focus);
      target.removeEventListener("blur", blur);
      visible = false;
      granted = false;
      sync();
      release(slot);
    };
  });
</script>

<!-- Posters are 2x renders, full window width, cropped around the window's centre: drawn at CSS size
     (styles.css) and centred, they sit where the live window draws the example, so the hand-over
     rescales nothing. A stretched example's poster is drawn twice, once from each edge (styles.css). -->
<div class="lt" class:lt-start={align === "start"} class:lt-stretch={stretch} data-phase={phase} data-theme-fixed={theme}>
  <div
    class="lt-stage"
    style:min-height="{height}px"
    style:--edge-rows={typeof stretch === "number" ? `${stretch}px` : undefined}
    bind:this={root}
  >
    {#each theme ? [theme] : (["dark", "light"] as const) as mode (mode)}
      {@const src = `/previews/${name}${mode === "light" ? ".light" : ""}.png`}
      {#each stretch ? [false, true] : [false] as edge (edge)}
        <img
          class="lt-poster"
          class:lt-poster-edge={edge}
          class:only-dark={!theme && mode === "dark"}
          class:only-light={!theme && mode === "light"}
          {src}
          alt={edge ? "" : theme ? `${name} in ${theme}Theme, rendered by Tarve` : `${name} rendered by Tarve`}
          aria-hidden={edge || phase === "live"}
          loading="lazy"
          decoding="async"
        />
      {/each}
    {/each}
    <canvas
      bind:this={canvas}
      class="lt-canvas"
      tabindex={runnable ? 0 : -1}
      aria-hidden={!runnable}
      aria-label="Live {name} example. Tab moves between its controls; Escape returns to the page."
    ></canvas>
  </div>
  <span class="lt-tag"><i></i>{name}{theme ? ` · ${theme}Theme` : ""}<span class="lt-status">{status}</span></span>
</div>

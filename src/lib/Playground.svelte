<script lang="ts">
  import { onMount } from "svelte";
  import type { VNode } from "@tarve/core";
  import type { PreviewImage } from "./docs/types";
  import { currentTheme, onThemeChange } from "./theme";

  /** `nativeOnly`: the WebAssembly runtime cannot run the example (3D), so only the native render shows. */
  let { name, poster, nativeOnly = false, credit }: { name: string; poster?: PreviewImage; nativeOnly?: boolean; credit?: string } = $props();

  type ExampleModule = { preview: () => VNode; fullWindow: boolean };
  const examples = import.meta.env.SSR
    ? {}
    : (import.meta.glob(["./docs/examples/*.tsx", "./docs/guides/*.tsx"], { query: "?playground" }) as Record<string, () => Promise<ExampleModule>>);

  let canvas: HTMLCanvasElement | undefined = $state();
  let phase = $state<"idle" | "loading" | "live" | "error">("idle");
  let failure = $state("");
  /** Measured here: from start() to the first mounted frame, module loads included. */
  let readyMs = $state<number>();
  let generation = $state(0);
  /** What the example's title bar buttons did to its "window". */
  let windowState = $state<"open" | "minimized" | "closed">("open");
  let dispose: (() => void) | undefined;

  /**
   * When the column is wide enough, the canvas gets the exact window the poster was cut from and
   * is offset so the same crop shows: the first live frame is the poster, pixel for pixel. On
   * narrower columns the canvas simply fills the stage.
   */
  function placeCanvas() {
    if (!canvas || !poster) return;
    const stage = canvas.parentElement!;
    const exact = stage.clientWidth >= poster.width - 0.5;
    canvas.style.width = exact ? `${poster.frameWidth}px` : "100%";
    canvas.style.height = exact ? `${poster.frameHeight}px` : "100%";
    canvas.style.left = exact ? `${-poster.left}px` : "0";
    canvas.style.top = exact ? `${-poster.top}px` : "0";
  }

  // One mount at a time: two in flight both attach to the canvas and only the last is disposed.
  let mounting = Promise.resolve();

  async function start() {
    const load = examples[`./docs/examples/${name}.tsx`] ?? examples[`./docs/guides/${name}.tsx`];
    const target = canvas;
    if (!target || !load) return;
    placeCanvas();
    const run = ++generation;
    const started = performance.now();
    phase = "loading";
    mounting = mounting.then(async () => {
      try {
        const [{ mountExample }, example] = await Promise.all([import("./playground/mount"), load()]);
        if (run !== generation) return;
        dispose?.();
        dispose = await mountExample(target, example.preview, example.fullWindow, currentTheme());
        if (run === generation) {
          readyMs = Math.round(performance.now() - started);
          phase = "live";
        }
      } catch (error) {
        console.error(error);
        failure = error instanceof Error ? error.message : String(error);
        phase = "error";
      }
    });
    await mounting;
  }

  function reset() {
    dispose?.();
    dispose = undefined;
    windowState = "open";
    void start();
  }

  function onWindowAction(event: Event) {
    const action = (event as CustomEvent<string>).detail;
    if (action === "minimize") windowState = "minimized";
    else if (action === "close") {
      dispose?.();
      dispose = undefined;
      windowState = "closed";
    }
  }

  onMount(() => {
    if (nativeOnly) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void start();
        }
      },
      { rootMargin: "300px" },
    );
    if (canvas) observer.observe(canvas);
    canvas?.addEventListener("tarve:windowaction", onWindowAction);
    // A theme switch restarts a running example in the new theme; one not started yet will pick it up.
    const stopTheme = onThemeChange(() => {
      if (phase !== "idle" && windowState !== "closed") void start();
    });
    return () => {
      stopTheme();
      canvas?.removeEventListener("tarve:windowaction", onWindowAction);
      observer.disconnect();
      generation++;
      void mounting.then(() => dispose?.());
    };
  });
</script>

<svelte:window onresize={() => phase === "live" && placeCanvas()} />

<figure class="playground" data-phase={phase} style:max-width={poster ? `${poster.width + 2}px` : undefined}>
  <div class="playground-bar">
    <span class="win-dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="playground-title">{name}</span>
    <span class="playground-state" role="status">
      <i aria-hidden="true"></i>
      {#if nativeOnly}
        native only · {poster ? "png" : "no render"}
      {:else if phase === "live"}
        live, in this tab{#if readyMs !== undefined}<span class="playground-ms"> · ready in {readyMs} ms</span>{/if}
      {:else if phase === "loading"}
        starting runtime…
      {:else if phase === "error"}
        runtime failed · {poster ? "png" : "no render"}
      {:else}
        {poster ? "native render · png" : "waiting"}
      {/if}
    </span>
    {#if phase === "live"}
      <button type="button" class="playground-reset" onclick={reset}>Reset</button>
    {/if}
  </div>
  <div class="playground-stage" style:height={poster ? `${poster.height}px` : "320px"}>
    {#if poster}
      <img
        class="playground-poster only-dark"
        src={poster.src}
        width={poster.width}
        height={poster.height}
        style:width="{poster.width}px"
        style:height="{poster.height}px"
        alt="{name} rendered by Tarve"
      />
      <img
        class="playground-poster only-light"
        src={poster.srcLight}
        width={poster.width}
        height={poster.height}
        style:width="{poster.width}px"
        style:height="{poster.height}px"
        alt="{name} rendered by Tarve"
      />
    {/if}
    {#if nativeOnly}
      {#if !poster}<div class="playground-window-state"><span>Runs in the native runtime only.</span></div>{/if}
    {:else}
      <canvas bind:this={canvas} class="playground-canvas" tabindex="0" aria-label="Interactive {name} example"></canvas>
    {/if}
    {#if windowState !== "open"}
      <div class="playground-window-state">
        <span>{windowState === "closed" ? "The window was closed." : "The window was minimized."}</span>
        <button type="button" onclick={() => (windowState === "closed" ? reset() : (windowState = "open"))}>
          {windowState === "closed" ? "Reopen" : "Restore"}
        </button>
      </div>
    {/if}
  </div>
  <figcaption>
    {#if nativeOnly}
      {poster ? "A still from Tarve's native runtime." : "No render yet."} 3D needs the native runtime: the live examples on this site run Tarve in WebAssembly, which has no 3D.{#if credit}<span class="playground-credit">{credit}</span>{/if}
    {:else if phase === "live"}
      Tarve's native runtime compiled to WebAssembly. Click, type and scroll.
    {:else if phase === "loading"}
      Loading the Tarve runtime…
    {:else if phase === "error"}
      The live runtime failed to start ({failure}).{poster ? " Showing a native render instead." : ""}
    {:else}
      {poster ? "A native render." : "Nothing rendered yet."} The live version loads when this comes into view.
    {/if}
  </figcaption>
</figure>

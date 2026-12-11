<script lang="ts">
  import CodeBlock from "../lib/CodeBlock.svelte";
  import CopyCommand from "../lib/CopyCommand.svelte";
  import LiveWindow, { type PaintedFrame } from "../lib/LiveWindow.svelte";
  import Renderers from "../lib/Renderers.svelte";
  import { onMount } from "svelte";
  import Bento from "../lib/home/Bento.svelte";
  import ComponentIndex from "../lib/home/ComponentIndex.svelte";
  import DotField from "../lib/home/DotField.svelte";
  import SpecFigures from "../lib/home/SpecFigures.svelte";
  import StageCells from "../lib/home/StageCells.svelte";
  import Workflow from "../lib/home/Workflow.svelte";
  import { componentCount, faq, limits, pipeline, snippets, spec } from "../lib/content";

  let { version = "0.4.0", stages }: { version?: string; stages: Record<string, number> } = $props();
  let frame = $state<PaintedFrame | undefined>();
  // Open in the server HTML, so the full list reads without JS and in the Markdown copy.
  let specOpen = $state(true);
  onMount(() => (specOpen = false));
</script>

{#snippet text(value: string)}{#each value.split("`") as part, i (i)}{#if i % 2}<code>{part}</code>{:else}{part}{/if}{/each}{/snippet}

<main class="home">
  <section class="hero">
    <DotField />
    <p class="kicker" data-field-quiet><span>@tarve/core {version}</span><span>Windows x64 · Linux x64 · Android</span><span>Apache-2.0</span></p>
    <div class="headline">
      <h1 data-field-text>
        <span class="hl-row" style:--n="1"><span class="hl-tsx"><i aria-hidden="true">&lt;</i>TSX<i aria-hidden="true">/&gt;</i></span> in.</span>
        <span class="hl-row" style:--n="2"><span class="pw" data-field-cells>Pixels</span> out.</span>
        <span class="hl-row" style:--n="3"><em>No</em> <s>browser</s></span>
        <span class="hl-row" style:--n="4">between.</span>
      </h1>
      <ol class="hl-notes" aria-hidden="true" data-field-quiet>
        <li style:--n="1"><b>01</b> Components in TSX, run by Bun. Tarve's own JSX runtime, no React.</li>
        <li style:--n="2"><b>02</b> Laid out by Taffy, shaped by Parley, painted by D3D11, Vello or the CPU.</li>
        <li style:--n="3"><b>03</b> No Chromium, no DOM, no web view. One executable per target.</li>
      </ol>
    </div>
    <div class="hero-foot">
      <p class="lead" data-field-quiet>
        Tarve is a desktop UI toolkit for Bun. You write components in TSX; a Rust runtime lays them out, shapes the text and
        paints the window. There is no web view underneath.
      </p>
      <div class="cta">
        <CopyCommand command="bun add @tarve/core" />
        <a class="btn btn-primary" href="/docs">Documentation</a>
        <a class="btn btn-ghost" href="/showcase">Try a demo app</a>
      </div>
    </div>
  </section>

  <section class="live-section band band-stage" id="live" aria-label="A Tarve program and its output">
    <LiveWindow files={snippets.inbox} onframe={(painted) => (frame = painted)} />
  </section>

  <section class="sheet" id="pipeline">
    <header class="sheet-head head-xl">
      <span class="sec">01</span>
      <h2>What happens on a click</h2>
      <p>Six stages between an event handler and the screen. Each one does nothing until the one before it hands over work.</p>
    </header>
    <div class="pipe">
      <p class="pipe-read" data-md-skip>
        {#if frame}
          <span>Frame <b>{frame.n}</b> of Fig. 1</span>
          <span><b>{frame.ms.toFixed(1)} ms</b> in <code>tree.frame()</code> and the copy to the canvas</span>
          {#if frame.latency !== undefined}<span><b>{frame.latency.toFixed(1)} ms</b> from input to painted frame</span>{/if}
        {:else}
          <span>Open a message or drag the text size in Fig. 1: every frame it paints runs this sequence, with its time measured in this tab.</span>
        {/if}
      </p>
      <StageCells frame={frame?.n ?? 0} cells={10} />
      <ol class="stages">
        {#each pipeline as step, s (step.tag)}
          <li style:--s={s}>
            {#key frame?.n}<span class="stage-mark" class:run={!!frame} aria-hidden="true"></span>{/key}
            <span class="stage-n">{step.tag}</span>
            <h3>{step.title}</h3>
            <code>{step.where}</code>
            <p>{step.body}</p>
          </li>
        {/each}
      </ol>
      <p class="pipe-note" data-md-skip>
        The cells light in order and are not drawn to scale: the stages are not timed one by one. The bridge times each whole
        frame, which covers stages 04 to 06 for the canvas. Dragging Fig. 1's text size runs all six on every step: the reader's
        body is laid out and its lines broken again at the new size.
      </p>
    </div>
  </section>

  <section class="sheet band band-tone" id="spec">
    <header class="sheet-head head-xl head-center">
      <span class="sec">02</span>
      <h2>Specification</h2>
    </header>
    <SpecFigures />
    <details class="spec-full" bind:open={specOpen}>
      <summary>Full specification <span data-md-skip>{spec.length} rows</span></summary>
      <dl class="spec">
        {#each spec as row (row.label)}
          <div>
            <dt>{row.label}</dt>
            <dd><strong>{row.value}</strong>{#if row.note}<span>{row.note}</span>{/if}</dd>
          </div>
        {/each}
      </dl>
    </details>
  </section>

  <section class="sheet" id="workflow">
    <header class="sheet-head">
      <span class="sec">03</span>
      <h2>Write, run, build, package</h2>
      <p>One file to start, one executable per target at the end. The npm package carries the runtimes, so no Rust toolchain is involved.</p>
    </header>
    <Workflow />
  </section>

  <section class="sheet band band-screen" id="features">
    <header class="sheet-head head-xl head-center">
      <span class="sec">04</span>
      <h2>In the box</h2>
      <p data-md-skip>Tiles with a window run a documentation example on Tarve's runtime in this tab. Until one goes live, it shows a frame Tarve rendered itself.</p>
    </header>
    <Bento {stages} />
  </section>

  <section class="sheet sheet-split" id="renderers">
    <header class="sheet-head">
      <span class="sec">05</span>
      <h2>Renderers</h2>
      <p>
        <code>createApp</code> takes <code>renderer: "auto" | "gpu" | "cpu"</code>. Windows uses D3D11/DXGI with a Vello/WGPU
        fallback, Linux uses Vello/WGPU, and both have a low-memory CPU path. Pick a combination to see the order Tarve tries them in.
      </p>
    </header>
    <Renderers />
  </section>

  <section class="sheet sheet-split" id="styling">
    <header class="sheet-head">
      <span class="sec">06</span>
      <h2>Styling</h2>
      <p>
        Style objects read like CSS: gradients, <code>boxShadow</code>, <code>textShadow</code>, <code>transform</code> and
        transitions on hover, focus and updates. They are interpreted natively and look the same on D3D11, Vello and the CPU
        renderer.
      </p>
    </header>
    <CodeBlock code={snippets.style} file="card.tsx" />
  </section>

  <section class="sheet band band-tone" id="components">
    <header class="sheet-head">
      <span class="sec">07</span>
      <h2>Index of components</h2>
      <p>{componentCount} components, all exported from <code>@tarve/core</code>. Each name opens its reference page with a live example.</p>
    </header>
    <ComponentIndex />
  </section>

  <section class="sheet" id="limits">
    <header class="sheet-head">
      <span class="sec">08</span>
      <h2>What it is not</h2>
    </header>
    <ul class="limits">
      {#each limits as limit (limit.title)}
        <li>
          <h3>{limit.title}</h3>
          <p>{@render text(limit.body)}</p>
          <a href={limit.href} data-md-skip>Details →</a>
        </li>
      {/each}
    </ul>
  </section>

  <section class="sheet" id="faq">
    <header class="sheet-head">
      <span class="sec">09</span>
      <h2>Questions</h2>
    </header>
    <div class="faq">
      {#each faq as item (item.q)}
        <details>
          <summary>{item.q}</summary>
          <p>{@render text(item.a)}</p>
        </details>
      {/each}
    </div>
  </section>

  <section class="closing band band-screen" id="start">
    <div class="closing-text">
      <h2>Start with one file.</h2>
      <p>Install the package, write a view in TSX and run it with Bun. The window opens without a browser.</p>
      <div class="cta">
        <CopyCommand command="bun add @tarve/core" />
        <a class="btn btn-primary" href="/docs">Documentation</a>
        <a class="btn btn-ghost" href="/showcase">Showcase</a>
      </div>
    </div>
  </section>
</main>

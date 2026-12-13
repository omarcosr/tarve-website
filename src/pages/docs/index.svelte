<script lang="ts">
  import CodeBlock from "../../lib/CodeBlock.svelte";
  import DocsShell from "../../lib/DocsShell.svelte";
  import PropsTable from "../../lib/PropsTable.svelte";
  import { snippets } from "../../lib/content";
  import htmlForm from "../../lib/docs/guides/HtmlForm.tsx?raw";
  import type { CatalogCategory } from "../../lib/docs/catalog";
  import type { PreviewImage, PropDoc } from "../../lib/docs/types";

  let { categories, commonProps, version }: { categories: CatalogCategory[]; commonProps: PropDoc[]; version: string } = $props();
  const total = $derived(categories.reduce((count, category) => count + category.items.length, 0));
  const signals = `import { Text, Window, createApp, signal } from "@tarve/core";

const time = signal(new Date().toLocaleTimeString());
setInterval(() => { time.value = new Date().toLocaleTimeString(); }, 1000);

createApp(() => (
  <Window title="Clock">
    <Text size={48}>{time}</Text>
  </Window>
));`;
</script>

{#snippet thumb(preview: PreviewImage | undefined, label: string)}
  {#if preview}
    <span class="doc-card-thumb">
      <span
        class="doc-card-crop"
        style:--ratio={preview.contentWidth / preview.height}
        style:--x="{(preview.contentLeft / preview.contentWidth) * 100}%"
        style:--w="{(preview.width / preview.contentWidth) * 100}%"
      >
        <img class="only-dark" src={preview.src} width={preview.width} height={preview.height} alt="" loading="lazy" decoding="async" />
        <img class="only-light" src={preview.srcLight} width={preview.width} height={preview.height} alt="" loading="lazy" decoding="async" />
      </span>
    </span>
  {:else}
    <span class="doc-card-thumb doc-card-empty" aria-hidden="true">{label}</span>
  {/if}
{/snippet}

<DocsShell name={undefined}>
<article class="doc">
  <header class="doc-head">
    <span class="eyebrow">Documentation · v{version}</span>
    <h1>Tarve documentation</h1>
    <p class="doc-lead">
      Everything you need to ship a native Windows and Linux interface from Bun and TSX: setup, the rendering model and a
      reference page for each of the {total} built-in components.
    </p>
  </header>

  <section class="doc-section">
    <h2 id="getting-started">Getting started</h2>
    <ol class="doc-steps">
      <li>
        <h3>Install</h3>
        <p>Tarve needs Bun 1.4+ (or Node.js 26.10+) on Windows x64 or Linux x64. From there you also build for <a href="/docs/android">Android</a>.</p>
        <CodeBlock code={snippets.install} lang="sh" file="terminal" />
      </li>
      <li>
        <h3>Configure TypeScript</h3>
        <p>Point the JSX runtime at <code>@tarve/core</code>.</p>
        <CodeBlock code={snippets.tsconfig} file="tsconfig.json" />
      </li>
      <li>
        <h3>Write a window</h3>
        <CodeBlock code={snippets.counter} file="app.tsx" />
      </li>
      <li>
        <h3>Run and ship</h3>
        <CodeBlock code={snippets.run + "\n\n" + snippets.build} lang="sh" file="terminal" />
      </li>
    </ol>
  </section>

  <section class="doc-section">
    <h2 id="rendering">How rendering works</h2>
    <div class="doc-prose">
      <p>
        Your view is a plain function that returns TSX. Tarve compiles it into a retained tree, diffs it against the previous
        one and sends only the changed nodes to the native runtime, where Taffy lays them out and Vello, D3D11 or the CPU
        renderer paints them.
      </p>
      <p>
        State can live in ordinary variables. When a native event handler such as <code>onClick</code> or
        <code>onChange</code> runs, Tarve schedules a re-render automatically. For changes that happen outside an event (timers,
        network responses, file watchers) call <code>app.update()</code> on the handle returned by <code>createApp</code>.
      </p>
      <p>
        Controls are <em>controlled</em>: pass the current value (<code>checked</code>, <code>value</code>, <code>open</code>…)
        and update it in the matching <code>on…Change</code> callback. An idle window presents zero frames.
      </p>
      <p>
        For values that change many times a second (a clock, a progress bar, an animation), use a <code>signal()</code>.
        Passed as a text child or a style value, it is bound to that node: setting <code>count.value</code> sends only that
        field to the native runtime, with no render, diff or layout when the size stays the same. <code>batch()</code> groups
        several changes into one update, and <code>&lt;audio time=&#123;position&#125;></code> writes the playback position into a signal.
      </p>
    </div>
    <CodeBlock code={signals} file="clock.tsx" />
    <div class="doc-prose">
      <p>
        <code>&lt;Scroll followTail></code> keeps a chat or a log at its end while content grows, until the user scrolls away;
        <code>app.scrollTo(id, &#123; y: "end", smooth: true &#125;)</code> scrolls a <code>Scroll</code> after the next layout.
      </p>
      <p>
        Style anything with the <code>style</code> prop or with <a href="/docs/tailwind">Tailwind classes</a>:
        <code>class="flex gap-2 p-4 hover:bg-muted"</code> compiles to the same native style, with no CSS involved.
      </p>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="forms">Forms and labels</h2>
    <div class="doc-prose">
      <p>
        HTML's form elements compile to native controls: <code>&lt;form onSubmit></code> receives the named values on Enter or a
        submit button, once the <code>required</code> fields are filled. Form controls are phrasing content, as in HTML: an
        <code>&lt;input></code> inside a <code>&lt;label></code> or a <code>&lt;p></code> lies in the text's line, and so does a
        control inside a <a href="/docs/components/Label">Label</a>.
      </p>
    </div>
    <CodeBlock code={htmlForm.replace(/\r\n/g, "\n").replace(/^(\S.*>);$/gm, "$1").trimEnd()} file="settings.tsx" />
    <div class="doc-prose">
      <p>
        A <code>&lt;label htmlFor></code> labels the control with that id; without <code>htmlFor</code> it labels the first
        <code>&lt;button></code>, <code>&lt;input></code>, <code>&lt;meter></code>, <code>&lt;progress></code>,
        <code>&lt;select></code> or <code>&lt;textarea></code> inside it. Activating the label does what a click on the control
        does: a checkbox toggles, a radio is chosen, a button clicks, a colour input opens its palette and a file input its
        dialog, while a text field, range or date input takes focus. A click on the control itself is the control's alone, so it
        toggles once, and a label for a disabled control does nothing. A label inside a paragraph works the same.
      </p>
      <p>
        A signal in a label's text (<code>&#123;unread&#125;</code> above) is text bound to it: the label, and the accessible
        name of the control it labels, follow the signal without a render. So does a signal in a legend, a caption, a summary or
        a table cell. Text directly in a <code>&lt;table></code>, row group or row renders before the table, where the HTML parser
        moves it.
      </p>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="components">Components</h2>
    <p class="doc-muted">{total} components in {categories.length} groups.<span data-md-skip> The thumbnails are native Tarve renders of each example.</span></p>
    <div class="doc-cats" data-md-skip>
      {#each categories as category, index (category.id)}
        {@const sample = category.items.find((item) => item.preview)}
        <a class="doc-cat" href="#{category.id}">
          {@render thumb(sample?.preview, sample?.name ?? category.title)}
          <span class="doc-cat-head">
            <span class="doc-cat-n">{String(index + 1).padStart(2, "0")}</span>
            <strong>{category.title}</strong>
            <span class="doc-cat-count">{category.items.length}</span>
          </span>
          <span class="doc-cat-desc">{category.description}</span>
        </a>
      {/each}
    </div>
    {#each categories as category (category.id)}
      <div class="doc-category">
        <h3 id={category.id}>{category.title}</h3>
        <p class="doc-muted">{category.description}</p>
        <div class="doc-cards" data-md="list">
          {#each category.items as item (item.name)}
            <a class="doc-card" href="/docs/components/{item.name}">
              {@render thumb(item.preview, item.name)}
              <strong>{item.name}</strong>
              <span>{item.summary}</span>
            </a>
          {/each}
        </div>
      </div>
    {/each}
  </section>

  <section class="doc-section">
    <h2 id="common-props">Common props</h2>
    <p class="doc-muted">Every component accepts these props in addition to its own.</p>
    <PropsTable props={commonProps} />
  </section>
</article>
</DocsShell>

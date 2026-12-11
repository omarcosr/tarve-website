<script lang="ts">
  import { features } from "../content";
  import { highlight } from "../highlight";
  import LiveTile from "./LiveTile.svelte";

  /** Stage heights by feature title (./stages.ts). */
  let { stages }: { stages: Record<string, number> } = $props();

  // Indentation as no-break spaces: a long line then wraps where it meets the edge, not after its indent.
  const code = (source: string, lang: "tsx" | "sh") => highlight(source, lang).replace(/^ +/gm, (indent) => "&nbsp;".repeat(indent.length));

  let tab = $state(0);
  const tabButtons = $state<HTMLButtonElement[]>([]);

  function tabKey(event: KeyboardEvent, count: number) {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    tab = (tab + delta + count) % count;
    tabButtons[tab]?.focus();
  }
</script>

<ul class="bento">
  {#each features as feature, index (feature.title)}
    {@const examples = feature.examples ?? []}
    {@const tabbed = examples.length > 1}
    {@const shown = examples[tabbed ? tab : 0]}
    {@const height = stages[feature.title]}
    {@const href = tabbed ? `/docs/components/${shown}` : feature.href}
    <li class="tile" class:tile-large={feature.size === "large"} class:tile-wide={feature.size === "wide"}>
      <div class="tile-text">
        <h3>
          <span class="tile-n" data-md-skip>{String(index + 1).padStart(2, "0")}</span>
          {#if href}<a {href}>{feature.title}</a><span class="tile-more" data-md-skip aria-hidden="true">→</span>{:else}{feature.title}{/if}
        </h3>
        <p>{feature.body}</p>
      </div>

      {#if shown}
        <div class="tile-visual" data-md-skip>
          {#if tabbed}
            <div class="tile-tabs" role="tablist" aria-label="{feature.title} examples">
              {#each examples as name, i (name)}
                <button
                  type="button"
                  role="tab"
                  id="tile-tab-{name}"
                  aria-selected={tab === i}
                  aria-controls="tile-panel-{index}"
                  tabindex={tab === i ? 0 : -1}
                  bind:this={tabButtons[i]}
                  onclick={() => (tab = i)}
                  onkeydown={(event) => tabKey(event, examples.length)}>{name}</button
                >
              {/each}
            </div>
            <div class="tile-panel" id="tile-panel-{index}" role="tabpanel" aria-labelledby="tile-tab-{shown}">
              {#key shown}<LiveTile name={shown} {height} />{/key}
            </div>
          {:else if feature.themes}
            <div class="tile-themes">
              <LiveTile name={shown} {height} theme="light" />
              <LiveTile name={shown} {height} theme="dark" />
            </div>
          {:else}
            <LiveTile name={shown} {height} align={feature.align} stretch={feature.stretch} />
          {/if}
        </div>
      {:else if feature.code}
        <div class="tile-visual tile-code">
          {#each feature.code as block (block.file)}
            <figure>
              <figcaption>{block.file}</figcaption>
              <pre><code>{@html code(block.code, block.lang)}</code></pre>
            </figure>
          {/each}
        </div>
      {:else if feature.rows}
        <div class="tile-visual tile-rows">
          <table>
            <thead><tr><th scope="col">Component</th><th scope="col">AccessKit role</th></tr></thead>
            <tbody>
              {#each feature.rows as [component, role] (component)}
                <tr><td>{component}</td><td>{role}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </li>
  {/each}
</ul>

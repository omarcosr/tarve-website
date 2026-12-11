<script lang="ts">
  import { onDestroy } from "svelte";
  import { copyText } from "./clipboard";
  import { highlight } from "./highlight";

  let { code, lang = "tsx", file = "" }: { code: string; lang?: "tsx" | "sh"; file?: string } = $props();
  const html = $derived(highlight(code, lang));
  // The file's own type when it has an extension (tsconfig.json is highlighted as tsx).
  const label = $derived(/\.(\w+)$/.exec(file)?.[1] ?? lang);
  let copied = $state(false);
  let touched = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    touched = true;
    copied = await copyText(code);
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 1600);
  }

  onDestroy(() => clearTimeout(timer));
</script>

<!-- The Markdown copy for agents reads only the figcaption (file name) and the pre; the rest is chrome. -->
<figure class="code" class:code-bare={!file} data-lang={lang}>
  {#if file}
    <figcaption>{file}</figcaption>
  {/if}
  <span class="win-dots code-dots" aria-hidden="true"><i></i><i></i><i></i></span>
  <span class="code-lang" aria-hidden="true">{label}</span>
  <button class="code-copy" class:copied class:touched type="button" onclick={copy} aria-label={copied ? "Copied" : "Copy code"}>
    {#if copied}
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path class="code-check" d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" /></svg>
    {:else}
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="9" y="9" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" /><path d="M5 15V4h11" fill="none" stroke="currentColor" stroke-width="1.8" /></svg>
    {/if}
    {#key copied}<span class="code-copy-label" aria-hidden="true">{copied ? "copied" : "copy"}</span>{/key}
  </button>
  <pre><code>{@html html}</code></pre>
</figure>

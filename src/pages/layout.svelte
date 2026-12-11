<script lang="ts">
  import type { Snippet } from "svelte";
  import SiteNav from "../lib/SiteNav.svelte";

  let { children, section = "home" }: { children: Snippet; section?: string } = $props();
  const repo = "https://github.com/omarcosr/tarve";
</script>

<SiteNav {section} />

{@render children()}

<footer class="footer">
  <div class="footer-brand">
    <a class="brand" href="/" aria-label="Tarve home">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" fill="currentColor" />
        <rect x="13" y="13" width="10" height="10" fill="var(--accent)" />
      </svg>
      <span>tarve</span>
    </a>
    <p class="colophon">
      Set in Archivo and IBM Plex. Every component figure in the documentation was drawn by Tarve itself, either as a PNG
      from the runtime or live in WebAssembly.
    </p>
  </div>
  <nav class="footer-nav" aria-label="Footer">
    <div>
      <p>Site</p>
      <a href="/docs">Docs</a>
      <a href="/showcase">Showcase</a>
      <a href="/llms.txt">llms.txt</a>
    </div>
    <div>
      <p>Source</p>
      <a href={repo}>GitHub</a>
      <a href="https://www.npmjs.com/package/@tarve/core">npm</a>
      <a href="{repo}/blob/main/CHANGELOG.md">Changelog</a>
    </div>
  </nav>
  <p class="footer-base"><span>Tarve · Apache-2.0</span><span>Windows x64 · Linux x64 · Android</span></p>
</footer>

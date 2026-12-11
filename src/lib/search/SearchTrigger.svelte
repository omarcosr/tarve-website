<script lang="ts">
  import { onMount } from "svelte";
  import SearchPalette from "./SearchPalette.svelte";

  // Unknown until hydration: the server renders a plain link to the docs instead.
  let mac = $state<boolean>();
  let open = $state(false);

  onMount(() => {
    mac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  });

  function onWindowKey(event: KeyboardEvent) {
    // A focused playground handles its own Ctrl+K (the CommandPalette example) and prevents the default.
    if (mac === undefined || open || event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    if ((mac ? event.metaKey : event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      open = true;
    }
  }
</script>

<svelte:window onkeydown={onWindowKey} />

{#snippet face(shortcut?: string)}
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.5" />
    <path d="M10 10l4.5 4.5" stroke="currentColor" stroke-width="1.5" />
  </svg>
  <span class="search-trigger-label">Search</span>
  {#if shortcut}<kbd class="search-trigger-key">{shortcut}</kbd>{/if}
{/snippet}

{#if mac === undefined}
  <a class="search-trigger" href="/docs" aria-label="Search the docs">{@render face()}</a>
{:else}
  <button
    class="search-trigger"
    type="button"
    aria-label="Search"
    aria-haspopup="dialog"
    aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
    onclick={() => (open = true)}
  >
    {@render face(mac ? "⌘K" : "Ctrl K")}
  </button>
{/if}

{#if open}
  <SearchPalette onclose={() => (open = false)} />
{/if}

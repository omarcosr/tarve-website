<script module lang="ts">
  import type { SearchEntry, SearchGroup, SearchHit } from "./match";

  let pending: Promise<SearchEntry[]> | undefined;

  /** Fetched on the first open only; a failed load is retried on the next one. */
  function loadIndex(): Promise<SearchEntry[]> {
    if (!pending) {
      pending = fetch("/search.json").then((response) => {
        if (!response.ok) throw new Error(`/search.json: HTTP ${response.status}`);
        return response.json() as Promise<SearchEntry[]>;
      });
      pending.catch(() => (pending = undefined));
    }
    return pending;
  }
</script>

<script lang="ts">
  import { onMount, tick } from "svelte";
  import { groupLabels, search, segments } from "./match";

  let { onclose }: { onclose: () => void } = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  let input: HTMLInputElement | undefined = $state();
  let body: HTMLElement | undefined = $state();
  let entries = $state<SearchEntry[]>();
  let failed = $state(false);
  let query = $state("");
  let active = $state(0);
  let closing = $state(false);

  const groups: SearchGroup[] = $derived.by(() => {
    if (!entries) return [];
    if (!query.trim()) {
      const hits = entries.filter((entry) => entry.kind === "guide").map((entry): SearchHit => ({ entry, score: 0, titleMarks: [], textMarks: [] }));
      return [{ kind: "guide", label: groupLabels.guide, hits }];
    }
    return search(entries, query);
  });
  const hits = $derived(groups.flatMap((group) => group.hits));
  const starts = $derived(groups.map((_, g) => groups.slice(0, g).reduce((sum, group) => sum + group.hits.length, 0)));
  const counts = $derived.by(() => {
    if (!entries) return "";
    const count = (kind: SearchEntry["kind"]) => entries!.filter((entry) => entry.kind === kind).length;
    return `${count("component")} components · ${count("guide")} guides · ${count("section")} sections`;
  });
  const status = $derived(
    failed
      ? "The search index did not load."
      : !entries
        ? "Loading the search index…"
        : !query.trim()
          ? ""
          : hits.length
            ? `${hits.length} result${hits.length === 1 ? "" : "s"}`
            : "No results",
  );

  onMount(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    const root = document.documentElement;
    root.classList.add("search-open");
    dialog?.showModal();
    input?.focus();
    loadIndex().then(
      (loaded) => (entries = loaded),
      () => (failed = true),
    );
    return () => {
      root.classList.remove("search-open");
      opener?.focus({ preventScroll: true });
    };
  });

  async function close() {
    if (closing) return;
    closing = true;
    await tick();
    // Without animations (reduced motion) this resolves at once.
    await Promise.allSettled((dialog?.getAnimations({ subtree: true }) ?? []).map((animation) => animation.finished));
    onclose();
  }

  async function choose(hit: SearchHit) {
    const target = new URL(hit.entry.url, location.href);
    onclose();
    await tick();
    if (target.pathname === location.pathname && target.hash === location.hash) {
      document.getElementById(decodeURIComponent(target.hash.slice(1)))?.scrollIntoView();
    } else {
      location.assign(target.href);
    }
  }

  async function reveal() {
    await tick();
    if (active === 0 && body) body.scrollTop = 0;
    else document.getElementById(`search-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (event.key === "Escape" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
      event.preventDefault();
      close();
      return;
    }
    if (event.target !== input) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!hits.length) return;
      active = (active + (event.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length;
      reveal();
    } else if (event.key === "Enter") {
      event.preventDefault();
      const hit = hits[active];
      if (hit) choose(hit);
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  class="search-dialog"
  class:closing
  aria-label="Search the site"
  {onkeydown}
  oncancel={(event) => {
    event.preventDefault();
    close();
  }}
  onclick={(event) => {
    if (event.target === dialog) close();
  }}
>
  <div class="search-bar">
    <svg class="search-lens" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.5" />
      <path d="M10 10l4.5 4.5" stroke="currentColor" stroke-width="1.5" />
    </svg>
    <input
      bind:this={input}
      bind:value={query}
      class="search-input"
      type="text"
      role="combobox"
      aria-label="Search components, guides and sections"
      aria-expanded={hits.length > 0}
      aria-controls="search-listbox"
      aria-autocomplete="list"
      aria-activedescendant={hits.length ? `search-option-${active}` : undefined}
      placeholder="Search components, guides, sections"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      enterkeyhint="go"
      oninput={() => (active = 0)}
    />
    <button class="search-close" type="button" aria-label="Close search" onclick={close}>
      <kbd class="search-close-key">Esc</kbd><span class="search-close-word">Close</span>
    </button>
  </div>

  <div class="search-body" bind:this={body}>
    {#if failed}
      <p class="search-note">The search index did not load. Close this and try again.</p>
    {:else if !entries}
      <p class="search-note">Loading the index…</p>
    {:else if !hits.length}
      <p class="search-note">Nothing matches “{query.trim()}”.</p>
    {/if}
    <div id="search-listbox" role="listbox" aria-label="Results">
      {#each groups as group, g}
        <div class="search-group" role="group" aria-label={group.label}>
          <div class="search-group-label" aria-hidden="true">{group.label}</div>
          {#each group.hits as hit, i}
            {@const index = starts[g]! + i}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div
              id="search-option-{index}"
              class="search-option"
              role="option"
              tabindex="-1"
              aria-selected={index === active}
              onpointermove={() => (active = index)}
              onmousedown={(event) => event.preventDefault()}
              onclick={() => choose(hit)}
            >
              <span class="search-title" class:search-code={hit.entry.kind === "component"}
                >{#each segments(hit.entry.title, hit.titleMarks) as part}{#if part.mark}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}</span
              >
              <span class="search-text"
                >{#each segments(hit.entry.text, hit.textMarks) as part}{#if part.mark}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}</span
              >
              {#if hit.entry.meta}<span class="search-meta">{hit.entry.meta}</span>{/if}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </div>

  <div class="search-foot" aria-hidden="true">
    <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
    <span><kbd>Enter</kbd> open</span>
    <span><kbd>Esc</kbd> close</span>
    <span class="search-count">{counts}</span>
  </div>
  <p class="sr-only" role="status">{status}</p>
</dialog>

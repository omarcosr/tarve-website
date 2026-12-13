<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from "svelte";
  import { copyText } from "./clipboard";
  import { catalog } from "./docs/catalog";

  let { children, name }: { children: Snippet; name?: string } = $props();

  interface Link {
    label: string;
    href: string;
    /** The `name` a guide page passes to this shell. */
    page?: string;
    /** A section of the /docs overview. */
    hash?: string;
    component?: string;
  }

  const guide = (label: string, page: string): Link => ({ label, page, href: `/docs/${page.toLowerCase()}` });
  const section = (label: string, hash: string): Link => ({ label, hash, href: `/docs#${hash}` });

  const guideGroups: { id: string; title: string; links: Link[] }[] = [
    {
      id: "start",
      title: "Getting started",
      links: [
        { label: "Overview", href: "/docs" },
        section("Install and first window", "getting-started"),
        section("How rendering works", "rendering"),
        guide("Runtimes", "Runtimes"),
        guide("Project and dev tools", "Tooling"),
      ],
    },
    {
      id: "ui",
      title: "Building UI",
      links: [
        section("Common props", "common-props"),
        section("Forms and labels", "forms"),
        guide("Tailwind classes", "Tailwind"),
        guide("Motion", "Motion"),
        guide("Visual effects", "Effects"),
        guide("Audio and video", "Media"),
        guide("Canvas", "Canvas"),
        guide("3D scenes", "Scenes"),
        guide("Navigation", "Router"),
      ],
    },
    {
      id: "os",
      title: "App and OS",
      links: [guide("Windows and links", "Desktop"), guide("System integration", "System"), guide("Platform APIs", "Platform"), guide("Plugins", "Plugins")],
    },
    { id: "testing", title: "Testing", links: [guide("Testing", "Testing"), guide("Automation and errors", "Automation")] },
    { id: "shipping", title: "Shipping", links: [guide("Android", "Android"), guide("Build and package", "Shipping"), guide("Auto-updates", "Updates")] },
  ];
  const overviewHashes = guideGroups.flatMap((group) => group.links.flatMap((link) => (link.hash ? [link.hash] : [])));
  const STORE = "tarve-docs-collapsed";

  type Mark = { top: number; height: number; shown: boolean };
  const noMark: Mark = { top: 0, height: 0, shown: false };

  let query = $state("");
  let open = $state(false);
  let search: HTMLInputElement | undefined = $state();
  let nav: HTMLElement | undefined = $state();
  let main: HTMLElement | undefined = $state();
  let tocList: HTMLElement | undefined = $state();
  /** Groups the visitor folded; remembered across pages. */
  let collapsed = $state<Record<string, boolean>>({});
  let toc = $state<{ id: string; text: string; level: number }[]>([]);
  /** Id of the heading the reader is in. */
  let spy = $state<string | undefined>();
  let announce = $state("");
  let fadeTop = $state(false);
  let fadeBottom = $state(true);
  let active = $state<Mark>(noMark);
  let hover = $state<Mark>(noMark);
  let tocMark = $state<Mark>(noMark);
  /** Set after the first measurement, so the marks slide only from then on. */
  let ready = $state(false);

  const needle = $derived(query.trim().toLowerCase());
  const groups = $derived(
    catalog
      .map((category) => ({
        ...category,
        items: category.items.filter(
          (item) => !needle || item.name.toLowerCase().includes(needle) || category.title.toLowerCase().includes(needle),
        ),
      }))
      .filter((category) => category.items.length > 0),
  );
  const firstMatch = $derived(groups[0]?.items[0]?.name);
  const ownGroup = $derived(
    name === undefined
      ? "start"
      : (guideGroups.find((group) => group.links.some((link) => link.page === name)) ?? catalog.find((category) => category.items.some((item) => item.name === name)))?.id,
  );

  function isActive(link: Link): boolean {
    if (link.component) return link.component === name;
    if (link.page) return link.page === name;
    if (name !== undefined) return false;
    return link.hash ? spy === link.hash : !overviewHashes.includes(spy ?? "");
  }

  function toggle(id: string) {
    collapsed = { ...collapsed, [id]: !collapsed[id] };
    try {
      localStorage.setItem(STORE, JSON.stringify(Object.keys(collapsed).filter((key) => collapsed[key])));
    } catch {}
  }

  function measure(target: Element | null | undefined, previous: Mark): Mark {
    // offsetParent is null inside a folded (hidden) group.
    if (target instanceof HTMLElement && target.offsetParent) return { top: target.offsetTop, height: target.offsetHeight, shown: true };
    return { ...previous, shown: false };
  }

  function placeActive() {
    active = measure(nav?.querySelector("a.active"), untrack(() => active));
  }

  function onNavScroll() {
    if (!nav) return;
    fadeTop = nav.scrollTop > 1;
    fadeBottom = nav.scrollTop + nav.clientHeight < nav.scrollHeight - 1;
  }

  function centerActive() {
    const link = nav?.querySelector<HTMLElement>("a.active");
    if (nav && link && nav.clientHeight > 0) {
      nav.scrollTop = link.offsetTop - nav.clientHeight / 2 + link.offsetHeight / 2;
    }
  }

  function onNavPointer(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    const link = (event.target as Element).closest("a");
    if (link) hover = measure(link, hover);
  }

  function onNavFocus(event: FocusEvent) {
    const link = (event.target as Element).closest("a");
    if (link) hover = measure(link, hover);
  }

  function hideHover() {
    hover = { ...hover, shown: false };
  }

  /** Table of contents, heading anchors and scroll-spy for the article this shell wraps. */
  function enhanceArticle() {
    const article = main?.querySelector("article.doc");
    if (!article) return;
    const headings = [...article.querySelectorAll<HTMLElement>(".doc-section h2[id], .doc-section h3[id]")];
    toc = headings.map((heading) => ({ id: heading.id, text: heading.textContent?.trim() ?? "", level: heading.tagName === "H3" ? 3 : 2 }));

    let timer: ReturnType<typeof setTimeout> | undefined;
    const anchors = headings.map((heading, index) => {
      const anchor = document.createElement("a");
      anchor.className = "doc-anchor";
      anchor.href = `#${heading.id}`;
      anchor.textContent = "#";
      anchor.setAttribute("aria-label", `Copy link to “${toc[index]!.text}”`);
      anchor.addEventListener("click", async (event) => {
        event.preventDefault();
        history.replaceState(history.state, "", `#${heading.id}`);
        heading.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        if (!(await copyText(location.href))) return;
        for (const other of anchors) delete other.dataset.copied;
        anchor.dataset.copied = "";
        announce = "Link copied";
        clearTimeout(timer);
        timer = setTimeout(() => {
          delete anchor.dataset.copied;
          announce = "";
        }, 1600);
      });
      heading.append(anchor);
      return anchor;
    });

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = 56 + Math.min(innerHeight * 0.25, 200);
      let current: string | undefined;
      for (const heading of headings) if (heading.getBoundingClientRect().top <= line) current = heading.id;
      const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      spy = atEnd && headings.length ? headings[headings.length - 1]!.id : current;
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    update();
    return () => {
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      for (const anchor of anchors) anchor.remove();
    };
  }

  onMount(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORE) ?? "[]");
      if (Array.isArray(saved)) {
        collapsed = Object.fromEntries(saved.filter((id) => typeof id === "string" && id !== ownGroup).map((id) => [id, true]));
      }
    } catch {}
    const cleanup = enhanceArticle();
    tick().then(() => {
      centerActive();
      onNavScroll();
      placeActive();
      requestAnimationFrame(() => (ready = true));
    });
    return cleanup;
  });

  $effect(() => {
    void [spy, needle, open, collapsed, name];
    placeActive();
    onNavScroll();
  });

  $effect(() => {
    if (open) tick().then(centerActive);
  });

  $effect(() => {
    void [spy, toc];
    tocMark = measure(tocList?.querySelector("a.active"), untrack(() => tocMark));
  });

  function onWindowKey(event: KeyboardEvent) {
    const target = event.target;
    const typing = target instanceof Element && target.closest("input, textarea, select, [contenteditable='true']");
    // A focused playground canvas types the "/" itself and prevents the default.
    if (event.key === "/" && !typing && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      open = true;
      search?.focus();
    }
  }

  function onSearchKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
      query = "";
      search?.blur();
    } else if (event.key === "Enter" && needle && firstMatch) {
      window.location.href = `/docs/components/${firstMatch}`;
    }
  }

  const markStyle = (mark: Mark) => `transform: translateY(${mark.top}px); height: ${mark.height}px`;
</script>

<svelte:window onkeydown={onWindowKey} onresize={() => (placeActive(), onNavScroll())} />

{#snippet navGroup(id: string, title: string, links: Link[])}
  {@const expanded = !!needle || !collapsed[id]}
  <div class="docs-group" class:collapsed={!expanded}>
    <button type="button" class="docs-group-head" aria-expanded={expanded} aria-controls="docs-group-{id}" disabled={!!needle} onclick={() => toggle(id)}>
      <span class="docs-group-title">{title}</span>
      <span class="docs-group-count">{links.length}</span>
      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" /></svg>
    </button>
    <div class="docs-group-items" id="docs-group-{id}" hidden={!expanded}>
      {#each links as link (link.href)}
        {@const current = isActive(link)}
        <a href={link.href} class:active={current} aria-current={current ? (link.hash ? "location" : "page") : undefined}>{link.label}</a>
      {/each}
    </div>
  </div>
{/snippet}

<div class="docs">
  <aside class="docs-sidebar" class:open={open || !!needle}>
    <div class="docs-search-wrap">
      <input
        bind:this={search}
        bind:value={query}
        class="docs-search"
        type="search"
        placeholder="Filter components…"
        aria-label="Filter components"
        onkeydown={onSearchKey}
      />
      <kbd class="docs-search-key" aria-hidden="true">/</kbd>
    </div>
    <button class="docs-toggle" type="button" aria-expanded={open} onclick={() => (open = !open)}>
      {open ? "Hide navigation" : "Browse all components"}
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
    </button>
    <nav
      class="docs-nav"
      class:ready
      class:fade-top={fadeTop}
      class:fade-bottom={fadeBottom}
      aria-label="Documentation"
      bind:this={nav}
      onscroll={onNavScroll}
      onpointerover={onNavPointer}
      onpointerleave={hideHover}
      onfocusin={onNavFocus}
      onfocusout={hideHover}
    >
      <!-- Clips the marks so one left at a filtered-out link cannot stretch the scroll area. -->
      <div class="docs-nav-list">
        <span class="docs-mark docs-mark-hover" class:shown={hover.shown} style={markStyle(hover)} aria-hidden="true"></span>
        <span class="docs-mark docs-mark-active" class:shown={active.shown} style={markStyle(active)} aria-hidden="true"></span>
        {#if !needle}
          {#each guideGroups as group (group.id)}
            {@render navGroup(group.id, group.title, group.links)}
          {/each}
        {/if}
        {#each groups as group (group.id)}
          {@render navGroup(
            group.id,
            group.title,
            group.items.map((item) => ({ label: item.name, href: `/docs/components/${item.name}`, component: item.name })),
          )}
        {:else}
          <p class="docs-empty">No component matches “{query}”.</p>
        {/each}
      </div>
    </nav>
  </aside>
  <main class="docs-main" bind:this={main}>
    {@render children()}
  </main>
  {#if toc.length}
    <nav class="docs-toc" class:ready aria-label="On this page">
      <p class="docs-toc-title">On this page</p>
      <div class="docs-toc-list" bind:this={tocList}>
        <span class="docs-mark docs-mark-active" class:shown={tocMark.shown} style={markStyle(tocMark)} aria-hidden="true"></span>
        <ol>
          {#each toc as item (item.id)}
            <li class:sub={item.level === 3}>
              <a href="#{item.id}" class:active={spy === item.id} aria-current={spy === item.id ? "location" : undefined}>{item.text}</a>
            </li>
          {/each}
        </ol>
      </div>
    </nav>
  {/if}
  <p class="sr-only" aria-live="polite">{announce}</p>
</div>

<script lang="ts">
  import { onMount } from "svelte";
  import { catalog, orderedNames } from "../docs/catalog";

  const half = Math.ceil(orderedNames.length / 2);
  const rows = [orderedNames.slice(0, half), orderedNames.slice(half)];
  let filter = $state("all");
  let offScreen = $state(false);
  let marquee: HTMLDivElement | undefined = $state();

  onMount(() => {
    const observer = new IntersectionObserver(([entry]) => (offScreen = !entry?.isIntersecting));
    observer.observe(marquee!);
    return () => observer.disconnect();
  });
</script>

<div class="marquee" class:paused={offScreen} bind:this={marquee} data-md-skip>
  {#each rows as row, r (r)}
    <div class="mq-row" class:mq-rev={r === 1}>
      <!-- The index below holds the same links for keyboard and screen readers. -->
      <ul class="mq-track" aria-hidden="true">
        {#each row as name (name)}<li><a href="/docs/components/{name}" tabindex="-1">{name}</a></li>{/each}
      </ul>
      <ul class="mq-track mq-clone" aria-hidden="true">
        {#each row as name (name)}<li><a href="/docs/components/{name}" tabindex="-1">{name}</a></li>{/each}
      </ul>
    </div>
  {/each}
</div>

<div class="filters" role="group" aria-label="Filter by category" data-md-skip>
  <button type="button" class="chip" aria-pressed={filter === "all"} onclick={() => (filter = "all")}>
    All <span>{orderedNames.length}</span>
  </button>
  {#each catalog as group (group.id)}
    <button type="button" class="chip" aria-pressed={filter === group.id} onclick={() => (filter = group.id)}>
      {group.title} <span>{group.items.length}</span>
    </button>
  {/each}
</div>

<div class="index" class:index-one={filter !== "all"}>
  {#each catalog as group (group.id)}
    <div class="index-group" hidden={filter !== "all" && filter !== group.id}>
      <h3>{group.title}<span data-md-skip>{group.items.length}</span></h3>
      <ul>
        {#each group.items as item (item.name)}
          <li><a href="/docs/components/{item.name}">{item.name}</a></li>
        {/each}
      </ul>
    </div>
  {/each}
</div>

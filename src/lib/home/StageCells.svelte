<script lang="ts">
  import { pipeline } from "../content";

  /**
   * The six pipeline stages as segments of square cells. Each new `frame` lights them in order;
   * segment widths are equal because nothing here measures the stages one by one.
   */
  let { frame = 0, cells = 8, compact = false }: { frame?: number; cells?: number; compact?: boolean } = $props();
  const per = $derived(Array.from({ length: cells }, (_, index) => index));
</script>

<div class="cells" class:cells-compact={compact} style:--n={pipeline.length * cells} aria-hidden="true">
  {#key frame}
    {#each pipeline as step, s (step.tag)}
      <span class="cells-seg" class:cells-run={frame > 0} style:--s={s}>
        {#each per as c (c)}<i style:--c={s * cells + c}></i>{/each}
      </span>
    {/each}
  {/key}
</div>

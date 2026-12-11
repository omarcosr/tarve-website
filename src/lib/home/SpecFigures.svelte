<script lang="ts">
  import { figures } from "../content";
</script>

<ul class="figures" data-md-skip>
  {#each figures as figure (figure.label)}
    <li>
      <span class="fig-value">{figure.value}</span>
      <span class="fig-label">{figure.label}</span>
      <span class="fig-note">{figure.note}</span>
    </li>
  {/each}
</ul>

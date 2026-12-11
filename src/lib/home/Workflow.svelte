<script lang="ts">
  import { onMount } from "svelte";
  import CodeBlock from "../CodeBlock.svelte";
  import { workflow } from "../content";

  // Without JavaScript every pane is shown in order; with it, one at a time, chosen by a click or
  // (on wide screens) by which step is in the middle of the viewport.
  let active = $state(0);
  let enhanced = $state(false);
  let list: HTMLOListElement | undefined = $state();

  onMount(() => {
    enhanced = true;
    const wide = matchMedia("(min-width: 921px)");
    const steps = [...list!.querySelectorAll<HTMLElement>(".wf-step")];
    const observer = new IntersectionObserver(
      (entries) => {
        if (!wide.matches) return;
        for (const entry of entries) if (entry.isIntersecting) active = steps.indexOf(entry.target as HTMLElement);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const step of steps) observer.observe(step);
    return () => observer.disconnect();
  });
</script>

<div class="workflow" class:wf-js={enhanced}>
  <ol class="wf-steps" bind:this={list}>
    {#each workflow as step, index (step.tag)}
      <li class="wf-step" class:on={active === index}>
        <span class="wf-n" data-md-skip>{step.tag}</span>
        <h3 id="wf-{step.tag}">{step.title}</h3>
        <p>{step.body}</p>
        <button
          type="button"
          class="wf-hit"
          aria-labelledby="wf-{step.tag}"
          aria-controls="wf-pane-{step.tag}"
          aria-pressed={active === index}
          onclick={() => (active = index)}
        ></button>
      </li>
    {/each}
  </ol>
  <div class="wf-panes">
    {#each workflow as step, index (step.tag)}
      <div class="wf-pane" class:on={active === index} id="wf-pane-{step.tag}">
        <CodeBlock code={step.code} lang={step.lang} file={step.file} />
      </div>
    {/each}
  </div>
</div>

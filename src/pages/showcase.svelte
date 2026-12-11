<script lang="ts">
  import { apps } from "../lib/showcase";

  const repo = "https://github.com/omarcosr/tarve";
</script>

<main class="home showcase">
  <section class="hero showcase-hero">
    <span class="eyebrow">Showcase</span>
    <h1>Built with Tarve</h1>
    <p class="lead">
      Apps people actually use, not component demos. Every screenshot below is a frame Tarve painted itself: no browser,
      no web view, one executable per target.
    </p>
  </section>

  {#each apps as app, i (app.name)}
    <section class="sheet showcase-app" class:wide={app.shots.length > 1}>
      <header class="sheet-head">
        <span class="sec">{String(i + 1).padStart(2, "0")}</span>
        <div>
          <span class="eyebrow">{app.kind}</span>
          <h2>{app.name}</h2>
        </div>
        <p>{app.body}</p>
        <ul class="showcase-tags" aria-label="Uses">
          {#each app.tags as tag (tag)}<li>{tag}</li>{/each}
        </ul>
        <div class="cta showcase-links">
          {#each app.links as link, j (link.href)}
            <a class={j === 0 ? "btn btn-primary" : "btn btn-ghost"} href={link.href}>{link.label}</a>
          {/each}
          {#if app.run}<code class="showcase-run">{app.run}</code>{/if}
        </div>
      </header>
      <div class="showcase-shots">
        {#each app.shots as shot (shot.src)}
          <figure>
            <img src={shot.src} alt={shot.alt} loading={i === 0 ? "eager" : "lazy"} decoding="async" />
          </figure>
        {/each}
      </div>
    </section>
  {/each}

  <section class="sheet showcase-submit">
    <header class="sheet-head">
      <span class="sec">+</span>
      <h2>Yours next</h2>
      <p>
        Built something useful with Tarve? Open an issue with a link and a screenshot and it can go on this page.
      </p>
      <div class="cta showcase-links">
        <a class="btn btn-primary" href="{repo}/issues/new?title=Showcase:%20">Submit an app</a>
      </div>
    </header>
  </section>
</main>

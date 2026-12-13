<script lang="ts">
  import CodeBlock from "../../lib/CodeBlock.svelte";
  import DocsShell from "../../lib/DocsShell.svelte";
  import draw from "../../lib/docs/guides/CanvasDraw.tsx?raw";
  import live from "../../lib/docs/guides/CanvasLive.tsx?raw";

  let { version }: { version: string } = $props();

  const trim = (code: string) => code.replace(/\r\n/g, "\n").replace(/^(\S.*>);$/gm, "$1").trimEnd();
  const dpr = "const dpr = (await app.inspect()).scale;\n<canvas id=\"chart\" width={600 * dpr} height={300 * dpr} style={{ width: 600, height: 300 }} />\nctx.setTransform(dpr, 0, 0, dpr, 0, 0); // then draw in CSS px";
  const offscreen = "import { OffscreenCanvas, createImageBitmap } from \"@tarve/core\";\n\n// a glow drawn once, off screen\nconst glow = new OffscreenCanvas(64, 64);\nconst g = glow.getContext(\"2d\");\nconst fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);\nfill.addColorStop(0, \"#fde68a\");\nfill.addColorStop(1, \"#fde68a00\");\ng.fillStyle = fill;\ng.fillRect(0, 0, 64, 64);\nconst sprite = glow.transferToImageBitmap(); // glow is transparent again\n\n// a photo, turned as its EXIF orientation says, scaled once\nconst photo = await createImageBitmap(Bun.file(\"photo.jpg\"), { resizeWidth: 320, resizeQuality: \"high\" });\n\nctx.drawImage(photo, 0, 0);\nfor (const p of particles) ctx.drawImage(sprite, p.x - 32, p.y - 32);\nconst jpeg = app.canvas(\"chart\").toDataURL(\"image/jpeg\", 0.9);";
  const api: string[][] = [
    ["Paths", "<code>beginPath</code>, <code>moveTo</code>, <code>lineTo</code>, <code>arc</code>, <code>arcTo</code>, <code>ellipse</code>, <code>rect</code>, <code>roundRect</code>, <code>quadraticCurveTo</code>, <code>bezierCurveTo</code>, <code>closePath</code>; <code>Path2D</code>, also from SVG path data, with <code>addPath</code>."],
    ["Fill, stroke and clip", "<code>fill</code> and <code>clip</code> with <code>nonzero</code> or <code>evenodd</code>, <code>stroke</code>, <code>fillRect</code>, <code>strokeRect</code>, <code>clearRect</code>, <code>isPointInPath</code>, <code>isPointInStroke</code>; caps, joins, <code>miterLimit</code>, <code>setLineDash</code> and <code>lineDashOffset</code>."],
    ["Paint", "Colours, <code>createLinearGradient</code>, <code>createRadialGradient</code> and <code>createConicGradient</code> for fills and strokes; <code>createPattern</code> (all four repetitions, <code>setTransform</code>) for fills, strokes and text."],
    ["State and transforms", "<code>save</code>, <code>restore</code>, <code>translate</code>, <code>rotate</code>, <code>scale</code>, <code>transform</code>, <code>setTransform</code>, <code>getTransform</code>, <code>resetTransform</code>, <code>globalAlpha</code>, <code>reset</code>."],
    ["Compositing", "The 26 <code>globalCompositeOperation</code> modes, every Porter-Duff mode and blend mode, for fills, strokes, text and images (not <code>putImageData</code> or <code>clearRect</code>). As in HTML, <code>copy</code>, <code>source-in</code>, <code>source-out</code>, <code>destination-in</code> and <code>destination-atop</code> also clear the bitmap outside what they draw."],
    ["Shadows and filters", "<code>shadowColor</code>, <code>shadowBlur</code>, <code>shadowOffsetX</code>/<code>Y</code>, and <code>filter</code> (<code>blur</code>, <code>brightness</code>, <code>contrast</code>, <code>drop-shadow</code>, <code>grayscale</code>, <code>hue-rotate</code>, <code>invert</code>, <code>opacity</code>, <code>saturate</code>, <code>sepia</code>) on fills, strokes, text and images, each drawn on its own first as HTML says. Filter lengths take absolute units only."],
    ["Text", "<code>fillText</code>, <code>strokeText</code> and <code>measureText</code>, with the CSS <code>font</code> shorthand, <code>textAlign</code>, <code>textBaseline</code>, <code>direction</code>, <code>letterSpacing</code>, <code>wordSpacing</code>, <code>fontKerning</code>, <code>fontStretch</code>, <code>fontVariantCaps</code> and <code>textRendering</code>; shaped by Parley."],
    ["Images", "<code>drawImage</code> of an image, another mounted canvas, an <code>OffscreenCanvas</code> or an <code>ImageBitmap</code>, with a source rect; <code>imageSmoothingEnabled</code> and <code>imageSmoothingQuality</code>."],
    ["Pixels and files", "<code>createImageData</code>, <code>getImageData</code>, <code>putImageData</code>; <code>toDataURL</code> and <code>toBlob</code> on <code>app.canvas(id)</code>, <code>convertToBlob</code> on an <code>OffscreenCanvas</code> (PNG, JPEG or WebP)."],
    ["Context", "<code>getContext(\"2d\", &#123; alpha: false &#125;)</code> makes an opaque canvas; <code>getContextAttributes</code>, <code>isContextLost</code>, <code>scrollPathIntoView</code>, <code>drawFocusIfNeeded</code> (a Tarve canvas has no fallback content, so it draws nothing)."],
  ];
</script>

<DocsShell name="Canvas">
<article class="doc">
  <nav class="doc-crumbs" aria-label="Breadcrumb">
    <a href="/docs">Docs</a><span>/</span><span>Canvas</span>
  </nav>

  <header class="doc-head">
    <span class="eyebrow">Guide · v{version}</span>
    <h1>Canvas</h1>
    <p class="doc-lead"><code>&lt;canvas></code> follows HTML's bitmap model with the full Canvas 2D API. Every canvas is a bitmap of <code>width</code>×<code>height</code> pixels drawn by the same CPU rasterizer (vello_cpu, text shaped by Parley) whatever renderer shows the window, so it holds the same pixels on D3D11, Vello, the CPU renderer and the browser build.</p>
  </header>

  <section class="doc-section">
    <h2 id="draw">Drawing</h2>
    <CodeBlock code={trim(draw)} file="badge.tsx" />
    <div class="doc-prose">
      <p><code>onDraw</code> receives the context and its drawing is the canvas's whole bitmap; a re-render that draws the same sends nothing. The context records its calls as a compact binary list, and native draws each list on the bitmap once. The window shows the bitmap scaled to the canvas's CSS box (<code>style</code> width and height, the bitmap's size by default), filtered bilinearly as browsers do; a canvas that does not change costs nothing per frame.</p>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="animation">Animation without renders</h2>
    <div class="doc-prose"><p>For animation, draw into the canvas's persistent context, <code>app.canvas(id).getContext("2d")</code>, instead of re-rendering. What it draws between frames reaches the canvas once per frame, at <code>requestAnimationFrame</code> timing, as one list; a canvas that draws nothing asks for no frames, and a frame that clears the canvas and draws what the last one did sends nothing.</p></div>
    <CodeBlock code={trim(live)} file="chart.tsx" />
    <div class="doc-prose"><p>The bitmap keeps what was drawn until <code>clearRect</code>, <code>putImageData</code> or an opaque fill replace it. <code>getImageData(x, y, width, height)</code> returns its pixels (straight-alpha RGBA, transparent black outside it) synchronously, after the calls made so far. A new <code>width</code> or <code>height</code> resizes the context the app holds and, as in HTML, empties the bitmap and resets the context's state, which is why the example sets its transform on every frame.</p></div>
  </section>

  <section class="doc-section">
    <h2 id="hidpi">Sharp on high-DPI screens</h2>
    <div class="doc-prose"><p>A canvas is as sharp as its bitmap. As on the web, size the bitmap by the device pixel ratio, which is the window's <code>scale</code> from <code>(await app.inspect()).scale</code>, keep the CSS size, and draw under that scale. Read it again when the window moves to a screen of another scale.</p></div>
    <CodeBlock code={dpr} file="chart.tsx" />
    <div class="doc-prose"><p>The repository's <code>examples/canvas-live</code> does this: a live dashboard with a streaming line chart and 2,000 particles that scatter from the pointer, both drawn through <code>app.canvas(id)</code> in <code>app.requestAnimationFrame</code>, and sharp again after the window moves to a screen of another scale.</p></div>
  </section>

  <section class="doc-section">
    <h2 id="api">The 2D API</h2>
    <div class="props-wrap">
      <table class="props">
        <thead><tr><th>Area</th><th>What it takes</th></tr></thead>
        <tbody>
          {#each api as row, i (i)}
            <tr>{#each row as cell, j (j)}<td>{@html cell}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="doc-prose"><p><code>imageSmoothingEnabled</code> and <code>imageSmoothingQuality</code> sample images and patterns as Chromium's CPU canvas does: an image file drawn at half its size or less samples a smaller copy of itself whatever the quality, a canvas or <code>ImageBitmap</code> drawn smaller samples its mipmaps at <code>medium</code> and <code>high</code>, and <code>high</code> draws it larger by a cubic. The drawings are checked against Chromium's, 91 of them.</p></div>
  </section>

  <section class="doc-section">
    <h2 id="offscreen">OffscreenCanvas and ImageBitmap</h2>
    <CodeBlock code={offscreen} file="sprites.tsx" />
    <div class="doc-prose">
      <p><code>OffscreenCanvas</code> is a bitmap no element shows, drawn by the same rasterizer, with or without a running app: Tarve's native library draws it, or <code>@tarve/headless</code>'s runtime once loaded. <code>drawImage</code>, <code>createPattern</code> and <code>getImageData</code> take its pixels as they are when called, so drawing it onto itself every frame (a feedback trail) costs the same each frame. <code>transferToImageBitmap</code> hands its pixels to an <code>ImageBitmap</code> and leaves the canvas transparent; <code>close()</code> frees an <code>ImageBitmap</code> at once, and an unreachable <code>OffscreenCanvas</code> or <code>ImageBitmap</code> is freed by the garbage collector.</p>
      <p><code>createImageBitmap</code> takes what <code>drawImage</code> does, an <code>ImageData</code> or a <code>Blob</code> of an image file, with an optional crop rect and <code>resizeWidth</code>, <code>resizeHeight</code>, <code>resizeQuality</code>, <code>premultiplyAlpha</code> and <code>imageOrientation</code> (<code>"from-image"</code> or <code>"flipY"</code>).</p>
      <p>An http(s) image URL drawn on a canvas loads through <code>loadImageSource</code> and its cache: the calls from the one naming it wait until it is in, then draw in order. Where the runtime has no <code>fetch</code>, or once the load failed, it draws nothing, with a warning; to draw image bytes you hold, draw <code>await createImageBitmap(blob)</code>.</p>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="orientation">EXIF orientation</h2>
    <div class="doc-prose"><p>A photo shows turned and mirrored as its EXIF orientation says, in <code>drawImage</code>, <code>createPattern</code> and <code>createImageBitmap</code> as in an <a href="/docs/components/Image">Image</a>, as browsers do by default (CSS <code>image-orientation: from-image</code>). <code>createImageBitmap(image, sx, sy, sw, sh)</code> crops the turned image, so it holds what <code>drawImage(image, 0, 0)</code> shows in that rect. Tarve has no <code>image-orientation</code> style, so the stored pixels as they are (<code>image-orientation: none</code>) are not available.</p></div>
  </section>

  <section class="doc-section">
    <h2 id="limits">Not supported</h2>
    <div class="doc-prose">
      <p>The bitmap is sRGB: <code>colorSpace: "display-p3"</code> is accepted and <code>getContextAttributes</code> reports <code>"srgb"</code>. A <code>url()</code> filter filters nothing, <code>image-rendering</code> is not read (the bitmap is always filtered), and text takes a gradient's first stop.</p>
    </div>
  </section>
</article>
</DocsShell>

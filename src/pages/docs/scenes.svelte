<script lang="ts">
  import CodeBlock from "../../lib/CodeBlock.svelte";
  import DocsShell from "../../lib/DocsShell.svelte";
  import example from "../../lib/docs/guides/SceneGuide.tsx?raw";

  let { version }: { version: string } = $props();

  const code = example.replace(/\r\n/g, "\n").trimEnd();
  const model = "import fox from \"./assets/Fox.glb\" with { type: \"file\" };\n\nlet clips: string[] = [];\n\n<model src={fox} scale={0.02}\n  animation={{ clip: clips[0] ?? 0, loop: true, speed: 1, playing }}\n  onLoad={(event) => { clips = event.clips; }}\n  onError={({ message }) => showError(message)} />";
  const entities: string[][] = [
    ["<code>&lt;scene></code>", "<code>background</code> (clear colour, transparent by default), <code>ambient=&#123;&#123; color, intensity &#125;&#125;</code>, <code>msaa</code> (<code>1</code> or <code>4</code>, default 4), <code>tonemapping</code> (default true), <code>bloom</code>. The box takes ordinary pointer props (<code>onClick</code>, <code>onPointerMove</code>, <code>onSize</code>) when no orbit drag takes the press, and <code>onError(&#123; message &#125;)</code> when the scene cannot render."],
    ["Every entity", "<code>position</code>, <code>rotation</code> (Euler radians, XYZ), <code>scale</code> (a number or <code>[x, y, z]</code>), <code>visible</code>, <code>spin</code> (radians per second, turned natively with no JS per frame) and <code>transition=&#123;&#123; duration, easing &#125;&#125;</code> (ms; <code>linear</code>, <code>ease</code>, <code>ease-in</code>, <code>ease-out</code>, <code>ease-in-out</code>), which animates <code>position</code>, <code>rotation</code> and <code>scale</code> changes natively."],
    ["<code>&lt;group></code>", "Moves, turns and scales the entities inside it together."],
    ["<code>&lt;camera></code>", "<code>projection</code> (<code>perspective</code> or <code>orthographic</code>), <code>fov</code> (degrees, default 50), <code>near</code>, <code>far</code>, <code>lookAt</code>, <code>orbit</code> (<code>true</code> or <code>&#123; target, minDistance, maxDistance, autoRotate &#125;</code>: drag rotates, wheel zooms, right-drag pans). The first camera in document order is the active one."],
    ["<code>&lt;light></code>", "<code>type</code> (<code>directional</code>, <code>point</code> or <code>spot</code>), <code>color</code>, <code>intensity</code> (lux for directional lights, lumens for point and spot), <code>range</code>, <code>angle</code> (spot, radians), <code>shadows</code>."],
    ["<code>&lt;mesh></code>", "<code>geometry</code>: <code>&#123; type: \"box\", size &#125;</code>, <code>sphere</code> <code>&#123; radius, segments &#125;</code>, <code>plane</code> <code>&#123; size: [w, d] &#125;</code>, <code>cylinder</code> <code>&#123; radius, height &#125;</code>, <code>torus</code> <code>&#123; radius, tube &#125;</code>, <code>capsule</code> <code>&#123; radius, length &#125;</code>. <code>material</code>: <code>color</code>, <code>metallic</code>, <code>roughness</code>, <code>emissive</code>, <code>emissiveIntensity</code>, <code>opacity</code>, <code>unlit</code>, <code>texture</code> (an image path). <code>onError(&#123; message &#125;)</code> when the texture cannot load; the mesh then draws without it."],
    ["<code>&lt;model></code>", "<code>src</code>, a <code>.glb</code>/<code>.gltf</code> file (a relative path resolves against the app, as an image <code>src</code> does), <code>animation=&#123;&#123; clip, loop, speed, playing &#125;&#125;</code> (<code>clip</code>: a name or an index), <code>onLoad(&#123; clips &#125;)</code> with the file's clip names, and <code>onError(&#123; message &#125;)</code>."],
    ["<code>&lt;instances></code>", "<code>geometry</code>, <code>material</code> and <code>onError</code> as a mesh, and <code>instances</code>, a <code>number[]</code> or <code>Float32Array</code> of 7 numbers per copy (<code>x, y, z, rx, ry, rz, scale</code>), drawn GPU-instanced."],
  ];
</script>

<DocsShell name="Scenes">
<article class="doc">
  <nav class="doc-crumbs" aria-label="Breadcrumb">
    <a href="/docs">Docs</a><span>/</span><span>3D scenes</span>
  </nav>

  <header class="doc-head">
    <span class="eyebrow">Guide · v{version}</span>
    <h1>3D scenes</h1>
    <p class="doc-lead"><code>&lt;scene></code> is a laid-out box whose children are native 3D entities, rendered by Bevy inside the runtime and composited into the window's frame. Style sizes, rounds, clips, fades and transforms it like any other box, so 3D sits in an ordinary layout with UI drawn over it.</p>
  </header>

  <section class="doc-section">
    <h2 id="example">A scene</h2>
    <CodeBlock code={code} file="scene.tsx" />
    <div class="doc-prose">
      <p>The entities are <code>&lt;group></code>, <code>&lt;camera></code>, <code>&lt;light></code>, <code>&lt;mesh></code>, <code>&lt;model></code> and <code>&lt;instances></code>, also exported as <a href="/docs/components/Scene">Scene</a>, <a href="/docs/components/Group">Group</a>, <a href="/docs/components/Camera">Camera</a>, <a href="/docs/components/Light">Light</a>, <a href="/docs/components/Mesh">Mesh</a>, <a href="/docs/components/Model">Model</a> and <a href="/docs/components/Instances">Instances</a>. They are valid only inside a scene, at any depth, and are not laid out: each composes its transform with its parent's. Coordinates follow Bevy (right-handed, Y up, metres); colours are CSS colours.</p>
      <p>Motion is native: <code>spin</code> turns an entity and <code>transition</code> animates a new <code>position</code>, <code>rotation</code> or <code>scale</code> without JS per frame, and an orbit camera follows the pointer in the runtime. Changing a prop patches only that entity's node.</p>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="entities">Entities and props</h2>
    <div class="props-wrap">
      <table class="props">
        <thead><tr><th>Element</th><th>Props</th></tr></thead>
        <tbody>
          {#each entities as row, i (i)}
            <tr>{#each row as cell, j (j)}<td>{@html cell}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="models">glTF models</h2>
    <CodeBlock code={model} file="viewer.tsx" />
    <div class="doc-prose"><p><code>onLoad</code> reports the file's animation clips in order, so the UI can offer them; <code>animation.clip</code> picks one by name or index, and <code>speed</code> and <code>playing</code> change it in place. The repository's <code>examples/fox</code> is a complete model viewer: the Khronos sample fox under a shadow-casting light, an orbit camera, and controls for its clip, speed and play/pause with a loading state and the <code>onError</code> message.</p></div>
  </section>

  <section class="doc-section">
    <h2 id="picking">Picking</h2>
    <div class="doc-prose">
      <p>Meshes, models and instances are picked natively: <code>onClick</code>, <code>onPointerEnter</code> and <code>onPointerLeave</code> receive <code>&#123; id &#125;</code>, plus the copy's <code>index</code> on <code>&lt;instances></code>.</p>
      <p><code>examples/instancing</code> draws 10,000 cubes in one <code>&lt;instances></code> grid turned by <code>spin</code>, highlights the one under the pointer and reports the index of the one clicked; <code>examples/scene-ui</code> is a product configurator, a rounded, clipped scene beside sidebar controls that restyle its mesh, with buttons drawn over the scene that turn and resize it with a native <code>transition</code>.</p>
    </div>
  </section>

  <section class="doc-section">
    <h2 id="rendering">Rendering and errors</h2>
    <div class="doc-prose">
      <p>The scene's picture is composited into the Vello frame without a copy. Windows on the D3D11 or CPU renderer render it on a fallback GPU device and read the picture back.</p>
      <p><code>onError(&#123; message &#125;)</code> on <code>&lt;scene></code> reports a scene that cannot render: a library built without 3D, no GPU, a failure inside the 3D renderer. It then shows nothing until the app changes its scene settings or its entities, when it tries again, as an image given a new <code>src</code>; a change of the box's style or layout alone does not. <code>&lt;model></code>, <code>&lt;mesh></code> and <code>&lt;instances></code> take their own <code>onError</code> for a file or texture that cannot load.</p>
      <p>3D is the <code>scene3d</code> feature of the native library (Bevy 0.20.1), on by default; it adds about 42.7 MB to the library. <code>tarve build</code> adds it when the app uses a scene. The live examples on this site run Tarve in WebAssembly, which has no 3D: the 3D component pages show a still captured from the native runtime instead.</p>
    </div>
  </section>
</article>
</DocsShell>

// Renders one example with the native runtime, which draws 3D scenes (the WebAssembly build does
// not), and saves the window's capture once every scene in it has drawn and every model loaded.
// One process per capture: capture.tsx runs it for the components of native-only categories.
//   bun native.tsx <generated example module> <dark|light> <out.png>
// Relative model paths resolve against the entry script's directory (Bun.main), so capture.tsx
// starts it through an entry beside the models. Run from scripts/previews: its tsconfig sets the JSX runtime.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { createApp, darkTheme, lightTheme, type VNode } from "@tarve/core";
import type { NodeSnapshot } from "../../../packages/protocol/src/index";
import { decodePng } from "./png";
import { exampleView } from "./view";

const [file, themeName, out] = process.argv.slice(2);
if (!file || !out || (themeName !== "dark" && themeName !== "light")) throw new Error("usage: bun native.tsx <module> <dark|light> <out.png>");
const TIMEOUT = 60_000;

const mod = (await import(file)) as { preview: () => VNode; fullWindow: boolean };
const errors: string[] = [];
const loaded = new Set<string>();
const app = createApp(exampleView(mod.preview, mod.fullWindow, themeName === "light" ? lightTheme : darkTheme, basename(file, ".tsx")), {
  debug: true,
  headless: true,
  onError: (event) => errors.push(event.error.message),
});
app.onEvent((event) => {
  if (event.type !== "scene") return;
  if (event.event === "error") errors.push(event.message ?? `scene ${event.id} failed`);
  else loaded.add(event.id);
});

/** A scene that has drawn shows its lit entities: far more colours in its box than its flat background. */
function drawn(path: string, scenes: NodeSnapshot[], scale: number): boolean {
  const { rgba, width } = decodePng(readFileSync(path));
  return scenes.every((scene) => {
    const colours = new Set<number>();
    for (let y = Math.ceil(scene.y * scale); y < Math.floor((scene.y + scene.height) * scale); y++) {
      for (let x = Math.ceil(scene.x * scale); x < Math.floor((scene.x + scene.width) * scale); x++) {
        const i = (y * width + x) * 4;
        colours.add((rgba[i]! << 16) | (rgba[i + 1]! << 8) | rgba[i + 2]!);
      }
    }
    return colours.size > 100;
  });
}

try {
  await app.ready;
  const deadline = performance.now() + TIMEOUT;
  for (;;) {
    if (errors.length) throw new Error(errors.join("; "));
    const snapshot = await app.inspect();
    const scenes = snapshot.nodes.filter((node) => node.kind === "scene");
    const models = snapshot.nodes.filter((node) => node.kind === "model");
    if (!scenes.length) throw new Error("no <scene> in the example");
    await app.capture(out);
    if (models.every((model) => loaded.has(model.id)) && drawn(out, scenes, snapshot.scale)) break;
    if (performance.now() > deadline) throw new Error(`the scene did not draw within ${TIMEOUT / 1000} s`);
    await Bun.sleep(250);
  }
  // A model spawns on the render after it loads: capture once more, a few frames on.
  await Bun.sleep(500);
  await app.capture(out);
  console.log(JSON.stringify({ scale: (await app.inspect()).scale }));
} catch (error) {
  // Reported before close: closing the last window can end the process.
  console.error(error instanceof Error ? error.message : String(error));
  app.close();
  process.exit(1);
}
app.close();
process.exit(0);

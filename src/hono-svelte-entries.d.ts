// @generated - hono-svelte, do not edit.
// Entries: 404, docs/android, docs/automation, docs/canvas, docs/component, docs/desktop, docs/effects, docs/index, docs/media, docs/motion, docs/platform, docs/plugins, docs/router, docs/runtimes, docs/scenes, docs/shipping, docs/system, docs/tailwind, docs/testing, docs/tooling, docs/updates, index, showcase

export type HonoSvelteEntries = "404" | "docs/android" | "docs/automation" | "docs/canvas" | "docs/component" | "docs/desktop" | "docs/effects" | "docs/index" | "docs/media" | "docs/motion" | "docs/platform" | "docs/plugins" | "docs/router" | "docs/runtimes" | "docs/scenes" | "docs/shipping" | "docs/system" | "docs/tailwind" | "docs/testing" | "docs/tooling" | "docs/updates" | "index" | "showcase";

declare module "hono" {
  interface ContextRenderer {
    (entryName: HonoSvelteEntries, props?: import("hono-svelte").RenderProps): Response | Promise<Response>;
  }
}

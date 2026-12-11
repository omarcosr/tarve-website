import { features } from "../content";
import { previewFor } from "../docs/build";

/**
 * Each bento tile's stage height in CSS px, by feature title: its tallest poster, so switching tabs
 * never changes the tile's height. Computed by the route and passed as page data, since the poster
 * sizes (src/lib/generated/previews.json) are not served to the client.
 */
export function stageHeights(): Record<string, number> {
  return Object.fromEntries(features.map((feature) => [feature.title, Math.max(0, ...(feature.examples ?? []).map((name) => previewFor(name)?.height ?? 0))]));
}

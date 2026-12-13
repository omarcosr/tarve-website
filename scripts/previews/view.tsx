import { Column, Window, type ThemeDefinition, type VNode } from "@tarve/core";

// Same width as the inside of the playground stage in the docs column (.doc max-width minus the
// stage border) and the same padding as the live playground
// (mount.tsx), so the poster and the first live frame line up pixel for pixel.
export const WINDOW: [number, number] = [858, 720];
export const PAD = 40;

/** An example's view in `theme`, exactly as mount.tsx mounts it in the browser. */
export function exampleView(preview: () => VNode, fullWindow: boolean, theme: ThemeDefinition, title: string): () => VNode {
  return fullWindow
    ? () => {
        const root = preview();
        return root.type === Window ? { ...root, props: { ...root.props, theme } } : root;
      }
    : () => (
        <Window title={title} width={WINDOW[0]} height={WINDOW[1]} theme={theme}>
          <Column flex={1} align="center" justify="center" padding={PAD}>
            {preview()}
          </Column>
        </Window>
      );
}

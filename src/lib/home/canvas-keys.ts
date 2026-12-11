/**
 * Keyboard for an app running in `canvas`, so focus never gets stuck in it. Tab goes into the app
 * and through its controls (the app's own focus order wraps around, so a control seen twice means
 * they have all been visited and focus moves on in the page); Shift+Tab walks back and leaves from
 * where it came in; Escape always leaves. The app's focus is read from the events the canvas bridge
 * logs (`focus:<id>`, `blur:<id>`). `root` holds the canvas: its capturing listener runs before the
 * bridge's own. Returns the cleanup.
 */
export function canvasKeys(root: HTMLElement, canvas: HTMLCanvasElement): () => void {
  const focusedControl = () => {
    const events = (canvas as HTMLCanvasElement & { tarveStats?: { events: string[] } }).tarveStats?.events ?? [];
    const last = events.findLast((event) => event.startsWith("focus:") || event.startsWith("blur:"));
    return last?.startsWith("focus:") ? last.slice(6) : undefined;
  };
  let path: string[] = [];
  let before: string | undefined;
  const keyBefore = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || document.activeElement !== canvas) return;
    before = focusedControl();
    if (before && !path.length) path = [before];
    if (event.shiftKey && (!before || before === path[0])) event.stopPropagation();
  };
  const keyAfter = (event: KeyboardEvent) => {
    if (document.activeElement !== canvas) return;
    if (event.key === "Escape") {
      canvas.blur();
      return;
    }
    if (event.key !== "Tab") return;
    const after = focusedControl();
    if (event.shiftKey) {
      path = path.slice(0, Math.max(1, path.indexOf(before!)));
      return;
    }
    if (!after) return;
    event.preventDefault();
    if (!path.includes(after)) {
      path.push(after);
      return;
    }
    const order = [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")].filter(
      (element) => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length > 0,
    );
    const next = order[order.indexOf(canvas) + 1];
    if (next) next.focus();
    else canvas.blur();
  };
  const reset = () => (path = []);
  root.addEventListener("keydown", keyBefore, { capture: true });
  root.addEventListener("keydown", keyAfter);
  canvas.addEventListener("blur", reset);
  return () => {
    root.removeEventListener("keydown", keyBefore, { capture: true });
    root.removeEventListener("keydown", keyAfter);
    canvas.removeEventListener("blur", reset);
  };
}

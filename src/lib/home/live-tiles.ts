/**
 * The bento's live examples share one budget: at most `MAX_LIVE` apps exist at once, and mounts
 * and disposals run one at a time, so a fast scroll through the grid never stacks first frames.
 */
const MAX_LIVE = 4;

export interface LiveClaim {
  /** Called once a slot is free for this tile. */
  grant(): void;
}

const waiting: LiveClaim[] = [];
const running = new Set<LiveClaim>();

function pump() {
  while (running.size < MAX_LIVE && waiting.length) {
    const next = waiting.shift()!;
    running.add(next);
    next.grant();
  }
}

/** Queues a tile for a slot; slots go to tiles in the order they came into view. */
export function claim(tile: LiveClaim): void {
  if (running.has(tile) || waiting.includes(tile)) return;
  waiting.push(tile);
  pump();
}

export function release(tile: LiveClaim): void {
  const index = waiting.indexOf(tile);
  if (index >= 0) waiting.splice(index, 1);
  if (running.delete(tile)) pump();
}

let queue = Promise.resolve();

/** Runs `task` after every mount and disposal queued before it. */
export function serial(task: () => Promise<void>): Promise<void> {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
}

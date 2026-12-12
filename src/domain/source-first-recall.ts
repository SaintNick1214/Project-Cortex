/** Canonical source evidence. IDs and positions come from storage, never from the scorer. */
export interface RecallSourceTurn {
  id: string;
  role: "user" | "assistant" | "tool";
  timestamp: number;
  text: string;
  order: number;
  step: number;
}

export interface RecallSourceWindow {
  anchors: string[];
  turns: RecallSourceTurn[];
}

export interface SourceRecallWitness {
  hits: { rank: number; kind: string; id: string; anchor?: string }[];
  expanded: { anchor: string; turns: string[] }[];
  merged: { anchors: string[]; turns: string[] }[];
}

export interface RecallSourceTrace {
  hits: number;
  unresolved: number;
  bounded: boolean;
  witness?: SourceRecallWitness;
}

export const SOURCE_RECALL_NEIGHBORS = 3;
export const SOURCE_RECALL_WINDOW_TURNS = 14;
const SOURCE_RECALL_TITLE = "## Original source turns\n\n";
const encoder = new TextEncoder();
export const sourceRecallBytes = (text: string) => encoder.encode(text).length;

type AnchorWindow = { anchor: string; score: number; turns: RecallSourceTurn[] };
export interface SourceRecallItem {
  type: "memory";
  source: "source-window";
  id: string;
  score: number;
  content: string;
  sourceWindow: RecallSourceWindow;
}

export function renderSourceRecallTurns(turns: readonly RecallSourceTurn[]): string {
  return turns.map(turn => JSON.stringify({ id: turn.id, role: turn.role,
    saidAt: new Date(turn.timestamp).toISOString(), text: turn.text })).join("\n");
}

/** Merge only overlapping windows. A chain of overlaps is split into bounded,
 * ordered groups, with every surviving anchor included exactly once. */
export function mergeSourceRecallWindows(windows: readonly AnchorWindow[]): SourceRecallItem[] {
  const groups = new Set<Set<AnchorWindow>>();
  const byTurn = new Map<string, Set<AnchorWindow>>();
  const ranks = new Map(windows.map((window, index) => [window, index]));
  for (const window of windows) {
    if (!window.turns.some(turn => turn.id === window.anchor)) continue;
    const matches = new Set(window.turns.map(turn => byTurn.get(turn.id)));
    const group = new Set([window]);
    for (const previous of matches) {
      if (!previous) continue;
      groups.delete(previous);
      for (const member of previous) group.add(member);
    }
    groups.add(group);
    for (const member of group) for (const turn of member.turns) byTurn.set(turn.id, group);
  }
  const items: { rank: number; item: SourceRecallItem }[] = [];
  for (const group of groups) {
    const turns = [...new Map([...group].flatMap(window => window.turns.map(turn => [turn.id, turn] as const))).values()]
      .sort((a, b) => a.order - b.order || a.step - b.step);
    const members = [...group].sort((a, b) => ranks.get(a)! - ranks.get(b)!);
    for (let offset = 0; offset < turns.length; offset += SOURCE_RECALL_WINDOW_TURNS) {
      const slice = turns.slice(offset, offset + SOURCE_RECALL_WINDOW_TURNS);
      const hits = members.filter(member => slice.some(turn => turn.id === member.anchor));
      if (hits.length === 0) continue;
      const first = hits[0]!;
      items.push({ rank: ranks.get(first)!, item: { type: "memory", source: "source-window", id: first.anchor,
        score: first.score, content: renderSourceRecallTurns(slice),
        sourceWindow: { anchors: [...new Set(hits.map(hit => hit.anchor))], turns: slice } } });
    }
  }
  return items.sort((a, b) => a.rank - b.rank).map(row => row.item);
}

/** Same conservative UTF-8 accounting as managed memory effort. Keep anchors
 * ahead of nearby context and keep each admitted turn verbatim. */
export function packSourceRecall<T extends { id: string; sourceWindow?: RecallSourceWindow; content: string }>(
  candidates: readonly T[], budget: number,
): { items: T[]; context: string } {
  let remaining = budget - sourceRecallBytes(SOURCE_RECALL_TITLE);
  const selected = new Set<string>();
  const sizes = new Map<string, number>();
  const take = (turn: RecallSourceTurn, separator: number) => {
    if (selected.has(turn.id)) return;
    const size = sizes.get(turn.id) ?? sourceRecallBytes(renderSourceRecallTurns([turn]));
    sizes.set(turn.id, size);
    const cost = size + separator;
    if (cost <= remaining) { remaining -= cost; selected.add(turn.id); }
  };
  for (const item of candidates) {
    const window = item.sourceWindow;
    if (!window) continue;
    for (const id of window.anchors) {
      const turn = window.turns.find(candidate => candidate.id === id);
      if (turn) take(turn, 2);
    }
  }
  const items = candidates.flatMap(item => {
    const window = item.sourceWindow;
    if (!window) return [];
    const anchors = window.anchors.filter(id => selected.has(id));
    if (!anchors.length) return [];
    const positions = window.turns.flatMap((turn, index) => anchors.includes(turn.id) ? [index] : []);
    const neighbors = window.turns.map((turn, index) => ({ turn, distance: Math.min(...positions.map(position => Math.abs(index - position))) }));
    for (const { turn } of neighbors.sort((a, b) => a.distance - b.distance)) take(turn, 1);
    const turns = window.turns.filter(turn => selected.has(turn.id));
    return [{ ...item, id: anchors[0]!, content: renderSourceRecallTurns(turns), sourceWindow: { anchors, turns } }];
  });
  return { items, context: items.length ? SOURCE_RECALL_TITLE + items.map(item => item.content).join("\n\n") : "" };
}

export const MAX_VENUE_DISPLAYS = 10;
export const DEFAULT_DISPLAY_LAYOUT = 'ringmaster';

export const DISPLAY_LAYOUTS = {
  ringmaster: 'Ringmaster view',
  ladders: 'All ladders',
  arena: 'Single arena',
  bracket: 'Bracket',
  battle: 'In battle',
  stream: 'Streaming view',
};

export const CLASS_DISPLAY_LAYOUTS = ['arena', 'bracket', 'battle', 'stream'];

export function normalizeDisplayLayout(layout) {
  return layout === 'arenas' ? DEFAULT_DISPLAY_LAYOUT : layout;
}

// What the streaming view shows for a class: its battle, its last call, its next battle, or a wait for one.
// Null leaves the stream clear (inactive arena, no bracket yet, or every battle decided).
export function streamBattle(division) {
  if (!division?.active) return null;
  const find = id => division.matches.find(match => match.id === id);
  const current = find(division.current);
  if (current) return { phase: 'battle', match: current };
  const called = division.matches.find(match => match.call);
  if (called) return { phase: 'call', match: called };
  const next = find(division.next);
  if (next) return { phase: 'next', match: next };
  return division.matches.some(match => !match.settled && match.state !== 'inactive') ? { phase: 'waiting' } : null;
}

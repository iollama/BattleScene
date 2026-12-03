import assert from 'node:assert/strict';
import test from 'node:test';
import { arenaState } from '../server/bracket.js';
import { newMeetup, publicMeetup, updateMeetup } from '../server/meetup.js';
import { streamBattle } from '../shared/displays.js';

const manager = { email: 'manager@example.com', name: 'Manager', role: 'manager' };
const registry = { managers: [manager.email] };

function arena() {
  let meetup = newMeetup({ name: 'Stream night', date: '2026-12-03', timezone: 'UTC' }, manager);
  const dispatch = (data, now = 1000) => { meetup = updateMeetup(meetup, { division: meetup.divisions[0]?.id, ...data }, manager, registry, now); };
  dispatch({ type: 'addDivision', name: 'Antweight', arena: 'Arena 1', format: 'single' });
  const shown = () => {
    const result = streamBattle(publicMeetup(meetup).divisions[0]);
    return result && { phase: result.phase, match: result.match?.id };
  };
  return { dispatch, shown, division: () => meetup.divisions[0], next: () => arenaState(meetup.divisions[0]).next };
}

test('the streaming view follows its arena: next battle, last call, battle, then nothing', () => {
  const { dispatch, shown, division, next } = arena();
  assert.equal(shown(), null, 'no bracket yet');
  dispatch({ type: 'addRobots', robots: ['One', 'Two', 'Three', 'Four'].map(name => ({ team: 'Team ' + name, name, checkedIn: true })) });
  dispatch({ type: 'generate', format: 'single' });

  const first = next().id;
  assert.deepEqual(shown(), { phase: 'next', match: first });
  dispatch({ type: 'lastCall', match: first });
  assert.deepEqual(shown(), { phase: 'call', match: first });
  dispatch({ type: 'start', match: first });
  assert.deepEqual(shown(), { phase: 'battle', match: first });

  dispatch({ type: 'arenaStatus', active: false });
  assert.equal(shown(), null, 'an inactive arena leaves the stream clear');
  dispatch({ type: 'arenaStatus', active: true });

  while (next() || arenaState(division()).current) {
    const match = arenaState(division()).current ?? next();
    dispatch({ type: 'result', match: match.id, winner: match.entrants[0], method: 'forfeit' });
  }
  assert.equal(shown(), null, 'a finished class leaves the stream clear');
});

test('the streaming view waits when the battles left have no matchup yet', () => {
  const match = { id: 'W2-1', state: 'pending', settled: false, entrants: [null, null] };
  assert.deepEqual(streamBattle({ active: true, matches: [match] }), { phase: 'waiting' });
  assert.equal(streamBattle(undefined), null);
});

test('a streaming display is tied to a weight class', () => {
  const { dispatch, division } = arena();
  assert.throws(() => dispatch({ type: 'saveDisplay', name: 'OBS', layout: 'stream', division: 'nope' }), /class/i);
  dispatch({ type: 'saveDisplay', name: 'OBS', layout: 'stream', division: division().id });
});

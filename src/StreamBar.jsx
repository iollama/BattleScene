import React, { useLayoutEffect } from 'react';
import { streamBattle } from '../shared/displays.js';
import { useT } from './i18n.jsx';
import { RobotPhoto } from './RobotPhoto.jsx';
import { Countdown, findRobot } from './ui.jsx';

// Lets the video under a streaming overlay show through the page (a browser source in OBS is transparent by default).
export function useSeeThrough(active) {
  useLayoutEffect(() => {
    if (!active) return;
    document.documentElement.classList.add('see-through');
    return () => document.documentElement.classList.remove('see-through');
  }, [active]);
}

function Side({ robot }) {
  const t = useT();
  const name = robot?.name ?? t('tbd');
  return <div className="stream-side">
    <RobotPhoto robot={robot} />
    <div className="stream-text">
      {/* dir="auto" rather than <bdi>, so a name that is cut off loses its own end. */}
      <strong dir="auto" style={{ '--letters': Math.max(1, Array.from(name).length) }}>{name}</strong>
      {robot && <span dir="auto">{robot.team}</span>}
    </div>
  </div>;
}

// The streaming view: a thin bar for the top of a video stream, with nothing around it.
export default function StreamBar({ division, missing, stale, preview }) {
  const t = useT();
  const shown = missing ? null : streamBattle(division);
  if (!shown && !missing) return preview ? <p className="stream-clear" dir="ltr">Nothing to show on the stream right now.</p> : null;
  const { phase, match } = shown ?? {};
  // A last call is a countdown from the moment it started, so it uses the battle clock.
  const timer = phase === 'battle' ? match.timer
    : phase === 'call' && { startedAt: match.call.startedAt, remaining: match.call.duration, duration: match.call.duration };
  return <div className={'stream-bar' + (phase === 'call' ? ' stream-call' : '')}>
    {!match ? <strong className="stream-message">{t(missing ? 'displayUnavailable' : 'waitingForMatchup')}</strong> : <>
      <Side robot={findRobot(division, match.entrants[0])} />
      <div className="stream-center">
        {phase === 'call' && <span className="stream-label">{t('lastCall')}</span>}
        {phase === 'next' && <span className="stream-label">{t('nextBattle')}</span>}
        {timer ? <Countdown timer={timer} line /> : <span className="stream-versus">{t('vs')}</span>}
      </div>
      <Side robot={findRobot(division, match.entrants[1])} />
    </>}
    {stale && <i className="stream-stale" role="status" aria-label={t('connectionLost')} />}
  </div>;
}

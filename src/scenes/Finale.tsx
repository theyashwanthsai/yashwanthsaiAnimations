import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {Ball, blinkAt, Glow, Mascot, Mood} from '../components/Art';
import {BUST_ATOMS, Bust, DIVE_ATOM, Starfield} from '../components/Cosmos';
import {Pill} from '../components/Labels';
import {SpeechBubble} from '../components/Speech';
import {useSceneFrame} from '../components/Scene';
import {bob, ci, EASE_IO, EASE_OUT, lerp, springZ} from '../lib/anim';
import {lineClear} from '../lib/zones';
import {C, SERIF_ITALIC} from '../theme';
import {CueName, cueF, FPS, LINES, mouthAt, scene, TL} from '../timeline';

// PAYOFF + END — "And our proton? 13.8 billion years later, it's in a drop of water, inside you."
//                 The proton, from the callout: "Hello, you!" Then: "So part of you is almost as old as time."
// One continuous camera: our atom -> a water molecule -> a drop -> pull back out of the same atom
// the hook dived into. Placed with SceneSlot id="payoff" last, so payoff -> end has no cut.

const S0 = scene('payoff').start;
const cue = (n: CueName) => TL.cues[n];
const P = {x: DIVE_ATOM.x, y: DIVE_ATOM.y};
const ZOOM = 14;
const M = {x: 540, y: 900}; // the drop's anchor in close-up space; it lands on P
const HERO0 = {x: 540, y: 860};
const O_POS = {x: 540, y: 935};
const H_L = {x: 378, y: 810}; // H-O-H 104.5 degrees
const H_R = {x: 702, y: 810};
const BUBBLE = {x: Math.min(860, P.x + 310), y: P.y - 10, r: 106};
const DASHES = 18; // editorial dashed circle
// the proton's last line, from inside you: its bubble sits above-left of the callout and points at it
const HELLO = LINES.find((l) => l.speaker === 'proton' && l.scene === 'payoff');
const SAY = {x: Math.max(250, BUBBLE.x - 130), y: BUBBLE.y - BUBBLE.r - 78};
const DROP = 'M 540 420 C 610 560 880 720 880 950 A 340 340 0 0 1 200 950 C 200 720 470 560 540 420 Z';

const STREAKS = new Array(70).fill(0).map((_, i) => ({
  a: random(`sa${i}`) * Math.PI * 2,
  r0: random(`sr${i}`),
  w: 2 + random(`sw${i}`) * 2.5,
  col: i % 6 === 0 ? C.yellow : C.cream,
}));
const SMALL = [
  {x: 330, y: 1150, a: -0.3},
  {x: 760, y: 1170, a: 0.4},
  {x: 545, y: 1215, a: 0.1},
  {x: 545, y: 610, a: -0.2},
  {x: 262, y: 985, a: 0.6},
  {x: 818, y: 985, a: -0.5},
];

const speed = (t: number) =>
  ci(t, [cue('payoff.today') - 0.15, cue('payoff.today') + 0.4, cue('payoff.water') - 0.75, cue('payoff.water') - 0.2], [0, 1, 1, 0], EASE_IO);
/** distance travelled, integrated frame by frame (deterministic) */
const travel = (f: number) => {
  let s = 0;
  for (let i = 0; i <= f; i++) s += speed(S0 + i / FPS);
  return s / FPS;
};

const Molecule: React.FC<{x: number; y: number; a: number; f: number; i: number}> = ({x, y, a, f, i}) => {
  const dx = bob(f, FPS, 6, 0.2, i);
  const dy = bob(f, FPS, 5, 0.16, i + 1);
  return (
    <g transform={`translate(${x + dx} ${y + dy}) rotate(${(a * 180) / Math.PI + f * 0.3})`} opacity={0.4}>
      <Ball x={-13} y={-11} r={10} color="coral" />
      <Ball x={13} y={-11} r={10} color="coral" />
      <Ball x={0} y={2} r={16} color="blue" />
    </g>
  );
};

export const Finale: React.FC = () => {
  const f = useSceneFrame();
  const t = S0 + f / FPS;
  const tq = cue('payoff.question');
  const tw = cue('payoff.water');
  const ty = cue('payoff.you');
  const tg = cue('end.glow');
  const tT = cue('end.title');

  // ---- our hero flies in (with the whoosh), then rides through 13.8 billion years
  const tIn = tq - 0.32;
  const fly = springZ(t - tIn, 0.75, 9);
  const arc = 150 * Math.sin(Math.PI * Math.min(1, Math.max(0, fly)));
  const hx0 = lerp(140, HERO0.x, fly);
  const hy0 = lerp(1320, HERO0.y, fly) - arc + bob(f, FPS, 6, 0.3);

  // ---- a water molecule forms: first contact lands on the "bloop"
  const join = springZ(t - (tw - 0.22), 0.8, 13);
  const joinR = springZ(t - (tw - 0.12), 0.8, 13);
  const heroX = lerp(hx0, H_L.x, join);
  const heroY = lerp(hy0, H_L.y, join);
  const heroR = lerp(120, 85, Math.min(1, join));
  const oX = lerp(1300, O_POS.x, join);
  const oY = lerp(1240, O_POS.y, join);
  const hrX = lerp(1250, H_R.x, joinR);
  const hrY = lerp(380, H_R.y, joinR);
  const drop = springZ(t - (tw + 0.3), 0.8, 10);
  const dropOp = ci(t, [tw + 0.3, tw + 0.5], [0, 1]);

  // ---- pull back: one camera for the close-up and the person (log zoom, eased)
  const p = ci(t, [ty - 0.08, ty + 0.78], [0, 1], EASE_IO);
  const k = Math.pow(ZOOM, -p);
  const A = {x: lerp(M.x, P.x, p), y: lerp(M.y, P.y, p)};
  const push = 1 + 0.035 * ci(t, [ty + 0.78, scene('end').end], [0, 1]);
  const pushT = `translate(${P.x} ${P.y}) scale(${push}) translate(${-P.x} ${-P.y})`;
  const closeT = `${pushT} translate(${A.x} ${A.y}) scale(${k}) translate(${-M.x} ${-M.y})`;
  const worldT = `${pushT} translate(${A.x} ${A.y}) scale(${k * ZOOM}) translate(${-P.x} ${-P.y})`;
  const worldOp = ci(p, [0.02, 0.3], [0, 1]);

  // ---- mood
  let mood: Mood = 'happy';
  if (t >= tq + 0.2 && t < tq + 1.0) mood = 'joy';
  if (t >= cue('payoff.today') && t < tw - 0.3) mood = 'awe';
  if (t >= ty - 0.35) mood = 'joy';
  const look = t < tq ? {x: 0.8, y: -0.6} : t < tw - 0.3 ? {x: Math.sin(t * 1.3) * 0.8, y: -0.3} : t < ty - 0.35 ? {x: 0.7, y: 0.5} : {x: 0, y: 0};
  const blink = mood === 'joy' ? 0 : blinkAt(f, FPS, 5);
  const orbitShow = ci(t, [tw - 0.25, tw + 0.05], [1, 0]);
  const phase = (t - S0) * ((2 * Math.PI) / 1.3);

  // ---- streaks: the journey through time
  const tr = travel(f);
  const sp = speed(t);

  // ---- ending
  const circleAt = cue('end.circle');
  const circleDraw = ci(t, [circleAt, circleAt + 0.45], [0, 1], EASE_OUT);
  const bubble = springZ(t - cue('end.bubble'), 0.8, 12);
  const wink = t >= cue('end.wink') && t < cue('end.wink') + 0.55;
  const title1 = ci(t, [tT, tT + 0.45], [0, 1], EASE_OUT);
  const title2 = ci(t, [tT + 0.18, tT + 0.63], [0, 1], EASE_OUT);

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {/* space around our atom (fades as we pull back to the person) */}
        <g opacity={1 - ci(p, [0, 0.4], [0, 1])}>
          <Starfield frame={f} count={55} seed="payoff" opacity={0.6} yMax={1400} />
          {sp > 0.01
            ? STREAKS.map((s, i) => {
                const d = 150 + ((s.r0 * 1000 + tr * 1500) % 1000);
                const L = 12 + 160 * sp;
                const x1 = HERO0.x + Math.cos(s.a) * d;
                const y1 = HERO0.y + Math.sin(s.a) * d;
                const x2 = HERO0.x + Math.cos(s.a) * Math.max(150, d - L);
                const y2 = HERO0.y + Math.sin(s.a) * Math.max(150, d - L);
                const op = sp * ci(d, [150, 280], [0, 1]) * ci(y1, [1330, 1410], [1, 0]) * lineClear(x1, y1, x2, y2);
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={s.col} strokeWidth={s.w} strokeLinecap="round" opacity={op * 0.8} />;
              })
            : null}
        </g>

        {/* the person from the hook, same atoms */}
        {worldOp > 0 ? (
          <g transform={worldT} opacity={worldOp}>
            <g opacity={ci(p, [0.5, 0.9], [0, 1])}>
              <Starfield frame={f} count={60} seed="hook" opacity={0.7} yMax={1400} />
            </g>
            <Bust id="finale" />
            {BUST_ATOMS.map((a, i) => {
              const d = Math.hypot(a.x - P.x, a.y - P.y);
              const lit = a.h ? ci(t, [tg + d / 900, tg + d / 900 + 0.27], [0, 1], EASE_OUT) : 0;
              const tw2 = 0.75 + 0.25 * Math.sin(f * 0.09 + a.ph);
              return (
                <g key={i}>
                  {lit > 0 ? <Glow x={a.x} y={a.y} r={30 * lit} color="teal" opacity={0.7 * tw2} /> : null}
                  <circle cx={a.x} cy={a.y} r={6 + 3 * lit} fill={lit > 0.5 ? C.teal : C.lilac} opacity={(0.45 + 0.55 * lit) * tw2} />
                </g>
              );
            })}
          </g>
        ) : null}

        {/* close-up: our atom, the water molecule and the drop */}
        <g transform={closeT}>
          {dropOp > 0 ? (
            <g transform={`translate(${M.x} ${M.y}) scale(${0.75 + 0.25 * drop}) translate(${-M.x} ${-M.y})`} opacity={dropOp}>
              <path d={DROP} fill={C.blue} fillOpacity={lerp(0.16, 0.75, p)} stroke="#9DB6FF" strokeWidth={5} vectorEffect="non-scaling-stroke" />
              <path d="M 300 880 C 300 780 360 690 420 620" fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" opacity={0.35} />
              {SMALL.map((s, i) => (
                <Molecule key={i} x={s.x} y={s.y} a={s.a} f={f} i={i} />
              ))}
            </g>
          ) : null}
          {t >= tw - 0.3 ? (
            <>
              <Ball x={hrX} y={hrY} r={85} color="coral" />
              <Ball x={oX} y={oY} r={135} color="blue" />
            </>
          ) : null}
          {fly > 0 ? (
            <Mascot
              id="hero-f"
              x={heroX}
              y={heroY}
              r={heroR * Math.min(1, 0.5 + fly * 0.5)}
              mood={mood}
              look={look}
              blink={blink}
              quarks={0.28}
              glow={0}
              electron={orbitShow > 0 ? {phase, show: orbitShow, tilt: -18} : undefined}
            />
          ) : null}
        </g>

        {/* editorial circle on the drop, then a callout of our hero, who winks */}
        {t >= circleAt ? (
          <g transform={pushT} stroke={C.red} strokeWidth={5} strokeLinecap="round" fill="none">
            {new Array(DASHES).fill(0).map((_, i) => {
              if (i / DASHES >= circleDraw) return null;
              const a0 = -Math.PI / 2 + (t - circleAt) * 0.35 + (i / DASHES) * Math.PI * 2;
              const a1 = a0 + ((Math.PI * 2) / DASHES) * 0.56;
              return (
                <path
                  key={i}
                  d={`M ${P.x + 64 * Math.cos(a0)} ${P.y + 64 * Math.sin(a0)} A 64 64 0 0 1 ${P.x + 64 * Math.cos(a1)} ${P.y + 64 * Math.sin(a1)}`}
                />
              );
            })}
          </g>
        ) : null}
        {bubble > 0 ? (
          <g>
            <line
              x1={P.x + 64 * push}
              y1={P.y}
              x2={P.x + 64 * push + (BUBBLE.x - BUBBLE.r - P.x - 64 * push) * Math.min(1, bubble)}
              y2={P.y + (BUBBLE.y - P.y) * Math.min(1, bubble)}
              stroke={C.cream}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <g transform={`translate(${BUBBLE.x} ${BUBBLE.y}) scale(${bubble}) translate(${-BUBBLE.x} ${-BUBBLE.y})`}>
              <clipPath id="bubble-clip">
                <circle cx={BUBBLE.x} cy={BUBBLE.y} r={BUBBLE.r} />
              </clipPath>
              <circle cx={BUBBLE.x} cy={BUBBLE.y} r={BUBBLE.r} fill={C.night} opacity={0.94} />
              <g clipPath="url(#bubble-clip)">
                <Mascot
                  id="hero-b"
                  x={BUBBLE.x}
                  y={BUBBLE.y + bob(f, FPS, 3, 0.3)}
                  r={46}
                  mood={wink ? 'wink' : 'happy'}
                  blink={wink ? 0 : blinkAt(f, FPS, 23)}
                  quarks={0.28}
                  talk={HELLO && t >= HELLO.start && t < HELLO.end ? mouthAt(HELLO, t) : undefined}
                />
              </g>
              <circle cx={BUBBLE.x} cy={BUBBLE.y} r={BUBBLE.r} fill="none" stroke={C.cream} strokeWidth={4} />
            </g>
          </g>
        ) : null}
        {HELLO ? <SpeechBubble line={HELLO} t={t} x={SAY.x} y={SAY.y} to={{x: BUBBLE.x - 0.5 * BUBBLE.r, y: BUBBLE.y - 0.88 * BUBBLE.r}} /> : null}
      </svg>

      {t < ty ? <Pill at={cueF('payoff.water', 'payoff') + 14} x={540} y={1335} text="Water · H₂O" color={C.blue} target={{x: O_POS.x, y: O_POS.y + 140}} out={cueF('payoff.you', 'payoff') - 8} /> : null}

      {/* closing title (serif italic, the film's one serif line) */}
      {t >= tT ? (
        <div style={{position: 'absolute', top: 352, left: 90, right: 90, textAlign: 'center', fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 104, lineHeight: 1.04, color: C.cream}}>
          <div style={{opacity: title1, translate: `0px ${(1 - title1) * 28}px`}}>The oldest</div>
          <div style={{opacity: title2, translate: `0px ${(1 - title2) * 28}px`}}>part of you</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

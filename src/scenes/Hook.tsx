import React from 'react';
import {AbsoluteFill, Easing} from 'remotion';
import {Glow} from '../components/Art';
import {BUST_ATOMS, Bust, DIVE_ATOM, nearestH, Starfield} from '../components/Cosmos';
import {Chip, HighlightText, Pill} from '../components/Labels';
import {useSceneFrame} from '../components/Scene';
import {ci, EASE_EXIT, EASE_OUT, springAt} from '../lib/anim';
import {C, SERIF, SERIF_ITALIC} from '../theme';
import {cueF, FPS, sceneLen} from '../timeline';

// HOOK — "Most of the atoms in your body are 13.8 billion years old. Let me explain."
// One focal point: the person. Hydrogen atoms light up teal (62% of atoms by count), then the number lands.
const TARGET = nearestH(600, 1080);
const DIVE = DIVE_ATOM;

export const Hook: React.FC = () => {
  const f = useSceneFrame();
  const len = sceneLen('hook');
  const atoms = cueF('hook.atoms', 'hook');
  const label = cueF('hook.label', 'hook');
  const num = cueF('hook.number', 'hook');
  const yrs = cueF('hook.yearsOld', 'hook');
  const dive = cueF('hook.dive', 'hook');

  // camera: slow push, then dive into one hydrogen atom
  const push = ci(f, [0, dive], [1, 1.04]);
  const diveScale = ci(f, [dive, len + 8], [1, 14], Easing.bezier(0.55, 0, 0.9, 0.4));
  const numberOut = ci(f, [dive - 2, dive + 8], [1, 0], EASE_EXIT);
  const count = ci(f, [num, num + 22], [0, 13.8], EASE_OUT);
  const numIn = springAt(f, num, FPS, 0.8, 18);
  // during the dive everything but the target atom falls away, so the cut lands inside one atom
  const others = ci(f, [dive, dive + 12], [1, 0]);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{scale: String(push * diveScale), transformOrigin: `${DIVE.x}px ${DIVE.y}px`}}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <Starfield frame={f} count={60} seed="hook" opacity={0.7 * others} yMax={1400} />
          <Bust id="hook" opacity={ci(f, [dive + 2, dive + 14], [1, 0])} />
          {BUST_ATOMS.map((a, i) => {
            const lit = a.h ? ci(f, [atoms + a.d / 22, atoms + a.d / 22 + 8], [0, 1], EASE_OUT) : 0;
            const tw = 0.75 + 0.25 * Math.sin(f * 0.09 + a.ph);
            const r = 6 + 3 * lit;
            return (
              <g key={i} opacity={a === DIVE ? 1 : others}>
                {lit > 0 ? <Glow x={a.x} y={a.y} r={30 * lit} color="teal" opacity={0.7 * tw} /> : null}
                <circle cx={a.x} cy={a.y} r={r} fill={lit > 0.5 ? C.teal : C.lilac} opacity={(0.45 + 0.55 * lit) * tw} />
              </g>
            );
          })}
          <Glow x={DIVE.x} y={DIVE.y} r={ci(f, [dive, len], [30, 90])} color="teal" opacity={ci(f, [dive, dive + 10], [0, 1])} />
        </svg>
        <Pill at={label} x={800} y={1230} text="Hydrogen" color={C.teal} target={{x: TARGET.x, y: TARGET.y}} out={dive - 6} />
      </AbsoluteFill>

      {/* Editorial number lockup (editorial-explainer skill): count-up + highlight + source chip */}
      {f >= num ? (
        <AbsoluteFill style={{opacity: numberOut}}>
          <Chip at={num + 4} x={540} y={262} text="Planck 2018 · age of the universe" bg={C.cream} fg={C.ink} size={22} />
          <div
            style={{
              position: 'absolute',
              top: 300,
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 26,
              translate: `0px ${(1 - numIn) * 40}px`,
              opacity: Math.min(1, numIn * 1.4),
            }}
          >
            <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 196, color: C.cream, lineHeight: 1, fontVariantNumeric: 'lining-nums tabular-nums'}}>
              {count.toFixed(1)}
            </div>
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6}}>
              <div style={{fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 80, color: C.cream, lineHeight: 1}}>
                billion
              </div>
              {f >= yrs ? (
                <HighlightText at={yrs} size={54} weight={900}>
                  YEARS OLD
                </HighlightText>
              ) : (
                <div style={{height: 64}} />
              )}
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Chip, Pill} from '../components/Labels';
import {PAD, useSceneFrame} from '../components/Scene';
import {HR, HX, HY} from '../layers/Hero';
import {electronPos, photonPos} from '../layers/Plasma';
import {C} from '../theme';
import {cueF, scene} from '../timeline';

// FOG — "Then came 380,000 years of fog. Light couldn't travel. It kept bouncing off loose electrons."
export const Fog: React.FC = () => {
  const f = useSceneFrame();
  const abs = useCurrentFrame() - PAD + scene('fog').startFrame;
  const lightAt = cueF('fog.light', 'fog');
  const elAt = cueF('fog.electrons', 'fog');
  const ph = photonPos(2, abs);
  const el = electronPos(18, abs); // the electron nearest its label, so the pointer stays short
  return (
    <AbsoluteFill>
      <Chip at={cueF('fog.count', 'fog') + 6} x={540} y={420} text="The universe is opaque" bg={C.ink} fg={C.cream} size={24} />
      {f >= lightAt ? <Pill at={lightAt} x={300} y={1250} text="Light" color={C.yellow} target={{x: ph.x, y: ph.y}} out={elAt - 4} /> : null}
      {f >= elAt ? <Pill at={elAt} x={760} y={1250} text="Electron" color={C.teal} target={{x: el.x, y: el.y}} /> : null}
    </AbsoluteFill>
  );
};

// ATOM — "Until things cooled enough for our proton to catch one, and become an atom."
export const Atom: React.FC = () => {
  const label = cueF('atom.label', 'atom');
  return (
    <AbsoluteFill>
      <Chip at={cueF('atom.cool', 'atom') + 4} x={540} y={420} text="Cooled to ≈ 3,000 K" bg={C.cream} fg={C.ink} size={26} />
      <Pill at={label} x={HX} y={HY + HR + 230} text="Hydrogen atom" color={C.teal} target={{x: HX, y: HY + HR + 20}} />
    </AbsoluteFill>
  );
};

// LIGHT — "The fog cleared, and light finally broke free."
export const FirstLight: React.FC = () => (
  <AbsoluteFill>
    <Chip at={cueF('light.clear', 'light') + 8} x={540} y={420} text="The universe turns transparent" bg={C.cream} fg={C.ink} size={24} />
  </AbsoluteFill>
);

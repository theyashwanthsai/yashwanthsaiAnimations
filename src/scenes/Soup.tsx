import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Pill} from '../components/Labels';
import {PAD, useSceneFrame} from '../components/Scene';
import {HR, HX, HY} from '../layers/Hero';
import {quarkPos} from '../layers/QuarkField';
import {C} from '../theme';
import {cueF, scene} from '../timeline';

// QUARKS — "A millionth of a second later, the universe was a boiling soup of quarks."
export const Quarks: React.FC = () => {
  const f = useSceneFrame();
  const abs = useCurrentFrame() - PAD + scene('quarks').startFrame; // composition frame
  const label = cueF('quarks.label', 'quarks');
  const q = quarkPos(16, abs);
  return (
    <AbsoluteFill>
      {f >= label ? <Pill at={label} x={300} y={1250} text="Quarks" target={{x: q.x, y: q.y}} /> : null}
    </AbsoluteFill>
  );
};

// PROTON — "They snapped together in threes, and our hero was born: a proton."
export const ProtonBirth: React.FC = () => {
  const label = cueF('proton.label', 'proton');
  return (
    <AbsoluteFill>
      <Pill at={label} x={HX} y={HY + HR + 190} text="Proton" color={C.yellow} target={{x: HX, y: HY + HR + 18}} />
    </AbsoluteFill>
  );
};

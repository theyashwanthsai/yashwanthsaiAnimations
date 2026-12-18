import {Audio} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {ArtDefs} from './components/Art';
import {Background} from './components/Background';
import {Captions} from './components/Captions';
import {Grain} from './components/Grain';
import {SceneSlot} from './components/Scene';
import {TimeStamp} from './components/TimeStamp';
import {Hero} from './layers/Hero';
import {Plasma} from './layers/Plasma';
import {QuarkField} from './layers/QuarkField';
import {CMB3D} from './scenes/CMB3D';
import {Finale} from './scenes/Finale';
import {FirstStars} from './scenes/FirstStars';
import {Hook} from './scenes/Hook';
import {Inflation} from './scenes/Inflation';
import {Atom, FirstLight, Fog} from './scenes/Plasma';
import {Reactor} from './scenes/Reactor';
import {Rewind} from './scenes/Rewind';
import {ProtonBirth, Quarks} from './scenes/Soup';

// "The oldest part of you" — an early-universe explainer, built with the four repo skills:
// explainer-studio (pipeline), flat-cosmos-explainer (look), editorial-explainer (numbers),
// story-short-3d (story, captions, 3D cutaway).
//
// Z-order: sky -> continuous matter layers -> per-scene art and labels -> our hero -> time stamp -> captions -> grain.
export const EarlyUniverse: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: '#0B0A24'}}>
      {/* shared gradients first in the DOM so every scene's url(#...) resolves to visible defs */}
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <ArtDefs />
      </svg>
      <Background />
      <QuarkField />
      <Plasma />
      <SceneSlot id="hook" first>
        <Hook />
      </SceneSlot>
      <SceneSlot id="rewind">
        <Rewind />
      </SceneSlot>
      <SceneSlot id="inflation">
        <Inflation />
      </SceneSlot>
      <SceneSlot id="quarks">
        <Quarks />
      </SceneSlot>
      <SceneSlot id="proton">
        <ProtonBirth />
      </SceneSlot>
      <SceneSlot id="reactor">
        <Reactor />
      </SceneSlot>
      <SceneSlot id="fog">
        <Fog />
      </SceneSlot>
      <SceneSlot id="atom">
        <Atom />
      </SceneSlot>
      <SceneSlot id="light">
        <FirstLight />
      </SceneSlot>
      <SceneSlot id="cmb">
        <CMB3D />
      </SceneSlot>
      <SceneSlot id="stars">
        <FirstStars />
      </SceneSlot>
      {/* payoff runs straight into the ending: one continuous camera, no cut */}
      <SceneSlot id="payoff" last>
        <Finale />
      </SceneSlot>
      <Hero />
      <TimeStamp />
      <Captions />
      <Grain />
      {/* one mastered track (voice + score + SFX, -14 LUFS), built by explainer-studio's synth_audio.py and docs/early-universe/score.py from the same timeline */}
      <Audio name="Mix" src={staticFile('audio/mix.wav')} />
    </AbsoluteFill>
  );
};

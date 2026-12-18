import React from 'react';
import {Composition, Folder} from 'remotion';
import {EarlyUniverse} from './EarlyUniverse';
import {FLAT_FRAMES, SampleFlatCosmos} from './samples/FlatCosmos';
import {EDITORIAL_FRAMES, SampleEditorial} from './samples/Editorial';
import {Sample3D, STORY3D_FRAMES} from './samples/Story3D';
import {MAP_FRAMES, SampleMap} from './samples/MapExplainer';
import {SampleWhiteboard, WHITEBOARD_FRAMES} from './samples/Whiteboard';
import {KINETIC_FRAMES, SampleKinetic} from './samples/KineticType';
import {MATH_FRAMES, SampleMath} from './samples/MathExplainer';
import {SampleStickFigure, STICK_FRAMES} from './samples/StickFigure';
import {TOTAL_FRAMES} from './timeline';

// Duration comes from the voiceover (src/data/timeline.json); 1080x1920 vertical, 30 fps.
// The style samples tell one shorter story three ways, from one voice (docs/style-samples/).
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EarlyUniverse"
        component={EarlyUniverse}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Folder name="StyleSamples">
        <Composition id="SampleFlatCosmos" component={SampleFlatCosmos} durationInFrames={FLAT_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SampleEditorial" component={SampleEditorial} durationInFrames={EDITORIAL_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="Sample3D" component={Sample3D} durationInFrames={STORY3D_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SampleMap" component={SampleMap} durationInFrames={MAP_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SampleWhiteboard" component={SampleWhiteboard} durationInFrames={WHITEBOARD_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SampleKinetic" component={SampleKinetic} durationInFrames={KINETIC_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SampleMath" component={SampleMath} durationInFrames={MATH_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="SampleStickFigure" component={SampleStickFigure} durationInFrames={STICK_FRAMES} fps={30} width={1080} height={1920} />
      </Folder>
    </>
  );
};

import React from 'react';
import {Composition} from 'remotion';
import {EarlyUniverse} from './EarlyUniverse';
import {TOTAL_FRAMES} from './timeline';

// Duration comes from the voiceover (src/data/timeline.json); 1080x1920 vertical, 30 fps.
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
    </>
  );
};

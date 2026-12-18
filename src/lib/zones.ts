import {ci} from './anim';

// Layout zones on the 1080x1920 frame (explainer-studio skill, section 5). Moving graphics fade out of
// both, so nothing ever crosses the time stamp or the captions.
export const STAMP_BOX = {cx: 540, cy: 270, hw: 310, hh: 66}; // "Time since the Big Bang" + its number
export const CAPTION_BAND = {top: 1430, bottom: 1600};

/** 0 inside the time-stamp box, 1 from `feather` px outside it. */
export const stampClear = (x: number, y: number, feather = 60) => {
  const dx = Math.max(0, Math.abs(x - STAMP_BOX.cx) - STAMP_BOX.hw);
  const dy = Math.max(0, Math.abs(y - STAMP_BOX.cy) - STAMP_BOX.hh);
  return ci(Math.hypot(dx, dy), [0, feather], [0, 1]);
};

/** 0 inside the caption band, 1 from `feather` px above or below it. */
export const captionClear = (y: number, feather = 50) =>
  y < CAPTION_BAND.top
    ? ci(y, [CAPTION_BAND.top - feather, CAPTION_BAND.top], [1, 0])
    : ci(y, [CAPTION_BAND.bottom, CAPTION_BAND.bottom + feather], [0, 1]);

/** Both zones, for a point. */
export const zoneClear = (x: number, y: number, feather = 60) => stampClear(x, y, feather) * captionClear(y);

/** Both zones, for a line: sampled every 12 px so a line can't slip through a zone between its ends. */
export const lineClear = (x1: number, y1: number, x2: number, y2: number) => {
  const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 12));
  let m = 1;
  for (let i = 0; i <= n; i++) m = Math.min(m, zoneClear(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n));
  return m;
};

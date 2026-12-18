import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadPlayfair} from '@remotion/google-fonts/PlayfairDisplay';

// Studio rules: one palette, two type families, motion as numbers (see docs/early-universe/BRIEF.md)
export const C = {
  night: '#0B0A24',
  indigo: '#16124A',
  violet: '#2A1F6E',
  lilac: '#8E7CF0',
  cream: '#FFF4E0',
  yellow: '#FFD166',
  orange: '#FF9F45',
  coral: '#FF5D73',
  magenta: '#C0398E',
  teal: '#4FD1C5',
  blue: '#6C8CFF',
  slate: '#7B86B8',
  ink: '#141225',
  red: '#E4322B',
} as const;

export const SANS = loadInter('normal', {weights: ['600', '800', '900'], subsets: ['latin']}).fontFamily;
export const SERIF = loadPlayfair('normal', {weights: ['700', '900'], subsets: ['latin']}).fontFamily;
export const SERIF_ITALIC = loadPlayfair('italic', {weights: ['700'], subsets: ['latin']}).fontFamily;

// Layout (1080x1920): focal zone y 260-1380, caption band y 1440-1580, safe sides 90 px
export const W = 1080;
export const H = 1920;
export const CX = 540;
export const CY = 820;

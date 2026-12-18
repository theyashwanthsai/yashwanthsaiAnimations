import {Audio} from '@remotion/media';
import {noise3D} from '@remotion/noise';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolateColors, random, staticFile} from 'remotion';
import * as THREE from 'three';
import {Pill} from '../components/Labels';
import {PAD, useSceneFrame} from '../components/Scene';
import tlJson from '../data/samples/story3d.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_IO, EASE_OUT, lerp, rnd, springAt} from '../lib/anim';
import {C, SANS} from '../theme';
import type {VoLine} from '../timeline';
import {Captions} from './Captions';
import {makeClock} from './clock';
import {Slot} from './Slot';

// Style sample 3 of 3: story-short-3d. The same story as a run of stylized 3D shots: a toy person on a floating island,
// a cutaway into the body, a dive into one hydrogen atom, its birth, the fog, the catch, and back out to the person.
// A new shot every 2-4 s on the cues in src/data/samples/story3d.json, hard cuts, phrase captions with a dark stroke.
// Every pose is a function of the frame (no useFrame); the camera is set per frame by <Cam>.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const STORY3D_FRAMES = K.tl.totalFrames;
const W = 1080;
const H = 1920;

type V3 = [number, number, number];
type Shot = {pos: V3; look: V3; mm: number};
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** A camera `d` from `look` (horizontally), at azimuth `az` from +Z toward +X, at height `h`. */
const orbit = (look: V3, d: number, az: number, h: number): V3 => [look[0] + d * Math.sin(az), h, look[2] + d * Math.cos(az)];
const unitDir = (seed: string): V3 => {
  const z = 2 * random(`${seed}z`) - 1;
  const a = random(`${seed}a`) * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return [s * Math.cos(a), s * Math.sin(a), z];
};

// ---------------------------------------------------------------- camera, light, stage
/** Lens in mm on a 35 mm gauge along the long side: 35 for wides, 50 for action, 85 for faces. */
const Cam: React.FC<{shot: Shot}> = ({shot}) => {
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.pos);
  cam.setFocalLength(shot.mm);
  cam.lookAt(...shot.look);
  cam.updateProjectionMatrix();
  return null;
};

/** Where a 3D point lands on the 1080x1920 frame, so 2D labels can point at 3D things. */
const toScreen = (shot: Shot, p: V3) => {
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.01, 200);
  cam.position.set(...shot.pos);
  cam.setFocalLength(shot.mm);
  cam.lookAt(...shot.look);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(cam);
  return {x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H};
};

// the skill's rig: cool sky fill, warm key, cool rim from behind
const Rig: React.FC = () => (
  <>
    <hemisphereLight args={['#BFD9FF', '#3B2F2A', 0.9]} />
    <directionalLight position={[4, 7, 6]} intensity={2.2} color="#FFE2B8" />
    <directionalLight position={[-5, 3, -6]} intensity={1.2} color="#9CC8FF" />
  </>
);

const Stage: React.FC<{bg: string; children: React.ReactNode}> = ({bg, children}) => (
  <AbsoluteFill style={{background: bg}}>
    <ThreeCanvas width={W} height={H} camera={{fov: 40, near: 0.01, far: 200}} gl={{antialias: true}}>
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

const Std: React.FC<{c: string; r?: number; e?: string; ei?: number; o?: number; side?: THREE.Side; dw?: boolean}> = ({
  c,
  r = 0.7,
  e = '#000000',
  ei = 0,
  o = 1,
  side = THREE.FrontSide,
  dw = true,
}) => <meshStandardMaterial color={c} roughness={r} emissive={e} emissiveIntensity={ei} transparent={o < 1} opacity={o} side={side} depthWrite={dw} />;

// a soft round sprite for fog puffs and the glow of light sources
const makeSoft = () => {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.5)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

// a thin ring, for the pulse when the hydrogen bonds
const makeRing = () => {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const g = cv.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,1)';
  g.lineWidth = 12;
  g.beginPath();
  g.arc(128, 128, 114, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

const SKY = 'linear-gradient(180deg, #5FAEEA 0%, #9DD0F3 55%, #DDF1FB 100%)';

// ---------------------------------------------------------------- the person
const SKIN = '#F4C7A1';
const SHIRT = '#F2655A';
const PANTS = '#34467A';
const HAIR = '#3B2A20';
const INSIDE = '#231A5C';
const TOR = {y: 1.45, h: 0.55, r: 0.44, ri: 0.37};
// the cutaway removes a 90 degree wedge facing +Z (everything with z > |x|); its two cut faces sit at these angles
const CUTS = [Math.PI / 4, -Math.PI / 4];

const Torso: React.FC<{cut: boolean}> = ({cut}) => {
  const {h, r, ri} = TOR;
  const t0 = cut ? Math.PI / 4 : 0; // cylinder angles are measured from +Z
  const p0 = cut ? 0.75 * Math.PI : 0; // sphere angles from -X, so +Z is pi/2
  const len = cut ? 1.5 * Math.PI : 2 * Math.PI;
  const mid = (r + ri) / 2;
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[r, r, h, 56, 1, true, t0, len]} />
        <Std c={SHIRT} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <sphereGeometry args={[r, 56, 20, p0, len, 0, Math.PI / 2]} />
        <Std c={SHIRT} />
      </mesh>
      <mesh position={[0, -h / 2, 0]}>
        <sphereGeometry args={[r, 56, 20, p0, len, Math.PI / 2, Math.PI / 2]} />
        <Std c={PANTS} />
      </mesh>
      {cut ? (
        <>
          <mesh>
            <cylinderGeometry args={[ri, ri, h, 56, 1, true, t0, len]} />
            <Std c={INSIDE} r={0.8} side={THREE.BackSide} />
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, (s * h) / 2, 0]}>
              <sphereGeometry args={[ri, 56, 20, p0, len, s > 0 ? 0 : Math.PI / 2, Math.PI / 2]} />
              <Std c={INSIDE} r={0.8} side={THREE.BackSide} />
            </mesh>
          ))}
          {CUTS.map((tc) => (
            // turn local +X onto the cut direction: a cream strip down the wall, a quarter ring on each dome
            <group key={tc} rotation={[0, tc - Math.PI / 2, 0]}>
              <mesh position={[mid, 0, 0]}>
                <planeGeometry args={[r - ri, h]} />
                <Std c={C.cream} r={0.75} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, h / 2, 0]}>
                <ringGeometry args={[ri, r, 40, 1, 0, Math.PI / 2]} />
                <Std c={C.cream} r={0.75} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, -h / 2, 0]}>
                <ringGeometry args={[ri, r, 40, 1, -Math.PI / 2, Math.PI / 2]} />
                <Std c={C.cream} r={0.75} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
        </>
      ) : null}
    </group>
  );
};

// the atoms of the body, by count (Freitas 1999): about 62% hydrogen, 24% oxygen, 12% carbon, 1% nitrogen
type El = 'H' | 'O' | 'C' | 'N';
const EL: Record<El, {c: string; r: number}> = {
  H: {c: C.teal, r: 0.042},
  O: {c: '#FF5D73', r: 0.06},
  C: {c: '#3C3A52', r: 0.056},
  N: {c: '#6C8CFF', r: 0.054},
};
const HERO_ATOM: V3 = [0.02, 0.08, -0.12]; // torso-local: the hydrogen atom the camera dives into
const ATOMS = (() => {
  const out: {p: V3; el: El; ph: number}[] = [];
  const lim = TOR.ri - 0.06;
  for (let i = 0; out.length < 120 && i < 9000; i++) {
    const x = rnd(`tx${i}`, -lim, lim);
    const y = rnd(`ty${i}`, -TOR.h / 2 - lim, TOR.h / 2 + lim);
    const z = rnd(`tz${i}`, -lim, lim);
    const cy = Math.max(-TOR.h / 2, Math.min(TOR.h / 2, y));
    if (Math.hypot(x, y - cy, z) > lim) continue;
    if (z > Math.abs(x) - 0.05) continue; // the open wedge stays empty
    if (Math.hypot(x - HERO_ATOM[0], y - HERO_ATOM[1], z - HERO_ATOM[2]) < 0.14) continue;
    if (out.some((a) => Math.hypot(a.p[0] - x, a.p[1] - y, a.p[2] - z) < 0.1)) continue;
    const u = random(`te${i}`);
    out.push({p: [x, y, z], el: u < 0.62 ? 'H' : u < 0.86 ? 'O' : u < 0.98 ? 'C' : 'N', ph: random(`tp${i}`)});
  }
  return out;
})();
// the hydrogen atom the 'Hydrogen' label points at: high on the right, in clear view
const LABEL_ATOM: V3 = (() => {
  const a = ATOMS.filter((x) => x.el === 'H' && x.p[0] > 0.04 && x.p[1] > 0.12).sort((p, q) => q.p[1] - p.p[1])[0];
  const p = a ? a.p : HERO_ATOM;
  return [p[0], TOR.y + p[1], p[2]];
})();
const HERO_WORLD: V3 = [HERO_ATOM[0], TOR.y + HERO_ATOM[1], HERO_ATOM[2]];

const Atoms: React.FC<{f: number; glow: number; pulse?: number; hero: number; soft: THREE.Texture}> = ({f, glow, pulse, hero, soft}) => (
  <group>
    {ATOMS.map((a, i) => {
      const e = EL[a.el];
      const x = a.p[0] + 0.01 * Math.sin(f * 0.08 + a.ph * 6.3);
      const y = a.p[1] + 0.01 * Math.sin(f * 0.07 + a.ph * 9.1);
      const z = a.p[2] + 0.01 * Math.cos(f * 0.09 + a.ph * 4.7);
      // a wave of light runs up through the hydrogen when the narrator says "years old"
      const wave = pulse === undefined ? 0 : Math.exp(-Math.pow((f - pulse - (a.p[1] + 0.6) * 14) / 4, 2));
      const isH = a.el === 'H';
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[e.r, 16, 12]} />
          <Std c={e.c} r={0.55} e={isH ? C.teal : '#000000'} ei={isH ? glow * (0.45 + 1.6 * wave) : 0} />
        </mesh>
      );
    })}
    <mesh position={HERO_ATOM}>
      <sphereGeometry args={[0.058, 28, 20]} />
      <Std c={C.teal} r={0.55} e={C.teal} ei={glow * 0.8 + hero * 3} />
    </mesh>
    {hero > 0 ? (
      <sprite position={HERO_ATOM} scale={[0.25 + hero * 0.3, 0.25 + hero * 0.3, 1]}>
        <spriteMaterial map={soft} color={C.teal} transparent opacity={0.7 * hero} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    ) : null}
  </group>
);

const Limb: React.FC<{a: V3; b: V3; r: number; c: string}> = ({a, b, r, c}) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q}>
      <capsuleGeometry args={[r, len, 8, 16]} />
      <Std c={c} />
    </mesh>
  );
};

const Glass: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <mesh>
      <cylinderGeometry args={[0.15, 0.125, 0.38, 32, 1, true]} />
      <Std c="#E8F6FF" r={0.55} o={0.38} side={THREE.DoubleSide} dw={false} />
    </mesh>
    <mesh position={[0, -0.05, 0]}>
      <cylinderGeometry args={[0.137, 0.12, 0.25, 32]} />
      <Std c="#4FB3F0" r={0.55} o={0.92} />
    </mesh>
  </group>
);

const Person: React.FC<{f: number; cut?: boolean; glow?: number; pulse?: number; hero?: number; soft: THREE.Texture}> = ({
  f,
  cut = false,
  glow = 0,
  pulse,
  hero = 0,
  soft,
}) => {
  const breathe = 1 + 0.012 * Math.sin(f * 0.11);
  const sway = cut ? 0 : 0.035 * Math.sin(f * 0.045);
  const blink = (f + 40) % 96 < 3 ? 0.15 : 1; // never on the first frame, which is the thumbnail
  return (
    <group rotation={[0, sway, 0]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Limb a={[s * 0.18, 0.22, 0]} b={[s * 0.18, 0.86, 0]} r={0.15} c={PANTS} />
          <mesh position={[s * 0.18, 0.09, 0.07]} scale={[1, 0.62, 1.35]}>
            <sphereGeometry args={[0.16, 24, 16]} />
            <Std c="#26222E" />
          </mesh>
        </group>
      ))}
      <group position={[0, TOR.y, 0]} scale={[1, breathe, 1]}>
        <Torso cut={cut} />
        {cut ? <Atoms f={f} glow={glow} pulse={pulse} hero={hero} soft={soft} /> : null}
      </group>
      {/* one arm hangs; the other holds the glass out at the side, clear of the cutaway */}
      <Limb a={[-0.5, 1.95, 0]} b={[-0.66, 1.22, 0.05]} r={0.12} c={SHIRT} />
      <mesh position={[-0.68, 1.12, 0.06]}>
        <sphereGeometry args={[0.13, 20, 14]} />
        <Std c={SKIN} r={0.65} />
      </mesh>
      <Limb a={[0.5, 1.95, 0]} b={[0.8, 1.38, 0.2]} r={0.12} c={SHIRT} />
      <mesh position={[0.84, 1.33, 0.24]}>
        <sphereGeometry args={[0.13, 20, 14]} />
        <Std c={SKIN} r={0.65} />
      </mesh>
      <Glass p={[0.86, 1.5, 0.4]} />
      <mesh position={[0, 2.22, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 0.22, 24]} />
        <Std c={SKIN} r={0.65} />
      </mesh>
      <group position={[0, 2.62, 0]} rotation={[0.04 * Math.sin(f * 0.06), 0, 0.03 * Math.sin(f * 0.05)]}>
        <mesh>
          <sphereGeometry args={[0.4, 48, 32]} />
          <Std c={SKIN} r={0.65} />
        </mesh>
        <mesh rotation={[-0.5, 0, 0]}>
          <sphereGeometry args={[0.418, 48, 24, 0, 2 * Math.PI, 0, 1.25]} />
          <Std c={HAIR} r={0.75} side={THREE.DoubleSide} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.14, 0.04, 0.36]} scale={[1, blink, 1]}>
            <sphereGeometry args={[0.048, 16, 12]} />
            <Std c="#1B1830" r={0.55} />
          </mesh>
        ))}
        <mesh position={[0, -0.12, 0.37]} rotation={[0.25, 0, Math.PI]}>
          <torusGeometry args={[0.09, 0.018, 10, 24, Math.PI]} />
          <Std c="#7A2E2E" r={0.6} />
        </mesh>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the island and the sky
const BUSHES: {p: V3; r: number; c: string}[] = [
  {p: [1.35, 0.08, -0.7], r: 0.32, c: '#5DBB63'},
  {p: [1.64, 0.05, -0.32], r: 0.22, c: '#4FAE5E'},
  {p: [-1.55, 0.05, 0.55], r: 0.26, c: '#5DBB63'},
];
const FLOWERS = new Array(9).fill(0).map((_, i) => {
  const a = rnd(`fa${i}`, 0, Math.PI * 2);
  const rr = rnd(`fr${i}`, 0.95, 1.85);
  return {p: [Math.cos(a) * rr, 0.03, Math.sin(a) * rr] as V3, c: [C.yellow, '#FF8FA3', C.cream][i % 3]};
});
const Island: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh position={[0, -0.08, 0]}>
      <cylinderGeometry args={[2.05, 2.05, 0.16, 64]} />
      <Std c="#76C46A" r={0.8} />
    </mesh>
    <mesh position={[0, -0.62, 0]}>
      <cylinderGeometry args={[2.05, 1.3, 0.92, 64]} />
      <Std c="#8A5A3B" r={0.8} />
    </mesh>
    <mesh position={[0, -1.6, 0]} rotation={[Math.PI, 0, 0]}>
      <coneGeometry args={[1.3, 1.05, 64]} />
      <Std c="#6F4630" r={0.8} />
    </mesh>
    <mesh position={[0.05, 0.004, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.66, 48]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.2} depthWrite={false} />
    </mesh>
    <group position={[-1.2, 0, -0.85]} rotation={[0, 0, 0.03 * Math.sin(f * 0.04)]}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 1.0, 16]} />
        <Std c="#7A4B2A" r={0.8} />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <sphereGeometry args={[0.62, 32, 24]} />
        <Std c="#4FAE5E" r={0.8} />
      </mesh>
      <mesh position={[0.34, 1.05, 0.22]}>
        <sphereGeometry args={[0.4, 28, 20]} />
        <Std c="#5BBE68" r={0.8} />
      </mesh>
    </group>
    {BUSHES.map((b, i) => (
      <mesh key={i} position={b.p}>
        <sphereGeometry args={[b.r, 24, 16]} />
        <Std c={b.c} r={0.8} />
      </mesh>
    ))}
    {FLOWERS.map((fl, i) => (
      <mesh key={i} position={fl.p}>
        <sphereGeometry args={[0.05, 12, 8]} />
        <Std c={fl.c} r={0.6} />
      </mesh>
    ))}
  </group>
);

const CLOUDS = [
  {x: -3.4, y: 5.4, z: -8, s: 1.0},
  {x: 3.6, y: 6.5, z: -10, s: 1.25},
  {x: 0.2, y: 8.2, z: -14, s: 1.4},
];
const PUFFS: [number, number, number, number][] = [
  [0, 0, 0, 0.62],
  [0.62, -0.1, 0.05, 0.46],
  [-0.62, -0.12, 0, 0.44],
  [0.22, 0.32, -0.05, 0.44],
  [-0.3, 0.22, 0.08, 0.36],
];
const Clouds: React.FC<{F: number}> = ({F}) => (
  <group>
    {CLOUDS.map((c, i) => (
      <group key={i} position={[c.x + 0.6 * (1 + i * 0.3) * Math.sin((2 * Math.PI * F) / STORY3D_FRAMES), c.y, c.z]} scale={c.s}>
        {PUFFS.map(([x, y, z, r], k) => (
          <mesh key={k} position={[x, y, z]}>
            <sphereGeometry args={[r, 24, 16]} />
            <Std c="#FFFFFF" r={0.8} e="#FFFFFF" ei={0.18} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** F is the film's absolute frame: idle motion and clouds carry on across scenes, and the end loops into the start. */
const Outdoors: React.FC<{F: number; shot: Shot; cut: boolean; glow?: number; pulse?: number; hero?: number}> = ({F, shot, cut, glow, pulse, hero}) => {
  const soft = useMemo(makeSoft, []);
  return (
    <>
      <Cam shot={shot} />
      <Rig />
      <Clouds F={F} />
      <Island f={F} />
      <Person f={F} cut={cut} glow={glow} pulse={pulse} hero={hero} soft={soft} />
    </>
  );
};

// ======================================================================= HOOK
// A) wide: a person on a floating island. B) cutaway into the body, the hydrogen lights up. C) dive into one atom.
const HOOK = {
  cut: K.cueF('shot.cutaway', 'hook'),
  dive: K.cueF('shot.dive', 'hook'),
  years: K.cueF('hook.years', 'hook'),
  len: K.sceneLen('hook'),
};
const LOOK_A: V3 = [0, 1.3, 0];
// The opening and closing wides share one slow orbit (4.3 degrees a second) on the film's absolute frame F, so the cut
// from the last frame back to the first is seamless and the end never comes to a stop.
const ORBIT_W = 0.0025;
const AZ_LOOP = 0.34;
const wide = (F: number, d: number, h: number): Shot => {
  const az = F < STORY3D_FRAMES / 2 ? AZ_LOOP - ORBIT_W * F : AZ_LOOP + ORBIT_W * (STORY3D_FRAMES - F);
  return {pos: orbit(LOOK_A, d, az, h), look: LOOK_A, mm: 35};
};
const shotA = (F: number, u: number) => wide(F, lerp(9.6, 8.4, u), lerp(2.35, 2.15, u));
const shotB = (u: number): Shot => {
  const look: V3 = [0, lerp(1.55, 1.35, u), 0];
  return {pos: orbit(look, lerp(5.2, 3.6, u), lerp(0.14, 0.24, u), lerp(2.0, 1.7, u)), look, mm: 50};
};
const shotDive = (u: number): Shot => {
  const b = shotB(1);
  const d = new THREE.Vector3(...b.pos).sub(new THREE.Vector3(...HERO_WORLD)).normalize();
  const end: V3 = [HERO_WORLD[0] + d.x * 0.17, HERO_WORLD[1] + d.y * 0.17, HERO_WORLD[2] + d.z * 0.17];
  return {pos: mix3(b.pos, end, Easing.inOut(Easing.cubic)(Math.min(1, u / 0.8))), look: mix3(b.look, HERO_WORLD, ci(u, [0, 0.45], [0, 1], EASE_IO)), mm: lerp(50, 58, u)};
};

const Flash: React.FC<{opacity: number; color?: string}> = ({opacity, color = '#FFFFFF'}) =>
  opacity > 0 ? <AbsoluteFill style={{background: color, opacity}} /> : null;

const HookScene: React.FC = () => {
  const f = useSceneFrame();
  const {cut, dive, years, len} = HOOK;
  const shot = f < cut ? shotA(f, ci(f, [0, cut], [0, 1], EASE_IO)) : f < dive ? shotB(ci(f, [cut, dive], [0, 1], EASE_IO)) : shotDive(ci(f, [dive, len], [0, 1]));
  const target = toScreen(shot, LABEL_ATOM);
  return (
    <AbsoluteFill>
      <Stage bg={SKY}>
        <Outdoors F={f} shot={shot} cut={f >= cut} glow={ci(f, [cut + 12, cut + 26], [0, 1])} pulse={years} hero={ci(f, [dive, len], [0, 1])} />
      </Stage>
      {f >= cut && f < dive ? <Pill at={years} x={800} y={330} text="Hydrogen" color={C.teal} size={34} target={target} out={dive - 8} /> : null}
      <Flash opacity={ci(f, [len - 9, len], [0, 1])} />
    </AbsoluteFill>
  );
};

// ======================================================================= BIRTH
// D) wide: quarks whizz through a hot soup. E) closer: three of them snap together into a proton.
const BIRTH = {
  snap: K.cueF('shot.snap', 'birth'),
  made: K.cueF('birth.made', 'birth'),
  len: K.sceneLen('birth'),
};
const QK = ['#FF5D73', '#5ED08C', '#6C8CFF'];
const BIRTH_BG = 'radial-gradient(circle at 50% 46%, #FFE7B0 0%, #FFB061 16%, #E0604F 38%, #7A2A6E 66%, #1B1240 100%)';
const SOUP = new Array(30).fill(0).map((_, i) => {
  // behind the three that become our proton, so they read on their own in the close shot
  const b = new THREE.Vector3(rnd(`sbx${i}`, -3, 3), rnd(`sby${i}`, -4.2, 4.2), rnd(`sbz${i}`, -5, -0.6));
  if (b.length() < 2.2) b.setLength(2.2);
  return {b: [b.x, b.y, b.z] as V3, c: QK[i % 3], s: `sq${i}`};
});
const PLASMA = (() => {
  const pts: number[] = [];
  for (let i = 0; i < 500; i++) {
    const r = 1 + random(`pr${i}`) * 6;
    const th = Math.acos(2 * random(`pth${i}`) - 1);
    const ph = random(`pph${i}`) * Math.PI * 2;
    pts.push(r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph) - 1.5);
  }
  return pts;
})();
const OTHERS = new Array(7).fill(0).map((_, i) => ({
  p: [rnd(`opx${i}`, -1.5, 1.5) + (i % 2 ? 0.6 : -0.6), rnd(`opy${i}`, -2.1, 2.1), rnd(`opz${i}`, -3.5, -1.8)] as V3,
  d: i * 3,
}));
const shotSoup = (u: number): Shot => ({pos: orbit([0, 0, -0.5], lerp(7.6, 6.8, u), lerp(-0.28, -0.06, u), lerp(0.9, 0.55, u)), look: [0, 0, -0.5], mm: 35});
const shotSnap = (u: number): Shot => ({pos: orbit([0, 0, 0], lerp(4.3, 3.8, u), lerp(0.1, 0.28, u), lerp(0.5, 0.32, u)), look: [0, 0, 0], mm: 50});

// three quarks circle on wild, shrinking orbits, then spring into a triangle at birth.made
const trioFree = (f: number, k: number): V3 => {
  const t = f / FPS;
  const a0 = (k * 2 * Math.PI) / 3;
  const g = ci(f, [0, BIRTH.made], [0, 1], EASE_IO);
  const R = lerp(2.2, 0.55, g);
  const ang = a0 + t * 3;
  return [0.45 * R * Math.cos(ang) + 0.35 * noise3D(`tq${k}`, t, 0, 0), 0.7 * R * Math.sin(ang) + 0.3 * noise3D(`tq${k}`, 0, t, 0), 0.5 * noise3D(`tq${k}`, 0, 0, t)];
};
const trio = (f: number, k: number): V3 => {
  if (f < BIRTH.made) return trioFree(f, k);
  const a = (k * 2 * Math.PI) / 3 - Math.PI / 2 + (f - BIRTH.made) * 0.02;
  const tri: V3 = [0.2 * Math.cos(a), 0.2 * Math.sin(a), 0.02 * Math.sin(f * 0.2 + k)];
  return mix3(trioFree(BIRTH.made, k), tri, springAt(f, BIRTH.made, FPS, 0.45, 20));
};

// a proton with a wedge cut away to show its three quarks (the wedge faces +Z)
const PHI0 = 0.75 * Math.PI;
const PHI_LEN = 1.5 * Math.PI;
const ProtonShell: React.FC<{r: number}> = ({r}) => (
  <group>
    <mesh>
      <sphereGeometry args={[r, 48, 32, PHI0, PHI_LEN]} />
      <Std c="#FF5D73" r={0.6} />
    </mesh>
    <mesh>
      <sphereGeometry args={[r * 0.9, 48, 32, PHI0, PHI_LEN]} />
      <Std c="#8E2A4A" r={0.8} side={THREE.BackSide} />
    </mesh>
    {[PHI0, PHI0 + PHI_LEN].map((phi, i) => (
      <mesh key={i} rotation={[0, Math.PI + phi, 0]}>
        <ringGeometry args={[r * 0.9, r, 48, 1, -Math.PI / 2, Math.PI]} />
        <Std c={C.cream} r={0.75} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

const BirthWorld: React.FC<{f: number; shot: Shot}> = ({f, shot}) => {
  const soft = useMemo(makeSoft, []);
  const plasma = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(PLASMA, 3));
    return g;
  }, []);
  const t = (K.scene('birth').startFrame + f) / FPS;
  const {made} = BIRTH;
  const shell = f < made - 3 ? 0 : Math.max(0, springAt(f, made - 3, FPS, 0.5, 15));
  const burst = ci(f, [made, made + 18], [0, 1], EASE_IO);
  const flash = f >= made ? Math.exp(-(f - made) / 5) : 0;
  return (
    <>
      <Cam shot={shot} />
      <Rig />
      <pointLight position={[0, 0, 1.4]} intensity={10 * flash} color="#FFF1D6" distance={7} />
      <points geometry={plasma} rotation={[0, f * 0.004, f * 0.002]}>
        <pointsMaterial map={soft} color="#FFE6A8" size={0.14} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {SOUP.map((q, i) => (
        <mesh key={i} position={[q.b[0] + 1.1 * noise3D(q.s, t * 0.9, 0, 0), q.b[1] + 1.1 * noise3D(q.s, 0, t * 0.9, 0), q.b[2] + 1.1 * noise3D(q.s, 0, 0, t * 0.9)]}>
          <sphereGeometry args={[0.1, 20, 14]} />
          <Std c={q.c} r={0.55} e={q.c} ei={0.25} />
        </mesh>
      ))}
      {[0, 1, 2].map((k) => (
        <group key={k} position={trio(f, k)}>
          <mesh>
            <sphereGeometry args={[0.14, 28, 20]} />
            <Std c={QK[k]} r={0.55} e={QK[k]} ei={0.45} />
          </mesh>
          {f < made ? (
            <sprite scale={[0.7, 0.7, 1]}>
              <spriteMaterial map={soft} color={QK[k]} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
            </sprite>
          ) : null}
        </group>
      ))}
      {shell > 0 ? (
        <group scale={shell}>
          <ProtonShell r={0.5} />
        </group>
      ) : null}
      {f >= made && burst < 1 ? (
        <mesh>
          <torusGeometry args={[0.55 + 2.4 * burst, 0.03 * (1 - burst) + 0.004, 8, 120]} />
          <meshBasicMaterial color={C.cream} transparent opacity={1 - burst} />
        </mesh>
      ) : null}
      {OTHERS.map((o, i) => {
        const s = f < made + 4 + o.d ? 0 : springAt(f, made + 4 + o.d, FPS, 0.5, 15);
        return s > 0 ? (
          <mesh key={i} position={o.p} scale={s}>
            <sphereGeometry args={[0.24, 24, 18]} />
            <Std c="#FF5D73" r={0.6} />
          </mesh>
        ) : null;
      })}
    </>
  );
};

const BirthScene: React.FC = () => {
  const f = useSceneFrame();
  const {snap, made, len} = BIRTH;
  const shot = f < snap ? shotSoup(ci(f, [-PAD, snap], [0, 1], EASE_IO)) : shotSnap(ci(f, [snap, len], [0, 1], EASE_IO));
  return (
    <AbsoluteFill>
      <Stage bg={BIRTH_BG}>
        <BirthWorld f={f} shot={shot} />
      </Stage>
      <AbsoluteFill style={{background: '#0B0A24', opacity: ci(f, [made, len], [0, 0.25])}} />
      {f >= snap ? <Pill at={made + 8} x={540} y={400} text="Proton" color={C.coral} size={34} target={toScreen(shot, [0, 0.5, 0.05])} /> : null}
      <Flash opacity={ci(f, [0, 14], [1, 0])} />
    </AbsoluteFill>
  );
};

// ======================================================================= FOG + CATCH
// One world on absolute frames, so the cut from the fog to the catch is invisible: the camera, the proton, the
// light and the electrons carry on; only the fog clears. F) fog wide. G) side track, held across the scene cut.
// H) close: one electron spirals in and is caught. Hydrogen.
const FOG0 = K.scene('fog').startFrame;
const CATCH0 = K.scene('catch').startFrame;
const CATCH_END = K.scene('catch').endFrame;
const DRIFT = K.cueAbs('shot.drift');
const COOL = K.cueAbs('catch.cool');
const E_IN = K.cueAbs('catch.proton');
const SHOT_CATCH = K.cueAbs('shot.catch');
const CATCH = K.cueAbs('catch.catch');
const HYD = K.cueAbs('catch.hydrogen');
const protonAt = (F: number): V3 => [-1.1 + 0.0055 * (F - FOG0), 0.08 * Math.sin(F * 0.05), 0];
const clearAt = (F: number) => ci(F, [COOL, COOL + 45], [0, 1], EASE_IO);

const fogShot = (F: number): Shot => {
  const p = protonAt(F);
  if (F < DRIFT) {
    const u = ci(F, [FOG0 - PAD, DRIFT], [0, 1], EASE_IO);
    return {pos: add3(p, [0.3, lerp(0.85, 0.6, u), lerp(7.4, 6.3, u)]), look: add3(p, [0, 0.12, 0]), mm: 35};
  }
  if (F < SHOT_CATCH) {
    const a = 0.62 + (F - DRIFT) * 0.0028;
    return {pos: add3(p, [5.6 * Math.cos(a), 0.55, 5.6 * Math.sin(a)]), look: add3(p, [0, 0.05, 0]), mm: 50};
  }
  const u = ci(F, [SHOT_CATCH, CATCH_END], [0, 1], EASE_IO);
  return {pos: add3(p, [lerp(1.25, 1.0, u), lerp(0.72, 0.55, u), lerp(5.3, 4.7, u)]), look: add3(p, [0, 0.03, 0]), mm: 45};
};

// light: before the cooling it scatters off loose electrons every few frames; after it, it flies free in straight lines
const P_F0 = FOG0 - PAD - 8;
const P_F1 = CATCH_END + PAD + 2;
const LO: V3 = [-4, -3.4, -5];
const HI: V3 = [4, 3.4, 2];
const PHOTONS: V3[][] = new Array(22).fill(0).map((_, i) => {
  const out: V3[] = [];
  let p: V3 = [rnd(`php${i}x`, -3.5, 3.5), rnd(`php${i}y`, -3, 3), rnd(`php${i}z`, -4, 1.5)];
  let d = unitDir(`phd${i}-0`);
  for (let F = P_F0; F <= P_F1; F++) {
    const k = F - P_F0;
    const free = F >= COOL;
    if (!free && k % 7 === 0) d = unitDir(`phd${i}-${k}`);
    const v = free ? 0.2 : 0.1;
    p = [p[0] + d[0] * v, p[1] + d[1] * v, p[2] + d[2] * v];
    if (!free) {
      for (let ax = 0; ax < 3; ax++) {
        if (p[ax] < LO[ax] || p[ax] > HI[ax]) {
          d = [...d] as V3;
          d[ax] = -d[ax];
        }
      }
    }
    out.push(p);
  }
  return out;
});
const photonAt = (i: number, F: number): V3 => {
  const path = PHOTONS[i];
  const x = Math.max(0, Math.min(path.length - 1, F - P_F0));
  const k = Math.min(path.length - 2, Math.floor(x));
  return mix3(path[k], path[k + 1], x - k);
};
const TRAIL = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
const ELECTRONS = new Array(16).fill(0).map((_, i) => ({b: [rnd(`elx${i}`, -3.5, 3.5), rnd(`ely${i}`, -3, 3), rnd(`elz${i}`, -4, 1.5)] as V3, s: `el${i}`}));
const BLOBS = new Array(12).fill(0).map((_, i) => ({
  b: [rnd(`fbx${i}`, -5, 5), rnd(`fby${i}`, -3.5, 3.5), rnd(`fbz${i}`, -7, 0.5)] as V3,
  r: rnd(`fbr${i}`, 1.2, 2.4),
  c: ['#FFE6D6', '#FFD0BE', '#D9707E', '#FFF0E6'][i % 4],
}));
const STREAKS = new Array(10).fill(0).map((_, i) => {
  const d = unitDir(`st${i}`);
  const v = new THREE.Vector3(d[0], d[1], d[2] * 0.35).normalize(); // keep the rays near the picture plane
  return {d: [v.x, v.y, v.z] as V3, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)};
});
const ORBIT_R = 0.8;
const TILT: V3 = [0.42, 0, -0.32];
// the electron that gets caught, in the orbit's own frame: far off, a spiral in, then a steady orbit
const heroE = (F: number): V3 => {
  const a0 = Math.PI + 0.3;
  if (F < CATCH) {
    const u = ci(F, [E_IN, CATCH], [0, 1], EASE_IO);
    const r = lerp(4.2, ORBIT_R, u);
    const a = a0 + u * 2.2 * Math.PI;
    return [r * Math.cos(a), lerp(0.9, 0, u), r * Math.sin(a)];
  }
  const a = a0 + 2.2 * Math.PI + (F - CATCH) * 0.16;
  return [ORBIT_R * Math.cos(a), 0, ORBIT_R * Math.sin(a)];
};

const fogBg = (clear: number) => {
  const s = [
    interpolateColors(clear, [0, 1], ['#F6B28E', '#2B2470']),
    interpolateColors(clear, [0, 1], ['#EC8E7E', '#17134A']),
    interpolateColors(clear, [0, 1], ['#C9607E', '#0B0A24']),
  ];
  return `linear-gradient(180deg, ${s[0]} 0%, ${s[1]} 50%, ${s[2]} 100%)`;
};

const PlasmaWorld: React.FC<{F: number}> = ({F}) => {
  const soft = useMemo(makeSoft, []);
  const shot = fogShot(F);
  const clear = clearAt(F);
  const p = protonAt(F);
  const yaw = Math.atan2(shot.pos[0] - p[0], shot.pos[2] - p[2]); // turn the cutaway to the camera
  const flash = F >= CATCH ? Math.exp(-(F - CATCH) / 5) : 0;
  const ring = ci(F, [CATCH, CATCH + 8], [0, 0.9]);
  return (
    <>
      <Cam shot={shot} />
      <Rig />
      <fogExp2 attach="fog" args={['#EE9C86', 0.07]} color={interpolateColors(clear, [0, 1], ['#EE9C86', '#1B1650'])} density={lerp(0.07, 0.006, clear)} />
      {BLOBS.map((b, i) => (
        <sprite key={i} position={[b.b[0] + 0.6 * Math.sin(F * 0.01 + i), b.b[1] + 0.3 * Math.cos(F * 0.013 + i), b.b[2]]} scale={[b.r * 2.4, b.r * 2.4, 1]}>
          <spriteMaterial map={soft} color={b.c} transparent opacity={(b.c === '#D9707E' ? 0.35 : 0.6) * (1 - clear)} depthWrite={false} />
        </sprite>
      ))}
      {ELECTRONS.map((e, i) => (
        <mesh
          key={i}
          position={[e.b[0] + 1.6 * noise3D(e.s, F * 0.012, 0, 0), e.b[1] + 1.6 * noise3D(e.s, 0, F * 0.012, 0), e.b[2] + 1.6 * noise3D(e.s, 0, 0, F * 0.012)]}
          scale={1 - 0.85 * clear}
        >
          <sphereGeometry args={[0.065, 16, 12]} />
          <Std c={C.teal} r={0.55} e={C.teal} ei={0.9} />
        </mesh>
      ))}
      {PHOTONS.map((_, i) => (
        <group key={i}>
          <mesh position={photonAt(i, F)}>
            <sphereGeometry args={[0.075, 14, 10]} />
            <Std c={C.yellow} r={0.55} e={C.yellow} ei={1.4} />
          </mesh>
          <sprite position={photonAt(i, F)} scale={[0.85, 0.85, 1]}>
            <spriteMaterial map={soft} color={C.yellow} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
          {TRAIL.map((j) => (
            <mesh key={j} position={photonAt(i, F - j)}>
              <sphereGeometry args={[0.05 * (1 - j / 6.5), 10, 8]} />
              <Std c={C.yellow} r={0.55} e={C.yellow} ei={1.2} o={0.75 * (1 - j / 5.5)} dw={false} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={p} rotation={[0, yaw, 0]}>
        <ProtonShell r={0.42} />
        {[0, 1, 2].map((k) => {
          const a = (k * 2 * Math.PI) / 3 + F * 0.03;
          return (
            <mesh key={k} position={[0.17 * Math.cos(a), 0.17 * Math.sin(a), 0.03 * Math.sin(F * 0.07 + k)]}>
              <sphereGeometry args={[0.085, 20, 14]} />
              <Std c={QK[k]} r={0.55} />
            </mesh>
          );
        })}
      </group>
      {F >= COOL ? (
        <group position={p} rotation={TILT}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[ORBIT_R, 0.012, 8, 120]} />
            <Std c={C.teal} r={0.55} e={C.teal} ei={1} o={ring} dw={false} />
          </mesh>
          <mesh position={heroE(F)}>
            <sphereGeometry args={[0.075, 20, 14]} />
            <Std c={C.teal} r={0.55} e={C.teal} ei={1} />
          </mesh>
          <sprite position={heroE(F)} scale={[0.45, 0.45, 1]}>
            <spriteMaterial map={soft} color={C.teal} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </group>
      ) : null}
      {flash > 0.01 ? (
        <>
          <pointLight position={add3(p, [0, 0, 0.8])} intensity={8 * flash} color={C.teal} distance={5} />
          <sprite position={p} scale={[0.8 + 3 * (1 - flash), 0.8 + 3 * (1 - flash), 1]}>
            <spriteMaterial map={soft} color={C.teal} transparent opacity={0.8 * flash} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        </>
      ) : null}
      {F >= CATCH + 2
        ? STREAKS.map((s, i) => {
            const k = F - CATCH - 2;
            const dist = 0.55 + 0.09 * k;
            return (
              <mesh key={i} position={add3(p, [s.d[0] * dist, s.d[1] * dist, s.d[2] * dist])} quaternion={s.q}>
                <cylinderGeometry args={[0.014, 0.014, 0.5, 8]} />
                <Std c={C.yellow} r={0.55} e={C.yellow} ei={1.3} o={ci(k, [0, 4, 26, 34], [0, 1, 1, 0])} dw={false} />
              </mesh>
            );
          })
        : null}
    </>
  );
};

const FogScene: React.FC = () => {
  const f = useSceneFrame();
  const F = FOG0 + f;
  return (
    <AbsoluteFill>
      <Stage bg={fogBg(clearAt(F))}>
        <PlasmaWorld F={F} />
      </Stage>
    </AbsoluteFill>
  );
};

const CatchScene: React.FC = () => {
  const f = useSceneFrame();
  const F = CATCH0 + f;
  const shot = fogShot(F);
  return (
    <AbsoluteFill>
      <Stage bg={fogBg(clearAt(F))}>
        <PlasmaWorld F={F} />
      </Stage>
      {F >= SHOT_CATCH ? <Pill at={HYD - CATCH0} x={540} y={420} text="Hydrogen" color={C.teal} size={36} target={toScreen(shot, add3(protonAt(F), [0, 0.44, 0]))} /> : null}
    </AbsoluteFill>
  );
};

// ======================================================================= YOU
// I) the hydrogen bonds into water, and the water is a drop. J) back inside the person. K) wide, pulling back to the
// first shot's pose, so the short loops.
const YOU = {
  bond: K.cueF('you.hydrogen', 'you') + 3,
  water: K.cueF('you.water', 'you'),
  person: K.cueF('shot.person', 'you'),
  carry: K.cueF('you.carry', 'you'),
  title: K.cueF('end.title', 'you'),
  len: K.sceneLen('you'),
};
const WATER_BG = 'linear-gradient(180deg, #DDF2FC 0%, #B4DDF3 55%, #8CC6EA 100%)';
const OH = 0.76;
const HA = (52.25 * Math.PI) / 180; // half of water's 104.5 degree bond angle
const H1: V3 = [-Math.sin(HA) * OH, -Math.cos(HA) * OH, 0];
const H2: V3 = [Math.sin(HA) * OH, -Math.cos(HA) * OH, 0];
const H_START: V3 = [-2.4, 1.2, 0.9];
const DROP_PTS = (() => {
  // a teardrop: round at the bottom, pointed at the top
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI;
    pts.push(new THREE.Vector2(1.42 * Math.sin(t) * Math.sin(t / 2), 1.15 * Math.cos(t)));
  }
  return pts;
})();
const DROP_Y = 0.3;
const DROP_S = 1.3;
const MINIS = new Array(8).fill(0).map((_, i) => {
  const a = (i * 2 * Math.PI) / 8 + 0.3;
  return {p: [1.05 * Math.cos(a), [-0.55, 0.1, -0.3, 0.2, -0.7, 0.05, -0.15, -0.45][i], 1.05 * Math.sin(a)] as V3, ry: rnd(`mr${i}`, 0, 6.28)};
});

const Stick: React.FC<{a: V3; b: V3; s?: number}> = ({a, b, s = 1}) => {
  const va = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(va);
  const len = d.length() * s;
  if (len < 0.001) return null;
  const dir = d.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return (
    <mesh position={va.add(dir.clone().multiplyScalar(len / 2))} quaternion={q}>
      <cylinderGeometry args={[0.07, 0.07, len, 16]} />
      <Std c="#EDEFF7" r={0.6} />
    </mesh>
  );
};

const Molecule: React.FC<{h1: V3; bond: number; hero?: boolean}> = ({h1, bond, hero = false}) => (
  <group>
    <mesh>
      <sphereGeometry args={[0.42, 40, 28]} />
      <Std c="#FF5D73" r={0.55} />
    </mesh>
    <Stick a={[0, 0, 0]} b={H2} />
    <mesh position={H2}>
      <sphereGeometry args={[0.27, 32, 24]} />
      <Std c="#F2F4FA" r={0.6} />
    </mesh>
    <Stick a={[0, 0, 0]} b={h1} s={bond} />
    <mesh position={h1}>
      <sphereGeometry args={[0.27, 32, 24]} />
      <Std c={hero ? C.teal : '#F2F4FA'} r={0.55} e={hero ? C.teal : '#000000'} ei={hero ? 0.45 : 0} />
    </mesh>
  </group>
);

const shotWater = (f: number): Shot => {
  const look: V3 = [0, -0.2, 0]; // the molecule sits above centre, clear of the captions
  const az = lerp(-0.3, 0.2, ci(f, [-PAD, YOU.person], [0, 1]));
  const d = f < YOU.water ? lerp(5.4, 4.4, ci(f, [-PAD, YOU.water], [0, 1], EASE_IO)) : lerp(4.4, 9.6, ci(f, [YOU.water, YOU.person], [0, 1], EASE_IO));
  return {pos: orbit(look, d, az, 0.75), look, mm: 50};
};
const shotInside = (u: number): Shot => {
  const look: V3 = [0, lerp(1.6, 1.45, u), 0];
  return {pos: orbit(look, lerp(5.0, 4.4, u), lerp(-0.08, 0.06, u), lerp(2.05, 1.85, u)), look, mm: 50};
};
const shotEnd = (F: number, u: number) => wide(F, lerp(6.4, 9.6, u), lerp(1.95, 2.35, u)); // ends on shot A's first frame

const WaterWorld: React.FC<{f: number; shot: Shot}> = ({f, shot}) => {
  const soft = useMemo(makeSoft, []);
  const ring = useMemo(makeRing, []);
  const {bond, water} = YOU;
  const h1 = mix3(H_START, H1, springAt(f, -3, FPS, 0.6, 7));
  const drop = f < water ? 0 : Math.max(0, springAt(f, water, FPS, 0.6, 10));
  return (
    <>
      <Cam shot={shot} />
      <Rig />
      <group position={[0, 0.06 * Math.sin(f * 0.09), 0]} rotation={[0.15, 0.4 + f * 0.022, 0]} scale={0.8}>
        <Molecule h1={h1} bond={ci(f, [bond - 2, bond + 5], [0, 1])} hero />
        {f >= bond && f < bond + 18 ? (
          <sprite position={h1} scale={[0.4 + ci(f, [bond, bond + 18], [0, 1], EASE_OUT), 0.4 + ci(f, [bond, bond + 18], [0, 1], EASE_OUT), 1]}>
            <spriteMaterial map={ring} color={C.teal} transparent opacity={ci(f, [bond, bond + 2, bond + 18], [0, 1, 0])} depthWrite={false} depthTest={false} />
          </sprite>
        ) : null}
      </group>
      {MINIS.map((m, i) => {
        const s = f < water + 6 + i * 2 ? 0 : Math.max(0, springAt(f, water + 6 + i * 2, FPS, 0.6, 12));
        return s > 0 ? (
          <group key={i} position={m.p} rotation={[0.3, m.ry + f * 0.02, 0]} scale={0.3 * s}>
            <Molecule h1={H1} bond={1} />
          </group>
        ) : null;
      })}
      {drop > 0 ? (
        <group position={[0, DROP_Y, 0]} scale={DROP_S * drop}>
          <mesh>
            <latheGeometry args={[DROP_PTS, 72]} />
            <Std c="#3E9BD6" r={0.6} o={0.22} side={THREE.BackSide} dw={false} />
          </mesh>
          <mesh>
            <latheGeometry args={[DROP_PTS, 72]} />
            <Std c="#8FD6FF" r={0.55} e="#7CCBFF" ei={0.15} o={0.2} side={THREE.FrontSide} dw={false} />
          </mesh>
          <sprite position={[-0.42, 0.35, 0.75]} scale={[0.35, 0.35, 1]}>
            <spriteMaterial map={soft} color="#FFFFFF" transparent opacity={0.85} depthWrite={false} />
          </sprite>
        </group>
      ) : null}
    </>
  );
};

const EndTitle: React.FC<{at: number}> = ({at}) => {
  const f = useSceneFrame();
  if (f < at) return null;
  const s = springAt(f, at, FPS, 0.55, 14);
  const line = (txt: React.ReactNode, top: number) => (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top,
        textAlign: 'center',
        fontFamily: SANS,
        fontWeight: 900,
        fontSize: 100,
        lineHeight: 1,
        letterSpacing: '-0.01em',
        color: '#FFFFFF',
        WebkitTextStroke: `14px ${C.night}`,
        paintOrder: 'stroke fill',
        textShadow: '0 6px 0 rgba(0,0,0,0.3)',
      }}
    >
      {txt}
    </div>
  );
  return (
    <AbsoluteFill style={{scale: String(0.9 + 0.1 * s), opacity: ci(f, [at, at + 4], [0, 1]), transformOrigin: '540px 360px'}}>
      {line(
        <>
          <span style={{color: C.yellow}}>13.8</span> BILLION
        </>,
        250,
      )}
      {line('YEARS OLD', 368)}
    </AbsoluteFill>
  );
};

const YouScene: React.FC = () => {
  const f = useSceneFrame();
  const {water, person, carry, title, len} = YOU;
  const F = K.scene('you').startFrame + f;
  if (f < person) {
    const shot = shotWater(f);
    return (
      <AbsoluteFill>
        <Stage bg={WATER_BG}>
          <WaterWorld f={f} shot={shot} />
        </Stage>
        <Pill at={water + 16} x={830} y={400} text="Water" color={C.blue} size={34} target={toScreen(shot, [DROP_S * 0.86, DROP_Y + DROP_S * 0.32, 0])} />
      </AbsoluteFill>
    );
  }
  const inside = f < carry;
  const shot = inside ? shotInside(ci(f, [person, carry], [0, 1], EASE_IO)) : shotEnd(F, ci(f, [carry, len], [0, 1], EASE_IO));
  return (
    <AbsoluteFill>
      <Stage bg={SKY}>
        <Outdoors F={F} shot={shot} cut={inside} glow={1} pulse={inside ? K.scene('you').startFrame + person + 2 : undefined} />
      </Stage>
      <EndTitle at={title} />
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(11,10,36,0) 60%, rgba(11,10,36,0.32) 100%)'}} />
);

export const Sample3D: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.night}}>
    <Slot clock={K} id="hook" first mode="cut">
      <HookScene />
    </Slot>
    <Slot clock={K} id="birth" mode="cut">
      <BirthScene />
    </Slot>
    <Slot clock={K} id="fog" mode="cut">
      <FogScene />
    </Slot>
    <Slot clock={K} id="catch" mode="cut">
      <CatchScene />
    </Slot>
    <Slot clock={K} id="you" last mode="cut">
      <YouScene />
    </Slot>
    <Vignette />
    <Captions lines={K.lines} fps={FPS} look="stroke" />
    <Audio name="Mix" src={staticFile('audio/samples/story3d/mix.wav')} />
  </AbsoluteFill>
);

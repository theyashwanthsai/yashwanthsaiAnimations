import {noise3D} from '@remotion/noise';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import React, {useMemo} from 'react';
import {AbsoluteFill, random} from 'remotion';
import * as THREE from 'three';
import {Chip, Pill} from '../components/Labels';
import {useSceneFrame} from '../components/Scene';
import {ci, EASE_IO, EASE_OUT} from '../lib/anim';
import {C} from '../theme';
import {cueF, FPS, sceneLen} from '../timeline';

// CMB — "That light still fills the sky today, stretched into faint microwaves."
// story-short-3d skill: a real 3D cutaway. We sit at the center of a shell of the oldest light;
// the front wedge is cut away so you can see inside. Every pose is a function of the frame.

const R_OUT = 2;
const R_IN = 1.9;
const PHI_START = 0.75 * Math.PI; // leaves the wedge [0.25pi, 0.75pi] open toward the camera
const PHI_LEN = 1.5 * Math.PI;
const LOOK_Y = -0.58;

// flat, posterized CMB map (flat-cosmos look): seamless 3D noise sampled on the sphere
const CMB_STOPS = ['#1F3A93', '#2F6FC0', '#53B7D9', '#F4EBD0', '#F6B655', '#EE7A3A', '#C8362D'];
const makeCmbTexture = () => {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const rgb = CMB_STOPS.map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
  for (let y = 0; y < h; y++) {
    const th = (y / (h - 1)) * Math.PI;
    for (let x = 0; x < w; x++) {
      const ph = (x / w) * Math.PI * 2;
      const sx = Math.sin(th) * Math.cos(ph);
      const sy = Math.cos(th);
      const sz = Math.sin(th) * Math.sin(ph);
      const n = 0.6 * noise3D('cmb1', sx * 2.2, sy * 2.2, sz * 2.2) + 0.3 * noise3D('cmb2', sx * 5, sy * 5, sz * 5) + 0.15 * noise3D('cmb3', sx * 11, sy * 11, sz * 11);
      const v = Math.min(0.999, Math.max(0, (n * 1.25 + 1) / 2));
      const c = rgb[Math.floor(v * rgb.length)];
      const o = (y * w + x) * 4;
      img.data[o] = c[0];
      img.data[o + 1] = c[1];
      img.data[o + 2] = c[2];
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

const makeEarthTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2F6FC0';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#4FD1A5';
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.ellipse(random(`ex${i}`) * 256, 20 + random(`ey${i}`) * 88, 10 + random(`er${i}`) * 26, 6 + random(`eq${i}`) * 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

// a direction on the meridian at angle phi (three.js SphereGeometry convention)
const capRotation = (phi: number) => Math.PI + phi;

const Rig: React.FC<{frame: number; len: number}> = ({frame, len}) => {
  const {camera} = useThree();
  const az = ci(frame, [0, len], [-0.42, 0.12], EASE_IO);
  const el = ci(frame, [0, len], [0.34, 0.26], EASE_IO);
  const d = ci(frame, [0, len], [11.9, 11.2], EASE_IO);
  camera.position.set(d * Math.cos(el) * Math.sin(az), d * Math.sin(el), d * Math.cos(el) * Math.cos(az));
  camera.lookAt(0, LOOK_Y, 0);
  camera.updateProjectionMatrix();
  return null;
};

const RAYS = new Array(16).fill(0).map((_, i) => {
  // points on the back half of the inner wall (visible through the cut)
  const th = 0.35 * Math.PI + random(`rt${i}`) * 0.3 * Math.PI;
  const ph = PHI_START + 0.25 * Math.PI + random(`rp${i}`) * Math.PI;
  const p = new THREE.Vector3(-R_IN * Math.cos(ph) * Math.sin(th), R_IN * Math.cos(th), R_IN * Math.sin(ph) * Math.sin(th));
  return {p, off: random(`ro${i}`)};
});

const Scene3D: React.FC<{frame: number; len: number}> = ({frame, len}) => {
  const cmb = useMemo(makeCmbTexture, []);
  const earth = useMemo(makeEarthTexture, []);
  const rayLines = useMemo(
    () =>
      RAYS.map(({p}) => {
        const g = new THREE.BufferGeometry().setFromPoints([p, p.clone().multiplyScalar(0.07)]);
        return new THREE.Line(g, new THREE.LineBasicMaterial({color: '#FFD166', transparent: true, opacity: 0.35}));
      }),
    [],
  );
  const galaxies = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 420; i++) {
      const r = 0.45 + random(`gr${i}`) * 1.3;
      const th = Math.acos(2 * random(`gth${i}`) - 1);
      const ph = random(`gph${i}`) * Math.PI * 2;
      pts.push(r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const spin = frame * 0.004;
  const grow = ci(frame, [-8, 14], [0.86, 1], EASE_OUT);
  return (
    <>
      <Rig frame={frame} len={len} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#FFE2B8" />
      <group scale={grow} rotation={[0, spin, 0]}>
        {/* the shell of oldest light: outside, inside (dimmer), and cream caps on the cut faces */}
        <mesh>
          <sphereGeometry args={[R_OUT, 96, 64, PHI_START, PHI_LEN]} />
          <meshBasicMaterial map={cmb} side={THREE.FrontSide} />
        </mesh>
        <mesh>
          <sphereGeometry args={[R_IN, 96, 64, PHI_START, PHI_LEN]} />
          <meshBasicMaterial map={cmb} side={THREE.BackSide} color="#9B93C9" />
        </mesh>
        {[PHI_START, PHI_START + PHI_LEN].map((phi, i) => (
          <mesh key={i} rotation={[0, capRotation(phi), 0]}>
            <ringGeometry args={[R_IN, R_OUT, 64, 1, -Math.PI / 2, Math.PI]} />
            <meshBasicMaterial color={C.cream} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <points geometry={galaxies}>
          <pointsMaterial color="#C9C0FF" size={0.028} sizeAttenuation transparent opacity={0.75} />
        </points>
        {rayLines.map((l, i) => (
          <primitive key={i} object={l} />
        ))}
        {/* photons travelling inward, reddening as they stretch */}
        {RAYS.map(({p, off}, i) => {
          const u = ((frame / FPS) / 1.6 + off) % 1;
          const pos = p.clone().multiplyScalar(1 - 0.93 * u);
          const col = new THREE.Color('#FFE9A8').lerp(new THREE.Color('#E4322B'), u);
          return (
            <mesh key={`ph${i}`} position={pos}>
              <sphereGeometry args={[0.045, 12, 12]} />
              <meshBasicMaterial color={col} transparent opacity={ci(u, [0, 0.1, 0.85, 1], [0, 1, 1, 0])} />
            </mesh>
          );
        })}
      </group>
      {/* us, at the center */}
      <mesh rotation={[0.3, frame * 0.02, 0]}>
        <sphereGeometry args={[0.22, 48, 48]} />
        <meshStandardMaterial map={earth} roughness={0.7} />
      </mesh>
    </>
  );
};

// redshift, drawn: a wave whose wavelength stretches as it travels
const Chirp: React.FC<{f: number; at: number}> = ({f, at}) => {
  const show = ci(f, [at, at + 10], [0, 1], EASE_OUT);
  const pts: string[] = [];
  const x0 = 150;
  const x1 = 930;
  let phase = -f * 0.35;
  for (let x = x0; x <= x1; x += 3) {
    const u = (x - x0) / (x1 - x0);
    if (u > show) break;
    const k = 0.32 * Math.pow(0.04, u); // wavenumber shrinks ~25x across
    phase += k * 3;
    pts.push(`${x},${1298 + Math.sin(phase) * 26}`);
  }
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      <defs>
        <linearGradient id="chirp" x1="150" y1="0" x2="930" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={C.yellow} />
          <stop offset="0.5" stopColor={C.orange} />
          <stop offset="1" stopColor={C.red} stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <polyline points={pts.join(' ')} fill="none" stroke="url(#chirp)" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const CMB3D: React.FC = () => {
  const f = useSceneFrame();
  const len = sceneLen('cmb');
  const label = cueF('cmb.label', 'cmb');
  const stretch = cueF('cmb.stretch', 'cmb');
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{fov: 50, near: 0.1, far: 100}} gl={{antialias: true}}>
        <Scene3D frame={f} len={len} />
      </ThreeCanvas>
      <Pill at={10} x={790} y={1130} text="You are here" size={26} color={C.cream} target={{x: 540, y: 862}} />
      <Pill at={label} x={540} y={378} text="Cosmic microwave background" size={30} color={C.yellow} target={{x: 290, y: 606}} />
      <Chip at={label + 8} x={540} y={444} text="2.7 K · −270 °C" bg={C.cream} fg={C.ink} size={22} />
      {f >= stretch ? (
        <>
          <Chirp f={f} at={stretch} />
          <Chip at={stretch + 2} x={150} y={1356} text="Then ≈ 1 µm" align="left" size={24} caps={false} />
          <Chip at={stretch + 10} x={930} y={1356} text="Now ≈ 1 mm" align="right" size={24} bg={C.red} caps={false} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

// Writes 8 seeded film-grain tiles (256x256 grayscale PNG) to public/grain/ — no image libraries needed.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crc32, deflateSync} from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'grain');
mkdirSync(OUT, {recursive: true});

const N = 256;
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
};

for (let t = 0; t < 8; t++) {
  let s = 0x9e3779b9 ^ (t * 0x85ebca6b);
  const rand = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
  const raw = Buffer.alloc((N + 1) * N);
  for (let y = 0; y < N; y++) {
    raw[y * (N + 1)] = 0; // filter: none
    for (let x = 0; x < N; x++) {
      // sum of 3 uniforms ~ soft gaussian grain around mid-gray
      const v = (rand() + rand() + rand()) / 3;
      raw[y * (N + 1) + 1 + x] = Math.max(0, Math.min(255, Math.round(128 + (v - 0.5) * 2.2 * 128)));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(N, 0);
  ihdr.writeUInt32BE(N, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // grayscale
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, {level: 9})),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(join(OUT, `g${t}.png`), png);
}
console.log('grain tiles written to public/grain');

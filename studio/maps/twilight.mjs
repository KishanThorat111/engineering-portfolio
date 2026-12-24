/**
 * Breakwater data maps. Run `node studio/maps/twilight.mjs` from the repository.
 * Reads the horizon profiles in the existing Blender file without invoking
 * the renderer. The colour ramps are calibrated to the approved AgX output.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = new URL('../../apps/static/public/breakwater/', import.meta.url);
const scene = fileURLToPath(new URL('../scene/Breakwater.blend', import.meta.url));
const blender =
  process.env.BLENDER_BIN || 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const pi = Math.PI;
const tau = 2 * pi;
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + t * (b - a);
const smooth = (x) => x * x * (3 - 2 * x);

// Each entry is [azimuth, elevation, world height, distance]. Use the same
// reference eye for both devices so changing aspect doesn't jump the skyline.
function profiles() {
  const script = `
import bpy, json, math
scene = bpy.context.scene
scene.frame_set(1)
eye = scene.camera.matrix_world.translation
ranges = []
for index in range(4):
    obj = scene.objects["Range " + str(index)]
    peaks = []
    for vertex in list(obj.data.vertices)[1::2]:
        world = obj.matrix_world @ vertex.co
        x, y, z = world - eye
        radius = math.hypot(x, y)
        peaks.append((math.atan2(x, y), math.atan2(z, radius), world.z, radius))
    ranges.append(peaks)
print('RIDGES=' + json.dumps(ranges))
`;
  const log = execFileSync(
    blender,
    ['-b', '-t', '2', scene, '--python-exit-code', '1', '--python-expr', script],
    { encoding: 'utf8', maxBuffer: 4_000_000 },
  );
  const data = JSON.parse(log.split('RIDGES=')[1].split('\n')[0]);
  for (const ridge of data) {
    if (ridge.length < 2 || ridge.some((v, i) => i > 0 && v[0] <= ridge[i - 1][0])) {
      throw new Error('The ridge profile must sweep in increasing azimuth');
    }
  }
  return data;
}

// Extend each original arc through the back of the dome, where there was
// no authored terrain. Preserve angles exactly throughout the camera arc.
function ridgeAt(profile, azimuth) {
  const left = profile[0][0],
    right = profile.at(-1)[0];
  if (azimuth < left) azimuth += tau;
  if (azimuth > right) azimuth = mix(right, left, (azimuth - right) / (tau + left - right));
  let low = 0,
    high = profile.length - 1;
  while (high > low + 1) {
    const mid = (high + low) >> 1;
    if (profile[mid][0] < azimuth) low = mid;
    else high = mid;
  }
  const a = profile[low],
    b = profile[high];
  const f = (azimuth - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], f), mix(a[3], b[3], f)];
}

// Periodic lattice noise. Integer pitches close the texture at the seam.
function hash(x, y) {
  let n = Math.imul(x, 3284157443) ^ Math.imul(y, 1911520717);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296 - 0.5;
}
function noise(u, v, w, h) {
  const x = u * w,
    y = v * h;
  const i = Math.floor(x),
    j = Math.floor(y);
  const a = (i + w) % w,
    b = (j + h) % h;
  const c = (a + 1) % w,
    d = (b + 1) % h;
  const t = smooth(x - i);
  return mix(mix(hash(a, b), hash(c, b), t), mix(hash(a, d), hash(c, d), t), smooth(y - j));
}
const sky = [
  [-1.571, 9, 16, 25],
  [-0.11, 13, 23, 35],
  [-0.055, 52, 68, 89],
  [-0.012, 226, 183, 146],
  [0.025, 211, 167, 142],
  [0.052, 191, 145, 121],
  [0.086, 161, 119, 113],
  [0.125, 116, 94, 105],
  [0.153, 76, 73, 92],
  [0.195, 51, 57, 78],
  [0.247, 33, 44, 65],
  [0.32, 16, 31, 49],
  [0.405, 8, 21, 37],
  [0.61, 5, 16, 30],
  [0.92, 4, 13, 25],
  [1.571, 4, 13, 25],
];
const strata = [
  [16, 0.64, [73, 57, 76], [142, 91, 83]],
  [10.9, 0.58, [49, 46, 68], [128, 78, 77]],
  [6.1, 0.47, [24, 28, 41], [70, 69, 88]],
  [2.43, 0.141, [15, 24, 37], [68, 88, 109]],
];
const sunAz = Math.atan2(-0.8792, 0.4738);
const sunEl = Math.asin(0.047);
function atmosphere() {
  const width = 4096,
    height = width / 2;
  const data = Buffer.alloc(width * height * 3);
  const source = profiles();
  const ridges = Array.from({ length: width }, (_, x) =>
    source.map((p) => ridgeAt(p, tau * ((x + 0.5) / width - 0.5))),
  );
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height,
      el = (0.5 - v) * pi;
    const envelope = clamp((0.48 - el) * 7) * clamp((el + 0.05) * 24);
    const cosEl = Math.cos(el),
      sinEl = Math.sin(el);
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width,
        az = tau * (u - 0.5);
      const p = (y * width + x) * 3;
      let sample = el;
      if (envelope > 0) {
        const wind = 0.0065 * noise(u, v, 19, 20);
        const clouds =
          noise(u, v + wind, 39, 94) +
          0.54 * noise(u, v + wind, 76, 221) +
          0.28 * noise(u, v + wind, 152, 420) +
          0.12 * noise(u, v + wind, 315, 841);
        sample += clouds * 0.034 * envelope;
      }
      let k = 1;
      while (k < sky.length - 1 && sample > sky[k][0]) k++;
      const a = sky[k - 1],
        b = sky[k];
      const f = clamp((sample - a[0]) / (b[0] - a[0]));
      let r = mix(a[1], b[1], f),
        g = mix(a[2], b[2], f),
        blue = mix(a[3], b[3], f);
      if (el < 0.33 && el > -0.05) {
        const d2 = Math.max(
          0,
          2 - 2 * (cosEl * Math.cos(sunEl) * Math.cos(az - sunAz) + sinEl * Math.sin(sunEl)),
        );
        const aura = Math.exp(-d2 / 0.012),
          ray = Math.exp(-d2 / 0.00075);
        const haze = Math.exp(-d2 / 0.035);
        // Only atmospheric scatter. A separate analytic disk stays crisp in 4K.
        r += (41 * haze + 36 * aura + 23 * ray) * (1 - r / 398);
        g += 5 * haze + 22 * aura + 26 * ray;
        blue += 4 * haze + 18 * aura + 23 * ray;
      }
      if (el < 0.2 && el > -0.11) {
        for (let i = 0; i < 4; i++) {
          const [peak, radius] = ridges[x][i];
          if (el > peak + 0.001) continue;
          const [h, bias, dark, light] = strata[i];
          const z = radius * Math.tan(el) + 1.787;
          const mist = 0.125 * noise(u, v, 89, 249) + 0.061 * noise(u, v, 215, 512);
          const t = smooth(clamp(bias + 0.334 - (0.88 * z) / (h + 0.8) + mist));
          const opacity =
            clamp(((peak - el) * height) / pi + 0.5) * smooth(clamp((el + 0.105) * 18));
          r = mix(r, mix(dark[0], light[0], t), opacity);
          g = mix(g, mix(dark[1], light[1], t), opacity);
          blue = mix(blue, mix(dark[2], light[2], t), opacity);
        }
      }
      data[p] = Math.round(Math.min(255, r));
      data[p + 1] = Math.round(Math.min(255, g));
      data[p + 2] = Math.round(Math.min(255, blue));
    }
  }
  return sharp(data, { raw: { width, height, channels: 3 } });
}

function grain() {
  const n = 256;
  const values = new Float32Array(n * n);
  const data = Buffer.alloc(n * n * 3);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n;
      const bend = 0.022 * noise(u, v, 4, 8);
      values[j * n + i] =
        0.96 * noise(u, v + bend, 10, 33) +
        0.39 * noise(u, v + bend, 21, 67) +
        0.143 * noise(u, v + bend, 45, 111) +
        0.044 * noise(u, v, 69, 181);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = 2.7 * (values[j * n + ((i + n - 1) % n)] - values[j * n + ((i + 1) % n)]);
      const y = 2.3 * (values[((j + n - 1) % n) * n + i] - values[((j + 1) % n) * n + i]);
      const length = Math.hypot(x, y, 1),
        p = 3 * (j * n + i);
      data[p] = Math.round(127.5 + (127.5 * x) / length);
      data[p + 1] = Math.round(127.5 + (127.5 * y) / length);
      data[p + 2] = Math.round(127.5 + 127.5 / length);
    }
  return sharp(data, { raw: { width: n, height: n, channels: 3 } });
}

async function encode(file, source, limit) {
  for (const quality of [96, 92, 88, 85, 80, 74, 68]) {
    const buffer = await source
      .clone()
      .webp({ quality, effort: 6, smartSubsample: true })
      .toBuffer();
    if (buffer.length > limit) continue;
    await writeFile(new URL(file, out), buffer);
    console.log(file, buffer.length, 'bytes at quality', quality);
    return;
  }
  throw new Error(`${file} exceeded the ${limit}-byte allocation`);
}

await mkdir(out, { recursive: true });
await encode('sky.webp', atmosphere(), 90000);
await encode('grain.webp', grain(), 24000);

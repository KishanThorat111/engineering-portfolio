import {
  BufferAttribute,
  BufferGeometry,
  BoxGeometry,
  RingGeometry,
  Mesh,
  Group,
  ShaderMaterial,
  InterleavedBuffer,
  InterleavedBufferAttribute,
} from 'three';

type Part = {
  name: string;
  indices: Uint16Array | Uint32Array;
  pos: Float32Array;
  normals: Int8Array;
  rgb: Uint8Array;
  surface: Uint8Array;
};
export type Materials = {
  house: ShaderMaterial;
  shutter: ShaderMaterial;
  boundary: ShaderMaterial;
  glazing: ShaderMaterial;
};
export async function unpack(url: string, m: Materials) {
  const response = await fetch(url);
  if (!response.ok) throw Error('Model unavailable');
  const glb = await response.arrayBuffer();
  const worker = new Worker(new URL('./unpack.worker.ts', import.meta.url), { type: 'module' });
  try {
    const decoded = new Promise<Part[]>((resolve, reject) => {
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = (e) => reject(Error(e.message));
    });
    worker.postMessage(glb, [glb]);
    const parts = await decoded;
    const group = new Group();
    for (const part of parts) {
      const g = new BufferGeometry();
      g.setIndex(new BufferAttribute(part.indices, 1));
      g.setAttribute('position', new BufferAttribute(part.pos, 3));
      for (const [key, data] of [
        ['normal', part.normals],
        ['color', part.rgb],
        ['_surface', part.surface],
      ] as const) {
        g.setAttribute(
          key,
          new InterleavedBufferAttribute(new InterleavedBuffer(data, 4), 3, 0, true),
        );
      }
      const mat =
        part.name === 'selector'
          ? m.shutter
          : part.name === 'isolation'
            ? m.boundary
            : part.name.endsWith('Glass')
              ? m.glazing
              : m.house;
      const mesh = new Mesh(g, mat);
      mesh.name = part.name;
      group.add(mesh);
    }
    return group;
  } finally {
    worker.terminate();
  }
}

// Same coordinate system and ruled surface as studio/author/shell.py.
// This first pass can move, separate and respond before the GLB is available.
export function firstPass(mat: ShaderMaterial, shutter: ShaderMaterial, boundary: ShaderMaterial) {
  const group = new Group();
  function add(name: string, g: BufferGeometry, finish = mat) {
    const mesh = new Mesh(g, finish);
    mesh.name = name;
    group.add(mesh);
  }
  function block(name: string, x: number, y: number, z: number, w: number, d: number, h: number) {
    add(name, new BoxGeometry(w, d, h).translate(x, y, z));
  }
  // Opening the panel is possible even on a stalled detail connection.
  // These annuli follow the same tracks as the moving parts in iris.py.
  add('selector', new RingGeometry(2, 7.52, 96).translate(0, 0, 0.27), shutter);
  add('isolation', new RingGeometry(0, 7.42, 96).translate(0, 0, 0.12), boundary);
  add('isolation', new RingGeometry(3.12, 3.28, 96).translate(0, 0, 0.91), boundary);
  block('base', 0, 0, -0.425, 22.7, 13.94, 0.85);
  block('lower', 0, 0, 2.26, 18, 9.75, 4.52);
  block('lower', 0, 0, 4.69, 22, 13.08, 0.52);
  block('lower', -3.61, -5.28, 3.56, 5.07, 2.23, 0.48);
  block('upper', 0, 0, 7.85, 20.6, 11.1, 5.97);
  block('upper', 4.05, -6.19, 7.89, 4.67, 1.0, 5.8);
  for (const x of [-1, 1]) {
    block('lower', 7.8 * x, -5, 2.27, 3.32, 0.6, 4.54);
    block('upper', 8.28 * x, -5.89, 7.83, 3.56, 1.1, 5.8);
  }
  for (let i = 0; i < 9; i++)
    block('shore', 0, -7.267 - i * 0.615, -0.218 - i * 0.197, 23.88 + i * 0.84, 0.756, 0.303);
  // Keep the side return closed above the water before the cut stone arrives.
  block('shore', 0, 0, -0.932, 23.6, 14.59, 1.8);
  block('shore', 13.4, -1.8, -1.292, 3.2, 18.8, 1.04);
  block('shore', -60, -5.267, -1.218, 101, 3.45, 1.348);
  const pts: number[] = [],
    faces: number[] = [];
  const cols = 56,
    rows = 14;
  for (let k = 0; k <= rows; k++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = k / rows;
      const x = -15 + 31 * u + v * (3.5 - 6 * u),
        y = -9.16 + 17.2 * v + 2.22 * Math.sin(Math.PI * u * 1.12) * (1 - v);
      const z = 11 + (0.19 + 0.74 * u + 5.67 * u ** 4.3) * (1 - v) ** 2.6 + 0.22 * v;
      const a = pts.length / 3,
        b = 2 * (cols + 1);
      pts.push(
        x,
        y,
        z - 0.09,
        x,
        y,
        z + 0.19 + 1.8 * Math.sin(Math.PI * u) ** 0.83 + 0.72 * u + 1.04 * v,
      );
      if (i && k)
        faces.push(
          a - b - 2,
          a - 2,
          a,
          a,
          a - b,
          a - b - 2,
          a - 1,
          a - b - 1,
          a + 1,
          a + 1,
          a - b - 1,
          a - b + 1,
        );
      if (i && (k === 0 || k === rows)) faces.push(a - 2, a, a + 1, a + 1, a - 1, a - 2);
      if (k && (i === 0 || i === cols)) faces.push(a - b, a, a + 1, a + 1, a - b + 1, a - b);
    }
  }
  const roof = new BufferGeometry();
  roof.setIndex(faces);
  roof.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
  roof.computeVertexNormals();
  add('roof', roof);
  return group;
}

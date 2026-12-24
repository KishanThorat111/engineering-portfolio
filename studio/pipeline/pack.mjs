/** In-memory companion to export.py. Only the compressed asset reaches public/. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { json as parseStream } from 'node:stream/consumers';
import { MeshoptDecoder, MeshoptEncoder as codec, MeshoptSimplifier as lod } from 'meshoptimizer';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const parts = await parseStream(process.stdin);
await Promise.all([codec.ready, lod.ready]);
const destination = new URL('../../apps/static/public/breakwater/', import.meta.url);
const encoder = 'EXT_meshopt_compression';
const extensions = [encoder, 'KHR_mesh_quantization'];
const groups = new Map();
const model = {
  asset: { version: '2.0', generator: 'Breakwater | Blender and meshoptimizer' },
  extensionsUsed: extensions,
  extensionsRequired: extensions,
  scene: 0,
  scenes: [{ nodes: [] }],
  nodes: [],
  meshes: [],
  accessors: [],
  bufferViews: [],
  buffers: [{ byteLength: 0 }, { byteLength: 0, extensions: { [encoder]: { fallback: true } } }],
};

const chunks = [];
function append(bytes) {
  const offset = model.buffers[0].byteLength;
  const pad = (4 - (bytes.length % 4)) % 4;
  chunks.push(bytes, Buffer.alloc(pad));
  model.buffers[0].byteLength += bytes.length + pad;
  return offset;
}

// Small components retain the source cage. Large swept profiles and interior
// furnishings tolerate more reduction than lettering and façade silhouettes.
function simplify({ name, points, normals, indices, material }) {
  const src = Uint32Array.from(indices);
  if (src.length < 420 || name === 'base' || material.startsWith('Wet basalt')) return src;
  const positions = Float32Array.from(points);
  const [ratio, maxError] = material.startsWith('Joinery')
    ? [0.115, 0.069]
    : name === 'isolation' || name === 'selector'
      ? [0.2, 0.069]
      : name === 'roof'
        ? [0.24, 0.042]
        : material.startsWith('Visitor')
          ? [0.29, 0.027]
          : [0.54, 0.012];
  const [result] = lod.simplifyWithAttributes(
    src,
    positions,
    3,
    Float32Array.from(normals, (v) => v / 127),
    3,
    [0.003, 0.003, 0.003],
    null,
    3 * Math.round((src.length / 3) * ratio),
    maxError,
    ['Permissive', 'ErrorAbsolute'],
  );
  assert(result.length > 0, material);
  return result;
}

const byte = (n) => Math.round(255 * Math.min(1, Math.max(0, n)));
for (const part of parts) {
  const indices = simplify(part);
  const group = groups.get(part.name) || { vertices: [], indices: [] };
  const { points, normals, rgb, surface } = part;
  const remap = new Map();
  for (const index of indices) {
    if (!remap.has(index)) {
      remap.set(index, group.vertices.length);
      const offset = 3 * index;
      group.vertices.push({
        point: points.slice(offset, offset + 3).map((c) => Math.round(c * 1024) / 1024),
        normal: normals.slice(offset, offset + 3),
        color: rgb.map(byte),
        surface: surface.map(byte),
      });
    }
    group.indices.push(remap.get(index));
  }
  groups.set(part.name, group);
}

function stream(raw, count, stride, componentType, bounds = {}) {
  const index = componentType === 5123 || componentType === 5125;
  const mode = index ? 'TRIANGLES' : 'ATTRIBUTES';
  // Shared component exponents preserve the 1/1024 m grid even on the
  // 137 m breakwater and allow efficient delta coding of repeated ribs.
  const position = componentType === 5126;
  let filter = false;
  let packed = codec.encodeGltfBuffer(raw, count, stride, mode);
  if (position) {
    for (let bits = 19; bits <= 24; bits++) {
      const source = codec.encodeFilterExp(
        new Float32Array(raw.buffer),
        count,
        12,
        bits,
        'SharedComponent',
      );
      const bytes = codec.encodeGltfBuffer(source, count, stride, mode);
      if (bytes.length < packed.length) {
        packed = bytes;
        filter = true;
      }
    }
  }
  const view = {
    buffer: 1,
    byteOffset: model.buffers[1].byteLength,
    byteLength: raw.byteLength,
    target: index ? 34963 : 34962,
    ...(index ? {} : { byteStride: stride }),
    extensions: {
      [encoder]: {
        buffer: 0,
        byteOffset: append(packed),
        byteLength: packed.length,
        byteStride: stride,
        count,
        mode,
        ...(filter ? { filter: 'EXPONENTIAL' } : {}),
      },
    },
  };
  model.buffers[1].byteLength += Math.ceil(raw.byteLength / 4) * 4;
  return (
    model.accessors.push({
      bufferView: model.bufferViews.push(view) - 1,
      type: index ? 'SCALAR' : 'VEC3',
      componentType,
      count,
      ...(componentType === 5120 || componentType === 5121 ? { normalized: true } : {}),
      ...bounds,
    }) - 1
  );
}

for (const [name, group] of groups) {
  const start = model.buffers[0].byteLength;
  const indices = Uint32Array.from(group.indices);
  const [map, count] = codec.reorderMesh(indices, true, true);
  const pos = new Float32Array(count * 3);
  const normal = new Int8Array(count * 4);
  const color = new Uint8Array(count * 4);
  const surface = new Uint8Array(count * 4);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  group.vertices.forEach(({ point, normal: n, color: c, surface: s }, id) => {
    const at = map[id];
    pos.set(point, at * 3);
    normal.set(n, at * 4);
    color.set(c, at * 4);
    surface.set(s, at * 4);
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], point[k]);
      max[k] = Math.max(max[k], point[k]);
    }
  });
  const short = count < 65536;
  const idx = short ? Uint16Array.from(indices) : indices;
  const primitive = {
    attributes: {
      POSITION: stream(new Uint8Array(pos.buffer), count, 12, 5126, { min, max }),
      NORMAL: stream(new Uint8Array(normal.buffer), count, 4, 5120),
      COLOR_0: stream(color, count, 4, 5121),
      _SURFACE: stream(surface, count, 4, 5121),
    },
    indices: stream(new Uint8Array(idx.buffer), idx.length, short ? 2 : 4, short ? 5123 : 5125),
  };
  const mesh = model.meshes.push({ name, primitives: [primitive] }) - 1;
  model.scenes[0].nodes.push(model.nodes.push({ name, mesh }) - 1);
  console.log(
    name,
    count,
    'verts',
    indices.length / 3,
    'tris',
    model.buffers[0].byteLength - start,
    'bytes',
  );
}

const metadata = Buffer.from(JSON.stringify(model));
const json = Buffer.concat([metadata, Buffer.alloc((4 - (metadata.length % 4)) % 4, 32)]);
const bin = Buffer.concat(chunks);
function words(...values) {
  const data = Buffer.alloc(4 * values.length);
  values.forEach((value, i) => data.writeUInt32LE(value, i * 4));
  return data;
}
const glb = Buffer.concat([
  words(0x46546c67, 2, 28 + json.length + bin.length),
  words(json.length, 0x4e4f534a),
  json,
  words(bin.length, 0x004e4942),
  bin,
]);
// Parse the exact GLB bytes through the same Three loader as the viewer.
// This also catches an extension, stride or normalization mismatch.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const { scene } = await loader.parseAsync(
  glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
  '',
);
assert.equal(scene.children.length, groups.size);
for (const mesh of scene.children) {
  const geometry = mesh.geometry;
  const { position, normal, color, _surface: surface } = geometry.attributes;
  const source = groups.get(mesh.name);
  assert.equal(geometry.index.count, source.indices.length);
  assert(geometry.index.array.every((i) => i < position.count));
  for (const attribute of [normal, color, surface]) {
    assert.equal(attribute.itemSize, 3);
    assert.equal(attribute.count, position.count);
    assert(attribute.normalized);
  }
  const bounds = geometry.boundingBox.clone();
  geometry.computeBoundingBox();
  assert(geometry.boundingBox.equals(bounds));
  for (let i = 0; i < normal.count; ++i) {
    const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
    assert(Math.abs(length - 1) < 0.01, mesh.name);
  }
}
await mkdir(destination, { recursive: true });
await writeFile(new URL('pavilion.glb', destination), glb);
console.log(
  'pavilion.glb',
  glb.length,
  'bytes',
  [...groups.values()].reduce((n, g) => n + g.indices.length / 3, 0),
  'triangles',
);

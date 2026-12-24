/// <reference path="./decoder.d.ts" />
import { MeshoptDecoder } from 'meshopt-reference';

// The studio exporter emits exactly one indexed primitive per moving part
// with separate position, signed normal, colour and surface streams.
type View = {
  extensions: {
    EXT_meshopt_compression: {
      byteOffset: number;
      byteLength: number;
      count: number;
      byteStride: number;
      mode: string;
      filter?: string;
    };
  };
};
type Model = {
  asset: { version: string };
  bufferViews: View[];
  accessors: { bufferView: number }[];
  meshes: { name: string; primitives: [{ attributes: Record<string, number>; indices: number }] }[];
};
self.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
  const view = new DataView(data);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2)
    throw Error('Bad GLB');
  const size = view.getUint32(12, true);
  const model: Model = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, size)));
  const start = size + 28;
  const buffers: ArrayBuffer[] = [];
  function unpack(index: number) {
    const { byteOffset, byteLength, count, byteStride, mode, filter } =
      model.bufferViews[model.accessors[index]!.bufferView]!.extensions.EXT_meshopt_compression;
    const buffer = new ArrayBuffer(count * byteStride);
    MeshoptDecoder.decodeGltfBuffer(
      new Uint8Array(buffer),
      count,
      byteStride,
      new Uint8Array(data, start + byteOffset, byteLength),
      mode,
      filter,
    );
    buffers.push(buffer);
    return { buffer, byteStride };
  }
  const parts = model.meshes.map(({ name, primitives: [{ attributes, indices }] }) => {
    const idx = unpack(indices);
    const pos = new Float32Array(unpack(attributes.POSITION!).buffer);
    if (!pos.every((n) => Number.isFinite(n) && Math.abs(n) < 400))
      throw Error('Invalid position stream');
    return {
      name,
      indices: idx.byteStride === 2 ? new Uint16Array(idx.buffer) : new Uint32Array(idx.buffer),
      pos,
      normals: new Int8Array(unpack(attributes.NORMAL!).buffer),
      rgb: new Uint8Array(unpack(attributes.COLOR_0!).buffer),
      surface: new Uint8Array(unpack(attributes._SURFACE!).buffer),
    };
  });
  self.postMessage(parts, { transfer: buffers });
};

// Запись сетки в GLB (для приложения — со сжатием meshopt, для отладки — без).
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { vertexNormals } from './mesh.mjs';

export async function writeGlb(io, file, { position, normal, uv, edge, indices }, compress = false) {
  const doc = new Document();
  const buf = doc.createBuffer();
  const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buf);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', acc('VEC3', position))
    .setAttribute('NORMAL', acc('VEC3', normal ?? vertexNormals(position, indices)))
    .setIndices(acc('SCALAR', indices));
  if (uv) prim.setAttribute('TEXCOORD_0', acc('VEC2', uv));
  if (edge) prim.setAttribute('_EDGE', acc('SCALAR', edge));
  doc.createScene().addChild(doc.createNode('body').setMesh(doc.createMesh('body').addPrimitive(prim)));
  if (compress) {
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 14, quantizeGeneric: 12 }));
  }
  await io.write(file, doc);
}

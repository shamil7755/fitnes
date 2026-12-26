// Запись сетки в GLB (для приложения — со сжатием meshopt, для отладки — без).
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { vertexNormals } from './mesh.mjs';

const pack = (doc, opt = {}) => {
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  return doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 14, quantizeGeneric: 12, ...opt }));
};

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
  if (compress) await pack(doc);
  await io.write(file, doc);
}

/** Фигура со скелетом: узлы — суставы в позе покоя, сетка — в позе сборки (bind). */
export async function writeRigGlb(io, file, { position, normal, uv, edge, indices, joints, weights }, { rig, bind }) {
  const doc = new Document();
  const buf = doc.createBuffer();
  const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buf);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', acc('VEC3', position)).setAttribute('NORMAL', acc('VEC3', normal))
    .setAttribute('TEXCOORD_0', acc('VEC2', uv)).setAttribute('_EDGE', acc('SCALAR', edge))
    .setAttribute('JOINTS_0', acc('VEC4', joints)).setAttribute('WEIGHTS_0', acc('VEC4', weights))
    .setIndices(acc('SCALAR', indices));
  const nodes = rig.joints.map((j) => doc.createNode(j.name).setTranslation(j.offset.toArray()));
  rig.joints.forEach((j, i) => j.parent >= 0 && nodes[j.parent].addChild(nodes[i]));
  const ibm = new Float32Array(rig.joints.length * 16);
  bind.forEach((m, i) => m.clone().invert().toArray(ibm, i * 16));
  const skin = doc.createSkin('body').setSkeleton(nodes[0]).setInverseBindMatrices(acc('MAT4', ibm));
  for (const n of nodes) skin.addJoint(n);
  const body = doc.createNode('body').setMesh(doc.createMesh('body').addPrimitive(prim)).setSkin(skin);
  doc.createScene().addChild(nodes[0]).addChild(body);
  await pack(doc, { quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeGeneric: 10, quantizeWeight: 8 });
  await io.write(file, doc);
}

// Explorers & Pirates pieces for the 3D board (board3d.js calls these): pirate lairs, cargo labels.
// Simple toy-like shapes; the toon style recolours them like every other piece.
import * as THREE from 'three';

const mats = new Map();
function mat(color, rough = 0.8) {
  const k = color + rough;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true }));
  return mats.get(k);
}
const geo = {
  deck: new THREE.CylinderGeometry(0.34, 0.38, 0.08, 6),
  tent: new THREE.ConeGeometry(0.2, 0.26, 4),
  hut: new THREE.BoxGeometry(0.22, 0.14, 0.2),
  pole: new THREE.CylinderGeometry(0.014, 0.018, 0.52, 6),
  flag: new THREE.BoxGeometry(0.2, 0.12, 0.01),
  skull: new THREE.SphereGeometry(0.026, 6, 4),
  barrel: new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8),
};
function part(g, geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}

// an uncaptured pirate lair: a wooden deck, a hut with a dark roof, a black flag with a skull, barrels
export function makeLair() {
  const g = new THREE.Group();
  part(g, geo.deck, mat('#7a5634'), 0, 0.04, 0);
  part(g, geo.hut, mat('#9a6b3f'), -0.06, 0.15, 0.02);
  part(g, geo.tent, mat('#2a2a30'), -0.06, 0.35, 0.02).rotation.y = Math.PI / 4;
  part(g, geo.pole, mat('#3b2a1c'), 0.17, 0.34, -0.1);
  part(g, geo.flag, mat('#111114', 0.95), 0.27, 0.53, -0.1);
  part(g, geo.skull, mat('#f2efe6', 0.5), 0.27, 0.53, -0.092);
  part(g, geo.barrel, mat('#6b4423'), 0.16, 0.13, 0.15);
  part(g, geo.barrel, mat('#6b4423'), 0.24, 0.13, 0.07);
  g.scale.setScalar(1.25);
  return g;
}

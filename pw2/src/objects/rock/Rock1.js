import * as THREE from 'three';

export class Rock1 extends THREE.Mesh {

  constructor(seed = 0) {
    const size = 1.5;
    const geometry = new THREE.IcosahedronGeometry(size, 3);
    // Pass the seed so each rock can have a different, deterministic variation
    Rock1.applySmoothNoise(geometry, 1.0, seed);
      const material = new THREE.MeshStandardMaterial({ color: 0x888888, flatShading: true });
      super(geometry, material);
  }

static applySmoothNoise(geometry, factor, seed = 0) {
  const pos = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const freq = 2.0; 
  const amp = factor * (0.15 + seed * 0.25);
  const phase = seed * 10.0;

  for (let i = 0; i < pos.count; i++) {
    vertex.fromBufferAttribute(pos, i);
    normal.copy(vertex).normalize();

    const noise =
      Math.sin(vertex.x * freq + vertex.y * freq + phase) * amp +
      Math.cos(vertex.y * freq + vertex.z * freq + phase * 0.5) * amp * 0.5;

    vertex.addScaledVector(normal, noise);
    pos.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  geometry.computeVertexNormals();
}


}

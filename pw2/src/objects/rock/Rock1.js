import * as THREE from 'three';

export class Rock1 extends THREE.Mesh {

  constructor(seed = 0, textureHelper = null) {
    const size = 1.5;
    const geometry = new THREE.SphereGeometry(size, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    Rock1.applySmoothNoise(geometry, 1.0, seed);

    const material = new THREE.MeshStandardMaterial({
      color: 0x888888,
      flatShading: true,
      side: THREE.DoubleSide
    });
    super(geometry, material);
    if (textureHelper) {
      textureHelper.applyTextureToMaterial(material, 'rock', {
        bumpMap: 'rock',
        bumpScale: 0.3
      });
    }

    this.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    // Add a flat circular cap at y=0 so the bottom is closed and won't show interior
    const capGeom = new THREE.CircleGeometry(size, 16);
    capGeom.rotateX(-Math.PI / 2); // align to XZ plane
    const cap = new THREE.Mesh(capGeom, material);
    cap.position.y = 0; // sit at the equator / ground plane
    cap.renderOrder = 1;
    this.add(cap);

    // Store reference to bump map for toggling
    this.bumpTexture = material.bumpMap;
    this.setTextureEnabled(true); // Default to enabled (will be updated by Contents)
  }

  setTextureEnabled(enabled) {
    if (this.material) {
      this.material.bumpMap = enabled ? this.bumpTexture : null;
      this.material.needsUpdate = true;
    }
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
      // Prevent any vertex from going below y=0 so the rock won't intersect the terrain
      if (vertex.y < 0) vertex.y = 0;
      pos.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }

    geometry.computeVertexNormals();
  }


}

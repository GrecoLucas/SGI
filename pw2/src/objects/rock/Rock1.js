import * as THREE from 'three';

export class Rock1 extends THREE.Group {
  constructor({
    position = new THREE.Vector3(0, 0, 0),
    size = 1,
    color = 0x888888,
    segments = 1, // number of sub-blocks to merge
    tilt = 0.4
  } = {}) {
    super();

    // Create several box pieces for a more natural cluster
    for (let i = 0; i < segments; i++) {
      const piece = this.#createPiece(size, color, tilt);
      piece.position.x += (Math.random() - 0.5) * size * 0.6;
      piece.position.z += (Math.random() - 0.5) * size * 0.6;
      this.add(piece);
    }

    this.position.copy(position);
  }

  // Private method that generates one “irregular box”
  #createPiece(size, color, tilt) {
    const geometry = new THREE.BoxGeometry(
      size * (0.6 + Math.random() * 0.6),
      size * (0.8 + Math.random() * 1.0),
      size * (0.6 + Math.random() * 0.6)
    );

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 1,
      metalness: 0
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.y = Math.random() * Math.PI;
    mesh.rotation.z = (Math.random() - 0.5) * tilt; // tilt around z-axis
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }
}

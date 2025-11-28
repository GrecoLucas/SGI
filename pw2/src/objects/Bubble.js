import * as THREE from 'three';

// Bubble class that creates a simple bubble mesh with parameterized size and automatic upward movement
class Bubble extends THREE.Object3D {

    /**
     * @param {number} size - size of the bubble
     * @param {number} maxHeight - maximum height before resetting
     */
    constructor(size = 0.05, maxHeight = 15) {
        super();

        this.size = Math.random() * 0.1 + size;
        this.maxHeight = maxHeight;

        // Create bubble geometry and material
        // MIGHT REDUCE OVERLOAD ON RENDERING BY AVOIDING CREATING A NEW MESH FOR EACH BUBBLE
        const geometry = new THREE.SphereGeometry(this.size, 16, 16);
        const material = new THREE.MeshPhongMaterial({
            color: 0x99ccff,
            transparent: true,
            opacity: 0.4,
            shininess: 100,
            specular: 0xaaaaaa,
            side: THREE.DoubleSide
        });

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this.add(this.mesh);

    // Upward speed
    this.speed = 0.008 + Math.random() * 0.02;
    }

    // Update bubble position
    update() {
        this.position.y += this.speed;
        if (this.position.y > this.maxHeight) {
            this.position.y = 0;
            this.position.x = -(Math.random() * 0.5) + 0.025;
            this.position.z = -(Math.random() * 0.5) + 0.025;
        }
    }
}

export { Bubble };
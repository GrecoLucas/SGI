import * as THREE from 'three';
// import { degToRad } from '../src/utils/utils.js';

// Loading module from “http://127.0.0.1:5500/pw2/src/src/utils/utils.js” was blocked because of a disallowed MIME type (“text/html”).
// import { degToRad } from 'three';
// import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/'
// Uncaught TypeError: The specifier “three/src/math/MathUtils.js” was a bare specifier, but was not remapped to anything. Relative module specifiers must start with “./”, “../” or “/”.

export default class ComplexFish extends THREE.Object3D {

    constructor(scale_factor = 1) {
        super();



        // // Load the texture
        // const leatherTexture = this.textureLoader.load('./textures/white_leather.jpg');

        // // Ensure wrapping is set to repeat
        // leatherTexture.wrapS = THREE.RepeatWrapping;
        // leatherTexture.wrapT = THREE.RepeatWrapping;

        // // Repeat the texture 4 times horizontally and 4 times vertically
        // leatherTexture.repeat.set(1, 1);

        // this.seatMaterial = new THREE.MeshStandardMaterial({
        //     map: leatherTexture,
        //     roughness: 0.8
        // });
        const geometry = new THREE.BufferGeometry();

        const headLength = 1;
        const headHeight = 1.3;
        const headWidth = 1.6;

        const bodyLength = 4;

        const finHeight = 1;
        const findLength = 1;

        const vertices = new Float32Array([
            0, 0, 0, // v0
            -headLength, headHeight / 2, 0, // v1
            -headLength, 0, headWidth / 2, // v2
            -headLength, 0, -headWidth / 2, // v3
            -headLength, -headHeight / 2, 0, // v4
            -bodyLength, 0, 0, // v5
            -headLength - bodyLength - findLength, finHeight, 0, // v6
            -headLength - bodyLength - findLength / 2, 0, 0, // v7 
            -headLength - bodyLength - findLength, -finHeight, 0, // v8 
        ]);

        this.originalVertices = new Float32Array(vertices);

        const indices = [
            0, 1, 2,
            0, 1, 3,
            0, 2, 4,
            0, 4, 3,
            2, 4, 5,
            1, 2, 5,
            1, 3, 5,
            5, 4, 3,
            5, 6, 7,
            5, 7, 8,

        ];

        geometry.setIndex(indices);
        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({
            color: 0x0099ff,
            side: THREE.DoubleSide,
            metalness: 0.1, // How metallic the surface is
            roughness: 0.5, // How rough the surface is
            flatShading: true // <-- Add this line
        });


        this.mesh = new THREE.Mesh(geometry, material);
        this.add(this.mesh);

        // Build the components
        // this.buildHead();
        // this.buildBody();
        // this.buildFins();

        // Scale the entire object
        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

        // keep a temp vector
        this._tmpVec = new THREE.Vector3();

    }

    applyBoidForces(accel, dt, info = {}) {
        // info.params may contain maxSpeed
        const params = info.params || {};
        const maxSpeed = params.maxSpeed || 1.0;

        const v = this.userData.velocity;
        // integrate acceleration (steering) -> velocity
        v.addScaledVector(accel, dt);
        // clamp speed
        if (v.lengthSq() > maxSpeed * maxSpeed) v.setLength(maxSpeed);
        // integrate position
        this.position.addScaledVector(v, dt);

        // orient fish to velocity smoothly
        if (v.lengthSq() > 1e-6) {
            // compute a forward target position and lookAt it
            const target = this._tmpVec.copy(this.position).add(v);
            this.lookAt(target);
        }
    }
    
    update(time) {
        // Get the geometry's position attribute
        const positions = this.mesh.geometry.attributes.position;

        // Define our animation parameters
        const amplitude = 0.2;  // How far it moves side-to-side
        const speed = 3;        // How fast it wobbles
        const frequency = 1;    // How many "bends" in the body (lower = wider bends)

        // Loop through every vertex in the geometry
        for (let i = 0; i < positions.count; i++) {

            // Get the original (x, z) coordinates for this vertex
            const originalX = this.originalVertices[i * 3];
            const originalZ = this.originalVertices[i * 3 + 2];

            // Calculate the wobble using a sine wave.
            // The wobble depends on:
            // 1. time: To make it move
            // 2. originalX: So the wobble travels down the fish's body
            const wobble = Math.sin(originalX * frequency + time * speed) * amplitude;

            // Apply the wobble to the vertex's Z-axis (side-to-side)
            positions.setZ(i, originalZ + wobble);
        }

        // --- VERY IMPORTANT ---
        // Tell three.js that the vertex positions need to be updated
        positions.needsUpdate = true;

        // We also need to re-calculate the normals if we're not using flat shading
        // Since we ARE using flat shading, this is less critical,
        // but it's good practice if you ever turn flat shading off.
        this.mesh.geometry.computeVertexNormals();
    }
}

export { ComplexFish };

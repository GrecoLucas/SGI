import * as THREE from 'three';

// Loading module from “http://127.0.0.1:5500/pw2/src/src/utils/utils.js” was blocked because of a disallowed MIME type (“text/html”).
// import { degToRad } from 'three';
// import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/'
// Uncaught TypeError: The specifier “three/src/math/MathUtils.js” was a bare specifier, but was not remapped to anything. Relative module specifiers must start with “./”, “../” or “/”.

export default class ComplexFish extends THREE.Object3D {

    constructor(scale_factor = 1) {
        super();

        this.geometry = new THREE.BufferGeometry();

        this.headLength = 1;
        this.headHeight = 1.3;
        this.headWidth = 1.6;

        this.bodyLength = 4;

        this.finHeight = 1;
        this.finLength = 1;

        const vertices = new Float32Array([
            0, 0, 0, // v0
            -this.headLength, this.headHeight / 2, 0, // v1
            -this.headLength, 0, this.headWidth / 2, // v2
            -this.headLength, 0, -this.headWidth / 2, // v3
            -this.headLength, -this.headHeight / 2, 0, // v4
            -this.bodyLength, 0, 0, // v5
            -this.headLength - this.bodyLength - this.finLength, this.finHeight, 0, // v6
            -this.headLength - this.bodyLength - this.finLength / 2, 0, 0, // v7 
            -this.headLength - this.bodyLength - this.finLength, -this.finHeight, 0, // v8 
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

        this.createDorsalFin();

        this.geometry.setIndex(indices);
        this.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        this.geometry.computeVertexNormals();

        this.material = new THREE.MeshStandardMaterial({
            color: 0x0099ff,
            side: THREE.DoubleSide,
            metalness: 0.1, // How metallic the surface is
            roughness: 0.5, // How rough the surface is
            flatShading: true // <-- Add this line
        });


        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.add(this.mesh);

        // Build the components
        // this.buildHead();
        // this.buildBody();
        // this.buildFins();

        // Scale the entire object
        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

    }

    updateGeometry(headLength, headHeight, headWidth, bodyLength, finHeight, finLength, dorsalFinHeight) {

        // 1. Update the instance properties
        this.headLength = headLength;
        this.headHeight = headHeight;
        this.headWidth = headWidth;
        this.bodyLength = bodyLength;
        this.finHeight = finHeight;
        this.finLength = finLength;
        this.dorsalFinHeight = dorsalFinHeight; // Store this, even if not used yet

        // 2. Recalculate the vertices array
        // (This is the same logic from your original constructor)
        const vertices = [
            0, 0, 0, // v0
            -this.headLength, this.headHeight / 2, 0, // v1
            -this.headLength, 0, this.headWidth / 2, // v2
            -this.headLength, 0, -this.headWidth / 2, // v3
            -this.headLength, -this.headHeight / 2, 0, // v4
            -this.bodyLength, 0, 0, // v5
            -this.headLength - this.bodyLength - this.finLength, this.finHeight, 0, // v6
            -this.headLength - this.bodyLength - this.finLength / 2, 0, 0, // v7 
            -this.headLength - this.bodyLength - this.finLength, -this.finHeight, 0, // v8 
        ];

        // (Note: Your vertex list doesn't seem to use dorsalFinHeight yet, 
        // but you can now easily add it to your calculations here!)

        // 3. Get the geometry's position attribute
        const positionAttribute = this.geometry.getAttribute('position');

        // 4. Update the attribute's underlying array
        positionAttribute.set(vertices);

        // 5. !!! CRITICAL !!! Tell Three.js that the attribute has changed
        positionAttribute.needsUpdate = true;

        // 6. (Optional but good practice) Re-compute normals and bounds
        this.geometry.computeVertexNormals();
        this.geometry.computeBoundingSphere();
    }

    createDorsalFin() {
        const finGeometry = new THREE.BufferGeometry();


        this.dorsalFinHeight = 0.7; // You can adjust this value for fin height

        // --- Setup from before ---
        // Define the two points of the line (fish's topline)
        const x1 = -this.headLength;
        const y1 = this.headHeight / 2;
        const x2 = -this.bodyLength;
        const y2 = 0;

        // Calculate the slope of the line
        const slope = (y2 - y1) / (x2 - x1);

        // --- Fin base points ---
        const finX1 = -this.bodyLength / 3;
        const yLocationOfFirstFinTouchPoint = y1 + slope * (finX1 - x1);

        const finX2 = -this.bodyLength / 1.2;
        const yLocationOfSecondFinTouchPoint = y1 + slope * (finX2 - x1);

        // 1. Define a height for the fin. 
        //    (You should add `dorsalFinHeight` as a property to your fish class)
        const dorsalFinHeight = this.dorsalFinHeight || 1.2; // Uses class property or 1.2 as default

        // 2. Calculate the tip's X-coordinate (midpoint of the base)
        const finTipX = (finX1 + finX2) / 2;

        // 3. Find the Y-coordinate on the fish's body at that X-midpoint
        const finTipBaseY = y1 + slope * (finTipX - x1);

        // 4. Calculate the final Y-coordinate for the tip
        const finTipY = finTipBaseY + dorsalFinHeight;


        console.log("yLocationOfFirstFinTouchPoint: ", yLocationOfFirstFinTouchPoint);
        console.log("yLocationOfSecondFinTouchPoint: ", yLocationOfSecondFinTouchPoint);
        console.log("finTipX: ", finTipX);
        console.log("finTipY: ", finTipY);

        const finVertices = new Float32Array([
            // Base of the fin
            finX1, yLocationOfFirstFinTouchPoint, 0.1, // v0 (front-bottom-right)
            finX1, yLocationOfFirstFinTouchPoint, -0.1, // v1 (front-bottom-left)
            finX2, yLocationOfSecondFinTouchPoint, 0.05, // v2 (back-bottom-right)
            finX2, yLocationOfSecondFinTouchPoint, -0.05, // v3 (back-bottom-left)

            // Tip of the fin
            finTipX, finTipY, 0.0,  // v4 (top-tip)
        ]);

        // Define the triangles (faces)
        const finIndices = [
            // Right face
            0, 2, 4,
            // Left face
            1, 4, 3,
            // Front face (two triangles)
            0, 4, 1,
            // Back face (two triangles)
            2, 3, 4,
            // Bottom face (two triangles)
            0, 3, 2,
            0, 1, 3
        ];

        finGeometry.setIndex(finIndices);
        finGeometry.setAttribute('position', new THREE.BufferAttribute(finVertices, 3));
        finGeometry.computeVertexNormals();

        // Create the mesh using the same material as the body
        const finMesh = new THREE.Mesh(finGeometry, this.material);

        // Set shadows for the fin
        finMesh.castShadow = true;
        finMesh.receiveShadow = true;

        // Add the fin mesh to the main object
        this.add(finMesh);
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

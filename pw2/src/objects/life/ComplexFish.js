import * as THREE from 'three';
export default class ComplexFish extends THREE.Object3D {

    constructor(scale_factor = 1) {
        super();

        // Movement / steering state
        this.targetPosition = null;            // THREE.Vector3 or null
        this.moveSpeed = 6.0;                  // units per second
        this.turnSpeed = 6.0;                  // slerp factor 
        this.arrivalThreshold = 0.5;           // distance to consider "arrived"

        // internal temp vectors to avoid allocations
        this._dir = new THREE.Vector3();
        this._forward = new THREE.Vector3();
        this._tmpQuat = new THREE.Quaternion();

        // steering temporaries
        this._tmp = { steer: new THREE.Vector3(), sum: new THREE.Vector3() };

        // physics-like state for steering integration
        this.velocity = new THREE.Vector3();

        // increased speed/force so individual fishes move noticeably faster
        this.maxSpeed = 6.0;   // units / second (was 5.0)
        this.maxForce = 3.0;    // steering force (was 3.0)
        this.turnSpeed = 2.0;   // allow faster turning when moving quicker
        this.arrivalThreshold = 0.8; // larger arrival to avoid jitter

        // --- 1. Set default geometry properties ---
        this.headLength = 1.0;
        this.headHeight = 1.3;
        this.headWidth = 1.6;
        this.bodyLength = 4.0;
        this.finHeight = 1.0;
        this.finLength = 1.0;
        this.dorsalFinHeight = 0.7;

        // --- 2. Setup single, unified geometry ---
        // We will merge the body (9 vertices) and fin (5 vertices)
        const numVertices = 9 + 5; // 14 vertices total
        this.geometry = new THREE.BufferGeometry();

        // Buffers to hold vertex data
        this.vertices = new Float32Array(numVertices * 3);
        this.originalVertices = new Float32Array(numVertices * 3);

        // --- Define ALL indices together ---
        // Body indices (0-8)
        const bodyIndices = [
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

        // Fin indices (0-4), offset by 9 (the number of body vertices)
        const finIndices = [
            // Original: [0, 2, 4, 1, 4, 3, 0, 4, 1, 2, 3, 4, 0, 3, 2, 0, 1, 3]
            // Add 9 to each index
            (0 + 9), (2 + 9), (4 + 9), // 9, 11, 13
            (1 + 9), (4 + 9), (3 + 9), // 10, 13, 12
            (0 + 9), (4 + 9), (1 + 9), // 9, 13, 10
            (2 + 9), (3 + 9), (4 + 9), // 11, 12, 13
            (0 + 9), (3 + 9), (2 + 9), // 9, 12, 11
            (0 + 9), (1 + 9), (3 + 9)  // 9, 10, 12
        ];

        const palettes = [
            { name: 'blue', h: 210 / 360, s: 0.65, l: 0.45 },
            { name: 'purple', h: 270 / 360, s: 0.65, l: 0.30 },
            { name: 'pink', h: 330 / 360, s: 0.70, l: 0.48 },
            { name: 'orange', h: 25 / 360, s: 0.75, l: 0.45 },
            { name: 'red', h: 10 / 360, s: 0.70, l: 0.40 },
            { name: "pink", h: 330 / 360, s: 0.70, l: 0.48 }
        ];

        this.geometry.setIndex([...bodyIndices, ...finIndices]);
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.vertices, 3));

        // pick a random palette entry and create a THREE.Color from HSL
        const pick = palettes[Math.floor(Math.random() * palettes.length)];
        const color = new THREE.Color().setHSL(pick.h, pick.s, pick.l);

        // --- 3. Setup Material and Mesh ---
        this.material = new THREE.MeshStandardMaterial({
            color: color,
            side: THREE.DoubleSide,
            metalness: 0.1,
            roughness: 0.5,
            flatShading: true
        });

        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.add(this.mesh);

        // --- 4. Scale and Shadow ---
        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

        // --- 5. Build the initial geometry ---
        // This replaces the repeated code from the constructor
        this._buildGeometry();
    }


    setTarget(pos) {
        if (!pos) { this.targetPosition = null; return; }
        this.targetPosition = pos.clone();
    }    

    clearTarget() {
        this.targetPosition = null;
    }

    // Clamp vector length to maxLen 
    limitVector(v, maxLen) {
        const l2 = v.lengthSq();
        if (l2 > maxLen * maxLen) v.multiplyScalar(maxLen / Math.sqrt(l2));
        return v;
    }

    // Seek helper 
    seek(target, arrivalRadius = 0) {
        const desired = this._tmp.sum.subVectors(target, this.position);
        const dist = desired.length();
        if (dist < 1e-5) {
            this._tmp.steer.set(0, 0, 0);
            return this._tmp.steer;
        }
        let desiredSpeed = this.maxSpeed;
        if (arrivalRadius > 0 && dist < arrivalRadius) {
            desiredSpeed = this.maxSpeed * (dist / arrivalRadius);
        }
        desired.multiplyScalar(1 / dist).multiplyScalar(desiredSpeed);
        // steer = desired - currentVel
        const steer = this._tmp.steer.subVectors(desired, this.velocity);
        return this.limitVector(steer, this.maxForce);
    }

    /**
     * Integrate steering & move the fish. Call from Contents with delta seconds.
     * Automatically cycles through userData.targets if available.
     */
    stepMovement(delta) {
    if (delta <= 0) return;
    const dt = Math.min(Math.max(delta, 0.005), 0.06);

        // if no current target, try to get next from userData.targets (auto-cycle)
        if (!this.targetPosition) {
            const targets = this.userData.targets;
            if (Array.isArray(targets) && targets.length > 0) {
                const idx = (this.userData._targetIndex || 0) % targets.length;
                this.setTarget(targets[idx].clone());
            } else {
                return; // no target and no targets list
            }
        }

        // compute steering in world space (returns limited steer)
        const steer = this.seek(this.targetPosition, this.arrivalThreshold);

        // faster acceleration toward maxSpeed.
        this.velocity.addScaledVector(steer, dt);
        // apply milder damping so the fish retain speed more easily
        this.velocity.multiplyScalar(0.985);
        this.limitVector(this.velocity, this.maxSpeed);

        // integrate position
        this.position.addScaledVector(this.velocity, dt);

        // face direction: align local +X to velocity (ComplexFish forward is +X)
        if (this.velocity.lengthSq() > 1e-6) {
            this._forward.copy(this.velocity).normalize();
            const desiredQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), this._forward);
            // smaller slerp step for smoother turning
            this.quaternion.slerp(desiredQuat, Math.min(1, this.turnSpeed * dt));
        }

        // arrival check: advance to next target in cycle
        const dist = this.position.distanceTo(this.targetPosition);
        if (dist < this.arrivalThreshold) {
            this.clearTarget();
            // advance index for next call
            const targets = this.userData.targets;
            if (Array.isArray(targets) && targets.length > 0) {
                const current = this.userData._targetIndex || 0;
                this.userData._targetIndex = (current + 1) % targets.length;
            }
        }
    }


    /**
     * Public method called by the GUI.
     * It updates the properties and triggers a geometry rebuild.
     */
    updateGeometry(headLength, headHeight, headWidth, bodyLength, finHeight, finLength, dorsalFinHeight) {
        // 1. Update the instance properties
        this.headLength = headLength;
        this.headHeight = headHeight;
        this.headWidth = headWidth;
        this.bodyLength = bodyLength;
        this.finHeight = finHeight;
        this.finLength = finLength;
        this.dorsalFinHeight = dorsalFinHeight;

        // 2. Rebuild the geometry with new properties
        this._buildGeometry();
    }

    /**
     * Private method to calculate all vertices and update the BufferGeometry.
     * This is the single source of truth for the fish's shape.
     */
    _buildGeometry() {
        const v = this.vertices; // Get a reference to the vertex array

        // --- 1. Recalculate Body Vertices (Indices 0-8) ---
        v[0] = 0; v[1] = 0; v[2] = 0; // v0
        v[3] = -this.headLength; v[4] = this.headHeight / 2; v[5] = 0; // v1
        v[6] = -this.headLength; v[7] = 0; v[8] = this.headWidth / 2; // v2
        v[9] = -this.headLength; v[10] = 0; v[11] = -this.headWidth / 2; // v3
        v[12] = -this.headLength; v[13] = -this.headHeight / 2; v[14] = 0; // v4
        v[15] = -this.bodyLength; v[16] = 0; v[17] = 0; // v5
        v[18] = -this.headLength - this.bodyLength - this.finLength; v[19] = this.finHeight; v[20] = 0; // v6
        v[21] = -this.headLength - this.bodyLength - this.finLength / 2; v[22] = 0; v[23] = 0; // v7 
        v[24] = -this.headLength - this.bodyLength - this.finLength; v[25] = -this.finHeight; v[26] = 0; // v8 

        // --- 2. Recalculate Fin Vertices (Indices 9-13) ---
        const x1 = -this.headLength;
        const y1 = this.headHeight / 2;
        const x2 = -this.bodyLength;
        const y2 = 0;

        // ** FIX for NaN Bug **
        // Prevent division by zero if headLength and bodyLength are equal.
        let slope = 0; // Default to a flat slope if they are equal
        if (Math.abs(x2 - x1) > 0.0001) { // Use an epsilon check for float comparison
            slope = (y2 - y1) / (x2 - x1);
        }

        const finX1 = -this.bodyLength / 3;
        const yLocationOfFirstFinTouchPoint = y1 + slope * (finX1 - x1);
        const finX2 = -this.bodyLength / 1.2;
        const yLocationOfSecondFinTouchPoint = y1 + slope * (finX2 - x1);

        const finTipX = (finX1 + finX2) / 2;
        const finTipBaseY = y1 + slope * (finTipX - x1);
        const finTipY = finTipBaseY + this.dorsalFinHeight; // Use the class property

        // v9 (fin base front-right)
        v[27] = finX1; v[28] = yLocationOfFirstFinTouchPoint; v[29] = 0.1;
        // v10 (fin base front-left)
        v[30] = finX1; v[31] = yLocationOfFirstFinTouchPoint; v[32] = -0.1;
        // v11 (fin base back-right)
        v[33] = finX2; v[34] = yLocationOfSecondFinTouchPoint; v[35] = 0.05;
        // v12 (fin base back-left)
        v[36] = finX2; v[37] = yLocationOfSecondFinTouchPoint; v[38] = -0.05;
        // v13 (fin tip)
        v[39] = finTipX; v[40] = finTipY; v[41] = 0.0;

        // --- 3. Update the geometry attribute ---
        const positionAttribute = this.geometry.getAttribute('position');

        // ** FIX for TypeScript Error **
        // Check if it's the expected attribute type before calling .set()
        if (positionAttribute instanceof THREE.InterleavedBufferAttribute) {
            console.error("Fish geometry has an unexpected InterleavedBufferAttribute. Cannot update.");
            return;
        }

        // Update the attribute's underlying array
        positionAttribute.set(this.vertices);

        // Tell Three.js that the attribute has changed
        positionAttribute.needsUpdate = true;

        // --- 4. Update the originalVertices for the animation ---
        // ** FIX for Animation Bug **
        // This ensures the animation always uses the new, correct base shape
        this.originalVertices.set(this.vertices);

        // --- 5. Re-compute normals and bounds ---
        this.geometry.computeVertexNormals();
        this.geometry.computeBoundingSphere();
    }

    /**
     * Animation loop logic.
     */
    update(time) {
        // Get the geometry's position attribute
        const positions = this.mesh.geometry.attributes.position;

        // Define our animation parameters
        const amplitude = 0.2;  // How far it moves side-to-side
        const speed = 3;        // How fast it wobbles
        const frequency = 1;    // How many "bends" in the body

        // Loop through every vertex in the geometry
        for (let i = 0; i < positions.count; i++) {

            // Get the *original* (x, z) coordinates for this vertex
            // This now correctly reads from the most recent base shape
            const originalX = this.originalVertices[i * 3];
            const originalZ = this.originalVertices[i * 3 + 2];

            // Calculate the wobble
            const wobble = Math.sin(originalX * frequency + time * speed) * amplitude;

            // Apply the wobble to the vertex's Z-axis (side-to-side)
            // We use .setZ() which is a helper on BufferAttribute
            positions.setZ(i, originalZ + wobble);
        }

        // Tell three.js that the vertex positions need to be updated
        positions.needsUpdate = true;

        // Re-calculate normals if you're not using flat shading.
        // It's good practice to keep this, though flatShading makes it less critical.
        this.mesh.geometry.computeVertexNormals();
    }
}

export { ComplexFish };


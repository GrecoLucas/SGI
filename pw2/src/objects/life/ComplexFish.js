import * as THREE from 'three';

export default class ComplexFish extends THREE.Object3D {

    constructor(scale_factor = 1) {
        super();

        // --- 1. Set default geometry properties ---
        this.headLength = 1.0;
        this.headHeight = 1.3;
        this.headWidth = 1.6;
        this.bodyLength = 4.0;
        this.finHeight = 1.0;
        this.finLength = 1.0;
        this.dorsalFinHeight = 0.7;

        // Swim cycle parameters for skeletal animation
        this.swimSpeed = 2.5;
        this.swimAmplitude = 0.25;
        this.animationPhase = Math.random() * Math.PI * 2;

        // --- Setup Bones and Skeleton ---
        this.bones = [];
        const bone0 = new THREE.Bone(); // Head/Root
        const bone1 = new THREE.Bone(); // Mid-body
        const bone2 = new THREE.Bone(); // Tail
        const bone3 = new THREE.Bone(); // Tail
        const bone4 = new THREE.Bone(); // Tail

        // Set bone hierarchy
        bone0.add(bone1);
        bone1.add(bone2);
        bone2.add(bone3);
        bone3.add(bone4);

        // Position bones along the "spine" (x-axis)
        bone0.position.x = 0; // Head-point
        bone1.position.x = -this.headLength; // At head/body junction
        bone2.position.x = -this.bodyLength / 2; // Mid-body
        bone3.position.x = -this.bodyLength / 2; // At tail start
        bone4.position.x = -this.finLength; // Tail fin

        this.bones.push(bone0, bone1, bone2, bone3, bone4);

        // Add the root bone to this Object3D
        this.add(this.bones[0]);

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
            (0 + 9), (2 + 9), (4 + 9),
            (1 + 9), (4 + 9), (3 + 9),
            (0 + 9), (4 + 9), (1 + 9),
            (2 + 9), (3 + 9), (4 + 9),
            (0 + 9), (3 + 9), (2 + 9),
            (0 + 9), (1 + 9), (3 + 9)
        ];

        this.geometry.setIndex([...bodyIndices, ...finIndices]);
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.vertices, 3));

        // --- 3. Setup skinning weights ---
        // Each vertex needs skinIndices (which bones affect it) and skinWeights (how much)
        const skinIndices = new Uint16Array(numVertices * 4); // 4 bones per vertex max
        const skinWeights = new Float32Array(numVertices * 4);

        // Helper function to set weights for a vertex
        const setWeights = (vertexIndex, bone1, weight1, bone2, weight2, bone3 = 0, weight3 = 0) => {
            const offset = vertexIndex * 4;
            skinIndices[offset] = bone1;
            skinIndices[offset + 1] = bone2;
            skinIndices[offset + 2] = bone3;
            skinIndices[offset + 3] = 0;

            skinWeights[offset] = weight1;
            skinWeights[offset + 1] = weight2;
            skinWeights[offset + 2] = weight3;
            skinWeights[offset + 3] = 0;
        };

        // Vertex weights based on position along the fish
        // v0 - head tip: 100% bone0
        setWeights(0, 0, 1.0, 1, 0.0);

        // v1-v4 - head vertices at junction: blend bone0 and bone1
        setWeights(1, 0, 0.5, 1, 0.5);
        setWeights(2, 0, 0.5, 1, 0.5);
        setWeights(3, 0, 0.5, 1, 0.5);
        setWeights(4, 0, 0.5, 1, 0.5);

        // v5 - body end: blend bone1 and bone2
        setWeights(5, 1, 0.3, 2, 0.7);

        // v6-v8 - tail/fin vertices: mostly bone2 and bone3
        setWeights(6, 2, 0.2, 3, 0.8);
        setWeights(7, 2, 0.2, 3, 0.8);
        setWeights(8, 2, 0.2, 3, 0.8);

        // v9-v13 - dorsal fin: blend based on position along body
        setWeights(9, 0, 0.4, 1, 0.6);  // front of fin
        setWeights(10, 0, 0.4, 1, 0.6); // front of fin
        setWeights(11, 1, 0.3, 2, 0.7); // back of fin
        setWeights(12, 1, 0.3, 2, 0.7); // back of fin
        setWeights(13, 0, 0.3, 1, 0.5, 2, 0.2); // fin tip - blend of front bones

        this.geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
        this.geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

        // --- 4. Setup Material and SkinnedMesh ---
        this.material = new THREE.MeshStandardMaterial({
            color: 0x0099ff,
            side: THREE.DoubleSide,
            metalness: 0.1,
            roughness: 0.5,
            flatShading: true
        });
    /** @type {any} */ (this.material).skinning = true; // ensure bones influence the mesh

        // Use SkinnedMesh instead of regular Mesh
        this.mesh = new THREE.SkinnedMesh(this.geometry, this.material);
        this.add(this.mesh);

        // Create and bind the skeleton
        this.skeleton = new THREE.Skeleton(this.bones);
        this.mesh.bind(this.skeleton);

        // --- 5. Scale and Shadow ---
        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

        // --- 6. Build the initial geometry ---
        this._buildGeometry();
    }

    updateGeometry(headLength, headHeight, headWidth, bodyLength, finHeight, finLength, dorsalFinHeight, swimSpeed, swimAmplitude) {
        this.headLength = headLength;
        this.headHeight = headHeight;
        this.headWidth = headWidth;
        this.bodyLength = bodyLength;
        this.finHeight = finHeight;
        this.finLength = finLength;
        this.dorsalFinHeight = dorsalFinHeight;
        this.swimSpeed = swimSpeed;
        this.swimAmplitude = swimAmplitude;

        // Update bone positions to match new dimensions
        this.bones[0].position.x = 0; // Head-point
        this.bones[1].position.x = -this.headLength; // Head
        this.bones[2].position.x = -(this.bodyLength / 2); // First half of body
        this.bones[3].position.x = -(this.bodyLength / 2); // Second half of body
        this.bones[4].position.x = -this.finLength; // Fin

        this._buildGeometry();
    }

    _buildGeometry() {
        const v = this.vertices;

        // --- 1. Recalculate Body Vertices (Indices 0-8) ---
        v[0] = 0; v[1] = 0; v[2] = 0;
        v[3] = -this.headLength; v[4] = this.headHeight / 2; v[5] = 0;
        v[6] = -this.headLength; v[7] = 0; v[8] = this.headWidth / 2;
        v[9] = -this.headLength; v[10] = 0; v[11] = -this.headWidth / 2;
        v[12] = -this.headLength; v[13] = -this.headHeight / 2; v[14] = 0;
        v[15] = -this.bodyLength; v[16] = 0; v[17] = 0;
        v[18] = -this.headLength - this.bodyLength - this.finLength; v[19] = this.finHeight; v[20] = 0;
        v[21] = -this.headLength - this.bodyLength - this.finLength / 2; v[22] = 0; v[23] = 0;
        v[24] = -this.headLength - this.bodyLength - this.finLength; v[25] = -this.finHeight; v[26] = 0;

        // --- 2. Recalculate Fin Vertices (Indices 9-13) ---
        const x1 = -this.headLength;
        const y1 = this.headHeight / 2;
        const x2 = -this.bodyLength;
        const y2 = 0;

        let slope = 0;
        if (Math.abs(x2 - x1) > 0.0001) {
            slope = (y2 - y1) / (x2 - x1);
        }

        const finX1 = -this.bodyLength / 3;
        const yLocationOfFirstFinTouchPoint = y1 + slope * (finX1 - x1);
        const finX2 = -this.bodyLength / 1.2;
        const yLocationOfSecondFinTouchPoint = y1 + slope * (finX2 - x1);

        const finTipX = (finX1 + finX2) / 2;
        const finTipBaseY = y1 + slope * (finTipX - x1);
        const finTipY = finTipBaseY + this.dorsalFinHeight;

        v[27] = finX1; v[28] = yLocationOfFirstFinTouchPoint; v[29] = 0.1;
        v[30] = finX1; v[31] = yLocationOfFirstFinTouchPoint; v[32] = -0.1;
        v[33] = finX2; v[34] = yLocationOfSecondFinTouchPoint; v[35] = 0.05;
        v[36] = finX2; v[37] = yLocationOfSecondFinTouchPoint; v[38] = -0.05;
        v[39] = finTipX; v[40] = finTipY; v[41] = 0.0;

        // --- 3. Update the geometry attribute ---
        const positionAttribute = this.geometry.getAttribute('position');

        if (positionAttribute instanceof THREE.InterleavedBufferAttribute) {
            console.error("Fish geometry has an unexpected InterleavedBufferAttribute. Cannot update.");
            return;
        }

        positionAttribute.set(this.vertices);
        positionAttribute.needsUpdate = true;

        this.originalVertices.set(this.vertices);

        // --- 4. Re-compute normals and bounds ---
        this.geometry.computeVertexNormals();
        this.geometry.computeBoundingSphere();
    }

    /**
     * Animation loop - now animates bones for horizontal swimming motion
     */
    update(time) {
        // Animation parameters
        const resolvedTime = typeof time === 'number'
            ? time
            : ((typeof performance !== 'undefined' && typeof performance.now === 'function')
                ? performance.now() * 0.001
                : Date.now() * 0.001);

        const swimArg = resolvedTime * this.swimSpeed + this.animationPhase;

        // Animate bone1 (front joint) - horizontal bending (Y-axis rotation)
        this.bones[1].rotation.y = Math.sin(swimArg) * this.swimAmplitude;

        // Animate bone2 (mid-body) - opposite phase for wave motion
        this.bones[2].rotation.y = Math.sin(swimArg + Math.PI / 2) * this.swimAmplitude * 1.2;

        // Animate bone3 (tail) - more extreme movement
        this.bones[3].rotation.y = Math.sin(swimArg + Math.PI) * this.swimAmplitude * 1.5;
    }
}

export { ComplexFish };

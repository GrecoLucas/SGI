import * as THREE from 'three';
import { getRandomBetweenInclusive } from '../../utils/utils.js';

export default class ComplexFish extends THREE.Object3D {
    static sharedGeometry = null;

    constructor(textureHelper = null) {
        super();

        // Movement / steering state
        this.targetPosition = null;            // THREE.Vector3 or null
        this.moveSpeed = 3.0;                  // units per second
        this.turnSpeed = 6.0;                  // slerp factor 
        this.arrivalThreshold = 0.5;           // distance to consider "arrived"
        this.scale_factor = 0.12;

        // obstacle avoidance tuning
        this.avoidanceRadius = 3.0; // local extra radius for avoidance
        this.weightAvoidance = 2.0; // how strongly avoidance competes with seek (baixo = suave)
        this.avoidancePredictionRadius = 6.0; // distance ahead to check for obstacles (maior = antecipa mais)
        this.weightFlee = 15.0;

        // Set radius for BVH optimization
        this.userData.radius = 4.0;

        // internal temp vectors to avoid allocations
        this._dir = new THREE.Vector3();
        this._forward = new THREE.Vector3();
        this._tmpQuat = new THREE.Quaternion();

        // steering temporaries
        this._tmp = { steer: new THREE.Vector3(), sum: new THREE.Vector3() };

        // physics-like state for steering integration
        this.velocity = new THREE.Vector3();

        // increased speed/force sgo individual fishes move noticeably faster
        this.maxSpeed = 4.0;   // units / second 
        this.maxForce = 3.0;    // steering force
        this.turnSpeed = 2.0;
        this.arrivalThreshold = 0.8;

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

        // wander box
        this._currentGoal = new THREE.Vector3(); // Corresponds to the current random target
        this.wanderMargin = 4.0; // safety margin from aquarium walls
        this.wanderBox = null;
        this.generateNewWanderGoal();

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

        if (!ComplexFish.sharedGeometry) {
            const numVertices = 9 + 5; // 14 vertices total
            const geometry = new THREE.BufferGeometry();

            // Buffers to hold vertex data
            const vertices = new Float32Array(numVertices * 3);

            // --- Define ALL indices together ---
            // Body indices (0-8)
            const bodyIndices = [
                0, 1, 2, 0, 1, 3, 0, 2, 4, 0, 4, 3,
                2, 4, 5, 1, 2, 5, 1, 3, 5, 5, 4, 3,
                5, 6, 7, 5, 7, 8,
            ];

            // Fin indices (0-4), offset by 9
            const finIndices = [
                (0 + 9), (2 + 9), (4 + 9),
                (1 + 9), (4 + 9), (3 + 9),
                (0 + 9), (4 + 9), (1 + 9),
                (2 + 9), (3 + 9), (4 + 9),
                (0 + 9), (3 + 9), (2 + 9),
                (0 + 9), (1 + 9), (3 + 9)
            ];

            geometry.setIndex([...bodyIndices, ...finIndices]);
            geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

            // --- 3. Setup skinning weights ---
            const skinIndices = new Uint16Array(numVertices * 4);
            const skinWeights = new Float32Array(numVertices * 4);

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

            // Weights (same as before)
            setWeights(0, 0, 1.0, 1, 0.0);
            setWeights(1, 0, 0.5, 1, 0.5);
            setWeights(2, 0, 0.5, 1, 0.5);
            setWeights(3, 0, 0.5, 1, 0.5);
            setWeights(4, 0, 0.5, 1, 0.5);
            setWeights(5, 1, 0.3, 2, 0.7);
            setWeights(6, 2, 0.2, 3, 0.8);
            setWeights(7, 2, 0.2, 3, 0.8);
            setWeights(8, 2, 0.2, 3, 0.8);
            setWeights(9, 0, 0.4, 1, 0.6);
            setWeights(10, 0, 0.4, 1, 0.6);
            setWeights(11, 1, 0.3, 2, 0.7);
            setWeights(12, 1, 0.3, 2, 0.7);
            setWeights(13, 0, 0.3, 1, 0.5, 2, 0.2);

            geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
            geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

            ComplexFish.sharedGeometry = geometry;

            // We need to build the initial shape into the shared geometry
            // We'll use a temporary instance context to calculate vertices
            this.geometry = geometry;
            this.vertices = vertices; // Reference for _buildGeometry
            this.originalVertices = new Float32Array(numVertices * 3);
            this._buildGeometry();
        }

        this.geometry = ComplexFish.sharedGeometry;
        this.vertices = this.geometry.getAttribute('position').array;
        if (!this.originalVertices) {
            this.originalVertices = new Float32Array(this.vertices.length);
            this.originalVertices.set(this.vertices);
        }

        const palettes = [
            { name: 'blue', h: 210 / 360, s: 0.65, l: 0.45 },
            { name: 'purple', h: 270 / 360, s: 0.65, l: 0.30 },
            { name: 'pink', h: 330 / 360, s: 0.70, l: 0.48 },
            { name: 'orange', h: 25 / 360, s: 0.75, l: 0.45 },
            { name: 'red', h: 10 / 360, s: 0.70, l: 0.40 },
            { name: "pink", h: 330 / 360, s: 0.70, l: 0.48 }
        ];

        // pick a random palette entry and create a THREE.Color from HSL
        const pick = palettes[Math.floor(Math.random() * palettes.length)];
        const color = new THREE.Color().setHSL(pick.h, pick.s, pick.l);

        // --- 4. Setup Material and SkinnedMesh ---
        this.material = new THREE.MeshStandardMaterial({
            color: color,
            side: THREE.DoubleSide,
            metalness: 0.1,
            roughness: 0.5,
            flatShading: true
        });
        /** @type {any} */ (this.material).skinning = true; // ensure bones influence the mesh

        // Use SkinnedMesh instead of regular Mesh
        this.mesh = new THREE.SkinnedMesh(this.geometry, this.material);
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        const x = getRandomBetweenInclusive(1, 3)
        if (textureHelper) textureHelper.applyTextureToMaterial(this.material, `fish${x}`);
        this.add(this.mesh);

        // Create and bind the skeleton
        this.skeleton = new THREE.Skeleton(this.bones);
        this.mesh.bind(this.skeleton);

        // --- 5. Scale and Shadow ---
        this.scale.set(this.scale_factor, this.scale_factor, this.scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

        // No need to call _buildGeometry here as it's done once for the shared geometry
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

    // Generate a new random wander goal inside the wanderBox (local coords)
    generateNewWanderGoal() {
        // assume wanderBox is provided by external system (Aquarium -> Contents)
        if (this.wanderBox && this.wanderBox.min && this.wanderBox.max) {
            const min = this.wanderBox.min;
            const max = this.wanderBox.max;
            const x = min.x + Math.random() * (max.x - min.x);
            const y = min.y + Math.random() * (max.y - min.y);
            const z = min.z + Math.random() * (max.z - min.z);
            this._currentGoal.set(x, y, z);
        }
    }

    stepMovement(delta, obstacles = []) {
        if (delta <= 0) return;
        const dt = Math.min(Math.max(delta, 0.005), 0.06);

        if (!this.targetPosition) {
            const targets = this.userData.targets;
            if (Array.isArray(targets) && targets.length > 0) {
                const idx = (this.userData._targetIndex || 0) % targets.length;
                this.setTarget(targets[idx].clone());
            } else if (this.wanderBox) {
                // If we have a wanderBox, ensure we have a current goal and only regenerate when reached
                if (!this._currentGoal || this.position.distanceTo(this._currentGoal) < this.arrivalThreshold) {
                    this.generateNewWanderGoal();
                }
                // Use a clone so external changes to _currentGoal do not affect targetPosition directly
                this.setTarget(this._currentGoal.clone());
            } else {
                return; // no user targets and no wander box
            }
        }
        // compute steering in world space (returns limited steer)
        const steer = this.seek(this.targetPosition, this.arrivalThreshold);
        // dynamic obstacle avoidance 
        if (Array.isArray(obstacles) && obstacles.length > 0) {
            const fleeSteer = this.calculateFleeSteer(this, this.velocity, obstacles);
            steer.addScaledVector(fleeSteer, this.weightFlee);
        }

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

    // Flee steering behavior away from obstacles (Fast)
    calculateFleeSteer(fish, currentVel, obstacles) {

        if (!obstacles || obstacles.length === 0) return new THREE.Vector3(0, 0, 0);

        const steer = new THREE.Vector3();
        let count = 0;

        // Fish position in world space
        const fishWorldPos = new THREE.Vector3();
        fish.getWorldPosition(fishWorldPos);

        for (let k = 0; k < obstacles.length; k++) {
            const ob = obstacles[k];
            if (!ob || !ob.position) continue;

            // Red zone, never cross
            const effectiveRadius = (ob.avoidanceRadius || 0) + this.avoidanceRadius;
            // Panic zone (detection)
            const detectionRadius = effectiveRadius + this.avoidancePredictionRadius;

            // Vector from fish to obstacle
            const toObWorld = new THREE.Vector3().subVectors(ob.position, fishWorldPos);
            const dist = toObWorld.length();

            // If the obstacle is in the "Panic zone"
            if (dist > 0 && dist < detectionRadius) {

                // Force is 1.0 (maximum) in the "Red zone", 0.0 at the edge of the "Panic zone"
                // We use a linear force for immediate reaction
                const normalizedDist = (dist - effectiveRadius) / this.avoidancePredictionRadius;
                const strength = Math.max(0, 1 - normalizedDist);

                if (strength <= 0) continue;

                // Direction is DIRECTLY AWAY from the obstacle
                const awayDirWorld = toObWorld.clone().multiplyScalar(-1).normalize();

                // Convert to local space of the shoal
                const awayDirLocal = awayDirWorld.clone();
                awayDirLocal.applyQuaternion(this.quaternion.clone().invert());

                // Desired velocity is MAX SPEED away
                const desired = awayDirLocal.multiplyScalar(this.maxSpeed);

                // The maneuver is the difference (desired - current)
                const localSteer = new THREE.Vector3().subVectors(desired, currentVel);

                // Limit the *force* of the maneuver (not the speed)
                // and scale it by "strength" (proximity)
                this.limitVector(localSteer, this.maxForce * strength);

                steer.add(localSteer);
                count++;
            }
        }
        return steer;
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

        // --- 3.1 Generate UVs if missing so texture maps onto the procedural fish ---
        try {
            const posAttr = this.geometry.getAttribute('position');
            if (posAttr && !(posAttr instanceof THREE.InterleavedBufferAttribute)) {
                const arr = posAttr.array;
                const vertexCount = arr.length / 3;
                let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                for (let i = 0; i < arr.length; i += 3) {
                    const x = arr[i], y = arr[i + 1];
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
                const dx = (maxX - minX) || 1.0;
                const dy = (maxY - minY) || 1.0;
                const uvs = new Float32Array(vertexCount * 2);
                for (let vi = 0, ui = 0; vi < arr.length; vi += 3, ui += 2) {
                    uvs[ui] = (arr[vi] - minX) / dx;
                    uvs[ui + 1] = (arr[vi + 1] - minY) / dy;
                }
                // always replace the uv attribute (simpler than trying to mutate in-place)
                this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
            }
        } catch (e) {
            console.warn("[ComplexFish] UV generation failed:", e);
        }

        this.originalVertices.set(this.vertices);

        // --- 4. Re-compute normals and bounds ---
        this.geometry.computeVertexNormals();
        this.geometry.computeBoundingSphere();
    }

    /**
     * Animation loop - now animates bones for horizontal swimming motion
     */
    update(delta = 0.016, elapsedTime = 0, obstacles = []) {
        // Step movement first
        this.stepMovement(delta, obstacles);

        // Animation parameters
        const resolvedTime = typeof elapsedTime === 'number'
            ? elapsedTime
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

    /**
     * Resolve collision with a solid obstacle (like the submarine)
     * "Pushes" the fish out of the obstacle if it's inside.
     * @param {THREE.Object3D} obstacle 
     */
    resolveCollision(obstacle) {
        if (!obstacle) return;

        // Check if obstacle has a bounding box method
        let box = null;
        if (typeof obstacle.getWorldBoundingBox === 'function') {
            box = obstacle.getWorldBoundingBox();
        } else {
            // Fallback: compute AABB
            box = new THREE.Box3().setFromObject(obstacle);
        }

        if (!box) return;

        // Check if fish is inside
        if (box.containsPoint(this.position)) {
            // Find nearest face to exit
            const p = this.position;
            const min = box.min;
            const max = box.max;

            // Distances to each face
            const dxMin = Math.abs(p.x - min.x);
            const dxMax = Math.abs(p.x - max.x);
            const dyMin = Math.abs(p.y - min.y);
            const dyMax = Math.abs(p.y - max.y);
            const dzMin = Math.abs(p.z - min.z);
            const dzMax = Math.abs(p.z - max.z);

            // Find minimum penetration
            const minPenetration = Math.min(dxMin, dxMax, dyMin, dyMax, dzMin, dzMax);

            // Push out
            const push = new THREE.Vector3();
            const margin = 0.5; // Push a bit extra

            if (minPenetration === dxMin) push.x = -(dxMin + margin);
            else if (minPenetration === dxMax) push.x = (dxMax + margin);
            else if (minPenetration === dyMin) push.y = -(dyMin + margin);
            else if (minPenetration === dyMax) push.y = (dyMax + margin);
            else if (minPenetration === dzMin) push.z = -(dzMin + margin);
            else if (minPenetration === dzMax) push.z = (dzMax + margin);

            this.position.add(push);

            // Also kill velocity into the wall to prevent sticking
            // Simple way: reflect or zero out. Let's just nudge for now.
        }
    }
}

export { ComplexFish };

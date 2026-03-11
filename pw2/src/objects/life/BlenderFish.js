import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getRandomBetweenInclusive } from '../../utils/utils.js';

export default class BlenderFish extends THREE.Object3D {
    constructor(textureHelper = null, scale_factor = 0.12) {
        super();

        this.headLength = 1.0;
        this.headHeight = 1.3;
        this.headWidth = 1.6;
        this.bodyLength = 4.0;
        this.finHeight = 1.0;
        this.finLength = 1.0;
        this.dorsalFinHeight = 0.7;

        this.scale_factor = scale_factor;
        this.textureHelper = textureHelper;
        this.loader = new GLTFLoader();

        // Movement / steering state
        this.targetPosition = null;
        this.maxSpeed = 4.0;
        this.maxForce = 3.0;
        this.turnSpeed = 2.0;
        this.arrivalThreshold = 0.8;

        this.velocity = new THREE.Vector3();
        this._currentGoal = new THREE.Vector3();
        this.wanderMargin = 4.0;
        this.wanderBox = null;

        // Avoidance
        this.avoidanceRadius = 3.0;
        this.avoidancePredictionRadius = 6.0;
        this.weightFlee = 15.0;

        // Temp vectors
        this._forward = new THREE.Vector3();
        this._tmp = { steer: new THREE.Vector3(), sum: new THREE.Vector3() };

        // Load the GLB file
        this.loadModel();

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
    }

    loadModel() {
        console.log('BlenderFish: Starting to load model from ./blender/fish.glb');
        this.loader.load(
            './blender/fish.glb',
            (gltf) => {
                const model = gltf.scene;

                let foundMesh = false;
                model.traverse((child) => {
                    if (child instanceof THREE.SkinnedMesh) {
                        this.skeleton = child.skeleton;
                        this.skinnedMesh = child;

                        // Ensure material
                        if (!child.material) {
                            child.material = new THREE.MeshStandardMaterial({
                                color: 0xff0000,
                                side: THREE.DoubleSide
                            });
                        } else if (child.material.transparent) {
                            child.material.opacity = 1.0;
                        }

                        // Apply random fish texture
                        if (this.textureHelper) {
                            const x = getRandomBetweenInclusive(1, 3);
                            this.textureHelper.applyTextureToMaterial(child.material, `fish${x}`);
                            child.material.metalness = 0.1;
                            child.material.roughness = 0.5;
                        }

                        child.castShadow = true;
                        child.receiveShadow = true;
                        child.visible = true;
                        foundMesh = true;
                    } else if (child instanceof THREE.Mesh) {
                        if (!child.material) {
                            child.material = new THREE.MeshStandardMaterial({
                                color: 0xff0000,
                                side: THREE.DoubleSide
                            });
                        }

                        if (this.textureHelper) {
                            const x = getRandomBetweenInclusive(1, 3);
                            this.textureHelper.applyTextureToMaterial(child.material, `fish${x}`);
                            child.material.metalness = 0.1;
                            child.material.roughness = 0.5;
                        }

                        child.visible = true;
                        foundMesh = true;
                    }
                });

                // Scale the model to match ComplexFish size
                model.scale.set(this.scale_factor, this.scale_factor, this.scale_factor);

                model.visible = true;
                model.traverse((child) => {
                    child.visible = true;
                    child.frustumCulled = false;
                });

                this.add(model);
                this.modelLoaded = true;
            },
            undefined,
            (error) => {
                console.error('BlenderFish: ERROR loading model:', error);
            }
        );
    }

    setTarget(pos) {
        if (!pos) { this.targetPosition = null; return; }
        this.targetPosition = pos.clone();
    }

    clearTarget() {
        this.targetPosition = null;
    }

    limitVector(v, maxLen) {
        const l2 = v.lengthSq();
        if (l2 > maxLen * maxLen) v.multiplyScalar(maxLen / Math.sqrt(l2));
        return v;
    }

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
        const steer = this._tmp.steer.subVectors(desired, this.velocity);
        return this.limitVector(steer, this.maxForce);
    }

    generateNewWanderGoal() {
        if (this.wanderBox && this.wanderBox.min && this.wanderBox.max) {
            const min = this.wanderBox.min;
            const max = this.wanderBox.max;
            const x = min.x + Math.random() * (max.x - min.x);
            const y = min.y + Math.random() * (max.y - min.y);
            const z = min.z + Math.random() * (max.z - min.z);
            this._currentGoal.set(x, y, z);
        }
    }

    calculateFleeSteer(fish, currentVel, obstacles) {
        if (!obstacles || obstacles.length === 0) return new THREE.Vector3(0, 0, 0);

        const steer = new THREE.Vector3();
        const fishWorldPos = new THREE.Vector3();
        fish.getWorldPosition(fishWorldPos);

        for (let k = 0; k < obstacles.length; k++) {
            const ob = obstacles[k];
            if (!ob || !ob.position) continue;

            const effectiveRadius = (ob.avoidanceRadius || 0) + this.avoidanceRadius;
            const detectionRadius = effectiveRadius + this.avoidancePredictionRadius;

            const toObWorld = new THREE.Vector3().subVectors(ob.position, fishWorldPos);
            const dist = toObWorld.length();

            if (dist > 0 && dist < detectionRadius) {
                const normalizedDist = (dist - effectiveRadius) / this.avoidancePredictionRadius;
                const strength = Math.max(0, 1 - normalizedDist);

                if (strength <= 0) continue;

                const awayDirWorld = toObWorld.clone().multiplyScalar(-1).normalize();
                const awayDirLocal = awayDirWorld.clone();
                awayDirLocal.applyQuaternion(this.quaternion.clone().invert());

                const desired = awayDirLocal.multiplyScalar(this.maxSpeed);
                const localSteer = new THREE.Vector3().subVectors(desired, currentVel);
                this.limitVector(localSteer, this.maxForce * strength);

                steer.add(localSteer);
            }
        }
        return steer;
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
                if (!this._currentGoal || this.position.distanceTo(this._currentGoal) < this.arrivalThreshold) {
                    this.generateNewWanderGoal();
                }
                this.setTarget(this._currentGoal.clone());
            } else {
                return;
            }
        }

        const steer = this.seek(this.targetPosition, this.arrivalThreshold);
        if (Array.isArray(obstacles) && obstacles.length > 0) {
            const fleeSteer = this.calculateFleeSteer(this, this.velocity, obstacles);
            steer.addScaledVector(fleeSteer, this.weightFlee);
        }

        this.velocity.addScaledVector(steer, dt);
        this.velocity.multiplyScalar(0.985);
        this.limitVector(this.velocity, this.maxSpeed);

        this.position.addScaledVector(this.velocity, dt);

        if (this.velocity.lengthSq() > 1e-6) {
            this._forward.copy(this.velocity).normalize();
            const desiredQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), this._forward);
            this.quaternion.slerp(desiredQuat, Math.min(1, this.turnSpeed * dt));
        }

        const dist = this.position.distanceTo(this.targetPosition);
        if (dist < this.arrivalThreshold) {
            this.clearTarget();
            const targets = this.userData.targets;
            if (Array.isArray(targets) && targets.length > 0) {
                const current = this.userData._targetIndex || 0;
                this.userData._targetIndex = (current + 1) % targets.length;
            }
        }
    }

    update(delta = 0.016, elapsedTime = 0, obstacles = []) {
        // Only move if not part of a shoal (Shoal handles movement)
        if (!this.parent || !this.parent.isShoal) {
            this.stepMovement(delta, obstacles);
        }

        if (!this.skeleton) return;

        const swimSpeed = 2.0;
        const swimTime = elapsedTime * swimSpeed;

        if (this.skeleton.bones.length > 1) {
            this.skeleton.bones[1].rotation.x = Math.sin(swimTime) * 0.2;
        }
        if (this.skeleton.bones.length > 2) {
            this.skeleton.bones[2].rotation.x = Math.sin(swimTime + 0.5) * 0.3;
        }
        if (this.skeleton.bones.length > 3) {
            this.skeleton.bones[3].rotation.x = Math.sin(swimTime + 1.0) * 0.4;
        }
        if (this.skeleton.bones.length > 4) {
            this.skeleton.bones[4].rotation.x = Math.sin(swimTime + 1.5) * 0.5;
        }

        this.skeleton.update();
    }
}

export { BlenderFish };

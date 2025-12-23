import * as THREE from 'three';
import { createBody } from './shark/body.js';
import { createHead } from './shark/head.js';
import { createPectoralFin, createPelvicFin } from './shark/lateralFin.js';
import { createTail } from './shark/tail.js';
import { createDorsalFin, createVentralFin } from './shark/verticalFin.js';


export default class Shark extends THREE.Object3D {
    constructor(scale_factor = 1) {
        super();

        this.scale_factor = scale_factor;

        // Create materials for different parts of the shark
        this.materials = this.createMaterials();

        // Build all shark components
        this.buildShark();

        // Scale the entire shark
        this.scale.set(scale_factor, scale_factor, scale_factor);

        // Enable shadows
        this.castShadow = true;
        this.receiveShadow = true;

        // Set radius for BVH optimization
        this.userData.radius = 8 * scale_factor;

        // Store references for animation
        this.animationTime = 0;

        // Velocity and steering
        this.velocity = new THREE.Vector3();
        this.maxSpeed = 5.0;
        this.maxForce = 1.5;
        this.turnSpeed = 1.5;

        // Wandering system
        this.wanderBox = null;
        this.wanderMargin = 8.0;
        this._currentGoal = new THREE.Vector3();
        this.arrivalRadius = 5.0;
        this.path = [];
        this.pathIndex = 0;
        this.count = 6;
        this.maxHeight = 35.0;

        // Avoidance radius for fish fleeing 
        this.avoidanceRadius = 8.0 * scale_factor;

        // Temporary vectors for calculations
        this._tmp = {
            steer: new THREE.Vector3(),
            sum: new THREE.Vector3(),
            fwd: new THREE.Vector3(),
            goalLocal: new THREE.Vector3(),
        };

        // Stuck detection
        this._lastGoalDistance = 0;
        this._stuckTimer = 0;
    }

    createMaterials() {
        return {
            // Main body - medium gray with slight blue tint
            body: new THREE.MeshStandardMaterial({
                color: 0x6B7B8C,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Lighter body areas
            bodyLight: new THREE.MeshStandardMaterial({
                color: 0x8899A6,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Darker body areas 
            bodyDark: new THREE.MeshStandardMaterial({
                color: 0x4A5568,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Belly
            belly: new THREE.MeshStandardMaterial({
                color: 0x9CA3AF,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Fins 
            fin: new THREE.MeshStandardMaterial({
                color: 0x5C6B7A,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Fin tips
            finDark: new THREE.MeshStandardMaterial({
                color: 0x3D4852,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Eye
            eye: new THREE.MeshStandardMaterial({
                color: 0x1a1a1a,
                roughness: 0.5,
                metalness: 0.2,
                flatShading: true
            }),
            // Eye white/surround
            eyeWhite: new THREE.MeshStandardMaterial({
                color: 0xCCCCCC,
                roughness: 0.7,
                metalness: 0.1,
                flatShading: true
            }),
            // Dark accents (mouth, gills)
            dark: new THREE.MeshStandardMaterial({
                color: 0x2D3748,
                roughness: 0.9,
                metalness: 0.0,
                flatShading: true
            })
        };
    }
    buildShark() {
        // Create the main group for animation
        this.sharkGroup = new THREE.Group();

        // === BODY  ===
        this.body = new THREE.Group();
        this.body.position.set(0, 0, 0);

        this.bodyMesh = createBody(this.materials);
        this.body.add(this.bodyMesh);

        // === HEAD ===
        this.head = createHead(this.materials);
        this.head.position.set(2.8, 0, 0);
        this.body.add(this.head);

        // === DORSAL FINS  ===
        // Main dorsal fin (front)
        this.dorsalFinMain = createDorsalFin(this.materials, true);
        this.dorsalFinMain.position.set(-0.5, 0.65, 0);
        this.dorsalFinMain.rotation.z = Math.PI * 0.2;
        this.body.add(this.dorsalFinMain);

        // Secondary dorsal fin (rear)
        this.dorsalFinSecondary = createDorsalFin(this.materials, false);
        this.dorsalFinSecondary.position.set(-4.2, 0.55, 0);
        this.dorsalFinSecondary.rotation.z = Math.PI * 0.2;
        this.body.add(this.dorsalFinSecondary);

        // === PECTORAL FINS  ===
        // Right pectoral fin
        this.pectoralFinRight = createPectoralFin(this.materials, true);
        this.pectoralFinRight.position.set(0.5, -0.5, 0.9);
        this.pectoralFinRight.rotation.y = -Math.PI * 0.6;
        this.body.add(this.pectoralFinRight);

        // Left pectoral fin
        this.pectoralFinLeft = createPectoralFin(this.materials, false);
        this.pectoralFinLeft.position.set(0.5, -0.5, -0.9);
        this.pectoralFinLeft.rotation.y = Math.PI * 0.6;
        this.body.add(this.pectoralFinLeft);

        // === PELVIC FINS ===
        // Right pelvic fin
        this.pelvicFinRight = createPelvicFin(this.materials, true);
        this.pelvicFinRight.position.set(-3.2, -0.45, 0.6);
        this.pelvicFinRight.rotation.x = 0;
        this.pelvicFinRight.rotation.z = Math.PI * 0.05;
        this.body.add(this.pelvicFinRight);

        // Left pelvic fin
        this.pelvicFinLeft = createPelvicFin(this.materials, false);
        this.pelvicFinLeft.position.set(-3.2, -0.45, -0.6);
        this.pelvicFinLeft.rotation.x = 0;
        this.pelvicFinLeft.rotation.z = Math.PI * 0.05;
        this.body.add(this.pelvicFinLeft);

        // === VENTRAL FIN ===
        this.ventralFin = createVentralFin(this.materials);
        this.ventralFin.position.set(-4.8, -0.4, 0);
        this.body.add(this.ventralFin);

        // === TAIL ===
        this.tail = createTail(this.materials);
        this.tail.position.set(-6.6, 0, 0);
        this.body.add(this.tail);

        this.sharkGroup.add(this.body);

        this.add(this.sharkGroup);

        this.createCollisionHelper();
    }

    createCollisionHelper() {
        // Approximate size based on components
        // Head is at x=2.8, Tail at x=-6.6. Total length ~9.4
        // Width (fins) ~ 2.0
        // Height (dorsal/ventral) ~ 2.0

        const geometry = new THREE.BoxGeometry(12, 3, 4);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            wireframe: true,
            visible: false
        });
        this.collisionHelper = new THREE.Mesh(geometry, material);
        // Center it roughly
        this.collisionHelper.position.set(-2, 0, 0);
        this.add(this.collisionHelper);
    }

    setCollisionHelperVisible(visible) {
        if (this.collisionHelper) {
            this.collisionHelper.material.visible = visible;
        }
    }

    // === MOVEMENT METHODS ===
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

    _constrainToBounds() {
        if (!this.wanderBox || !this.wanderBox.min || !this.wanderBox.max) return;

        const min = this.wanderBox.min;
        const max = this.wanderBox.max;

        // Hard clamp to keep inside the box
        // We use a slightly looser clamp than the goal generation to allow smooth turning near edges,
        // but strict enough to prevent clipping.
        // Since wanderBox has a margin (5.0), we can clamp to min/max directly.

        let clamped = false;

        if (this.position.x < min.x) { this.position.x = min.x; clamped = true; }
        else if (this.position.x > max.x) { this.position.x = max.x; clamped = true; }

        if (this.position.y < min.y) { this.position.y = min.y; clamped = true; }
        else if (this.position.y > max.y) { this.position.y = max.y; clamped = true; }

        if (this.position.z < min.z) { this.position.z = min.z; clamped = true; }
        else if (this.position.z > max.z) { this.position.z = max.z; clamped = true; }

        // If we hit a wall, reflect velocity slightly to help turn away
        if (clamped) {
            // Simple reflection logic or just damping
            // For natural movement, we might just want to zero out the component normal to the wall
            // But since we don't know exactly which wall we hit without more checks, 
            // let's just damp the velocity to avoid getting stuck pushing against the wall.
            this.velocity.multiplyScalar(0.9);

            // Force a new path if we are stuck against a wall
            if (this._stuckTimer > 0.5) {
                this.getNextPath();
            }
        }
    }

    generateWanderGoalSet(count, maxHeight) {
        this.path = [];
        this.pathIndex = 0;

        if (!this.wanderBox || !this.wanderBox.min || !this.wanderBox.max) {
            this._currentGoal.set(0, 0, 0);
            return;
        }

        const min = this.wanderBox.min;
        const max = this.wanderBox.max;
        const effectiveMaxHeight = maxHeight || this.maxHeight;

        for (let i = 0; i < (count || this.count); i++) {
            const x = min.x + Math.random() * (max.x - min.x);
            const y = min.y + Math.random() * (Math.min(effectiveMaxHeight, max.y) - min.y);
            const z = min.z + Math.random() * (max.z - min.z);
            this.path.push(new THREE.Vector3(x, y, z));
        }

        if (this.path.length > 0) {
            this.pathIndex = 0;
            this._currentGoal.copy(this.path[0]);
        }
    }

    // Advance to the next waypoint
    getNextPath() {
        if (!this.path || this.path.length === 0) {
            this.generateWanderGoalSet(this.count, this.maxHeight);
            return;
        }
        this.pathIndex = (this.pathIndex + 1) % this.path.length;
        this._currentGoal.copy(this.path[this.pathIndex]);
    }

    // Main update method 
    update(delta, elapsedTime = 0) {
        if (delta <= 0) return;
        const dt = Math.min(Math.max(delta, 0.005), 0.03);

        // Initialize path if needed
        if (!this.path || this.path.length === 0) {
            this.generateWanderGoalSet(this.count, this.maxHeight);
        }

        // Check progress towards current goal
        const currentGoalDistance = this.position.distanceTo(this._currentGoal);

        // Stuck detection 
        if (Math.abs(currentGoalDistance - this._lastGoalDistance) < 0.05) {
            this._stuckTimer += dt;
            if (this._stuckTimer > 3.0) { // 3 seconds stuck threshold
                this.getNextPath();
                this._stuckTimer = 0;
            }
        } else {
            this._stuckTimer = 0;
        }
        this._lastGoalDistance = currentGoalDistance;

        // If arrived at goal, get next waypoint
        if (currentGoalDistance <= this.arrivalRadius) {
            this.getNextPath();
        }

        // Compute steering towards current goal
        const steer = this.seek(this._currentGoal, this.arrivalRadius);

        // Integrate velocity
        this.velocity.addScaledVector(steer, dt);
        this.limitVector(this.velocity, this.maxSpeed);

        // Integrate position
        this.position.addScaledVector(this.velocity, dt);

        // Constrain to bounds
        this._constrainToBounds();

        // Face velocity direction smoothly 
        if (this.velocity.lengthSq() > 1e-6) {
            this._tmp.fwd.copy(this.velocity).normalize();
            const desiredQuat = new THREE.Quaternion().setFromUnitVectors(
                new THREE.Vector3(1, 0, 0),
                this._tmp.fwd
            );
            const smoothT = Math.min(1, this.turnSpeed * dt);
            this.quaternion.slerp(desiredQuat, smoothT);
        }

        // Animate tail/body swing based on speed
        this.animationTime += dt * this.velocity.length() * 0.5;
        this.animateTailSwim(this.animationTime);
    }

    // Swimming animation 
    animateTailSwim(time) {
        if (this.body) {
            const bodySwing = Math.sin(time * 2.5) * 0.08;
            this.body.rotation.y = bodySwing;

            const bodyBob = Math.sin(time * 2.5) * 0.02;
            this.body.rotation.x = bodyBob;
        }

        if (this.tail) {
            const tailSwing = Math.sin(time * 2.5 + 0.5) * 0.25;
            this.tail.rotation.y = tailSwing;
        }

        if (this.pectoralFinRight) {
            const finSwing = Math.sin(time * 2.0) * 0.1;
            this.pectoralFinRight.rotation.z = finSwing;
        }
        if (this.pectoralFinLeft) {
            const finSwing = Math.sin(time * 2.0 + Math.PI) * 0.1;
            this.pectoralFinLeft.rotation.z = finSwing;
        }
    }



    dispose() {
        // Dispose materials
        Object.values(this.materials).forEach(material => {
            material.dispose();
        });

        // Traverse and dispose geometries
        this.traverse((child) => {
            if (child instanceof THREE.Mesh && child.geometry) {
                child.geometry.dispose();
            }
        });
    }
}
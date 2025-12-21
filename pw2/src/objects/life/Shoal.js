import * as THREE from 'three';
import ComplexFish from './ComplexFish.js';
export default class Shoal extends THREE.Object3D {
    constructor(color, shoalSize = 80, scale = 0.3, textureHelper = null, lowpoly = false, FishClass = ComplexFish) {
        super();
        this.shoalSize = shoalSize;
        this.spread = 9;
        this.FishClass = FishClass; // Store the fish class to use
        this.textureHelper = textureHelper;

        // avoidance params (per-fish)
        this.avoidanceRadius = 0.6;
        this.weightFlee = 15.0;
        this.avoidancePredictionRadius = 5.0;

        // Flocking parameters
        this.neighborRadius = 4.0;
        this.separationRadius = 2.6;
        this.maxSpeed = 3.25;
        this.maxForce = 2.25;

        // Behavior weights 
        this.weightSeparation = 1.2;
        this.weightAlignment = 1.0;
        this.weightCohesion = 0.3;
        this.weightGoal = 0.6;
        this.weightWander = 0.8;
        this.arrivalRadius = 2.5;

        // small pool of temporary vectors reused to reduce allocations
        this._tmp = {
            steer: new THREE.Vector3(),
            sum: new THREE.Vector3(),
            goalLocal: new THREE.Vector3(),
            worldV: new THREE.Vector3(),
            fwd: new THREE.Vector3(),
            align: new THREE.Vector3(),
            coh: new THREE.Vector3(),
            sep: new THREE.Vector3(),
            diff: new THREE.Vector3(),
            worldPos: new THREE.Vector3(),
            nWorldPos: new THREE.Vector3(),
            toObWorld: new THREE.Vector3(),
            awayDirWorld: new THREE.Vector3(),
            awayDirLocal: new THREE.Vector3(),
            localSteer: new THREE.Vector3(),
        };

        // Path wandering
        this.count = 8;
        this.maxHeight = 20.0;
        this._currentGoal = new THREE.Vector3(); // Corresponds to the current random target
        this.wanderMargin = 4.0; // safety margin from aquarium walls
        this.wanderBox = null;
        this.path = [];

        for (let i = 0; i < this.shoalSize; i++) {
            // debug/info to help trace texture application
            const f = new this.FishClass(this.textureHelper);
            // apply color if possible
            if (f.mesh && f.mesh.material && color) {
                try { f.mesh.material.color = color.clone(); } catch (e) { }
            }
            // random local offset inside spread sphere
            const offset = new THREE.Vector3(
                (Math.random() - 0.5) * this.spread,
                (Math.random() - 0.5) * (this.spread * 0.4),
                (Math.random() - 0.5) * this.spread
            );
            f.position.copy(offset);
            f.scale.setScalar(scale);
            // random small initial velocity

            f.userData.velocity = new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.3);
            this.add(f);
        }
    }

    // Compute centroid of all fish in local coordinates
    computeLocalCentroid() {
        const c = new THREE.Vector3();
        const n = this.children.length;
        if (n === 0) return c;
        for (const f of this.children) c.add(f.position);
        return c.multiplyScalar(1 / n);
    }

    // Clamp vector length to maxLen (mutates input)
    limitVector(v, maxLen) {
        const l2 = v.lengthSq();
        if (l2 > maxLen * maxLen) v.multiplyScalar(maxLen / Math.sqrt(l2));
        return v;
    }

    // Compute steering vector to steer from 'from' towards 'to' with optional arrival
    // Reuses temporary vectors to reduce allocations; returns a mutated temp vector.
    seek(from, to, currentVel, arrivalRadius = 0) {
        const desired = this._tmp.sum.subVectors(to, from);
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
        const steer = this._tmp.steer.subVectors(desired, currentVel);
        return this.limitVector(steer, this.maxForce);
    }

    // Generate a new random wander goal inside the wanderBox (local coords)
    generateWanderGoalSet(count, maxHeight) {
        // reset path
        this.path = [];
        this.pathIndex = 0;
        // Wander box must be defined
        if (!this.wanderBox || !this.wanderBox.min || !this.wanderBox.max) {
            this._currentGoal.set(0, 0, 0);
            return;
        }
        const min = this.wanderBox.min;
        const max = this.wanderBox.max;
        for (let i = 0; i < count; i++) {
            const x = min.x + Math.random() * (max.x - min.x);
            const y = min.y + Math.random() * (maxHeight - min.y);
            const z = min.z + Math.random() * (max.z - min.z);
            this.path.push(new THREE.Vector3(x, y, z));
        }

        // start at first point
        if (this.path.length > 0) {
            this.pathIndex = 0;
            this._currentGoal.copy(this.path[0]);
        }
    }

    getPath() {
        if (!this.path || this.path.length === 0) {
            this.generateWanderGoalSet(this.count, this.maxHeight);
            return;
        }
        this.pathIndex = (this.pathIndex + 1) % this.path.length;
        this._currentGoal.copy(this.path[this.pathIndex]);
    }

    update(delta = 0.016, elapsedTime = 0, obstacles = [], bvhTree = null) {
        const dt = Math.min(Math.max(delta, 0.005), 0.03);
        const centroidLocal = this.computeLocalCentroid();

        // Track progress towards the current goal
        if (!this._lastGoalDistance) this._lastGoalDistance = centroidLocal.distanceTo(this._currentGoal);
        const currentGoalDistance = centroidLocal.distanceTo(this._currentGoal);

        // If the Shoal is stuck (distance to goal not decreasing significantly), skip to the next goal
        if (Math.abs(currentGoalDistance - this._lastGoalDistance) < 0.1) {
            this._stuckTimer = (this._stuckTimer || 0) + dt;
            if (this._stuckTimer > 2.0) { // If stuck for more than 2 seconds
                this.getPath(); // Skip to the next goal
                this._stuckTimer = 0; // Reset stuck timer
            }
        } else {
            this._stuckTimer = 0; // Reset timer if progress is made
        }
        this._lastGoalDistance = currentGoalDistance;

        if (currentGoalDistance <= this.arrivalRadius) {
            this.getPath(); // If arrived, get next goal
        }

        // convert goal to local for per-fish seek
        const goalLocal = this._currentGoal;
        if (goalLocal) this._tmp.goalLocal.copy(goalLocal);


        const fishes = this.children;
        const neighborRadiusSq = this.neighborRadius * this.neighborRadius;
        const separationRadiusSq = this.separationRadius * this.separationRadius;

        // precompute arrays for speed
        const positions = fishes.map(f => f.position);
        const velocities = fishes.map(f => f.userData.velocity || new THREE.Vector3());

        for (let i = 0; i < fishes.length; i++) {
            const f = fishes[i];
            const pos = positions[i];
            const vel = velocities[i];

            // neighborhood accumulators
            let count = 0;
            const align = this._tmp.align.set(0, 0, 0);
            const coh = this._tmp.coh.set(0, 0, 0);
            const sep = this._tmp.sep.set(0, 0, 0);

            if (bvhTree) {
                // BVH-accelerated neighbor search
                const worldPos = new THREE.Vector3();
                f.getWorldPosition(worldPos);

                const r = this.neighborRadius;
                const searchBox = new THREE.Box3().setFromCenterAndSize(
                    worldPos,
                    new THREE.Vector3(r * 2, r * 2, r * 2)
                );

                const neighbors = [];
                bvhTree.query(searchBox, neighbors);

                for (const neighbor of neighbors) {
                    if (neighbor === f) continue;

                    // Only flock with other ComplexFish (boids)
                    if (neighbor instanceof ComplexFish) {
                        // Convert neighbor world position to local space of this Shoal
                        const nWorldPos = new THREE.Vector3();
                        neighbor.getWorldPosition(nWorldPos);
                        const nLocalPos = this.worldToLocal(nWorldPos.clone());

                        const to = new THREE.Vector3().subVectors(nLocalPos, pos);
                        const d2 = to.lengthSq();

                        if (d2 < neighborRadiusSq) {
                            count++;
                            // Use neighbor velocity (assuming it's stored in userData)
                            const nVel = neighbor.userData.velocity || new THREE.Vector3();
                            align.add(nVel);
                            coh.add(nLocalPos);

                            if (d2 > 0 && d2 < separationRadiusSq) {
                                const inv = 1 / Math.sqrt(d2);
                                sep.addScaledVector(to, -inv);
                            }
                        }
                    }
                }
            } else {
                // Brute force O(N²) approach
                for (let j = 0; j < fishes.length; j++) {
                    if (i === j) continue;
                    const otherPos = positions[j];
                    const to = new THREE.Vector3().subVectors(otherPos, pos);
                    const d2 = to.lengthSq();
                    if (d2 < neighborRadiusSq) {
                        count++;
                        align.add(velocities[j]);
                        coh.add(otherPos);
                        if (d2 > 0 && d2 < separationRadiusSq) {
                            const inv = 1 / Math.sqrt(d2);
                            sep.addScaledVector(to, -inv);
                        }
                    }
                }
            }

            const steer = new THREE.Vector3();
            if (count > 0) {
                // alignment
                align.multiplyScalar(1 / count);
                align.normalize().multiplyScalar(this.maxSpeed);
                align.sub(vel);
                this.limitVector(align, this.maxForce);

                // cohesion
                coh.multiplyScalar(1 / count);
                const cohesionSteer = this.seek(pos, coh, vel, this.neighborRadius);

                // separation already points away; scale to maxForce
                this.limitVector(sep, this.maxForce);

                steer.addScaledVector(sep, this.weightSeparation)
                    .addScaledVector(align, this.weightAlignment)
                    .addScaledVector(cohesionSteer, this.weightCohesion);
            }

            // goal seeking towards current target in local space
            if (goalLocal) {
                const goalSteer = this.seek(pos, this._tmp.goalLocal, vel, this.arrivalRadius);
                steer.addScaledVector(goalSteer, this.weightWander);
            }

            // dynamic obstacle avoidance 
            if (Array.isArray(obstacles) && obstacles.length > 0) {
                const fleeSteer = this.calculateFleeSteer(f, vel, obstacles);
                steer.addScaledVector(fleeSteer, this.weightFlee);
            }

            // integrate velocity and position
            vel.addScaledVector(steer, dt);
            this.limitVector(vel, this.maxSpeed);
            pos.addScaledVector(vel, dt);

            // face velocity direction smoothly (align model +X to velocity)
            if (vel.lengthSq() > 1e-6) {
                this._tmp.fwd.copy(vel).normalize();
                // desired quaternion rotating +X to forward direction
                const desiredQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), this._tmp.fwd);
                const smoothT = Math.min(1, 6 * dt); // smoothing factor
                f.quaternion.slerp(desiredQuat, smoothT);
            }

            // persist velocity
            f.userData.velocity = vel;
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
}
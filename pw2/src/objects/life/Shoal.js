import * as THREE from 'three';
import ComplexFish from './ComplexFish.js';

export default class Shoal extends THREE.Object3D {
    constructor(color) {
        super();
        this.shoalSize = 20;
        this.spread = 9; // radius of initial placement

        // avoidance params (per-fish)
        this.avoidanceRadius = 4.5; // avoidanceRadius: distance at which fish start to react to an obstacle
        this.weightAvoidance = 5.5; // weightAvoidance: how strongly avoidance competes with flocking forces


        // Flocking parameters
        this.neighborRadius = 4.0;
        this.separationRadius = 2.6;
        this.maxSpeed = 4.95;
        this.maxForce = 5.22;

        // Behavior weights 
        this.weightSeparation = 1.8;
        this.weightAlignment = 1.0;
        this.weightCohesion = 0.6;
        this.weightGoal = 0.8;
        this.arrivalRadius = 1.2;


        // small pool of temporary vectors reused to reduce allocations
        this._tmp = {
            steer: new THREE.Vector3(),
            sum: new THREE.Vector3(),
            goalLocal: new THREE.Vector3(),
            worldV: new THREE.Vector3(),
            fwd: new THREE.Vector3(),
        };

        this._startCentroidWorld = null; // captured on first update, world-space
        this._goals = [
            new THREE.Vector3(-10, 26, -45),  // first goal
            new THREE.Vector3(-5, 18, -12),    // second goal
            new THREE.Vector3(8, 22, -40),   // third goal
            new THREE.Vector3(-17, 45, -5),    // fourth goal
        ];

        this._goalIndex = 0;
        this._goalReachedEps = 0.7; // threshold for group centroid to switch goal

        // create fishes around origin
        for (let i = 0; i < this.shoalSize; i++) {
            const f = new ComplexFish(0.2 + Math.random() * 0.3);
            // color if mesh material supports it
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

    update(delta = 0.016, obstacles = []) {
        // Cap delta to keep motion stable even if caller provides large time steps
        const dt = Math.min(Math.max(delta, 0.005), 0.03); // 5ms..30ms

        // compute group centroid (world) to decide goal transitions
        const centroidLocal = this.computeLocalCentroid();
        const centroidWorld = centroidLocal.clone();
        this.localToWorld(centroidWorld);

        const currentGoalWorld = this._goals[this._goalIndex];
        if (currentGoalWorld && centroidWorld.distanceTo(currentGoalWorld) <= this._goalReachedEps) {
            // move to next goal in sequence
            this._goalIndex = (this._goalIndex + 1) % this._goals.length;
        }

        // convert goal to local for per-fish seek
        const goalLocal = currentGoalWorld ? this.worldToLocal(currentGoalWorld.clone()) : null;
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
            const align = new THREE.Vector3();
            const coh = new THREE.Vector3();
            const sep = new THREE.Vector3();

            for (let j = 0; j < fishes.length; j++) {
                if (i === j) continue;
                const otherPos = positions[j];
                const to = new THREE.Vector3().subVectors(otherPos, pos);
                const d2 = to.lengthSq();
                if (d2 < neighborRadiusSq) {
                    count++;
                    // alignment: average neighbor velocity
                    align.add(velocities[j]);
                    // cohesion: steer to average neighbor position
                    coh.add(otherPos);
                    // separation: steer away, stronger when closer
                    if (d2 > 0 && d2 < separationRadiusSq) {
                        const inv = 1 / Math.sqrt(d2); // 1/d
                        sep.addScaledVector(to, -inv); // away from neighbor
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
                const cohesionSteer = this.seek(pos, coh, vel);

                // separation already points away; scale to maxForce
                this.limitVector(sep, this.maxForce);

                steer.addScaledVector(sep, this.weightSeparation)
                    .addScaledVector(align, this.weightAlignment)
                    .addScaledVector(cohesionSteer, this.weightCohesion);
            }

            // goal seeking towards current target in local space
            if (goalLocal) {
                // use arrival so fishes slow down near the goal and don't pass far beyond it
                const goalSteer = this.seek(pos, this._tmp.goalLocal, vel, this.arrivalRadius);
                steer.addScaledVector(goalSteer, this.weightGoal);
            }

            // dynamic obstacle avoidance 
            if (Array.isArray(obstacles) && obstacles.length > 0) {
                steer.addScaledVector(this.avoidObstaclesLocal(f, vel, obstacles), this.weightAvoidance);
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

    avoidObstaclesLocal(fish, currentVel, obstacles) {
        // returns a steering force in local coordinates (not a position delta)
        if (!obstacles || obstacles.length === 0) return new THREE.Vector3(0, 0, 0);

        const steer = new THREE.Vector3();
        let count = 0;

        // Get fish position in world space
        const fishWorldPos = new THREE.Vector3();
        fish.getWorldPosition(fishWorldPos);

        for (let k = 0; k < obstacles.length; k++) {
            const ob = obstacles[k];
            if (!ob || !ob.position) continue;

            // Calculate vector from fish to obstacle in WORLD SPACE
            const toObWorld = new THREE.Vector3().subVectors(ob.position, fishWorldPos);
            const dist = toObWorld.length();
            const effectiveRadius = (ob.avoidanceRadius || 0) + this.avoidanceRadius;

            if (dist > 0 && dist < effectiveRadius) {
                // direction away from obstacle (in world space)
                const awayDirWorld = toObWorld.clone().multiplyScalar(-1).normalize();

                // strength falloff: stronger when closer (exponential for more dramatic effect)
                const strength = Math.pow((effectiveRadius - dist) / effectiveRadius, 2); // 0..1, squared for emphasis

                // Convert away direction to local space for steering calculation
                const awayDirLocal = awayDirWorld.clone();
                awayDirLocal.applyQuaternion(this.quaternion.clone().invert());

                // desired velocity away from obstacle (scaled by strength)
                const desired = awayDirLocal.multiplyScalar(this.maxSpeed * strength);

                // steering = desired - current velocity (so it's a proper force)
                const localSteer = new THREE.Vector3().subVectors(desired, currentVel);

                steer.add(localSteer);
                count++;
            }
        }

        if (count > 0) {
            steer.multiplyScalar(1 / count);
            this.limitVector(steer, this.maxForce);
        }

        return steer;
    }

}
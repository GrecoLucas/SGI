import * as THREE from 'three';
import ComplexFish from './ComplexFish.js';

export default class Shoal extends THREE.Object3D {
    constructor(color) {
        super();
        this.shoalSize = 20 + Math.floor(Math.random() * 5); // 10-14 fish
        this.spread = 9; // radius of initial placement

    // Flocking parameters
    this.neighborRadius = 4.0;
    this.separationRadius = 2.6;
    this.maxSpeed = 4.95;
    this.maxForce = 5.22;

    // Behavior weights
    this.weightSeparation = 1.8;
    this.weightAlignment = 0.8;
    this.weightCohesion = 0.8;
    this.weightGoal = 0.9;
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
            new THREE.Vector3(-10, 16, -45),  // primeiro goal
            new THREE.Vector3(-5, 8, -12),    // segundo goal
            new THREE.Vector3( 8, 12, -40),   // terceiro goal
        ];
        this._goalIndex = 0;
        this._goalReachedEps = 0.7; // threshold for group centroid to switch goal

        this._lastTime = null;
        this.animator = null; // may be set from outside (LifeGroup)

        // create fishes around origin
        for (let i = 0; i < this.shoalSize; i++) {
            const f = new ComplexFish(0.2 + Math.random() * 0.3);
            // color if mesh material supports it
            if (f.mesh && f.mesh.material && color) {
                try { f.mesh.material.color = color.clone(); } catch (e) {}
            }
            // random local offset inside spread sphere
            const offset = new THREE.Vector3(
                (Math.random() - 0.5) * this.spread,
                (Math.random() - 0.5) * (this.spread * 0.4),
                (Math.random() - 0.5) * this.spread
            );
            f.position.copy(offset);
            // random small initial velocity
            f.userData.velocity = new THREE.Vector3((Math.random()-0.5)*0.3, (Math.random()-0.5)*0.08, (Math.random()-0.5)*0.3);
            this.add(f);
        }
    }

    getGoals() {
        return this._goals.map(g => g.clone());
    }

    // Compute centroid of all fish in local coordinates
    _computeLocalCentroid() {
        const c = new THREE.Vector3();
        const n = this.children.length;
        if (n === 0) return c;
        for (const f of this.children) c.add(f.position);
        return c.multiplyScalar(1 / n);
    }

    // Clamp vector length to maxLen (mutates input)
    _limitVector(v, maxLen) {
        const l2 = v.lengthSq();
        if (l2 > maxLen * maxLen) v.multiplyScalar(maxLen / Math.sqrt(l2));
        return v;
    }

    // Compute steering vector to steer from 'from' towards 'to' with optional arrival
    // Reuses temporary vectors to reduce allocations; returns a mutated temp vector.
    _seek(from, to, currentVel, arrivalRadius = 0) {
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
        return this._limitVector(steer, this.maxForce);
    }

    update(delta = 0.016, elapsedTime = 0) {
        // Cap delta to keep motion stable even if caller provides large time steps
        const dt = Math.min(Math.max(delta, 0.005), 0.03); // 5ms..30ms

        // capture initial centroid in world space on first update and set default goals only if none provided
        if (!this._startCentroidWorld) {
            const centroidLocal = this._computeLocalCentroid();
            const centroidWorld = centroidLocal.clone();
            this.localToWorld(centroidWorld);
            this._startCentroidWorld = centroidWorld.clone();
            this._goalIndex = 0;
        }

        // compute group centroid (world) to decide goal transitions
        const centroidLocal = this._computeLocalCentroid();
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
                this._limitVector(align, this.maxForce);

                // cohesion
                coh.multiplyScalar(1 / count);
                const cohesionSteer = this._seek(pos, coh, vel);

                // separation already points away; scale to maxForce
                this._limitVector(sep, this.maxForce);

                steer.addScaledVector(sep, this.weightSeparation)
                     .addScaledVector(align, this.weightAlignment)
                     .addScaledVector(cohesionSteer, this.weightCohesion);
            }

            // goal seeking towards current target in local space
            if (goalLocal) {
                // use arrival so fishes slow down near the goal and don't pass far beyond it
                const goalSteer = this._seek(pos, this._tmp.goalLocal, vel, this.arrivalRadius);
                steer.addScaledVector(goalSteer, this.weightGoal);
            }

            // integrate velocity and position
            vel.addScaledVector(steer, dt);
            this._limitVector(vel, this.maxSpeed);
            pos.addScaledVector(vel, dt);

            // face velocity direction smoothly (align model +X to velocity)
            if (vel.lengthSq() > 1e-6) {
                this._tmp.fwd.copy(vel).normalize();
                // desired quaternion rotating +X to forward direction
                const desiredQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), this._tmp.fwd);
                const smoothT = Math.min(1, 6 * dt); // smoothing factor
                f.quaternion.slerp(desiredQuat, smoothT);
            }

            // animate fish body wobble
            if (f instanceof ComplexFish && typeof f.update === 'function') {
                f.update(elapsedTime);
            }

            // persist velocity
            f.userData.velocity = vel;
        }
    }
}
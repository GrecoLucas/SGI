import * as THREE from 'three';

export class FlockingSystem {
    constructor(params = {}) {
        this.boids = [];
        this.params = Object.assign({
            perceptionRadius: 1.5,
            separationRadius: 0.6,
            weightSeparation: 1.8,
            weightAlignment: 1.0,
            weightCohesion: 1.0,
            maxSpeed: 1.0,
            maxForce: 0.05
        }, params);
        this._perceptionRadiusSq = this.params.perceptionRadius * this.params.perceptionRadius;
        this._separationRadiusSq = this.params.separationRadius * this.params.separationRadius;
    }

    register(entity) {
        const boid = {
            entity,
            position: entity.position.clone(),
            velocity: (entity.userData.velocity ? entity.userData.velocity.clone() : new THREE.Vector3()),
        };
        this.boids.push(boid);
        return boid;
    }

    unregister(entity) {
        this.boids = this.boids.filter(b => b.entity !== entity);
    }

    findNeighbors(index) {
        const self = this;
        const b = this.boids[index];
        const res = [];
        const pr2 = this._perceptionRadiusSq;
        for (let i = 0; i < this.boids.length; i++) {
            if (i === index) continue;
            const other = this.boids[i];
            if (b.position.distanceToSquared(other.position) <= pr2) res.push(other);
        }
        return res;
    }

    _limit(vec, max) {
        const l2 = vec.lengthSq();
        if (l2 > max * max) vec.setLength(max);
    }

    update(dt) {
        if (this.boids.length === 0) return;

        // compute steers for each boid first (so updates are simultaneous)
        const steers = new Array(this.boids.length);
        for (let i = 0; i < this.boids.length; i++) {
            const b = this.boids[i];
            const neighbors = this.findNeighbors(i);

            // if no neighbors produce small random wandering
            if (neighbors.length === 0) {
                steers[i] = new THREE.Vector3((Math.random()-0.5)*0.002, (Math.random()-0.5)*0.002, (Math.random()-0.5)*0.002);
                continue;
            }

            // separation
            const sep = new THREE.Vector3();
            let sepCount = 0;
            const sepR2 = this._separationRadiusSq;
            for (const n of neighbors) {
                const diff = new THREE.Vector3().subVectors(b.position, n.position);
                const d2 = diff.lengthSq();
                if (d2 < 1e-6) continue;
                if (d2 < sepR2) {
                    diff.normalize().divideScalar(Math.sqrt(d2)); // stronger when closer
                    sep.add(diff);
                    sepCount++;
                }
            }
            if (sepCount > 0) sep.divideScalar(sepCount);

            // alignment
            const ali = new THREE.Vector3();
            for (const n of neighbors) ali.add(n.velocity);
            ali.divideScalar(neighbors.length);

            // cohesion
            const center = new THREE.Vector3();
            for (const n of neighbors) center.add(n.position);
            center.divideScalar(neighbors.length);
            const coh = new THREE.Vector3().subVectors(center, b.position);

            // convert into steering: desired = norm(desired)*maxSpeed; steer = desired - velocity
            const desiredAli = ali.clone();
            if (desiredAli.lengthSq() > 1e-6) desiredAli.setLength(this.params.maxSpeed);
            const steerAli = new THREE.Vector3().subVectors(desiredAli, b.velocity);

            const desiredCoh = coh.clone();
            if (desiredCoh.lengthSq() > 1e-6) desiredCoh.setLength(this.params.maxSpeed);
            const steerCoh = new THREE.Vector3().subVectors(desiredCoh, b.velocity);

            const desiredSep = sep.clone();
            if (desiredSep.lengthSq() > 1e-6) desiredSep.setLength(this.params.maxSpeed);
            const steerSep = new THREE.Vector3().subVectors(desiredSep, b.velocity);

            // weighted sum
            const steer = new THREE.Vector3();
            steer.addScaledVector(steerSep, this.params.weightSeparation);
            steer.addScaledVector(steerAli, this.params.weightAlignment);
            steer.addScaledVector(steerCoh, this.params.weightCohesion);

            // limit force
            this._limit(steer, this.params.maxForce);

            steers[i] = steer;
        }

        // apply steers
        for (let i = 0; i < this.boids.length; i++) {
            const b = this.boids[i];
            const steer = steers[i];
            // prefer entity to apply forces so visuals/orientation handled there
            if (typeof b.entity.applyBoidForces === 'function') {
                b.entity.applyBoidForces(steer, dt, { params: this.params, neighbors: this.findNeighbors(i) });
            } else {
                // fallback: integrate here
                b.velocity.addScaledVector(steer, dt);
                this._limit(b.velocity, this.params.maxSpeed);
                b.position.addScaledVector(b.velocity, dt);
                b.entity.position.copy(b.position);
                b.entity.userData.velocity = b.velocity.clone();
            }

            // sync boid state from entity
            b.position.copy(b.entity.position);
            if (b.entity.userData.velocity) b.velocity.copy(b.entity.userData.velocity);
        }
    }
}
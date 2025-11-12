import * as THREE from 'three';
import ComplexFish from './ComplexFish.js';

export default class Shoal extends THREE.Object3D {
    constructor(color) {
        super();
        this.shoalSize = 30;
        this.spread = 9; // radius of initial placement

        // avoidance params (per-fish)
        this.avoidanceRadius = 0.6; // avoidanceRadius: distance at which fish start to react to an obstacle
        this.weightAvoidance = 4.5; // weightAvoidance: how strongly avoidance competes with flocking forces (baixo = suave)
        this.avoidancePredictionRadius = 5.0; // distance ahead of fish to check for obstacles (maior = antecipa mais)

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
        this.arrivalRadius = 1.4;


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
            const f = new ComplexFish();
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
            f.scale.setScalar(0.3);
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
                const cohesionSteer = this.seek(pos, coh, vel, this.neighborRadius);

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
        // Retorna uma força de manobra (steering force) em coordenadas locais
        if (!obstacles || obstacles.length === 0) return new THREE.Vector3(0, 0, 0);

        const steer = new THREE.Vector3();
        let count = 0;

        // Posição do peixe no espaço do mundo
        const fishWorldPos = new THREE.Vector3();
        fish.getWorldPosition(fishWorldPos);

        for (let k = 0; k < obstacles.length; k++) {
            const ob = obstacles[k];
            if (!ob || !ob.position) continue;

            // "Zona Vermelha" (raio que NUNCA deve ser tocado)
            const effectiveRadius = (ob.avoidanceRadius || 0) + this.avoidanceRadius;

            // "Zona de Detecção" (para antecipação)
            const detectionRadius = effectiveRadius + this.avoidancePredictionRadius;

            // Vetor do peixe para o obstáculo (world space)
            const toObWorld = new THREE.Vector3().subVectors(ob.position, fishWorldPos);
            const dist = toObWorld.length();

            // Peixe só reage se estiver dentro da "Zona de Detecção"
            if (dist > 0 && dist < detectionRadius) {
                
                // ############### MUDANÇA 1: FORÇA LINEAR ###############
                // (dist - effectiveRadius) nos dá 0 na borda vermelha, avoidancePredictionRadius na borda de detecção
                // Normalizamos isso (0 a 1) e invertemos (1 a 0)
                const normalizedDist = (dist - effectiveRadius) / this.avoidancePredictionRadius;
                // const strength = Math.pow(Math.max(0, 1 - normalizedDist), 2); // <--- LENTO (Quadrático)
                const strength = Math.max(0, 1 - normalizedDist); // <--- RÁPIDO (Linear)
                
                // Se a força for zero (está na borda), não faz nada
                if (strength <= 0) continue;

                // --- Lógica de direção lateral (como estava antes) ---
                const awayDirWorld = toObWorld.clone().multiplyScalar(-1).normalize();
                const perpendicularWorld = new THREE.Vector3(-awayDirWorld.z, awayDirWorld.y * 0.3, awayDirWorld.x).normalize();
                const blendFactor = 0.7; 
                const steerDirWorld = new THREE.Vector3()
                    .addScaledVector(perpendicularWorld, blendFactor)
                    .addScaledVector(awayDirWorld, 1 - blendFactor)
                    .normalize();
                
                const steerDirLocal = steerDirWorld.clone();
                steerDirLocal.applyQuaternion(this.quaternion.clone().invert());

                // ############### MUDANÇA 2: APLICAR FORÇA CORRETAMENTE ###############
                
                // A velocidade desejada é SEMPRE a velocidade máxima na direção do desvio
                const desired = steerDirLocal.multiplyScalar(this.maxSpeed);

                // A manobra é a diferença (desired - current)
                const localSteer = new THREE.Vector3().subVectors(desired, currentVel);

                // NÓS LIMITAMOS A *FORÇA* da manobra com base na proximidade (strength)
                // Em vez de limitar a velocidade desejada.
                this.limitVector(localSteer, this.maxForce * strength); 
                
                steer.add(localSteer);
                count++;
            }
        }
        return steer;
    }
}
import * as THREE from 'three';
import ComplexFish from './ComplexFish.js';
import { FlockingSystem } from '../../utils/flockingSystem.js';

export default class Shoal extends THREE.Object3D {
    constructor(color) {
        super();
        this.shoalSize = 6 + Math.floor(Math.random() * 5); // 6-10 fish
        this.spread = 9; // radius of initial placement
        this.flocking = new FlockingSystem({
            perceptionRadius: 0.9,
            separationRadius: 0.45,
            weightSeparation: 2.0,
            weightAlignment: 1.0,
            weightCohesion: 1.0,
            maxSpeed: 0.8,
            maxForce: 0.06
        });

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
            f.userData.velocity = new THREE.Vector3((Math.random()-0.5)*0.4, (Math.random()-0.5)*0.1, (Math.random()-0.5)*0.4);
            this.add(f);
            this.flocking.register(f);
        }
    }

}
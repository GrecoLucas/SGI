import * as THREE from 'three';
import { Rock1 } from '../rock/Rock1.js';

class Rocks extends THREE.Object3D {

    /**
     * @param {number} numRocks
     * @param {number} areaWidth
     * @param {number} areaDepth
     * @param {number} margin
     */
    constructor(numRocks, areaWidth, areaDepth, margin, textureHelper = null) {
        super();
        this.types = [Rock1];
        this.textureHelper = textureHelper;
        this.positions = [];

        this.areaWidth = Math.max(0, areaWidth);
        this.areaDepth = Math.max(0, areaDepth);
        this.margin = Math.max(0, margin);

        this.minDistance = 0.25; 
        this.minDistSq = this.minDistance * this.minDistance;
        this.maxAttempts = 10;

        this.populate(numRocks);
    }

    // creates and positions N rocks
    populate(count) {
        for (let i = 0; i < count; i++) {
            const Type = this.pickType();
            const plant = this.createInstance(Type);

            const pos = this.generateNonOverlappingPosition();
            if (pos === undefined) {
                console.warn('Could not find non-overlapping position for plant');
                return;
            }

            this.positions.push(pos.clone());
            this.place(plant, pos);
            this.add(plant);
        }
    }

    // picks a rock type
    pickType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
    }

    // creates a rock instance and applies initial scale/rotation
    createInstance(Type) {
        const rock = new Type(Math.random(), this.textureHelper);
        const scale = 0.8 + Math.random() * 0.8;
        rock.scale.set(scale, scale, scale);
        rock.rotation.y = Math.random() * Math.PI * 2;
        return rock;
    }

    // places the rock at the given position
    place(obj, position) {
        obj.position.copy(position);
    }

    // generates a position that is not too close to existing ones
    generateNonOverlappingPosition() {
        let attempts = 0;
        let pos = null;
        while (attempts < this.maxAttempts) {
            const halfW = Math.max(0, this.areaWidth / 2 - this.margin);
            const halfD = Math.max(0, this.areaDepth / 2 - this.margin);
            if (halfW === 0 || halfD === 0) {
                pos = new THREE.Vector3(0, 0, 0);
            } else {
                pos = new THREE.Vector3((Math.random() * 2 - 1) * halfW, 0, (Math.random() * 2 - 1) * halfD);
            }

            const collides = this.positions.some(p => p.distanceToSquared(pos) < this.minDistSq);
            if (!collides) return pos;
            attempts++;
        }
        return undefined;
    }
}

export { Rocks };
import * as THREE from 'three';
import {Coral1} from '../coral/Coral1.js';
import {Coral2} from '../coral/Coral2.js';

class Corals extends THREE.Object3D {

    /**
     * @param {number} numCorals
     * @param {number} areaWidth - interior available width where corals can be placed
     * @param {number} areaDepth - interior available depth where corals can be placed
     * @param {number} margin - safety margin from aquarium walls
     */
    constructor(numCorals, areaWidth, areaDepth, margin) {
        super();
        this.types = [Coral1, Coral2];
        this.positions = [];  // save positions to avoid overlaps

        this.areaWidth = Math.max(0, areaWidth);
        this.areaDepth = Math.max(0, areaDepth);
        this.margin = Math.max(0, margin);

        this.minDistance = 2; // minimum distance between corals
        this.minDistSq = this.minDistance * this.minDistance;
        this.maxAttempts = 10; 

        this._populate(numCorals);
    }

    // creates and positions N corals
    _populate(count) {
        for (let i = 0; i < count; i++) {
            const CoralType = this._pickType();
            const coral = this._createCoralInstance(CoralType);

            const pos = this._generateNonOverlappingPosition();
            if (pos === undefined) {
                console.warn("Could not find non-overlapping position for coral");
                return;
            }

            this.positions.push(pos.clone());

            this._placeCoral(coral, pos);
            this.add(coral);
        }
    }

    // picks a coral type 
    _pickType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
    }

    // creates a coral instance and applies initial scale/rotation
    _createCoralInstance(CoralType) {
        const randomColor = Math.random();
        const coral = new CoralType(randomColor);
        coral.rotation.y = Math.random() * Math.PI * 2;
        const scale = 0.8 + Math.random() * 0.6;
        coral.scale.set(scale, scale, scale);
        return coral;
    }

    // places the coral in the scene 
    _placeCoral(coral, position) {
        coral.position.copy(position);
    }

    // generates a position that is not too close to existing ones
    _generateNonOverlappingPosition() {
        let attempts = 0;
        let pos;
        do {
            const halfW = Math.max(0, this.areaWidth / 2 - this.margin);
            const halfD = Math.max(0, this.areaDepth / 2 - this.margin);
            if (halfW === 0 || halfD === 0) {
                pos = new THREE.Vector3(0, 0, 0);
            } else {
                pos = new THREE.Vector3((Math.random() * 2 - 1) * halfW, 0, (Math.random() * 2 - 1) * halfD);
            }
             } while (
            attempts < this.maxAttempts &&
            this.positions.some(p => p.distanceToSquared(pos) < this.minDistSq)
        );

        // if it fails after maxAttempts, return the last generated
        if(attempts < this.maxAttempts)
            return pos;
        return undefined;
    }
}

export { Corals };
import * as THREE from 'three';
import {Jellyfish} from '../life/Jellyfish.js';
import {ComplexFish} from '../life/ComplexFish.js';

class LifeGroup extends THREE.Object3D {

    /**
     * @param {number} count - number of life objects 
     * @param {number} areaWidth - available width inside aquarium
     * @param {number} areaDepth - available depth inside aquarium
     * @param {number} areaHeight - available water height (y range)
     * @param {number} margin - safety margin from aquarium walls
     */
    constructor(count, areaWidth, areaDepth, areaHeight, margin = 0.1) {
        super();

        this.types = [Jellyfish, ComplexFish];

        // store placed instances with their positions and horizontal radius for spacing
        this.placed = [];

        this.count = Math.max(0, Math.floor(count));
        this.areaWidth = Math.max(0, areaWidth);
        this.areaDepth = Math.max(0, areaDepth);
        this.areaHeight = Math.max(0, areaHeight);
        this.margin = Math.max(0, margin);

        // minimum 3D spacing 
        this.minDistance = 0.6;
        this.minDistSq = this.minDistance * this.minDistance;
        this.maxAttempts = 30;

        this.populate(this.count);
    }

    pickType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
    }

    createInstance(Type) {
        // pass a color object to life types that accept color; pick a soft random color
        const color = new THREE.Color().setHSL(Math.random(), 0.6, 0.6);
        const inst = new Type(color);
        // random orientation and scale
        // give each life instance a slightly different orientation in all axes
        inst.rotation.x = (Math.random() - 0.5) * 1.0; // tilt up to ~0.5 rad
        inst.rotation.y = Math.random() * Math.PI * 2; // full yaw
        inst.rotation.z = (Math.random() - 0.5) * 1.0; // tilt up to ~0.5 rad
        const s = 0.55 + Math.random() * 0.55;
        inst.scale.set(s, s, s);
        return inst;
    }

    // Compute extents using bounding box for better accuracy
    estimateExtents(inst) {
        inst.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(inst);
        // Convert to local since inst at origin; box gives world since no parent yet
        const up = Math.max(0, box.max.y);
        const down = Math.max(0, -box.min.y);
        const horizontalRadius = Math.max(
            Math.abs(box.min.x), Math.abs(box.max.x),
            Math.abs(box.min.z), Math.abs(box.max.z)
        );
        // Add a tiny buffer
        return { up: up + 0.02, down: down + 0.02, horizontalRadius: horizontalRadius + 0.02 };
    }

    // avoid placing too close to each other and to walls/floor/top
    generateNonOverlappingPosition(extents) {
        let attempts = 0;

        // compute available horizontal range considering wall margin and object radius
        const wallClear = Math.max(0.15, extents.horizontalRadius);
        const halfW = Math.max(0, this.areaWidth / 2 - this.margin - wallClear);
        const halfD = Math.max(0, this.areaDepth / 2 - this.margin - wallClear);

        // compute available vertical range considering floor/ceiling margin and object extents
        const minBand = this.areaHeight * 0.25;
        const maxBand = this.areaHeight * 0.85;
        let minY = Math.max(extents.down + this.margin, minBand);
        let maxY = Math.min(this.areaHeight - this.margin - extents.up, maxBand);

        while (attempts < this.maxAttempts) {
            const x = (Math.random() - Math.random()) * halfW;
            const z =  (Math.random() - Math.random()) * halfD;
            const y = minY + Math.random() * (maxY - minY);
            const pos = new THREE.Vector3(x, y, z);

            // spacing based on sum of radii + margin
            const tooClose = this.placed.some(p => p.position.distanceToSquared(pos) < Math.pow(p.radius + extents.horizontalRadius + this.margin, 2));
            if (!tooClose) return pos;
            attempts++;
        }

        // failed to find non-overlapping position
        return undefined;
    }

    populate(count) {
        for (let i = 0; i < count; i++) {
            const Type = this.pickType();
            const inst = this.createInstance(Type);
            const extents = this.estimateExtents(inst);

            const pos = this.generateNonOverlappingPosition(extents);
            if (!pos) {
                console.warn('LifeGroup: could not find non-overlapping position for life object');
                continue;
            }

            inst.position.copy(pos);
            this.placed.push({ position: pos.clone(), radius: extents.horizontalRadius });
            this.add(inst);
        }
    }

}

export { LifeGroup };
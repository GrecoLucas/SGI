import * as THREE from 'three';
import { getRandomBetweenInclusive } from '../../utils/utils.js';
import { ComplexFish } from '../life/ComplexFish.js';
import { Jellyfish } from '../life/Jellyfish.js';

import Shark from '../life/Shark.js';
import Shoal from '../life/Shoal.js';
class LifeGroup extends THREE.Object3D {

    /**
     * @param {number} count - number of life objects
     * @param {number} areaWidth - aquarium width
     * @param {number} areaDepth - aquarium depth
     * @param {number} areaHeight - water height
     * @param {number} margin - safety margin from aquarium walls
     */
    constructor(count, areaWidth, areaDepth, areaHeight, margin = 0.1, textureHelper = null) {
        super();

        this.types = [
            { Ctor: Jellyfish, weight: 0.7 },
            { Ctor: ComplexFish, weight: 0.3 }
        ];

        // Placed instances with positions and horizontal radius used for spacing
        this.placed = [];

        this.textureHelper = textureHelper;
        this.count = Math.max(0, Math.floor(count));
        this.areaWidth = Math.max(0, areaWidth);
        this.areaDepth = Math.max(0, areaDepth);
        this.areaHeight = Math.max(0, areaHeight);
        this.margin = Math.max(0, margin);

        // Minimum spacing and attempt limits
        this.maxAttempts = 30;

        this.populate(this.count);
        this.addShoal();
        this.addShark();
        this.assignRandomTargetsToFishes(3);
    }

    addShoal() {
        // Add a predefined shoal placed at a fixed offset
        const shoalPosition = new THREE.Vector3(3, 18, 5);
        const scale = getRandomBetweenInclusive(0.2, 0.4);
        const shoalSize = getRandomBetweenInclusive(70, 100);
        // Use ComplexFish by default, but can be changed via Contents
        const shoal = new Shoal(new THREE.Color().setHSL(Math.random(), 0.6, 0.6), shoalSize, scale, this.textureHelper, false, ComplexFish);
        shoal.position.copy(shoalPosition);
        this.add(shoal);

    }

    addShark() {
        const shark = new Shark(0.6); // Scale factor 0.6

        // Set wander box for the shark
        const margin = 5.0;
        const min = new THREE.Vector3(
            -this.areaWidth / 2 + margin,
            margin,
            -this.areaDepth / 2 + margin
        );
        const max = new THREE.Vector3(
            this.areaWidth / 2 - margin,
            Math.max(margin + 0.1, this.areaHeight - margin),
            this.areaDepth / 2 - margin
        );
        shark.wanderBox = { min, max };

        // Initial position
        shark.position.set(0, this.areaHeight / 2, 0);

        this.add(shark);
    }


    // Choose a life type at random
    pickType() {
        const r = Math.random();
        let acc = 0;
        for (const entry of this.types) {
            acc += entry.weight;
            if (r <= acc) return entry.Ctor;
        }
    }
    // Create an instance with a soft random color, orientation and scale
    createInstance(Type) {
        const color = new THREE.Color().setHSL(Math.random(), 0.6, 0.6);
        const inst = new Type(this.textureHelper);
        inst.rotation.x = (Math.random() - 0.5) * 1.0;
        inst.rotation.y = Math.random() * Math.PI * 2;
        inst.rotation.z = (Math.random() - 0.5) * 1.0;
        const s = 0.3 + Math.random() * 0.55;
        inst.scale.set(s, s, s);
        inst.userData.originalScale = s;
        return inst;
    }

    // Estimate vertical and horizontal extents via bounding box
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
        // Add a small buffer
        return { up: up + 0.02, down: down + 0.02, horizontalRadius: horizontalRadius + 0.02 };
    }

    // Generate a non-overlapping position inside the aquarium bounds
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
            const z = (Math.random() - Math.random()) * halfD;
            const y = minY + Math.random() * (maxY - minY);
            const pos = new THREE.Vector3(x, y, z);

            // spacing check based on radii + margin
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
                console.warn('LifeGroup: could not find non-overlapping position for life object names ' + Type.name);
                continue;
            }

            inst.position.copy(pos);
            this.placed.push({ position: pos.clone(), radius: extents.horizontalRadius });
            this.add(inst);
        }
    }

    _randomPositionInsideBounds() {
        const halfW = Math.max(0, this.areaWidth / 2 - this.margin);
        const halfD = Math.max(0, this.areaDepth / 2 - this.margin);

        const minBand = this.areaHeight * 0.25;
        const maxBand = this.areaHeight * 0.85;
        const minY = Math.max(this.margin, minBand);
        const maxY = Math.min(this.areaHeight - this.margin, maxBand);

        const x = (Math.random() - 0.5) * 2 * halfW;
        const z = (Math.random() - 0.5) * 2 * halfD;
        const y = minY + Math.random() * (Math.max(0.0001, maxY - minY));

        return new THREE.Vector3(x, y, z);
    }

    assignRandomTargetsToFishes(targetCount = 3) {
        if (targetCount <= 0) return;

        for (const child of this.children) {
            // Skip groups like Shoal (they are not ComplexFish instances directly)
            if (child instanceof ComplexFish) {
                // Only operate on fishes that are direct children of LifeGroup
                if (child.parent !== this) continue;

                const targets = [];
                for (let i = 0; i < targetCount; i++) {
                    targets.push(this._randomPositionInsideBounds());
                }

                child.userData.targets = targets;
                child.userData._targetIndex = 0;

                // assign first target immediately
                if (typeof child.setTarget === 'function') {
                    child.setTarget(targets[0].clone());
                }
            }
        }
    }

}

export { LifeGroup };

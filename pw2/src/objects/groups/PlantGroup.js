import * as THREE from 'three';
import { Plant1 } from '../plant/Plant1.js';
import { Plant2 } from '../plant/Plant2.js';

class Plants extends THREE.Object3D {

    /**
     * @param {number} numPlants
     * @param {number} areaWidth
     * @param {number} areaDepth
     * @param {number} margin
     */
    constructor(numPlants, areaWidth, areaDepth, margin, textureHelper = null) {
        super();
        this.types = [Plant1, Plant2];
        this.positions = [];

        this.areaWidth = Math.max(0, areaWidth);
        this.areaDepth = Math.max(0, areaDepth);
        this.margin = Math.max(0, margin);

        this.minDistance = 0.25; 
        this.minDistSq = this.minDistance * this.minDistance;
        this.maxAttempts = 10;
        this.textureHelper = textureHelper;

        this.populate(numPlants);
    }

    // creates and positions N plants
    populate(count) {
        // Precompute maximum distance from center to corner for normalization
        const maxX = Math.max(0, this.areaWidth / 2 - this.margin);
        const maxZ = Math.max(0, this.areaDepth / 2 - this.margin);
        const maxDist = Math.sqrt(maxX * maxX + maxZ * maxZ) || 1.0;

        for (let i = 0; i < count; i++) {
            const Type = this.pickType();

            const pos = this.generateNonOverlappingPosition();
            if (pos === undefined) {
                console.warn('Could not find non-overlapping position for plant');
                return;
            }

            // compute normalized distance from center (0..1)
            const dist = Math.sqrt(pos.x * pos.x + pos.z * pos.z);
            const norm = Math.min(1, Math.max(0, dist / maxDist));

            // map normalized distance to radial segment count: near -> 6, far -> 2
            const maxSeg = 6;
            const minSeg = 2;

            const plant = this.createInstance(Type);

            this.positions.push(pos.clone());
            this.place(plant, pos);
            this.add(plant);
        }
    }

    // picks a plant type
    pickType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
    }
    // creates a plant instance with LOD 
    createInstance(Type) {
        // fixed segment counts as requested
        const HIGH_SEGS = 3;
        const MID_SEGS = 2;

        const segHigh = HIGH_SEGS;
        const segMid = MID_SEGS;

        let proxyColorHex = 0x2ea043; // green for Plant1
        if (Type === Plant2) proxyColorHex = 0xff8a33; // orange for Plant2
        const proxyColor = new THREE.Color(proxyColorHex);

        // High detail: full plant (animated)
        const high = new Type(Math.random(), segHigh, this.textureHelper);
        high.rotation.y = Math.random() * Math.PI * 2;
        const scale = 0.6 + Math.random() * 0.8;
        high.scale.set(scale, scale, scale);

        // Medium detail: same plant class but with fewer radial segments 
        const mid = new Type(Math.random(), segMid, this.textureHelper);
        mid.rotation.y = high.rotation.y; // keep same orientation for silhouette
        mid.scale.copy(high.scale);

        // Low detail: very cheap cone proxy 
        const lowGeom = new THREE.ConeGeometry(0.12 * scale, 0.3 * scale, 3);
        const lowMat = new THREE.MeshBasicMaterial({ color: proxyColor, side: THREE.DoubleSide });
        const low = new THREE.Mesh(lowGeom, lowMat);

        low.traverse((node) => {
            if (node instanceof THREE.Mesh) {
                node.castShadow = true;
                node.receiveShadow = true;
            }
        });

        low.position.y = 0.15 * scale;
        low.rotation.y = high.rotation.y;

        const lod = new THREE.LOD();

        lod.addLevel(high, 0);      // full detail
        lod.addLevel(mid, 60);      // medium distance
        lod.addLevel(low, 120);     // far away

        // Set radius for BVH optimization on the LOD object itself
        lod.userData.radius = 0.5;

        return lod;
    }

    // places the plant at the given position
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

export { Plants };
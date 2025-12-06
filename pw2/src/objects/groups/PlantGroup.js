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

        this.variationCount = 2; // How many color/shape variations to cache per type

        // Pre-generate prototypes for each type
        this.prototypes = new Map();
        this.initPrototypes();

        this.populate(numPlants);
    }

    initPrototypes() {
        // fixed segment counts as requested
        const HIGH_SEGS = 3;
        const MID_SEGS = 2;

        this.types.forEach(Type => {
            const variations = [];

            for (let i = 0; i < this.variationCount; i++) {
                // High detail: full plant (animated)
                const high = new Type(Math.random(), HIGH_SEGS, this.textureHelper);

                // Get params for consistent clones
                const params = (typeof high.getParameters === 'function') ? high.getParameters() : null;
                const proxyColorHex = (params && params.colors) ? params.colors.branch : 0x2ea043;
                const proxyColor = new THREE.Color(proxyColorHex);

                const mid = new Type(Math.random(), MID_SEGS, this.textureHelper);

                // Low detail: very cheap cone proxy 
                const scale = 1.0;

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

                const lod = new THREE.LOD();
                lod.addLevel(high, 0);      // full detail
                lod.addLevel(mid, 60);      // medium distance
                lod.addLevel(low, 120);     // far away

                // Set radius for BVH optimization on the LOD object itself
                lod.userData.radius = 0.5;

                variations.push(lod);
            }
            this.prototypes.set(Type, variations);
        });
    }

    // creates and positions N plants
    populate(count) {
        for (let i = 0; i < count; i++) {
            const Type = this.pickType();
            const prototypesList = this.prototypes.get(Type);

            if (!prototypesList || prototypesList.length === 0) continue;

            const proto = prototypesList[Math.floor(Math.random() * prototypesList.length)];
            const plant = proto.clone();

            const pos = this.generateNonOverlappingPosition();
            if (pos === undefined) {
                console.warn('Could not find non-overlapping position for plant');
                return;
            }

            this.positions.push(pos.clone());
            this.place(plant, pos);

            // Apply Instance Randomization
            plant.rotation.y = Math.random() * Math.PI * 2;
            const scale = 0.6 + Math.random() * 0.8;
            plant.scale.set(scale, scale, scale);

            this.add(plant);
        }
    }

    // picks a plant type
    pickType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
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
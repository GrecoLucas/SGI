import * as THREE from 'three';
import { Corals } from '../objects/groups/CoralGroup.js';
import { Plants } from '../objects/groups/PlantGroup.js';
import { Rocks } from '../objects/groups/RockGroup.js'; // <--- added

class Terrain {
    constructor(width, depth, material, numSeafloor = 24) {
        this.width = width;
        this.depth = depth;
        this.material = material;
        this.numSeafloor = numSeafloor;

        // groups to hold generated things so we can clear/replace them
        this.coralsGroup = null;
        this.plantsGroup = null;
        this.rocksGroup = null; // <--- added
        // default configuration for things placement (can be overridden in buildThings)
        this.thingConfig = {
            corals: { count: this.numSeafloor, marginRatio: 0.05 },
            plants: { count: Math.floor(this.numSeafloor * 0.7), marginRatio: 0.05 },
            rocks: { count: Math.max(3, Math.floor(this.numSeafloor * 0.25)), marginRatio: 0.08 }, // <--- added
            liftOffset: 0.05
        };

        this.heightGrid = null;
        this.hmW = 0;
        this.hmH = 0;
        this.heightScale = 5; // controla a intensidade do relevo
        this.MinHeight = 0.1;
        this.path = './src/assets/Heightmap4.png';

        // create a group to hold both terrain mesh and corals
        this.group = new THREE.Group();

        // placeholder geometry until heightmap is loaded
        const baseGeom = new THREE.BufferGeometry();
        this.mesh = new THREE.Mesh(baseGeom, this.material);
        this.mesh.rotation.x = -Math.PI / 2;
        this.mesh.receiveShadow = true;
        this.group.add(this.mesh);

        this.buildTerrain();
    }

    // Build Terrain from heightmap --------------------
    buildTerrain() {
        const loader = new THREE.TextureLoader();
        loader.load(this.path, (texture) => {

            // extract image data from texture
            const { imgData, w, h } = this.getImageData(texture); 
            // create top geometry and apply heightmap
            const topGeom = new THREE.PlaneGeometry(this.width, this.depth, w - 1, h - 1);
            this.applyHeightmap(topGeom, imgData, w, h);
            // store grid dimensions for sampling
            this.hmW = w;
            this.hmH = h;
            // build solid geometry (top + bottom + sides)
            const solid = this.buildSolidFromTop(topGeom, w, h);

            // update mesh geometry
            if (this.mesh) {
                if (this.mesh.geometry) this.mesh.geometry.dispose();
                this.mesh.geometry = solid;
                this.mesh.receiveShadow = true;
                this.mesh.castShadow = false;
                this.mesh.rotation.x = -Math.PI / 2;
                
                // create things with default configuration after terrain is ready
                this.buildThings();

            }
        });
    }

    // Extract image data from a heightmap texture
    getImageData(texture) {
        const img = texture.image;
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, img.width, img.height).data;
        return { imgData, w: img.width, h: img.height };
    }

    // Apply the heightmap to the vertices of the top geometry
    applyHeightmap(geometry, imgData, w, h) {
        const posAttr = geometry.attributes.position;
        const MinHeight = this.MinHeight;

        // store height grid for sampling
        this.heightGrid = new Float32Array(w * h);

        for (let i = 0; i < posAttr.count; i++) {
            const x = i % w;
            const y = Math.floor(i / w);
            const pixelIndex = (y * w + x) * 4;
            const height = imgData[pixelIndex] / 255.0; // R channel (grayscale)
            let z = height * this.heightScale;
            if (z < MinHeight) z = MinHeight;
            posAttr.setZ(i, z);
            this.heightGrid[y * w + x] = z;
        }

        posAttr.needsUpdate = true;
        geometry.computeVertexNormals();
    }

    // Build a solid BufferGeometry (top + sides)
    buildSolidFromTop(topGeometry, w, h) {
        const posAttr = topGeometry.attributes.position;
        const topPositions = posAttr.array;
        const topIndex = topGeometry.index.array;
        const N = posAttr.count;

        // Positions 
        const positions = new Float32Array((N * 2) * 3);
        for (let i = 0; i < N; i++) {
            positions[3 * i + 0] = topPositions[3 * i + 0];
            positions[3 * i + 1] = topPositions[3 * i + 1];
            positions[3 * i + 2] = topPositions[3 * i + 2];
        }
        for (let i = 0; i < N; i++) {
            positions[3 * (N + i) + 0] = topPositions[3 * i + 0];
            positions[3 * (N + i) + 1] = topPositions[3 * i + 1];
        }

        // Index 
        const topIndices = Array.from(topIndex);
        const sideIndices = [];
        const pushSideQuad = (aTop, bTop, aBot, bBot) => {
            sideIndices.push(aTop, bTop, bBot);
            sideIndices.push(aTop, bBot, aBot);
        };

        // Horizontal edges (y = 0) and (y = h-1)
        for (let x = 0; x < w - 1; x++) {
            let a = 0 * w + x;
            let b = 0 * w + (x + 1);
            pushSideQuad(a, b, a + N, b + N);

            a = (h - 1) * w + x;
            b = (h - 1) * w + (x + 1);
            pushSideQuad(b, a, b + N, a + N);
        }

        // Vertical edges (x = 0) and (x = w-1)
        for (let y = 0; y < h - 1; y++) {
            let a = y * w + 0;
            let b = (y + 1) * w + 0;
            pushSideQuad(b, a, b + N, a + N);

            a = y * w + (w - 1);
            b = (y + 1) * w + (w - 1);
            pushSideQuad(a, b, a + N, b + N);
        }

        const allIndices = new Uint32Array(topIndices.length + topIndices.length + sideIndices.length);
        allIndices.set(topIndices, 0);
        allIndices.set(topIndices, topIndices.length);
        allIndices.set(sideIndices, topIndices.length + topIndices.length);

        const solid = new THREE.BufferGeometry();
        solid.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        solid.setIndex(new THREE.BufferAttribute(allIndices, 1));
        solid.computeVertexNormals();

        return solid;
    }
    // ------------------------------------------------


    // Build Corals on Terrain ------------------------
    // Sample height at local terrain coords (x,z) with bilinear interpolation
    /**
     * @param {number} x
     * @param {number} z
     */
    getHeightAt(x, z) {
        if (!this.heightGrid || !this.hmW || !this.hmH) return this.MinHeight;

        let u = (x + this.width * 0.5) / this.width * (this.hmW - 1);
        let v = (z + this.depth * 0.5) / this.depth * (this.hmH - 1);
        u = Math.max(0, Math.min(this.hmW - 1, u));
        v = Math.max(0, Math.min(this.hmH - 1, v));

        const i0 = Math.floor(u), j0 = Math.floor(v);
        const i1 = Math.min(i0 + 1, this.hmW - 1), j1 = Math.min(j0 + 1, this.hmH - 1);
        const s = u - i0, t = v - j0;
        const g = this.heightGrid;

        return (1 - t) * ((1 - s) * g[j0 * this.hmW + i0] + s * g[j0 * this.hmW + i1])
               + t * ((1 - s) * g[j1 * this.hmW + i0] + s * g[j1 * this.hmW + i1]);
    }

    // Estimate normal at local terrain coords (x,z) using central differences
    /**
     * @param {number} x
     * @param {number} z
     */
    getNormalAt(x, z) {
        if (!this.heightGrid || !this.hmW || !this.hmH) return new THREE.Vector3(0, 1, 0);

        const dx = this.width / Math.max(1, this.hmW - 1);
        const dz = this.depth / Math.max(1, this.hmH - 1);

        const dhdx = (this.getHeightAt(x + dx, z) - this.getHeightAt(x - dx, z)) / (2 * dx);
        const dhdz = (this.getHeightAt(x, z + dz) - this.getHeightAt(x, z - dz)) / (2 * dz);

        return new THREE.Vector3(-dhdx, 1, -dhdz).normalize();
    }

    // Build and position corals and plants on terrain surface
    buildThings(options = {}) {
        const cfg = Object.assign({}, this.thingConfig, options);
        const innerW = Math.max(0, this.width), innerD = Math.max(0, this.depth);
        const margin = Math.min(innerW, innerD) * (cfg.corals?.marginRatio ?? cfg.marginRatio ?? 0.05);

        const corals = new Corals(cfg.corals?.count ?? this.numSeafloor, innerW, innerD, margin);
        const plants = new Plants(cfg.plants?.count ?? Math.floor(this.numSeafloor * 0.7), innerW, innerD, margin);
        const rocks = new Rocks(cfg.rocks?.count ?? Math.max(3, Math.floor(this.numSeafloor * 0.25)), innerW, innerD, Math.min(innerW, innerD) * (cfg.rocks?.marginRatio ?? 0.08)); // <--- added

        // remove existing groups if present (so rebuilds don't duplicate)
        if (this.coralsGroup) this.group.remove(this.coralsGroup);
        if (this.plantsGroup) this.group.remove(this.plantsGroup);
        if (this.rocksGroup) this.group.remove(this.rocksGroup);

        this.coralsGroup = corals;
        this.plantsGroup = plants;
        this.rocksGroup = rocks; 

        this.group.add(rocks); 
        this.group.add(corals);
        this.group.add(plants);

        const offset = cfg.liftOffset ?? this.thingConfig.liftOffset ?? 0.05;
        const alignChild = (child) => {
            // assume child's local x,z are the placement coords
            const hx = child.position.x, hz = child.position.z;
            const terrainY = this.getHeightAt(hx, hz);
            child.position.y = terrainY + offset;

            // orient to terrain normal
            const n = this.getNormalAt(hx, hz);
            if (n) {
                const up = new THREE.Vector3(0, 1, 0);
                child.quaternion.setFromUnitVectors(up, n);

                if (child.userData && child.userData.preTilt) {
                    child.quaternion.multiply(child.userData.preTilt);
                }
            }
            child.updateMatrix();
        };

        corals.children.forEach(alignChild);
        plants.children.forEach(alignChild);
        rocks.children.forEach(alignChild);

        corals.updateMatrixWorld(true);
        plants.updateMatrixWorld(true);
        rocks.updateMatrixWorld(true);
    }
}

export { Terrain };
import * as THREE from 'three';
import { Corals } from '../objects/groups/CoralGroup.js';

class Terrain {
    constructor(width, depth, material, numCorals = 24) {
        this.width = width;
        this.depth = depth;
        this.material = material;
        this.numCorals = numCorals;
        this.heightGrid = null;
        this.hmW = 0;
        this.hmH = 0;
        this.heightScale = 5; // controla a intensidade do relevo
        this.MinHeight = 0.1;
        this.path = './src/assets/Heightmap3.png';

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
                
                // build and position corals after terrain is ready
                this.buildCoral();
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
    getHeightAt(x, z) {
        if (!this.heightGrid || !this.hmW || !this.hmH) return this.MinHeight;

        const halfW = this.width / 2;
        const halfD = this.depth / 2;
        let u = (x + halfW) / this.width * (this.hmW - 1);
        let v = (z + halfD) / this.depth * (this.hmH - 1);
        u = Math.max(0, Math.min(this.hmW - 1, u));
        v = Math.max(0, Math.min(this.hmH - 1, v));

        const i0 = Math.floor(u), j0 = Math.floor(v);
        const i1 = Math.min(i0 + 1, this.hmW - 1), j1 = Math.min(j0 + 1, this.hmH - 1);
        const s = u - i0, t = v - j0;

        const h00 = this.heightGrid[j0 * this.hmW + i0];
        const h10 = this.heightGrid[j0 * this.hmW + i1];
        const h01 = this.heightGrid[j1 * this.hmW + i0];
        const h11 = this.heightGrid[j1 * this.hmW + i1];

        const h0 = h00 * (1 - s) + h10 * s;
        const h1 = h01 * (1 - s) + h11 * s;
        const h = h0 * (1 - t) + h1 * t;

        return h;
    }

    // Estimate normal at local terrain coords (x,z) using central differences
    getNormalAt(x, z) {
        if (!this.heightGrid || !this.hmW || !this.hmH) return new THREE.Vector3(0, 1, 0);

        const dx = this.width / Math.max(1, this.hmW - 1);
        const dz = this.depth / Math.max(1, this.hmH - 1);

        const hL = this.getHeightAt(x - dx, z);
        const hR = this.getHeightAt(x + dx, z);
        const hD = this.getHeightAt(x, z - dz);
        const hU = this.getHeightAt(x, z + dz);

        const dhdx = (hR - hL) / (2 * dx);
        const dhdz = (hU - hD) / (2 * dz);

        const nx = -dhdx;
        const ny = 1;
        const nz = -dhdz;
        const normal = new THREE.Vector3(nx, ny, nz).normalize();
        return normal;
    }

    // Build and position corals on terrain surface
    buildCoral() {
        const innerWidth = Math.max(0, this.width);
        const innerDepth = Math.max(0, this.depth);
        const margin = Math.min(innerWidth, innerDepth) * 0.05;

        const corals = new Corals(this.numCorals, innerWidth, innerDepth, margin);
        // add corals to the group (not to mesh, to avoid rotation issues)
        this.group.add(corals);

        corals.updateMatrixWorld(true);

        const offset = 0.05;

        corals.children.forEach((c) => {
            // coral positions in XZ plane
            const hx = c.position.x;
            const hz = c.position.z;

            // get terrain height at this position
            const terrainY = this.getHeightAt(hx, hz);

            // compute bounding box to find coral's bottom
            c.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(c);
            
            // the bottom Y in world space
            const bottomY = box.min.y;
            
            // current coral Y position
            const currentY = c.position.y;
            
            // calculate how much to lift the coral so its bottom sits at terrainY
            const delta = terrainY - bottomY + offset;
            c.position.y = currentY + delta;

            // orient coral to terrain normal
            const normal = this.getNormalAt(hx, hz);
            if (normal) {
                const up = new THREE.Vector3(0, 1, 0);
                const q = new THREE.Quaternion().setFromUnitVectors(up, normal.clone().normalize());
                c.quaternion.copy(q);
            }
        });
    }

    // ------------------------------------------------
}

export { Terrain };
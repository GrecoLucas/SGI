import * as THREE from 'three';
import { Corals } from '../objects/groups/CoralGroup.js';
import { Plants } from '../objects/groups/PlantGroup.js';
import { Rocks } from '../objects/groups/RockGroup.js';

class Terrain {
    constructor(width, depth, material, numSeafloor = 24) {
        this.width = width;
        this.depth = depth;
        this.material = material;
        this.numSeafloor = numSeafloor;

        this.coralsGroup = null;
        this.plantsGroup = null;
        this.rocksGroup = null;

        // Configuration for object placement
        this.thingConfig = {
            clusterConfig: [
                { corals: 5, plants: 4, rocks: 2 },
                { corals: 6, plants: 6, rocks: 3 },
                { corals: 4, plants: 6, rocks: 1 },
                { corals: 5, plants: 3, rocks: 2 },
                { corals: 4, plants: 5, rocks: 1 },
                { corals: 6, plants: 4, rocks: 2 },
                { corals: 3, plants: 4, rocks: 1 }
            ],
            scattered: {
                corals: 8,
                plants: 20,
                rocks: 2
            },
            liftOffset: 0.05,
            clusterRadiusFactor: 0.14 
        };

        this.heightGrid = null;
        this.hmW = 0;
        this.hmH = 0;
        this.heightScale = 10;
        this.MinHeight = 0.1;
        this.path = './src/assets/Heightmap4.png';

        this.group = new THREE.Group();
        const baseGeom = new THREE.BufferGeometry();
        this.mesh = new THREE.Mesh(baseGeom, this.material);
        this.mesh.rotation.x = -Math.PI / 2;
        this.mesh.receiveShadow = true;
        this.group.add(this.mesh);

        this.buildTerrain();
    }

    buildTerrain() {
        const loader = new THREE.TextureLoader();
        loader.load(this.path, (texture) => {
            const { imgData, w, h } = this.getImageData(texture);
            const topGeom = new THREE.PlaneGeometry(this.width, this.depth, w - 1, h - 1);
            this.applyHeightmap(topGeom, imgData, w, h);
            this.hmW = w;
            this.hmH = h;
            const solid = this.buildSolidFromTop(topGeom, w, h);
            if (this.mesh) {
                if (this.mesh.geometry) this.mesh.geometry.dispose();
                this.mesh.geometry = solid;
                this.mesh.rotation.x = -Math.PI / 2;

                this.buildThings();
            }
        });
    }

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

    applyHeightmap(geometry, imgData, w, h) {
        const posAttr = geometry.attributes.position;
        const MinHeight = this.MinHeight;
        this.heightGrid = new Float32Array(w * h);

        for (let i = 0; i < posAttr.count; i++) {
            const x = i % w;
            const y = Math.floor(i / w);
            const pixelIndex = (y * w + x) * 4;
            const height = imgData[pixelIndex] / 255.0;
            let z = height * this.heightScale;
            if (z < MinHeight) z = MinHeight;
            posAttr.setZ(i, z);
            this.heightGrid[y * w + x] = z;
        }
        posAttr.needsUpdate = true;
        geometry.computeVertexNormals();
    }

    buildSolidFromTop(topGeometry, w, h) {
        const posAttr = topGeometry.attributes.position;
        const topPositions = posAttr.array;
        const topIndex = topGeometry.index.array;
        const N = posAttr.count;

        const positions = new Float32Array((N * 2) * 3);
        for (let i = 0; i < N; i++) {
            positions.set(topPositions.slice(i * 3, i * 3 + 3), i * 3);
        }
        for (let i = 0; i < N; i++) {
            positions.set(
                [topPositions[i * 3], topPositions[i * 3 + 1], 0],
                (N + i) * 3
            );
        }

        const topIndices = Array.from(topIndex);
        const sideIndices = [];

        const push = (a, b, c, d) => {
            sideIndices.push(a, b, d, a, d, c);
        };

        for (let x = 0; x < w - 1; x++) {
            push(x, x + 1, N + x, N + x + 1);
            const a = (h - 1) * w + x;
            const b = a + 1;
            push(b, a, N + b, N + a);
        }

        for (let y = 0; y < h - 1; y++) {
            push((y + 1) * w, y * w, N + (y + 1) * w, N + y * w);
            push(y * w + (w - 1), (y + 1) * w + (w - 1), N + y * w + (w - 1), N + (y + 1) * w + (w - 1));
        }

        const allIndices = new Uint32Array(topIndices.length * 2 + sideIndices.length);
        allIndices.set(topIndices, 0);
        allIndices.set(topIndices, topIndices.length);
        allIndices.set(sideIndices, topIndices.length * 2);

        const solid = new THREE.BufferGeometry();
        solid.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        solid.setIndex(new THREE.BufferAttribute(allIndices, 1));
        solid.computeVertexNormals();
        return solid;
    }

    getHeightAt(x, z) {
        if (!this.heightGrid) return this.MinHeight;
        let u = (x + this.width / 2) / this.width * (this.hmW - 1);
        let v = (z + this.depth / 2) / this.depth * (this.hmH - 1);
        u = Math.max(0, Math.min(this.hmW - 1, u));
        v = Math.max(0, Math.min(this.hmH - 1, v));
        const i0 = Math.floor(u), j0 = Math.floor(v);
        const i1 = Math.min(i0 + 1, this.hmW - 1), j1 = Math.min(j0 + 1, this.hmH - 1);
        const s = u - i0, t = v - j0;
        const g = this.heightGrid;
        return (1 - t) * ((1 - s) * g[j0 * this.hmW + i0] + s * g[j0 * this.hmW + i1])
            + t * ((1 - s) * g[j1 * this.hmW + i0] + s * g[j1 * this.hmW + i1]);
    }

    getNormalAt(x, z) {
        if (!this.heightGrid) return new THREE.Vector3(0, 1, 0);
        const dx = this.width / (this.hmW - 1);
        const dz = this.depth / (this.hmH - 1);
        const dhdx = (this.getHeightAt(x + dx, z) - this.getHeightAt(x - dx, z)) / (2 * dx);
        const dhdz = (this.getHeightAt(x, z + dz) - this.getHeightAt(x, z - dz)) / (2 * dz);
        return new THREE.Vector3(-dhdx, 1, -dhdz).normalize();
    }

    // Cluster distribution 
    buildThings(options = {}) {
        const cfg = { ...this.thingConfig, ...options };
        const clusterData = cfg.clusterConfig;
        const { width, depth } = this;

        // Predefined cluster centers
        const clusterCenters = [
            new THREE.Vector3(-width * 0.35, 0, -depth * 0.35),
            new THREE.Vector3(width * 0.35, 0, -depth * 0.35),
            new THREE.Vector3(0, 0, -depth * 0.4),
            new THREE.Vector3(-width * 0.3, 0, depth * 0.3),
            new THREE.Vector3(width * 0.3, 0, depth * 0.3),
            new THREE.Vector3(0.15 * width, 0, depth * 0.4),
            new THREE.Vector3(-width * 0.1, 0, depth * 0.05)
        ];

        const clusterRadius = Math.min(width, depth) * (cfg.clusterRadiusFactor ?? 0.14);
        const offset = cfg.liftOffset ?? 0.05;

        // Remove old groups
        if (this.coralsGroup) this.group.remove(this.coralsGroup);
        if (this.plantsGroup) this.group.remove(this.plantsGroup);
        if (this.rocksGroup) this.group.remove(this.rocksGroup);

        // Create final (empty) groups that will be filled
        const corals = new Corals(0, width, depth, 0);
        const plants = new Plants(0, width, depth, 0);
        const rocks = new Rocks(0, width, depth, 0);

        // Helper function to position/align an object to the terrain height and normal
        const alignToTerrain = (obj, px, pz) => {
            const py = this.getHeightAt(px, pz) + offset;
            obj.position.set(px, py, pz);
            const n = this.getNormalAt(px, pz);
            obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
            obj.updateMatrix();
        };

        clusterData.forEach((cCfg, idx) => {
            const center = clusterCenters[idx % clusterCenters.length];

            // Populate cluster items
            if ((cCfg.corals ?? 0) > 0) {
                const tmp = new Corals(cCfg.corals, width, depth, 0);
                tmp.children.slice().forEach(child => {
                    const px = center.x + (Math.random() - 0.5) * clusterRadius;
                    const pz = center.z + (Math.random() - 0.5) * clusterRadius;
                    alignToTerrain(child, px, pz);
                    corals.add(child);
                });
            }

            if ((cCfg.plants ?? 0) > 0) {
                const tmp = new Plants(cCfg.plants, width, depth, 0);
                tmp.children.slice().forEach(child => {
                    const px = center.x + (Math.random() - 0.5) * clusterRadius;
                    const pz = center.z + (Math.random() - 0.5) * clusterRadius;
                    alignToTerrain(child, px, pz);
                    plants.add(child);
                });
            }

            if ((cCfg.rocks ?? 0) > 0) {
                const tmp = new Rocks(cCfg.rocks, width, depth, 0);
                tmp.children.slice().forEach(child => {
                    const px = center.x + (Math.random() - 0.5) * clusterRadius;
                    const pz = center.z + (Math.random() - 0.5) * clusterRadius;
                    alignToTerrain(child, px, pz);
                    rocks.add(child);
                });
            }
        });

        // Scattered placement
        const placeScattered = (count, GroupClass, targetGroup) => {
            if (!count || count <= 0) return;
            let remaining = count;
            while (remaining > 0) {
                const batch = Math.min(remaining, 12);
                const tmp = new GroupClass(batch, width, depth, 0);
                tmp.children.slice().forEach(child => {
                    const px = (Math.random() - 0.5) * width;
                    const pz = (Math.random() - 0.5) * depth;
                    alignToTerrain(child, px, pz);
                    targetGroup.add(child);
                });
                remaining -= batch;
            }
        };

        placeScattered(cfg.scattered.corals, Corals, corals);
        placeScattered(cfg.scattered.plants, Plants, plants);
        placeScattered(cfg.scattered.rocks, Rocks, rocks);

        // Add to main group and keep reference
        this.group.add(rocks);
        this.group.add(corals);
        this.group.add(plants);

        this.coralsGroup = corals;
        this.plantsGroup = plants;
        this.rocksGroup = rocks;
    }
}

export { Terrain };

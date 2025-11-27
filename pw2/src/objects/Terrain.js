import * as THREE from 'three';
import { Corals } from '../objects/groups/CoralGroup.js';
import { Plants } from '../objects/groups/PlantGroup.js';
import { Rocks } from '../objects/groups/RockGroup.js';

class Terrain {
    constructor(width, depth, material, numSeafloor = 24, textureHelper = null) {
        this.width = width;
        this.depth = depth;
        this.material = material;
        this.numSeafloor = numSeafloor;

        this.coralsGroup = null;
        this.plantsGroup = null;
        this.rocksGroup = null;

        this.textureHelper = textureHelper;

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
        this.path = './src/assets/Heightmap3.png';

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
        const topUVAttr = topGeometry.attributes.uv; // copy UVs from the top plane
        const N = posAttr.count;

        const positions = new Float32Array((N * 2) * 3);
        const uvs = new Float32Array((N * 2) * 2);
        for (let i = 0; i < N; i++) {
            positions.set(topPositions.slice(i * 3, i * 3 + 3), i * 3);
            if (topUVAttr) {
                const u = topUVAttr.getX(i);
                const v = topUVAttr.getY(i);
                uvs.set([u, v], i * 2);
            }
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
        solid.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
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

    // Cluster distribution with collision avoidance and safety margin
    buildThings(options = {}) {
        const cfg = { ...this.thingConfig, ...options };
        const clusterData = cfg.clusterConfig;
        const { width, depth } = this;

        // Safety margin from terrain edges (percentage)
        const edgeMargin = Math.min(width, depth) * 0.02;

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

        if (this.coralsGroup) this.group.remove(this.coralsGroup);
        if (this.plantsGroup) this.group.remove(this.plantsGroup);
        if (this.rocksGroup) this.group.remove(this.rocksGroup);

        const corals = new Corals(0, width, depth, 0, this.textureHelper);
        const plants = new Plants(0, width, depth, 0, this.textureHelper);
        const rocks = new Rocks(0, width, depth, 0, this.textureHelper);

        // Track all placed object positions to avoid overlap
        const allPositions = [];

        const alignToTerrain = (obj, px, pz) => {
            const py = this.getHeightAt(px, pz) + offset;
            obj.position.set(px, py, pz);
            const n = this.getNormalAt(px, pz);
            obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
            obj.updateMatrix();
        };

        // Check if position is within safe bounds (away from edges)
        const isWithinBounds = (px, pz) => {
            const halfW = width / 2 - edgeMargin;
            const halfD = depth / 2 - edgeMargin;
            return Math.abs(px) <= halfW && Math.abs(pz) <= halfD;
        };

        // Check if position is far enough from all existing objects
        const isPositionSafe = (px, pz, minDist) => {
            const testPos = new THREE.Vector3(px, 0, pz);
            for (let pos of allPositions) {
                if (pos.distanceTo(testPos) < minDist) {
                    return false;
                }
            }
            return true;
        };

        const placeObjectSafely = (obj, getPosition, minDist = 0.8) => {
            let tries = 30;
            while (tries--) {
                const { px, pz } = getPosition();
                if (isWithinBounds(px, pz) && isPositionSafe(px, pz, minDist)) {
                    alignToTerrain(obj, px, pz);
                    allPositions.push(new THREE.Vector3(px, 0, pz));
                    return true;
                }
            }
            return false;
        };

        const addItems = (count, GroupClass, target, randomPosFunc, minDist = 0.8) => {
            if (!count) return;
            const isRocks = GroupClass === Rocks;
            const tmp = isRocks
                ? new GroupClass(count, width, depth, 0, this.textureHelper)
                : new GroupClass(count, width, depth, 0, this.textureHelper);
            tmp.children.slice().forEach(child => {
                const placed = placeObjectSafely(child, randomPosFunc, minDist);
                if (placed) {
                    target.add(child);
                }
            });
        };

        clusterData.forEach((cCfg, idx) => {
            const center = clusterCenters[idx];

            // Place rocks first with larger minimum distance
            addItems(cCfg.rocks, Rocks, rocks, () => ({
                px: center.x + (Math.random() - 0.5) * clusterRadius,
                pz: center.z + (Math.random() - 0.5) * clusterRadius
            }), 1.2);

            // Place corals with moderate spacing
            addItems(cCfg.corals, Corals, corals, () => ({
                px: center.x + (Math.random() - 0.5) * clusterRadius,
                pz: center.z + (Math.random() - 0.5) * clusterRadius
            }), 0.8);

            // Place plants with tighter spacing (can be closer together)
            addItems(cCfg.plants, Plants, plants, () => ({
                px: center.x + (Math.random() - 0.5) * clusterRadius,
                pz: center.z + (Math.random() - 0.5) * clusterRadius
            }), 0.6);
        });

        // Scattered items (random across terrain)
        const randomScattered = () => ({
            px: (Math.random() - 0.5) * (width - edgeMargin * 2),
            pz: (Math.random() - 0.5) * (depth - edgeMargin * 2)
        });

        addItems(cfg.scattered.rocks, Rocks, rocks, randomScattered, 1.2);
        addItems(cfg.scattered.corals, Corals, corals, randomScattered, 0.8);
        addItems(cfg.scattered.plants, Plants, plants, randomScattered, 0.6);

        this.group.add(rocks);
        this.group.add(corals);
        this.group.add(plants);

        this.coralsGroup = corals;
        this.plantsGroup = plants;
        this.rocksGroup = rocks;
    }
}

export { Terrain };

import * as THREE from 'three';
import { Corals } from '../objects/groups/CoralGroup.js';
import { Plants } from '../objects/groups/PlantGroup.js';
import { Rocks } from '../objects/groups/RockGroup.js';

class Terrain {
    constructor(width, depth, material, textureHelper = null) {
        this.width = width;
        this.depth = depth;
        this.material = material;

        this.coralsGroup = null;
        this.plantsGroup = null;
        this.rocksGroup = null;

        this.rocksCount = 8;
        this.coralsCount = 12;
        this.plantsCount = 12;

        this.textureHelper = textureHelper;


        this.heightGrid = null;
        this.hmW = 0;
        this.hmH = 0;
        this.heightScale = 10;
        this.MinHeight = 0.1;
        this.path = './src/assets/Heightmap3.png';

        this.group = new THREE.Group();
        const baseGeom = new THREE.BufferGeometry();
        this.mesh = new THREE.Mesh(baseGeom, this.material);
        this.mesh.receiveShadow = true;
        this.mesh.rotation.x = -Math.PI / 2;
        this.mesh.receiveShadow = true;
        this.mesh.name = 'TerrainMesh';
        this.mesh.userData.isTerrain = true;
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
            const solid = this.buildSolidFromTop(topGeom);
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

    buildSolidFromTop(topGeometry) {
        const posAttr = topGeometry.attributes.position;
        const topPositions = posAttr.array;
        const topIndex = topGeometry.index.array;
        const topUVAttr = topGeometry.attributes.uv;
        const N = posAttr.count;

        const positions = new Float32Array(N * 3);
        positions.set(topPositions);

        let uvs = null;
        if (topUVAttr) {
            uvs = new Float32Array(N * 2);
            for (let i = 0; i < N; i++) {
                const u = topUVAttr.getX(i);
                const v = topUVAttr.getY(i);
                uvs[i * 2] = u;
                uvs[i * 2 + 1] = v;
            }
        }

        const indices = new Uint32Array(topIndex);

        const solid = new THREE.BufferGeometry();
        solid.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        if (uvs) solid.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        solid.setIndex(new THREE.BufferAttribute(indices, 1));
        solid.computeVertexNormals();
        return solid;
    }

    getHeightAt(x, z) {
        // Convert world position to grid index
        const ix = Math.round((x + this.width / 2) / this.width * (this.hmW - 1));
        const iz = Math.round((z + this.depth / 2) / this.depth * (this.hmH - 1));

        // Return minimum height if out of bounds
        if (ix < 0 || ix >= this.hmW || iz < 0 || iz >= this.hmH) return this.MinHeight;

        return this.heightGrid[iz * this.hmW + ix];
    }

    getNormalAt(x, z) {
        const step = 0.5;
        // Estimate normal using finite differences
        const slopeX = this.getHeightAt(x - step, z) - this.getHeightAt(x + step, z);
        const slopeZ = this.getHeightAt(x, z - step) - this.getHeightAt(x, z + step);

        return new THREE.Vector3(slopeX, 2 * step, slopeZ).normalize();
    }

    // Scatter-only placement with collision avoidance and 3 tries
    buildThings() {
        const { width, depth } = this;
        const edgeMargin = Math.min(width, depth) * 0.02;
        const offset = 0;

        if (this.coralsGroup) this.group.remove(this.coralsGroup);
        if (this.plantsGroup) this.group.remove(this.plantsGroup);
        if (this.rocksGroup) this.group.remove(this.rocksGroup);

        const corals = new Corals(0, width, depth, 0, this.textureHelper);
        const plants = new Plants(0, width, depth, 0, this.textureHelper);
        const rocks = new Rocks(0, width, depth, 0, this.textureHelper);

        const allPositions = [];

        const isWithinBounds = (px, pz) => {
            const halfW = width / 2 - edgeMargin;
            const halfD = depth / 2 - edgeMargin;
            return Math.abs(px) <= halfW && Math.abs(pz) <= halfD;
        };

        const isPositionSafe = (px, pz, minDist) => {
            const testPos = new THREE.Vector3(px, 0, pz);
            for (let pos of allPositions) {
                if (pos.distanceTo(testPos) < minDist) return false;
            }
            return true;
        };

        const alignToTerrain = (obj, px, pz) => {
            const py = this.getHeightAt(px, pz) + offset;
            obj.position.set(px, py, pz);
            const n = this.getNormalAt(px, pz);
            obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
            obj.updateMatrix();
        };

        const randomScattered = () => ({
            px: (Math.random() - 0.5) * (width - edgeMargin * 2),
            pz: (Math.random() - 0.5) * (depth - edgeMargin * 2)
        });

        const placeObjectSafely = (obj, minDist) => {
            let tries = 3;
            while (tries--) {
                const { px, pz } = randomScattered();
                if (isWithinBounds(px, pz) && isPositionSafe(px, pz, minDist)) {
                    alignToTerrain(obj, px, pz);
                    allPositions.push(new THREE.Vector3(px, 0, pz));
                    return true;
                }
            }
            return false;
        };

        const addItems = (count, GroupClass, target, minDist) => {
            if (!count) return;
            const tmp = new GroupClass(count, width, depth, 0, this.textureHelper);
            tmp.children.slice().forEach(child => {
                if (placeObjectSafely(child, minDist)) target.add(child);
            });
        };

        // Simple scattered counts
        addItems(this.rocksCount, Rocks, rocks, 1.2);
        addItems(this.coralsCount, Corals, corals, 0.8);
        addItems(this.plantsCount, Plants, plants, 0.6);

        this.group.add(rocks);
        this.group.add(corals);
        this.group.add(plants);

        // Correct group assignments so Contents.update can animate plants
        this.coralsGroup = corals;
        this.plantsGroup = plants;
        this.rocksGroup = rocks;
    }

    updateCounts(rocks, corals, plants) {
        this.rocksCount = rocks;
        this.coralsCount = corals;
        this.plantsCount = plants;
        this.buildThings();
    }

    setCollisionHelperVisible(visible) {
        if (visible) {
            if (!this.helper) {
                // Create a wireframe mesh to visualize the actual terrain geometry
                const geometry = this.mesh.geometry.clone();
                const material = new THREE.MeshBasicMaterial({
                    color: 0xff0000,
                    wireframe: true,
                    transparent: true,
                    opacity: 0.5
                });
                this.helper = new THREE.Mesh(geometry, material);

                // Match the transform of the original mesh
                this.helper.position.copy(this.mesh.position);
                this.helper.rotation.copy(this.mesh.rotation);
                this.helper.scale.copy(this.mesh.scale);

                this.group.add(this.helper);
            }
            this.helper.visible = true;
        } else {
            if (this.helper) this.helper.visible = false;
        }
    }
}

export { Terrain };

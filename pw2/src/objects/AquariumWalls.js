import * as THREE from 'three';

export class AquariumWalls {
    constructor(width, height, depth, thickness, wallHeight, bottomWallHeight) {
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.thickness = thickness;
        this.wallHeight = wallHeight;
        this.bottomWallHeight = bottomWallHeight;

        this.group = new THREE.Group();
        this.wallGroups = [];

        // Materials
        this.GlassMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.06,
            roughness: 0.0,
            metalness: 0.1,
            reflectivity: 1.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.0,
            envMapIntensity: 1.5,
            side: THREE.DoubleSide
        });

        this.FrameMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a1a,
            roughness: 0.7,
            metalness: 0.3
        });

        this.build();
    }

    get object3D() {
        return this.group;
    }

    build() {
        this.buildBottomWalls();
        this.buildGlassWalls();
        this.buildBottomFrame();
    }

    buildWall(width, height, depth, x, y, z, rotY = 0, register = true, material = this.GlassMaterial) {
        const wallGroup = new THREE.Group();
        const glassGeometry = new THREE.BoxGeometry(width, height, depth);
        const glassMesh = new THREE.Mesh(glassGeometry, material);
        glassMesh.castShadow = true;
        glassMesh.receiveShadow = true;
        glassMesh.renderOrder = 2;
        wallGroup.add(glassMesh);

        const frameThickness = this.thickness * 2;
        const frameDepth = depth * 1.2;
        const frameVGeom = new THREE.BoxGeometry(frameThickness, height, frameDepth);
        const frameLeft = new THREE.Mesh(frameVGeom, this.FrameMaterial);
        frameLeft.position.set(-width / 2 + frameThickness / 2, 0, 0);
        frameLeft.castShadow = true;
        frameLeft.receiveShadow = true;
        const frameRight = frameLeft.clone();
        frameRight.position.x = width / 2 - frameThickness / 2;
        const frameHGeom = new THREE.BoxGeometry(width - 2 * frameThickness, frameThickness, frameDepth);
        const frameTop = new THREE.Mesh(frameHGeom, this.FrameMaterial);
        frameTop.position.set(0, height / 2 - frameThickness / 2, 0);
        frameTop.castShadow = true;
        frameTop.receiveShadow = true;
        const frameBottom = frameTop.clone();
        frameBottom.position.y = -height / 2 + frameThickness / 2;

        wallGroup.add(frameLeft, frameRight, frameTop, frameBottom);

        if (register) {
            this.wallGroups.push(wallGroup);
        }
        wallGroup.position.set(x, y, z);
        wallGroup.rotation.y = rotY;
        this.group.add(wallGroup);
    }

    buildGlassWalls() {
        const w = this.width;
        const d = this.depth;
        const t = this.thickness;

        const bottomH = this.bottomWallHeight;
        const glassH = Math.max(0.1, this.wallHeight - bottomH);
        const glassY = bottomH + (glassH / 2);

        this.buildWall(w, glassH, t, 0, glassY, d / 2 - t / 2, 0, true, this.GlassMaterial); // Back
        this.buildWall(w, glassH, t, 0, glassY, -d / 2 + t / 2, 0, true, this.GlassMaterial); // Front
        this.buildWall(d - 2 * t, glassH, t, -w / 2 + t / 2, glassY, 0, Math.PI / 2, true, this.GlassMaterial); // Left
        this.buildWall(d - 2 * t, glassH, t, w / 2 - t / 2, glassY, 0, Math.PI / 2, true, this.GlassMaterial);  // Right
    }

    buildBottomWalls() {
        const w = this.width;
        const h = 7.8; // Hardcoded in original, keeping it
        const d = this.depth;
        const t = this.thickness;

        const blackMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x000000,
            roughness: 0.8,
            metalness: 0.2,
            transmission: 0.0,
            opacity: 1.0
        });

        this.buildWall(w, h, t, 0, h / 2, d / 2 - t / 2, 0, false, blackMaterial);
        this.buildWall(w, h, t, 0, h / 2, -d / 2 + t / 2, 0, false, blackMaterial);
        this.buildWall(d, h, t, -w / 2 + t / 2, h / 2, 0, Math.PI / 2, false, blackMaterial);
        this.buildWall(d, h, t, w / 2 - t / 2, h / 2, 0, Math.PI / 2, false, blackMaterial);
    }

    buildBottomFrame() {
        const geometry = new THREE.BoxGeometry(this.width, this.thickness, this.depth);
        const mesh = new THREE.Mesh(geometry, this.FrameMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.position.set(0, this.thickness / 2, 0);
        this.group.add(mesh);
    }

    setVisible(visible) {
        this.wallGroups.forEach(g => { g.visible = !!visible; });
    }

    setCollisionHelperVisible(visible) {
        if (visible) {
            if (!this.helpers) {
                this.helpers = [];
                this.wallGroups.forEach(g => {
                    const helper = new THREE.BoxHelper(g, 0xff0000);
                    this.group.add(helper);
                    this.helpers.push(helper);
                });
            }
            this.helpers.forEach(h => h.visible = true);
        } else {
            if (this.helpers) {
                this.helpers.forEach(h => h.visible = false);
            }
        }
    }
}

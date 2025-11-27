import * as THREE from 'three';
import { Terrain } from './Terrain.js';
import { LifeGroup } from './groups/LifeGroup.js';

class Aquarium {
    constructor(width, height, depth, thickness, textureHelper = null) {

        this.group = new THREE.Group();

        this.width = width;
        this.height = height;
        this.depth = depth;
        this.thickness = thickness;
        this.numCorals = 24;
        this.numBubbles = 10;
        this.numLifes = 18;
        this.terrain = null;
        this.visible = true;    
        this.wallGroups = []; 

        // texture helper
        this.textureHelper = textureHelper;

        // Glass material - transparent and realistic
        this.GlassMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.2,
            roughness: 0.05,
            metalness: 0.0,
            transmission: 0.9,
            thickness: 0.5,
            envMapIntensity: 1.0,
        });

        // Frame material - solid and sturdy
        this.FrameMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x1a1a1a,
            roughness: 0.7,
            metalness: 0.3
        });

        // Sand material - light and sandy
        this.SandMaterial = new THREE.MeshStandardMaterial({
            color: 0xead7b5,
            roughness: 0.8,
            metalness: 0.8
        });

        // Apply sand texture with mipmaps and bump; anisotropy set globally in TextureHelper
        if (this.textureHelper) {
            this.textureHelper.applyTextureToMaterial(this.SandMaterial, 'sand', {
            repeat: { x: 5, y: 5 },
            colorSpace: THREE.SRGBColorSpace
            });
        }

        // Lighter sand color
        this.SandMaterial.color.set(0xfff8dc); 
        this.buildBottomWalls();
        this.buildWalls();
        this.buildBottom();
        this.buildSand(this.textureHelper);
    }

    get object3D() {
        return this.group;
    }

    buildWall(width, height, depth, x, y, z, rotY = 0, register = true, material = this.GlassMaterial) {
        const wallGroup = new THREE.Group();

        // Glass pane
        const glassGeometry = new THREE.BoxGeometry(width, height, depth);
        const glassMesh = new THREE.Mesh(glassGeometry, material);
        wallGroup.add(glassMesh);

        // Frame: 4 thin bars around the wall
        const frameThickness = this.thickness * 2;
        const frameDepth = depth * 1.2;

        // Vertical bars
        const frameVGeom = new THREE.BoxGeometry(frameThickness, height, frameDepth);
        const frameLeft = new THREE.Mesh(frameVGeom, this.FrameMaterial);
        frameLeft.position.set(-width / 2 + frameThickness / 2, 0, 0);
        const frameRight = frameLeft.clone();
        frameRight.position.x = width / 2 - frameThickness / 2;

        // Horizontal bars
        const frameHGeom = new THREE.BoxGeometry(width, frameThickness, frameDepth);
        const frameTop = new THREE.Mesh(frameHGeom, this.FrameMaterial);
        frameTop.position.set(0, height / 2 - frameThickness / 2, 0);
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

    buildWalls() {
        const w = this.width;
        const h = this.height;
        const d = this.depth;
        const t = this.thickness;

        // Build four glass walls (original look preserved)
        this.buildWall(w, h, t, 0, h / 2, d / 2 - t / 2, 0, true, this.GlassMaterial); // Back
        this.buildWall(w, h, t, 0, h / 2, -d / 2 + t / 2, 0, true, this.GlassMaterial); // Front

        this.buildWall(d, h, t, -w / 2 + t / 2, h / 2, 0, Math.PI / 2, true, this.GlassMaterial); // Left
        this.buildWall(d, h, t, w / 2 - t / 2, h / 2, 0, Math.PI / 2, true, this.GlassMaterial);  // Right
    }

    buildBottom() {
        const geometry = new THREE.BoxGeometry(this.width, this.thickness, this.depth);
        const mesh = new THREE.Mesh(geometry, this.FrameMaterial);
        mesh.position.set(0, this.thickness / 2, 0);
        this.group.add(mesh);
    }

    buildSand(textureHelper) {
        // thin sand layer sitting on top of the bottom, inside the frame
        const innerWidth = Math.max(0, this.width - 2 * this.thickness - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * this.thickness - 0.02);
        const waterHeight = Math.max(0, this.height - this.thickness - 0.2);

        this.terrain = new Terrain(innerWidth, innerDepth, this.SandMaterial, textureHelper);
        this.terrain.group.position.y = this.thickness;
        this.group.add(this.terrain.group);

        this.lifeGroup = new LifeGroup(this.numLifes, innerWidth, innerDepth, waterHeight, 0.05, textureHelper);
        this.lifeGroup.position.y = this.thickness;
        this.group.add(this.lifeGroup);
    }

    setWallsVisible(visible) {
        if (!this.wallGroups) return;
        this.wallGroups.forEach(g => { g.visible = !!visible; });
    }

    // Returns the inner usable dimensions of the aquarium (inside the frame)
    getInnerDimensions() {
        const t = this.thickness || 0.05;
        const innerWidth = Math.max(0, this.width - 2 * t - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * t - 0.02);
        const waterHeight = Math.max(0, this.height - t - 0.2);
        const innerVolume = innerWidth * innerDepth * waterHeight;
        return { innerWidth, innerDepth, waterHeight, innerVolume };
    }

    // margin: safety margin from aquarium walls (default 4.0)
    getWanderBox(margin = 4.0) {
        const inner = this.getInnerDimensions();
        if (!inner) return null;
        const min = new THREE.Vector3(
            -inner.innerWidth / 2 + margin,
            margin,
            -inner.innerDepth / 2 + margin
        );
        const max = new THREE.Vector3(
            inner.innerWidth / 2 - margin,
            Math.max(margin + 0.1, inner.waterHeight - margin),
            inner.innerDepth / 2 - margin
        );
        return { min, max };
    }

    buildBottomWalls() {
        const w = this.width;
        const h = 7.8; 
        const d = this.depth;
        const t = this.thickness;

        // Use a solid black physical material for bottom walls (no texture)
        const blackMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x000000,
            roughness: 0.8,
            metalness: 0.2,
            transmission: 0.0,
            opacity: 1.0
        });

        // Build bottom walls but do NOT register them in wallGroups so toggle won't hide them
        this.buildWall(w, h, t, 0, h / 2, d / 2 - t / 2, 0, false, blackMaterial); // Back
        this.buildWall(w, h, t, 0, h / 2, -d / 2 + t / 2, 0, false, blackMaterial); // Front

        this.buildWall(d, h, t, -w / 2 + t / 2, h / 2, 0, Math.PI / 2, false, blackMaterial); // Left
        this.buildWall(d, h, t, w / 2 - t / 2, h / 2, 0, Math.PI / 2, false, blackMaterial);  // Right
    }

}

export { Aquarium };
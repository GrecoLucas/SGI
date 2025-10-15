import * as THREE from 'three';
import { Corals } from '../objects/CoralGroup.js';

export default class Aquarium {
    constructor(width, height, depth, thickness) {

        this.group = new THREE.Group();

        this.width = width;
        this.height = height;
        this.depth = depth;
        this.thickness = thickness;
        this.visible = undefined;
        this.scale = undefined;
        this.numCorals = 24;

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
            roughness: 0.2,
            metalness: 0.4
        });

        this.buildWalls();
        this.buildBottom();
        this.buildCoral();
        this.buildSand();
    }

    // Create a wall with glass and frame
    /**
     * @param {number} width
     * @param {number} height
     * @param {number} depth
     * @param {number} x
     * @param {number} y
     * @param {number} z
     */
    buildWall(width, height, depth, x, y, z, rotY = 0) {
        const wallGroup = new THREE.Group();

        // Glass pane
        const glassGeometry = new THREE.BoxGeometry(width, height, depth);
        const glassMesh = new THREE.Mesh(glassGeometry, this.GlassMaterial);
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

        wallGroup.position.set(x, y, z);
        wallGroup.rotation.y = rotY;

        this.group.add(wallGroup);
    }

    buildWalls() {
        const w = this.width;
        const h = this.height;
        const d = this.depth;
        const t = this.thickness;

        this.buildWall(w, h, t, 0, h / 2, d / 2 - t / 2); // Back
        this.buildWall(w, h, t, 0, h / 2, -d / 2 + t / 2); // Front

        this.buildWall(d, h, t, -w / 2 + t / 2, h / 2, 0, Math.PI / 2); // Left
        this.buildWall(d, h, t, w / 2 - t / 2, h / 2, 0, Math.PI / 2);  // Right
    }

    buildBottom() {
        const geometry = new THREE.BoxGeometry(this.width, this.thickness, this.depth);
        const mesh = new THREE.Mesh(geometry, this.FrameMaterial);
        mesh.position.set(0, this.thickness / 2, 0);
        this.group.add(mesh);
    }

    buildSand() {
        // thin sand layer sitting on top of the bottom, inside the frame
        const innerWidth = Math.max(0, this.width - 2 * this.thickness - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * this.thickness - 0.02);
        const sandThickness = Math.min(0.08, this.thickness * 0.8); // very thin
        const geometry = new THREE.BoxGeometry(innerWidth, sandThickness, innerDepth);
        const sand = new THREE.Mesh(geometry, this.SandMaterial);
        // bottom top is at y = this.thickness, place sand slightly above to avoid z-fighting
        sand.position.set(0, this.thickness + sandThickness / 2 + 0.001, 0);
        this.group.add(sand);
    }

    get object3D() {
        return this.group;
    }

    buildCoral() {
        // compute interior available area 
        const innerWidth = Math.max(0, this.width - 2 * this.thickness);
        const innerDepth = Math.max(0, this.depth - 2 * this.thickness);
        // margin to avoid corals intersecting walls/frames
        const margin = 1;
        const corals = new Corals(this.numCorals, innerWidth, innerDepth, margin);
        corals.position.y = this.thickness + 0.08; // slightly above bottom
        this.group.add(corals);
    }
}

export { Aquarium };

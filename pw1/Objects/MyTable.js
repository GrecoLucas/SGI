import * as THREE from 'three';
import { MyMonitor } from './MyMonitor.js';
import { MyHeadPhones } from './MyHeadPhones.js';
import { MyBook } from './MyBook.js';
import { MyCup } from './MyCup.js';
import { MyJug } from './MyJug.js';
import { MyKeyboard } from './MyKeyboard.js';

export { MyTable };

class MyTable extends THREE.Object3D {

    constructor() {
        super();

        // table dimensions
        this.topWidth = 5.0;
        this.topDepth = 4.0;
        this.topThickness = 0.15;
        this.legRadius = 0.08;
        this.legHeight = 4.0;
        this.legSegments = 16;
        this.vase = null;
        this.monitor = null;
        this.headPhones = null;
        this.headsetOffsetY = 0.35;

        // Keep references to parts so we can update them later
        this.topMesh = null;
        this.legMeshes = [];

        // Load wood texture for table parts
        const textureLoader = new THREE.TextureLoader();
        const woodUrl = new URL('../textures/wood.png', import.meta.url).href;
        this.woodTexture = textureLoader.load(woodUrl);

        this.buildTableTop();
        this.buildCylinders();
        this.buildMonitor();
        this.buildHeadPhones();
        this.buildBook();
        this.buildCup();
        this.buildJug();
        this.buildKeyboard();
    }

    buildCylinders() {
        // Remove existing legs if any
        this.legMeshes.forEach(m => this.remove(m));
        this.legMeshes = [];

        // Create new legs based on current dimensions
        const cylGeom = new THREE.CylinderGeometry(this.legRadius, this.legRadius, this.legHeight, this.legSegments);
        const xOff = (this.topWidth / 2) - (this.legRadius + 0.3);
        const zOff = (this.topDepth / 2) - (this.legRadius + 0.2);
        const legPositions = [
            [xOff, this.legHeight / 2, zOff],
            [-xOff, this.legHeight / 2, zOff],
            [xOff, this.legHeight / 2, -zOff],
            [-xOff, this.legHeight / 2, -zOff]
        ];

        // Specular material for shiny legs
        const legMaterial = new THREE.MeshPhongMaterial({
            map: this.woodTexture,
            specular: 0xffffff,
            shininess: 100
        });

        for (let i = 0; i < 4; i++) {
            const legMesh = new THREE.Mesh(cylGeom.clone(), legMaterial);
            legMesh.position.set(legPositions[i][0], legPositions[i][1], legPositions[i][2]);
            this.add(legMesh);
            this.legMeshes.push(legMesh);
        }
    }

    buildTableTop() {
        // Remove existing top if present
        if (this.topMesh) this.remove(this.topMesh);

        const topGeom = new THREE.BoxGeometry(this.topWidth, this.topThickness, this.topDepth);
        this.topMesh = new THREE.Mesh(topGeom, new THREE.MeshPhongMaterial({ map: this.woodTexture }));
        this.topMesh.position.y = this.legHeight;
        this.add(this.topMesh);
    }



    buildMonitor() {
        this.monitor = new MyMonitor();
        this.monitor.position.set(-1, this.legHeight + this.topThickness / 2, 1);
        this.monitor.rotation.y = -Math.PI / 24;
        this.add(this.monitor);
    }

    buildHeadPhones() {
        this.headPhones = new MyHeadPhones();
        this.headPhones.rotation.x = Math.PI / 2;
        // Position headset slightly above the tabletop using headsetOffsetY
        this.headPhones.position.set(-1.5, this.legHeight + this.topThickness / 2 + this.headsetOffsetY, -1.8);
        this.add(this.headPhones);
    }

    buildBook() {
        this.book = new MyBook();
        this.book.position.set(1.5, this.legHeight + this.topThickness / 2, -1);
        this.book.rotation.y = -Math.PI / 4;
        this.book.scale.set(3, 3, 3);
        this.add(this.book);
    }

    buildCup() {
        this.cup = new MyCup();
        this.cup.position.set(0.8, this.legHeight + this.topThickness / 0.49, 0);
        this.cup.scale.set(3, 3, 3);
        this.add(this.cup);
    }

    buildJug() {
        this.jug = new MyJug();
        this.jug.position.set(1.8, this.legHeight + this.topThickness / 1.9, 0);
        this.jug.scale.set(3, 3, 3);
        this.add(this.jug);
    }

    buildKeyboard() {
        this.keyboard = new MyKeyboard();
        this.keyboard.position.set(-0.8, this.legHeight + this.topThickness / 3, -1.25);
        this.keyboard.scale.set(5, 5, 5);
        this.keyboard.rotation.y = -Math.PI / 16;
        this.add(this.keyboard);
    }

    /**
     * Update the geometry and positions of the table parts after changing dimensions.
     * Call this after modifying topWidth, topDepth, topThickness, legRadius, legHeight.
     */
    updateLayout() {
        // Update top
        if (this.topMesh) {
            this.topMesh.geometry.dispose();
            this.topMesh.geometry = new THREE.BoxGeometry(this.topWidth, this.topThickness, this.topDepth);
            this.topMesh.position.y = this.legHeight;
        }

        // Update legs: recreate to update radius/height and positions
        this.buildCylinders();

        if (this.monitor) {
            this.monitor.position.y = this.legHeight + this.topThickness / 2;
        }

        if (this.headPhones) {
            this.headPhones.position.y = this.legHeight + this.topThickness / 2 + this.headsetOffsetY;
        }
    }

    // Called each frame to update animated children (e.g., keyboard)
    update(delta) {
        if (this.keyboard && typeof this.keyboard.update === 'function') {
            this.keyboard.update(delta);
        }
    }
}

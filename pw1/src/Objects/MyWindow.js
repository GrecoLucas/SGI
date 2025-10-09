import * as THREE from 'three';

import { MyCurtains } from './MyCurtains.js';

class MyWindow extends THREE.Object3D {
    constructor(width = 8, height = 4, plankThickness = 0.4, plankDepth = 0.2, barThickness = 0.3) {
        super();

        // Glass panel left
        const glassMaterial = new THREE.MeshPhongMaterial({
            color: 0x99ccff,
            transparent: true,
            opacity: 0.5,
            shininess: 100
        });
        const panel = new THREE.Mesh(
            new THREE.PlaneGeometry(width / 2, height),
            glassMaterial
        );
        panel.position.x = -width / 4;
        this.add(panel);

        // Glass panel right
        const panel2 = panel.clone();
        panel2.position.x = width / 4;
        this.add(panel2);

        // Planks (frame)
        const plankMaterial = new THREE.MeshPhongMaterial({ color: 0x8B5A2B });

        // Top
        const plankTop = new THREE.Mesh(
            new THREE.BoxGeometry(width + plankThickness * 2, plankThickness, plankDepth * 2),
            plankMaterial
        );
        plankTop.position.y = height / 2 + plankThickness / 2;
        this.add(plankTop);

        // Bottom
        const plankBottom = plankTop.clone();
        plankBottom.position.y = -height / 2 - plankThickness / 2;
        this.add(plankBottom);

        // Left
        const plankLeft = new THREE.Mesh(
            new THREE.BoxGeometry(plankThickness, height, plankDepth),
            plankMaterial
        );
        plankLeft.position.x = -width / 2 - plankThickness / 2;
        this.add(plankLeft);

        // Right
        const plankRight = plankLeft.clone();
        plankRight.position.x = width / 2 + plankThickness / 2;
        this.add(plankRight);

        // Division bars (2x2 grid)
        const barMaterial = new THREE.MeshPhongMaterial({ color: 0x8B5A2B });

        // Vertical bar (center left)
        const verticalBar = new THREE.Mesh(
            new THREE.BoxGeometry(barThickness, height, plankDepth),
            barMaterial
        );
        verticalBar.position.x = -barThickness/2;
        this.add(verticalBar);

        // Vertical bar (center right)
        const verticalBar2 = verticalBar.clone();
        verticalBar2.position.x = barThickness/2;
        this.add(verticalBar2);

        //  Handle (L-shaped) 
        const handleMaterial = new THREE.MeshPhongMaterial({ color: 0x333333});

        // Group to hold both handle parts
        const handle = new THREE.Group();

        const handleThickness = 0.2;
        const handleShort = new THREE.Mesh(
            new THREE.CylinderGeometry(handleThickness / 2, handleThickness / 2, 0.4, 16),
            handleMaterial
        );
        handleShort.rotation.z = Math.PI / 2; // horizontal
        handleShort.rotation.y = Math.PI / 2; // facing out
        handleShort.position.set(0, 0, plankDepth / 1.5);

        const handleLong = new THREE.Mesh(
            new THREE.CylinderGeometry(handleThickness / 2, handleThickness / 2, 0.8, 16),
            handleMaterial
        );
        handleLong.position.set(0, -0.6 / 2, plankDepth * 1.5);

        handle.add(handleShort);
        handle.add(handleLong);

        // Position handle on the right bar
        handle.position.set(barThickness / 2, 0, 0);
        this.add(handle);

        // Curtains
        const curtains = new MyCurtains(width, height + 1, plankDepth, 0.1, 0xff0000);
        curtains.position.y = 0;
        curtains.position.z = plankDepth / 2 + 0.1;
        this.add(curtains);

    }
}

export { MyWindow };
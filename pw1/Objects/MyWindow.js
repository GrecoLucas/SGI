import * as THREE from 'three';

class MyWindow extends THREE.Object3D {
    constructor(width = 2, height = 1.2, plankThickness = 0.08, plankDepth = 0.05, barThickness = 0.03) {
        super();

        // Glass panel
        const glassMaterial = new THREE.MeshPhongMaterial({
            color: 0x99ccff,
            transparent: true,
            opacity: 0.5,
            shininess: 100
        });
        const panel = new THREE.Mesh(
            new THREE.PlaneGeometry(width, height),
            glassMaterial
        );
        this.add(panel);

        // Planks (frame)
        const plankMaterial = new THREE.MeshPhongMaterial({ color: 0x8B5A2B });

        // Top
        const plankTop = new THREE.Mesh(
            new THREE.BoxGeometry(width + plankThickness * 2, plankThickness, plankDepth),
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

        // Vertical bar (center)
        const verticalBar = new THREE.Mesh(
            new THREE.BoxGeometry(barThickness, height, plankDepth / 2),
            barMaterial
        );
        verticalBar.position.x = 0;
        this.add(verticalBar);

        // Horizontal bar (center)
        const horizontalBar = new THREE.Mesh(
            new THREE.BoxGeometry(width, barThickness, plankDepth / 2),
            barMaterial
        );
        horizontalBar.position.y = 0;
        this.add(horizontalBar);
    }
}

export { MyWindow };
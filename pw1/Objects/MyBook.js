import * as THREE from 'three';

class MyBook extends THREE.Object3D {
    constructor() {
        super();

        // Left pages
        const leftPagesGeometry = new THREE.CylinderGeometry(
            0.25, 0.25, 0.22,
            32, 1, true,
            Math.PI * 0.84, Math.PI * 0.25
        );
        const leftPagesMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const leftPages = new THREE.Mesh(leftPagesGeometry, leftPagesMaterial);
        leftPages.rotation.z = Math.PI / 2;
        leftPages.rotation.x = Math.PI / 2;
        leftPages.position.set(0, -0.21, -0.12);

        // Right pages (mirrored)
        const rightPagesGeometry = new THREE.CylinderGeometry(
            0.25, 0.25, 0.22,
            32, 1, true,
            Math.PI * (2 - 0.84 - 0.25), Math.PI * 0.25
        );
        const rightPagesMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const rightPages = new THREE.Mesh(rightPagesGeometry, rightPagesMaterial);
        rightPages.rotation.z = Math.PI / 2;
        rightPages.rotation.x = Math.PI / 2;
        rightPages.position.set(0, -0.21, 0.12);

        // Book cover
        const cover = new THREE.Mesh(
            new THREE.BoxGeometry(0.25, 0.01, 0.43),
            new THREE.MeshPhongMaterial({ color: 0x0000ff })
        );
        cover.position.set(0, 0.005, 0);

        this.add(cover);
        this.add(leftPages);
        this.add(rightPages);
    }
}

export { MyBook };
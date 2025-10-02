import * as THREE from 'three';

class MyTable extends THREE.Object3D {
    constructor() {
        super();

        // Tabletop
        const tabletop = new THREE.Mesh(
            new THREE.BoxGeometry(2, 0.1, 1.5),
            new THREE.MeshPhongMaterial({ color: 0x8B4513 })
        );
        tabletop.position.y = 1;
        this.add(tabletop);

        // Legs
        const legGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 16);
        const legMaterial = new THREE.MeshPhongMaterial({ color: 0x654321 });
        const positions = [
            [-0.9, 0.5, -0.6],
            [0.9, 0.5, -0.6],
            [-0.9, 0.5, 0.6],
            [0.9, 0.5, 0.6]
        ];
        for (const pos of positions) {
            const leg = new THREE.Mesh(legGeometry, legMaterial);
            leg.position.set(...pos);
            this.add(leg);
        }

        // Add objects on the table

        // Book
        const book = new THREE.Object3D();

        // Left pages (original)
        const leftPagesGeometry = new THREE.CylinderGeometry(
            0.25, 0.25, 0.22,
            32, 1, true,
            Math.PI * 0.84, Math.PI * 0.25
        );
        const leftPagesMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const leftPages = new THREE.Mesh(leftPagesGeometry, leftPagesMaterial);
        leftPages.rotation.z = Math.PI / 2;
        leftPages.rotation.x = Math.PI / 2;
        leftPages.position.set(0, -0.21, -0.12); // Offset to left

        // Right pages (mirrored)
        const rightPagesGeometry = new THREE.CylinderGeometry(
            0.25, 0.25, 0.22,
            32, 1, true,
            Math.PI * (2 - 0.84 - 0.25), Math.PI * 0.25 // Mirror thetaStart
        );
        const rightPagesMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        const rightPages = new THREE.Mesh(rightPagesGeometry, rightPagesMaterial);
        rightPages.rotation.z = Math.PI / 2;
        rightPages.rotation.x = Math.PI / 2;
        rightPages.position.set(0, -0.21, 0.12); // Offset to right

        // Book cover (flat box under the pages)
        const cover = new THREE.Mesh(
            new THREE.BoxGeometry(0.25, 0.01, 0.43),
            new THREE.MeshPhongMaterial({ color: 0x0000ff })
        );
        cover.position.set(0, 0.005, 0);

        // Add to book object
        book.add(cover);
        book.add(leftPages);
        book.add(rightPages);

        // Position the whole book on the table
        book.position.set(0.6, 1.05, -0.1);

        this.add(book);

        // Cup
        const cupOuter = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.05, 0.15, 24, 1, true), // openEnded: true
            new THREE.MeshPhongMaterial({ color: 0xff0000, side: THREE.DoubleSide }));
        cupOuter.position.set(0.5, 1.08, 0.3);
        this.add(cupOuter);

        // Cup bottom (thin disk)
        const cupBottom = new THREE.Mesh(
            new THREE.CircleGeometry(0.05, 24),
            new THREE.MeshPhongMaterial({ color: 0xff0000, side: THREE.DoubleSide }));
        cupBottom.rotation.x = -Math.PI / 2;
        cupOuter.add(cupBottom);

        // Water pourer (jug)
        const pourer = new THREE.Object3D();

        // Body (open top)
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07, 0.11, 0.22, 32, 1, true),
            new THREE.MeshPhongMaterial({ color: 0xeeeeee, side: THREE.DoubleSide })
        );
        body.position.y = 1.11;
        pourer.add(body);
        
        // Bottom disk (close only the bottom)
        const bottom = new THREE.Mesh(
            new THREE.CircleGeometry(0.11, 32),
            new THREE.MeshPhongMaterial({ color: 0xeeeeee, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
        );
        bottom.position.y = 1.0; // bottom of the pourer
        bottom.rotation.x = -Math.PI / 2;
        pourer.add(bottom);

        // Rim (torus)
        const rim = new THREE.Mesh(
            new THREE.TorusGeometry(0.07, 0.005, 16, 32),
            new THREE.MeshPhongMaterial({ color: 0xcccccc })
        );
        rim.position.y = 1.22;
        rim.rotation.x = Math.PI / 2;
        pourer.add(rim);

        // Handle (torus)
        const handle = new THREE.Mesh(
            new THREE.TorusGeometry(0.06, 0.012, 16, 100, Math.PI + Math.PI / 8),
            new THREE.MeshPhongMaterial({ color: 0xcccccc })
        );
        handle.position.set(-0.09, 1.13, 0);
        handle.rotation.z = Math.PI / 2 - Math.PI / 10;
        pourer.add(handle);

        // Position on table
        pourer.position.set(0.2, 0.051, 0.3);
        this.add(pourer);

    }
}

export { MyTable };
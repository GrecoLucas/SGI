import * as THREE from 'three';

class MyCup extends THREE.Object3D {
    constructor() {
        super();

        // Cup body (open top)
        const cupOuter = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.05, 0.15, 24, 1, true),
            new THREE.MeshPhongMaterial({ color: 0xff0000, side: THREE.DoubleSide })
        );
        cupOuter.position.set(0, 0, 0);

        // Cup bottom
        const cupBottom = new THREE.Mesh(
            new THREE.CircleGeometry(0.05, 24),
            new THREE.MeshPhongMaterial({ color: 0xff0000, side: THREE.DoubleSide })
        );
        cupBottom.rotation.x = -Math.PI / 2;
        cupBottom.position.y = -0.075; // bottom of the cup

        cupOuter.add(cupBottom);
        this.add(cupOuter);
    }
}

export { MyCup };
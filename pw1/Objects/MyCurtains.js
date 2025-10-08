import * as THREE from 'three'

class MyCurtains extends THREE.Object3D {
    constructor(width = 4, height = 6, depth = 0.2, curtainThickness = 0.1, curtainColor = 0xff0000) {
        super();

        // Top rod with sphere ends
        const rodMaterial = new THREE.MeshPhongMaterial({ color: 0x8B5A2B });
        const rod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.1, width * 1.5, 16),
            rodMaterial
        );
        rod.position.y = height / 2 + 0.1;
        rod.rotation.z = Math.PI / 2;
        this.add(rod);

        const sphereGeom = new THREE.SphereGeometry(0.2, 16, 16);
        const leftEnd = new THREE.Mesh(sphereGeom, rodMaterial);
        leftEnd.position.set(-width * 0.75 + 0.1, height / 2 + 0.1, 0);
        this.add(leftEnd);

        const rightEnd = leftEnd.clone();
        rightEnd.position.x = width * 0.75 - 0.1;
        this.add(rightEnd);

        // Open curtains (two panels)
        const curtainMaterial = new THREE.MeshPhongMaterial({
            color: curtainColor,
            side: THREE.DoubleSide,
            shininess: 20
        });

        const segmentsX = 30; // more segments = smoother wave
        const segmentsY = 10;
        const amplitude = 0.2; // wave depth
        const frequency = 4; // how many waves across the curtain width

        function createCurtain(side = 1) {
            // Create a plane with multiple vertical subdivisions
            const geometry = new THREE.PlaneGeometry(width / 3, height, segmentsX, segmentsY);

            // Move vertices to form wave folds
            const pos = geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                const x = pos.getX(i);
                const wave = Math.sin((x / (width / 2)) * frequency * Math.PI * 2) * amplitude;
                pos.setZ(i, wave * side); // offset in z for fold depth
            }
            pos.needsUpdate = true;
            geometry.computeVertexNormals();

            // Mesh
            const curtain = new THREE.Mesh(geometry, curtainMaterial);

            // Position — tuck to the side
            curtain.position.set(side * width / 2, 0, depth / 2 + curtainThickness / 2);
            curtain.rotation.y = side * Math.PI / 16; // slightly angled back
            return curtain;
        }

        const leftCurtain = createCurtain(-1);
        const rightCurtain = createCurtain(1);

        this.add(leftCurtain);
        this.add(rightCurtain);
    }
}

export { MyCurtains }
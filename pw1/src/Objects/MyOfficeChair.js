import * as THREE from 'three';
export { MyOfficeChair };


class MyOfficeChair extends THREE.Object3D {
    constructor(scale_factor = 1) {
        super();

        this.textureLoader = new THREE.TextureLoader();

        const metalTexture = this.textureLoader.load('./textures/stainless-steel.jpg');

        // Ensure wrapping is set to repeat
        metalTexture.wrapS = THREE.RepeatWrapping;
        metalTexture.wrapT = THREE.RepeatWrapping;

        // Repeat the texture 4 times horizontally and 4 times vertically
        metalTexture.repeat.set(1, 1);

        this.metalMaterial = new THREE.MeshStandardMaterial({
            map: metalTexture,
            roughness: 0,

        });


        // Load the texture
        const plasticTexture = this.textureLoader.load('./textures/black_plastic.jpg');

        // Ensure wrapping is set to repeat
        plasticTexture.wrapS = THREE.RepeatWrapping;
        plasticTexture.wrapT = THREE.RepeatWrapping;

        // Repeat the texture 4 times horizontally and 4 times vertically
        plasticTexture.repeat.set(2, 2);

        this.plasticMaterial = new THREE.MeshStandardMaterial({
            map: plasticTexture,
            roughness: 0.8
        });


        // Load the texture
        const leatherTexture = this.textureLoader.load('./textures/white_leather.jpg');

        // Ensure wrapping is set to repeat
        leatherTexture.wrapS = THREE.RepeatWrapping;
        leatherTexture.wrapT = THREE.RepeatWrapping;

        // Repeat the texture 4 times horizontally and 4 times vertically
        leatherTexture.repeat.set(1, 1);

        this.seatMaterial = new THREE.MeshStandardMaterial({
            map: leatherTexture,
            roughness: 0.8
        });



        // Build the components
        this.buildLegs();
        this.buildCenterPost();
        this.buildSeat();
        this.buildBack();

        // Scale the entire chair
        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

    }

    buildLegs() {
        const legsContainer = new THREE.Object3D();
        const legCount = 5;
        const wheelRadius = 0.08;
        const wheelWidth = 0.1;

        for (let i = 0; i < legCount; i++) {
            // This part defining the curved leg remains the same.
            const startPoint = new THREE.Vector3(0, 0.4, 0);
            const controlPoint = new THREE.Vector3(0.5, 0.4, 0);
            const endPoint = new THREE.Vector3(0.8, 0, 0);

            const curve = new THREE.QuadraticBezierCurve3(startPoint, controlPoint, endPoint);

            const tubeGeometry = new THREE.TubeGeometry(
                curve,
                20,   // path segments
                0.05, // tube radius
                8,    // radius segments
                false // closed
            );

            const legMesh = new THREE.Mesh(tubeGeometry, this.plasticMaterial);

            // Create the wheel geometry

            const wheelGeometry = new THREE.CylinderGeometry(
                wheelRadius,    // top radius
                wheelRadius,    // bottom radius
                wheelWidth,     // height (becomes width)
                24              // radial segments
            );
            const wheelMesh = new THREE.Mesh(wheelGeometry, this.plasticMaterial);

            // Position the wheel at the end of the leg
            wheelMesh.position.copy(endPoint);

            // Orient the wheel correctly:
            // 1. Rotate it 90 degrees on the Z-axis to lay it on its side.
            wheelMesh.rotation.z = Math.PI / 2;
            // 2. Apply a random rotation on the Y-axis to make it point in a random direction.
            wheelMesh.rotation.y = Math.random() * Math.PI * 2;

            legMesh.add(wheelMesh);

            // Rotate the entire leg into position around the center
            legMesh.rotation.y = (Math.PI * 2 / legCount) * i;

            legsContainer.add(legMesh);
        }

        // This part for the central hub remains the same.
        const hubGeometry = new THREE.CylinderGeometry(0.10, 0.10, 0.3, 16);
        const hubMesh = new THREE.Mesh(hubGeometry, this.metalMaterial);
        hubMesh.position.y = 0.4; // Raise it to the height of the leg start
        legsContainer.add(hubMesh);

        this.add(legsContainer);
    }

    buildCenterPost() {
        const postGeometry = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16);
        const postMesh = new THREE.Mesh(postGeometry, this.metalMaterial);
        postMesh.position.y = 0.8; // Position it on top of the legs hub
        this.add(postMesh);
    }

    buildSeat() {
        const segments = 16;

        const seatWidth = 0.9;
        const seatDepth = 0.9;
        const seatHight = 0.1;

        const seatBaseRadius = 0.1;
        const seatBaseHeight = 0.1;

        const roundedCilinderRadius = seatHight / 2;


        const seatBaseGeometry = new THREE.CylinderGeometry(seatBaseRadius, seatBaseRadius, seatBaseHeight, segments);
        const seatBaseMesh = new THREE.Mesh(seatBaseGeometry, this.metalMaterial);
        seatBaseMesh.position.y = 1;
        this.add(seatBaseMesh);

        const seatCushionGeometry = new THREE.BoxGeometry(seatWidth, seatHight, seatDepth);
        const seatCushionMesh = new THREE.Mesh(seatCushionGeometry, this.seatMaterial);
        seatCushionMesh.position.y = 1.1; // Sit it on top of the post
        this.add(seatCushionMesh);

        // Add half cilinders to round the edges of the seat
        const halfCylinderGeometry = new THREE.CylinderGeometry(roundedCilinderRadius, roundedCilinderRadius, seatDepth, segments, segments, false, 0, Math.PI);

        const halfCylinderMesh1 = new THREE.Mesh(halfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh1.rotation.x = Math.PI / 2;
        halfCylinderMesh1.position.copy(seatCushionMesh.position)
        halfCylinderMesh1.position.x = seatWidth / 2;
        this.add(halfCylinderMesh1);

        const halfCylinderMesh2 = new THREE.Mesh(halfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh2.rotation.x = Math.PI / 2;
        halfCylinderMesh2.rotation.z = Math.PI;
        halfCylinderMesh2.position.copy(seatCushionMesh.position)
        halfCylinderMesh2.position.x = -seatWidth / 2;
        this.add(halfCylinderMesh2);

        // now the front cilinder
        const halfCylinderMesh3 = new THREE.Mesh(halfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh3.rotation.x = Math.PI / 2;
        halfCylinderMesh3.rotation.z = Math.PI / 2;
        halfCylinderMesh3.position.copy(seatCushionMesh.position)
        halfCylinderMesh3.position.z = seatWidth / 2;
        this.add(halfCylinderMesh3);

        // now the back cilinder
        const halfCylinderMesh4 = new THREE.Mesh(halfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh4.rotation.x = Math.PI / 2;
        halfCylinderMesh4.rotation.z = -Math.PI / 2;
        halfCylinderMesh4.position.copy(seatCushionMesh.position)
        halfCylinderMesh4.position.z = -seatWidth / 2;
        this.add(halfCylinderMesh4);


        // add sphere in the corners
        const cornerSphereGeometry = new THREE.SphereGeometry(seatBaseHeight / 2, segments, segments);
        const cornerPositions = [
            [seatWidth / 2, 1.1, seatDepth / 2],
            [-seatWidth / 2, 1.1, seatDepth / 2],
            [seatWidth / 2, 1.1, -seatDepth / 2],
            [-seatWidth / 2, 1.1, -seatDepth / 2],
        ];

        cornerPositions.forEach(pos => {
            const cornerSphereMesh = new THREE.Mesh(cornerSphereGeometry, this.seatMaterial);
            cornerSphereMesh.position.set(pos[0], pos[1], pos[2]);
            this.add(cornerSphereMesh);
        });

    }

    buildBack() {
        const backRestWidth = 0.8;
        const backRestHeight = 1.0;
        const backRestDepth = 0.1;

        const backRestX = 0;
        const backRestY = 1.75;
        const backRestZ = -0.45;

        const segments = 16;

        const roundedCilinderRadius = backRestDepth / 2;

        const backRestGeometry = new THREE.BoxGeometry(backRestWidth, backRestHeight, backRestDepth);
        const backRestMesh = new THREE.Mesh(backRestGeometry, this.seatMaterial);
        backRestMesh.position.set(backRestX, backRestY, backRestZ);
        this.add(backRestMesh);




        // Add half cilinders to round the edges of the seat
        const horizontalHalfCylinderGeometry = new THREE.CylinderGeometry(roundedCilinderRadius, roundedCilinderRadius, backRestWidth, segments, segments, false, 0, Math.PI);
        const verticalHalfCylinderGeometry = new THREE.CylinderGeometry(roundedCilinderRadius, roundedCilinderRadius, backRestHeight, segments, segments, false, 0, Math.PI);

        // top of the backrest
        const halfCylinderMesh1 = new THREE.Mesh(horizontalHalfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh1.rotation.z = Math.PI / 2;
        halfCylinderMesh1.position.copy(backRestMesh.position)
        console.log(halfCylinderMesh1.position)
        halfCylinderMesh1.position.y += backRestHeight / 2;
        this.add(halfCylinderMesh1);

        // bottom of the backrest
        const halfCylinderMesh2 = new THREE.Mesh(horizontalHalfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh2.rotation.z = Math.PI / 2;
        halfCylinderMesh2.rotation.x = Math.PI;
        halfCylinderMesh2.position.copy(backRestMesh.position)
        halfCylinderMesh2.position.y -= backRestHeight / 2;
        this.add(halfCylinderMesh2);

        // right side of the backrest
        const halfCylinderMesh3 = new THREE.Mesh(verticalHalfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh3.position.copy(backRestMesh.position)
        halfCylinderMesh3.position.x += backRestWidth / 2;
        this.add(halfCylinderMesh3);

        // lefy side of the backrest
        const halfCylinderMesh4 = new THREE.Mesh(verticalHalfCylinderGeometry, this.seatMaterial);
        halfCylinderMesh4.position.copy(backRestMesh.position)
        // halfCylinderMesh4.rotation.z = Math.PI;
        halfCylinderMesh4.rotation.y = Math.PI;
        halfCylinderMesh4.position.x -= backRestWidth / 2;
        this.add(halfCylinderMesh4);

        // // add sphere in the corners
        const cornerSphereGeometry = new THREE.SphereGeometry(backRestDepth / 2, segments, segments);
        const cornerPositions = [
            [backRestWidth / 2, backRestY + backRestHeight / 2, backRestZ],
            [-backRestWidth / 2, backRestY + backRestHeight / 2, backRestZ],
            [backRestWidth / 2, backRestY - backRestHeight / 2, backRestZ],
            [-backRestWidth / 2, backRestY - backRestHeight / 2, backRestZ],
        ];

        cornerPositions.forEach(pos => {
            const cornerSphereMesh = new THREE.Mesh(cornerSphereGeometry, this.seatMaterial);
            cornerSphereMesh.position.set(pos[0], pos[1], pos[2]);
            this.add(cornerSphereMesh);
        });

        // add curved bar to connect backrest to seat
        // use a Quadratic Bezier curve is defined by a start point, a control point, and an end point.
        const startPoint = new THREE.Vector3(0, 1.35, -0.2);
        const controlPoint = new THREE.Vector3(0, 1.3, -0.8);
        const endPoint = new THREE.Vector3(0, 1.75, -0.35);

        // Create the curve
        const curve = new THREE.QuadraticBezierCurve3(startPoint, controlPoint, endPoint);

        // Create a tube geometry following the curve's path
        const tubeGeometry = new THREE.TubeGeometry(
            curve,
            20,   // path segments
            0.05, // tube radius
            8,    // radius segments
            false // closed
        );

        const supportMesh = new THREE.Mesh(tubeGeometry, this.metalMaterial);
        supportMesh.position.copy(backRestMesh.position)
        supportMesh.position.y -= backRestHeight * 2;
        supportMesh.position.z += 0.35;
        console.log(supportMesh.position)
        this.add(supportMesh);



    }
}

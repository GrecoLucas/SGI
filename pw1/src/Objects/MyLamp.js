import * as THREE from 'three';

class MyLamp extends THREE.Object3D {
    
    constructor() {
        super();

    // Base dimensions
        this.baseWidth = 0.8;
        this.baseDepth = 0.6;
        this.baseThickness = 0.06;

    // Stand dimensions (vertical post from base)
        this.standRadius = 0.08;
        this.standHeight = 0.8;
        this.standSegments = 16; 

    // Arm dimensions (articulated arms)
        this.armRadius = 0.05;
        this.armHeight = 1.5;
        this.armSegments = 16; 

    // Shade (cone) dimensions
        this.coneRadiusTop = 0.1;
        this.coneRadiusBottom = 0.5;
        this.coneHeight = 0.4;
        this.coneRadialSegments = 8; 

    // Bulb dimensions
        this.bulbRadius = 0.15;
        this.bulbSegments = 16;

    // Initial pose (angles in degrees; converted to radians)
        this.lowerArmAngleDeg = 120;
        this.upperArmAngleDeg = -80;
        this.headTiltDeg = -100;

        this.lowerArmAngle = THREE.MathUtils.degToRad(this.lowerArmAngleDeg);
        this.upperArmAngle = THREE.MathUtils.degToRad(this.upperArmAngleDeg);
        this.headTilt = THREE.MathUtils.degToRad(this.headTiltDeg);

    // Pivot groups
        this.lowerPivot = new THREE.Group();   // at top of stand
        this.upperPivot = new THREE.Group();   // at end of first arm
        this.headPivot = new THREE.Group();    // at end of second arm

    // Spotlight placeholder (local to the lamp)
        this.spotLight = null;

        this.buildBase();
        this.buildStand();     
        this.buildFirstArm();  
        this.buildSecondArm(); 
        this.buildLampHead();
        this.buildSpotlight();
    }

    buildBase() {
    // Circular base
        const baseGeom = new THREE.CylinderGeometry(this.baseWidth / 2, this.baseWidth / 2, this.baseThickness, 32);
        const baseMesh = new THREE.Mesh(baseGeom, new THREE.MeshPhongMaterial({ color: "#2B2B2B" }));
        baseMesh.position.y = this.baseThickness / 2;
        this.add(baseMesh);
    }

    buildStand() {
    // Short vertical post to first joint
        const postHeight = this.standHeight * 0.3;
        const standGeom = new THREE.CylinderGeometry(this.standRadius, this.standRadius, postHeight, this.standSegments);
        const standMesh = new THREE.Mesh(standGeom, new THREE.MeshPhongMaterial({ color: "#3A3A3A" }));
        standMesh.position.y = postHeight / 2;
        this.add(standMesh);

    // Lower pivot at top of the stand
        this.lowerPivot.position.set(0, postHeight, 0);
        this.add(this.lowerPivot);

    // Joint sphere at base of first arm
        const jointGeom = new THREE.SphereGeometry(this.armRadius * 2, 16, 16);
        const jointMesh = new THREE.Mesh(jointGeom, new THREE.MeshPhongMaterial({ color: "#1A1A1A" }));
        jointMesh.position.set(0, 0, 0);
        this.lowerPivot.add(jointMesh);
    }

    buildFirstArm() {
    // First arm group (pivot at lowerPivot)
        const firstArm = this.createDoubleArm(this.armHeight, this.armRadius, "#3A3A3A");
        firstArm.rotation.z = this.lowerArmAngle; // rotate around pivot
        this.lowerPivot.add(firstArm);

    // Upper pivot at end of first arm
        this.upperPivot.position.set(this.armHeight, 0, 0);
        firstArm.add(this.upperPivot);
    }

    buildSecondArm() {
    // Joint sphere at connection point
        const jointGeom = new THREE.SphereGeometry(this.armRadius * 2, 16, 16);
        const jointMesh = new THREE.Mesh(jointGeom, new THREE.MeshPhongMaterial({ color: "#1A1A1A" }));
        jointMesh.position.set(0, 0, 0);
        this.upperPivot.add(jointMesh);

    // Second articulated arm
        const secondArm = this.createDoubleArm(this.armHeight, this.armRadius, "#3A3A3A");
        secondArm.rotation.z = this.upperArmAngle;
        this.upperPivot.add(secondArm);

    // Head pivot at end of second arm
        this.headPivot.position.set(this.armHeight, 0, 0);
        secondArm.add(this.headPivot);
    }

    buildLampHead() {
    // Joint sphere at head pivot
        const jointGeom = new THREE.SphereGeometry(this.armRadius * 2, 16, 16);
        const jointMesh = new THREE.Mesh(jointGeom, new THREE.MeshPhongMaterial({ color: "#1A1A1A" }));
        this.headPivot.add(jointMesh);

    // Neck (short cylinder)
        const neckLen = this.standRadius * 2.8;
        const neckGeom = new THREE.CylinderGeometry(this.armRadius, this.armRadius * 2, neckLen, 16);
        const neck = new THREE.Mesh(neckGeom, new THREE.MeshPhongMaterial({ color: "#3A3A3A" }));
        neck.rotation.z = Math.PI / 2;     // align along +X
        neck.position.x = neckLen / 2;     // extend from pivot
        this.headPivot.add(neck);

    // Tilt the head pivot
        this.headPivot.rotation.z = this.headTilt;

    // Shade as truncated cone (open at the wide end)
        const shadeGeom = new THREE.CylinderGeometry(
            this.coneRadiusTop,
            this.coneRadiusBottom,
            this.coneHeight,
            this.coneRadialSegments,
            1,
            true // openEnded: true, so the bottom (wide) is open
        );
        const shade = new THREE.Mesh(
            shadeGeom,
            new THREE.MeshPhongMaterial({ color: "#2B2B2B", side: THREE.DoubleSide })
        );
        shade.rotation.z = Math.PI / 2; // face opening to the left
        shade.position.x = neckLen + this.coneHeight / 2;
        this.headPivot.add(shade);

    // Bulb inside the shade
        const bulbGeom = new THREE.SphereGeometry(this.bulbRadius, this.bulbSegments, this.bulbSegments);
        const bulb = new THREE.Mesh(
            bulbGeom,
            new THREE.MeshPhongMaterial({ color: "#FFFFCC", emissive: "#FFFFAA" })
        );
        // Position bulb slightly inside the cone
        bulb.position.x = neckLen + this.coneHeight - this.bulbRadius * 1.2;
        this.headPivot.add(bulb);

    }

    // Helper: double parallel rods (anglepoise-style arms)
    createDoubleArm(length, radius, color) {
        const group = new THREE.Group();
        const separation = radius * 2.4; // distance between rods
        const mat = new THREE.MeshPhongMaterial({ color });

        const rodGeom = new THREE.CylinderGeometry(radius, radius, length, this.armSegments);

        const rod1 = new THREE.Mesh(rodGeom, mat);
        rod1.rotation.z = Math.PI / 2;        // align along +X
        rod1.position.set(length / 2, 0, separation / 2);
        group.add(rod1);

        const rod2 = new THREE.Mesh(rodGeom, mat);
        rod2.rotation.z = Math.PI / 2;
        rod2.position.set(length / 2, 0, -separation / 2);
        group.add(rod2);

    // Small plates near pivot to suggest linkage
        const plateGeom = new THREE.BoxGeometry(radius * 2.6, radius * 0.6, separation + radius * 0.8);
        const plate = new THREE.Mesh(plateGeom, mat);
        plate.position.set(radius * 1.3, 0, 0);
        group.add(plate);

        const plateEnd = new THREE.Mesh(plateGeom, mat);
        plateEnd.position.set(length - radius * 1.3, 0, 0);
        group.add(plateEnd);

        return group;
    }
    
    buildSpotlight() {
        // Local spotlight inside the lamp head
        const LIGHT_POS_X = 0.3;
        const LIGHT_POS_Y = 0;
        const LIGHT_POS_Z = 0;

        // Direction target for the spotlight (relative to head pivot)
        const TARGET_POS_X = 2.0;
        const TARGET_POS_Y = 0.0;
        const TARGET_POS_Z = 0;

        this.spotLight = new THREE.SpotLight(
            0xffffff,
            15,
            6,
            THREE.MathUtils.degToRad(30),
            0.2,
            0
        );

        this.spotLight.visible = true;
        this.spotLight.position.set(LIGHT_POS_X, LIGHT_POS_Y, LIGHT_POS_Z);

        // Set target and enable shadows
        this.spotLight.target.position.set(TARGET_POS_X, TARGET_POS_Y, TARGET_POS_Z);
        this.headPivot.add(this.spotLight.target);

        this.spotLight.castShadow = true;
        this.spotLight.shadow.mapSize.width = 1024;
        this.spotLight.shadow.mapSize.height = 1024;
        this.spotLight.shadow.camera.near = 0.5;
        this.spotLight.shadow.camera.far = 14;

        this.headPivot.add(this.spotLight);
    }
}
    
export { MyLamp };
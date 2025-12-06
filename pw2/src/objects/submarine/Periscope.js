import * as THREE from 'three';

class Periscope extends THREE.Object3D {
    constructor() {
        super();

        this.tubeHeight = 2.0;
        this.tubeRadius = 0.1;

        this.buildPeriscope();
    }

    buildPeriscope() {
        // Material: Bluish-grey to match submarine hull
        const material = new THREE.MeshStandardMaterial({
            color: 0x445566,
            roughness: 0.5,
            metalness: 0.6
        });

        // 1. Main Vertical Tube
        const tubeGeo = new THREE.CylinderGeometry(this.tubeRadius, this.tubeRadius, this.tubeHeight, 16);
        const tube = new THREE.Mesh(tubeGeo, material);
        tube.position.y = this.tubeHeight / 2; // pivot at bottom
        tube.castShadow = true;
        tube.receiveShadow = true;
        this.add(tube);

        // 2. Top Joint 
        const jointGeo = new THREE.CylinderGeometry(this.tubeRadius * 1.2, this.tubeRadius * 1.2, 0.3, 16);
        const joint = new THREE.Mesh(jointGeo, material);
        joint.position.y = this.tubeHeight;
        joint.castShadow = true;
        this.add(joint);

        // 3. Horizontal Scope Part
        const scopeLen = 0.4;
        const scopeGeo = new THREE.CylinderGeometry(this.tubeRadius * 1.1, this.tubeRadius * 1.1, scopeLen, 16);
        const scope = new THREE.Mesh(scopeGeo, material);
        scope.rotation.x = Math.PI / 2;
        scope.position.y = this.tubeHeight;
        scope.position.z = scopeLen / 2;
        scope.castShadow = true;
        this.add(scope);

        // 4. Cap at the back of the horizontal part
        const capGeo = new THREE.CircleGeometry(this.tubeRadius * 1.1, 16);
        const cap = new THREE.Mesh(capGeo, material);
        cap.rotation.y = Math.PI; // Face back
        cap.position.y = this.tubeHeight;
        cap.position.z = 0; // Center of tube
        this.add(cap);
    }
}

export { Periscope };

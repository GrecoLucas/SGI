import * as THREE from 'three';
export { MyVase };

class MyVase extends THREE.Object3D {

    constructor() {
        super();

        // vase dimensions
        this.smallRadius = 0.2;
        this.largeRadius = 0.5;
        this.vaseHeight = 0.5;
        this.plantHeight = 2;
        this.vaseSegments = 9;
        this.plantSegments = 6;
        this.plantRadius = 0.3;

        this.buildVaseBody();
        this.buildSmallPlant();
    }

    buildVaseBody() {
        const bodyGeom = new THREE.CylinderGeometry(this.largeRadius, this.smallRadius, this.vaseHeight, this.vaseSegments);
        const bodyMesh = new THREE.Mesh(bodyGeom, new THREE.MeshPhongMaterial({color: "#ff69b4"}));
        bodyMesh.position.y = this.vaseHeight / 2;
        this.add(bodyMesh);
    }

    buildSmallPlant() {
        const plantGeom = new THREE.ConeGeometry(this.plantRadius, this.plantHeight, this.plantSegments);
        const plantMesh = new THREE.Mesh(plantGeom, new THREE.MeshPhongMaterial({ color: "#228B22" }));
        plantMesh.position.y = this.vaseHeight + this.plantHeight / 2;
        this.add(plantMesh);
    }
}

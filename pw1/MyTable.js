import * as THREE from 'three';
import { MyVase } from './MyVase.js';
import { MyMonitor } from './MyMonitor.js';
export { MyTable };

class MyTable extends THREE.Object3D {

    constructor() {
        super();

        // table dimensions
        this.topWidth = 5.0;
        this.topDepth = 3.0;
        this.topThickness = 0.15;
        this.legRadius = 0.08;
        this.legHeight = 2.0;
        this.legSegments = 16;
        this.vase = null;
        this.monitor = null;
        
        this.buildTableTop();
        this.buildCylinders();
        this.buildVase();
        this.buildMonitor();
    }

    buildCylinders() {
        const cylGeom = new THREE.CylinderGeometry(this.legRadius, this.legRadius, this.legHeight, this.legSegments);
        const xOff = (this.topWidth / 2) - (this.legRadius + 0.3);
        const zOff = (this.topDepth / 2) - (this.legRadius + 0.2);
        const legPositions = [
            [ xOff, this.legHeight / 2,  zOff],
            [-xOff, this.legHeight / 2,  zOff],
            [ xOff, this.legHeight / 2, -zOff],
            [-xOff, this.legHeight / 2, -zOff]
        ];
        for (let i = 0; i < 4; i++) {
            const legMesh = new THREE.Mesh(cylGeom, new THREE.MeshPhongMaterial({color: "#8B4513"}));
            legMesh.position.set(...legPositions[i]);
            this.add(legMesh);
        }
    }

    buildTableTop() {
        const topGeom = new THREE.BoxGeometry(this.topWidth, this.topThickness, this.topDepth);
        const topMesh = new THREE.Mesh(topGeom, new THREE.MeshPhongMaterial({color: "#8B4513"}));
        topMesh.position.y = this.legHeight;
        this.add(topMesh);
    }


    buildVase() {
        this.vase = new MyVase();
        this.vase.position.set(1.5, this.legHeight + this.topThickness/2, 1);
        this.add(this.vase);
    }

    buildMonitor() {
        this.monitor = new MyMonitor();
        this.monitor.position.set(-1.5, this.legHeight + this.topThickness/2, 1);
        this.add(this.monitor);
    }
}

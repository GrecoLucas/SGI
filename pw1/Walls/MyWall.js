import * as THREE from 'three';
export { MyWall };

class MyWall extends THREE.Object3D {

    // Accept app and a material so callers can pass in a prepared material
    constructor(app, material) {
        super();

        this.app = app;
        this.material = material || new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.wallwidth = 20;
        this.wallheight = 10;

        // properties expected by MyWalls
        this.mesh = null;

        this.buildWall();
    }

    buildWall() {
        // Create the outer rectangle for the wall as a Shape
        const wallShape = new THREE.Shape();
        const ww = this.wallwidth;
        const wh = this.wallheight;

        // start at bottom-left
        wallShape.moveTo(-ww / 2, -wh / 2);
        wallShape.lineTo(-ww / 2, wh / 2);
        wallShape.lineTo(ww / 2, wh / 2);
        wallShape.lineTo(ww / 2, -wh / 2);
        wallShape.lineTo(-ww / 2, -wh / 2);

        // No door hole

        // Create geometry from shape and give it some thickness using ExtrudeGeometry
        const extrudeSettings = { depth: 0.1, bevelEnabled: false };
        const geom = new THREE.ExtrudeGeometry(wallShape, extrudeSettings);

        this.mesh = new THREE.Mesh(geom, this.material.clone());

        this.mesh.position.y = wh / 2;
        this.add(this.mesh);
    }

}

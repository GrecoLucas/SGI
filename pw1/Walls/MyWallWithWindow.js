import * as THREE from 'three';
export { MyWallWithWindow };


class MyWallWithWindow extends THREE.Object3D {

    // Accept app and a material so callers can pass in a prepared material
    constructor(app, material) {
        super();

        this.app = app;
        this.material = material || new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.windowposX = 1;
        this.windowposY = 6;
        this.windowwidth = 14;
        this.windowheight = 6;
        this.wallwidth = 20;
        this.wallheight = 10;

        // wall thickness (used for extrude and window placement)
        this.wallDepth = 0.1;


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

        // Create the rectangular window hole
        const hx = this.windowwidth;
        const hy = this.windowheight;
        const wx = this.windowposX;
        const wy = this.windowposY - wh / 2; 

        // The hole shape's coordinates must go counter-clockwise
        const hole = new THREE.Path();
        hole.moveTo(wx - hx / 2, wy - hy / 2);
        hole.lineTo(wx - hx / 2, wy + hy / 2);
        hole.lineTo(wx + hx / 2, wy + hy / 2);
        hole.lineTo(wx + hx / 2, wy - hy / 2);
        hole.lineTo(wx - hx / 2, wy - hy / 2);

        wallShape.holes.push(hole);

        // Create geometry from shape and give it some thickness using ExtrudeGeometry
        const extrudeSettings = { depth: this.wallDepth, bevelEnabled: false };
        const geom = new THREE.ExtrudeGeometry(wallShape, extrudeSettings);

        this.mesh = new THREE.Mesh(geom, this.material.clone());
        this.windowMaterial = this.material.clone();

        this.mesh.position.y = wh / 2;
        this.add(this.mesh);
    }

}

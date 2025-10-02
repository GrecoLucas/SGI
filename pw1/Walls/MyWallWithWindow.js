import * as THREE from 'three';
export { MyWallWithWindow };


class MyWallWithWindow extends THREE.Object3D {

    // Accept app and a material so callers can pass in a prepared material
    constructor(app, material) {
        super();

        this.app = app;
        this.material = material || new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.windowposX = 4;
        this.windowposY = 6;
        this.windowwidth = 6;
        this.windowheight = 4;
        this.wallwidth = 20;
        this.wallheight = 10;

        // properties expected by MyWalls
        this.mesh = null;
        this.windowTexture = null;
        this.windowMaterial = null;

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
        const extrudeSettings = { depth: 0.5, bevelEnabled: false };
        const geom = new THREE.ExtrudeGeometry(wallShape, extrudeSettings);

        // Create material for the wall
    // Use provided material if available, clone so we can modify per-wall properties
    const mat = this.material.clone ? this.material.clone() : this.material;
    if (mat) mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geom, mat);

    // expose the mesh and material so external code (MyWalls) can access/clone them
    this.mesh = mesh;
    this.windowMaterial = mat;
    // windowTexture remains null by default; if you want a texture, set this.windowTexture later

        // Position the wall so that its base sits at y=0
        mesh.position.y = wh / 2;

        this.add(mesh);
    }
}

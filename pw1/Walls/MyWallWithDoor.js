import * as THREE from 'three';
export { MyWallWithDoor };


class MyWallWithDoor extends THREE.Object3D {

    // Accept app and a material so callers can pass in a prepared material
    constructor(app, material) {
        super();

        this.app = app;
        this.material = material || new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.doorposX = 6;
        this.doorposY = 4;
        this.doorwidth = 5;
        this.doorheight = 8;
        
        this.wallwidth = 20;
        this.wallheight = 10;

        // properties expected by MyWalls
        this.mesh = null;
        this.doorMaterial = null;
        this.doorMesh = null;

        this.buildWall();
        this.buildDoor();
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

        // Create the rectangular door hole
        const hx = this.doorwidth;
        const hy = this.doorheight;
        const wx = this.doorposX;

        const doorBottomY = -wh / 2;
        const doorTopY = doorBottomY + hy;

        // The hole shape's coordinates must go counter-clockwise
        const hole = new THREE.Path();
        hole.moveTo(wx - hx / 2, doorBottomY);
        hole.lineTo(wx - hx / 2, doorTopY);
        hole.lineTo(wx + hx / 2, doorTopY);
        hole.lineTo(wx + hx / 2, doorBottomY);
        hole.lineTo(wx - hx / 2, doorBottomY);

        wallShape.holes.push(hole);

        // Create geometry from shape and give it some thickness using ExtrudeGeometry
        const extrudeSettings = { depth: 0.1, bevelEnabled: false };
        const geom = new THREE.ExtrudeGeometry(wallShape, extrudeSettings);

        this.mesh = new THREE.Mesh(geom, this.material.clone());
        this.doorMaterial = this.material.clone();

        this.mesh.position.y = wh / 2;
        this.add(this.mesh);
    }

    buildDoor() {
        const textureLoader = new THREE.TextureLoader();
        const doorUrl = new URL('../textures/door.png', import.meta.url).href;
        const doorTexture = textureLoader.load(doorUrl, tex => {
            tex.encoding = THREE.sRGBEncoding;
            tex.needsUpdate = true;
        });
        doorTexture.wrapS = doorTexture.wrapT = THREE.ClampToEdgeWrapping;
        doorTexture.magFilter = THREE.LinearFilter;
        doorTexture.minFilter = THREE.LinearMipmapLinearFilter;
        doorTexture.generateMipmaps = true;
        if (this.app?.renderer?.capabilities?.getMaxAnisotropy)
            doorTexture.anisotropy = this.app.renderer.capabilities.getMaxAnisotropy();

        const doorMaterial = new THREE.MeshPhongMaterial({
            map: doorTexture,
            side: THREE.DoubleSide,
            shininess: 10
        });

        const doorGeometry = new THREE.PlaneGeometry(this.doorwidth, this.doorheight);
        this.doorMesh = new THREE.Mesh(doorGeometry, doorMaterial);

        const doorY = -this.wallheight / 2 + this.doorheight / 2;
        this.doorMesh.position.set(this.doorposX, doorY, 0.055);
        this.doorMesh.name = 'doorMesh';

        (this.mesh || this).add(this.doorMesh);
    }
}

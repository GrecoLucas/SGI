import * as THREE from 'three';
export { MyWall };
import { MyFrame } from '../Objects/MyFrame.js';

class MyWall extends THREE.Object3D {

    // Accept app and a material so callers can pass in a prepared material
    constructor(app, material, frametype) {
        super();

        this.app = app;
        this.material = material || new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.wallwidth = 20;
        this.wallheight = 10;

        // properties expected by MyWalls
        this.mesh = null;

        this.buildWall();
        this.buildFrame(frametype);
    }

    buildFrame(frametype) {
        const loader = new THREE.TextureLoader();
        const textures = [
            loader.load(new URL('../textures/pixel_art.png', import.meta.url).href, t => { t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; }),
            loader.load(new URL('../textures/pixel_art2.png', import.meta.url).href, t => { t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; }),
            loader.load(new URL('../textures/pixel_art3.png', import.meta.url).href, t => { t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; })
        ];

        const frameOpts = i => ({
            width: 3.0,
            height: 2.2,
            depth: 0.12,
            borderThickness: 0.15,
            texture: textures[i]
        });

        if (frametype === 1) {
            const frame = new MyFrame(frameOpts(0));
            frame.position.set(0, 3.0, 0.2);
            this.mesh.add(frame);
        } else if (frametype === 2) {
            const frame1 = new MyFrame(frameOpts(1));
            frame1.position.set(4, 2.5, 0.2);
            this.mesh.add(frame1);

            const frame2 = new MyFrame(frameOpts(2));
            frame2.position.set(-4, 2.5, 0.2);
            this.mesh.add(frame2);
        }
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

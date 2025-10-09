import * as THREE from 'three';
export { MyFrame };

class MyFrame extends THREE.Object3D {

    // options: { width, height, depth, borderThickness, texture }
    constructor(options = {}) {
        super();
        this.width = options.width;
        this.height = options.height;
        this.depth = options.depth;
        this.borderThickness = options.borderThickness;

        this.pictureMesh = null;

        this.buildFrame(options.texture);
    }

    buildFrame(texture) {
        const w = this.width;
        const h = this.height;
        const d = this.depth;
        const t = this.borderThickness;

        const frameMaterial = new THREE.MeshPhongMaterial({ color: 0x3a2b1b });

        // left bar
        const leftGeom = new THREE.BoxGeometry(t, h, d);
        const leftMesh = new THREE.Mesh(leftGeom, frameMaterial);
        leftMesh.position.x = - (w - t) / 2;
        this.add(leftMesh);

        // right bar
        const rightGeom = new THREE.BoxGeometry(t, h, d);
        const rightMesh = new THREE.Mesh(rightGeom, frameMaterial);
        rightMesh.position.x = (w - t) / 2;
        this.add(rightMesh);

        // top bar
        const topGeom = new THREE.BoxGeometry(w - 2 * t, t, d);
        const topMesh = new THREE.Mesh(topGeom, frameMaterial);
        topMesh.position.y = (h - t) / 2;
        this.add(topMesh);

        // add a spotlight to illuminate the picture
        const spotLight = new THREE.SpotLight(0xffffff, 1);
        spotLight.position.set(0, h / 2, d * 3);
        spotLight.angle = Math.PI / 3;
        spotLight.penumbra = 0.5;
        spotLight.decay = 2;
        spotLight.distance = 50;
        spotLight.target.position.set(0, 0, 0);
        this.add(spotLight);
        this.add(spotLight.target);

        // bottom bar
        const bottomGeom = new THREE.BoxGeometry(w - 2 * t, t, d);
        const bottomMesh = new THREE.Mesh(bottomGeom, frameMaterial);
        bottomMesh.position.y = - (h - t) / 2;
        this.add(bottomMesh);

        // inner plane where the picture/texture will be shown
        const innerW = Math.max(0.01, w - 2 * t);
        const innerH = Math.max(0.01, h - 2 * t);
        const planeGeom = new THREE.PlaneGeometry(innerW, innerH);

        const picMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });
        if (texture) {
            picMaterial.map = texture;
            picMaterial.needsUpdate = true;
        }

        const plane = new THREE.Mesh(planeGeom, picMaterial);
        plane.position.z = d / 2 + 0.001;
        this.pictureMesh = plane;
        this.add(plane);
    }

    // set or update the texture on the picture area
    setTexture(texture) {
        if (!this.pictureMesh) return;
        const mat = this.pictureMesh.material;
        mat.map = texture;
        mat.needsUpdate = true;
    }

}

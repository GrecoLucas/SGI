import * as THREE from 'three';
export { MyLandscape };

class MyLandscape extends THREE.Object3D {

    constructor(app) {
        super();

        this.app = app;
        this.material = new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.MyLandscapewidth = 20;
        this.MyLandscapeheight = 10;

        // properties expected by MyLandscapes
        this.mesh = null;

        this.buildLandscape();
    }

    buildLandscape() {
        const geom = new THREE.PlaneGeometry(60, 40);
        this.mesh = new THREE.Mesh(geom, this.material);
        const textureLoader = new THREE.TextureLoader();
        const textureUrl = new URL('../textures/landscape.png', import.meta.url).href;
        const texture = textureLoader.load(textureUrl);
        this.mesh.material.map = texture;
        this.mesh.material.needsUpdate = true;
        this.mesh.material.color.set(0xffffff);
        this.mesh.material.opacity = 1;
        this.mesh.material.transparent = false;
        this.mesh.position.z = -20;
        this.add(this.mesh);
    }

}

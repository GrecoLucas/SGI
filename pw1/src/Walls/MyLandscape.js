import * as THREE from 'three';
export { MyLandscape };

class MyLandscape extends THREE.Object3D {

    constructor(app) {
        super();

        this.app = app;
        this.material = new THREE.MeshPhongMaterial({ color: 0xdddddd });

        this.MyLandscapewidth = 90;
        this.MyLandscapeheight = 50;

        // properties expected by MyLandscapes
        this.mesh = null;

        this.buildLandscape();
    }

    buildLandscape() {
        const geom = new THREE.PlaneGeometry(this.MyLandscapewidth, this.MyLandscapeheight);
        this.mesh = new THREE.Mesh(geom, this.material);
        const textureLoader = new THREE.TextureLoader();
        const textureUrl = new URL('../../textures/landscape.png', import.meta.url).href;
        const texture = textureLoader.load(textureUrl);
        this.mesh.material.map = texture;
        this.mesh.position.z = -25;
        this.mesh.position.y = 5;
        this.add(this.mesh);
    }

}

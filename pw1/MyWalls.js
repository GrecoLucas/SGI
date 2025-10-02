import * as THREE from 'three';

class MyWalls {
    /**
     * @param {THREE.Scene} appApp - reference to the application (expects .scene)
     * @param {THREE.Material} planeMaterial - base material to clone for walls
     * @param {string} diffusePlaneColor - color used for emissive on walls
     */
    constructor(appApp, planeMaterial, diffusePlaneColor) {
        this.app = appApp
        this.planeMaterial = planeMaterial
        this.diffusePlaneColor = diffusePlaneColor

        this.wallMeshes = []
        this.windowTexture = null
        this.originalWindowMaterial = null
        this.visible = true
    }

    init() {
        // Create separate double-sided material for walls (without floor texture)
        let wallsMaterial = this.planeMaterial.clone();
        wallsMaterial.side = THREE.DoubleSide;
        wallsMaterial.emissive = new THREE.Color(this.diffusePlaneColor);
        wallsMaterial.needsUpdate = true;

        const windowTexture = new THREE.TextureLoader().load('textures/window.jpg');
        windowTexture.wrapS = THREE.ClampToEdgeWrapping;
        windowTexture.wrapT = THREE.ClampToEdgeWrapping;
        windowTexture.repeat.set(1.5, 1.5);
        windowTexture.offset.set(-0.25, -0.25);
        this.windowTexture = windowTexture;

        let windowMaterial = new THREE.MeshBasicMaterial({
            map: windowTexture,
            side: THREE.DoubleSide
        });
        this.originalWindowMaterial = windowMaterial;

        let wall1 = new THREE.PlaneGeometry( 20, 20 );
        let wall1Mesh = new THREE.Mesh( wall1, windowMaterial );
        wall1Mesh.position.z = -10;
        wall1Mesh.position.y = 10;
        this.wallMeshes.push(wall1Mesh);
        this.app.scene.add( wall1Mesh );

        let wall2 = new THREE.PlaneGeometry( 20, 5);
        let wall2Mesh = new THREE.Mesh( wall2, wallsMaterial );
        wall2Mesh.position.x = -10;
        wall2Mesh.position.y = 2.5;
        wall2Mesh.rotation.y = Math.PI / 2;
        this.wallMeshes.push(wall2Mesh);
        this.app.scene.add( wall2Mesh );

        let wall3 = new THREE.PlaneGeometry( 20, 5 );
        let wall3Mesh = new THREE.Mesh( wall3, wallsMaterial );
        wall3Mesh.position.x = 10;
        wall3Mesh.position.y = 2.5;
        wall3Mesh.rotation.y = -Math.PI / 2;
        this.wallMeshes.push(wall3Mesh);
        this.app.scene.add( wall3Mesh );

        let wall4 = new THREE.PlaneGeometry( 20, 5 );
        let wall4Mesh = new THREE.Mesh( wall4, wallsMaterial );
        wall4Mesh.position.z = 10;
        wall4Mesh.position.y = 2.5;
        wall4Mesh.rotation.y = Math.PI;
        this.wallMeshes.push(wall4Mesh);
        this.app.scene.add( wall4Mesh );
    }

    addToScene() {
        this.wallMeshes.forEach(wall => {
            this.app.scene.add(wall)
        })
        this.visible = true
    }

    removeFromScene() {
        this.wallMeshes.forEach(wall => {
            this.app.scene.remove(wall)
        })
        this.visible = false
    }

    toggleTextures(disable, diffusePlaneColor) {
        if (this.wallMeshes.length > 0) {
            const windowWall = this.wallMeshes[0];
            if (disable) {
               windowWall.material = new THREE.MeshBasicMaterial({
                   color: diffusePlaneColor,
                   side: THREE.DoubleSide
               });
            } else {
                const mat = this.originalWindowMaterial.clone ? this.originalWindowMaterial.clone() : this.originalWindowMaterial;
                if (mat) mat.side = THREE.DoubleSide;
                windowWall.material = mat;
            }
        }
    }

    updateWindowWrapMode(wrapMode) {
        if (this.windowTexture) {
            const wrapType = wrapMode === 'Repeat' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            this.windowTexture.wrapS = wrapType;
            this.windowTexture.wrapT = wrapType;
            this.windowTexture.needsUpdate = true;
        }
    }
}

export { MyWalls };

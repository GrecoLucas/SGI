import * as THREE from 'three';
import { MyWallWithWindow } from './Walls/MyWallWithWindow.js';
import { MyWallWithDoor } from './Walls/MyWallWithDoor.js';
import { MyWall } from './Walls/MyWall.js';
import { MyLandscape } from './Walls/MyLandscape.js';

class MyWalls {
    constructor(appApp, planeMaterial, diffusePlaneColor) {
        this.app = appApp
        this.planeMaterial = planeMaterial
        this.diffusePlaneColor = diffusePlaneColor

        this.wallMeshes = []
        this.windowTexture = null
        this.originalWindowMaterial = null
        this.windowwall = null
        this.visible = true
    }

    init() {
        // Create separate double-sided material for walls (without floor texture)
        let wallsMaterial = this.planeMaterial.clone();
        wallsMaterial.side = THREE.DoubleSide;
        wallsMaterial.emissive = new THREE.Color(this.diffusePlaneColor);
        wallsMaterial.needsUpdate = true;

        // Wall 1 with window
        this.windowwall = new MyWallWithWindow(this.app, wallsMaterial);
        let wall1Mesh = this.windowwall.mesh;
        wall1Mesh.position.z = -10;
        wall1Mesh.position.y = 5;
        this.wallMeshes.push(wall1Mesh);
        this.app.scene.add(wall1Mesh);

        // Wall 2 with door
        this.doorWall = new MyWallWithDoor(this.app, wallsMaterial);
        let wall2Mesh = this.doorWall.mesh;
        wall2Mesh.position.x = -10;
        wall2Mesh.position.y = 5.001;
        wall2Mesh.rotation.y = Math.PI / 2;
        this.wallMeshes.push(wall2Mesh);
        this.app.scene.add( wall2Mesh );

        // Wall 3 without window or door
        let wall3 = new MyWall(this.app, wallsMaterial);
        let wall3Mesh = wall3.mesh;
        wall3Mesh.position.x = 10;
        wall3Mesh.position.y = 5;
        wall3Mesh.rotation.y = -Math.PI / 2;
        this.wallMeshes.push(wall3Mesh);
        this.app.scene.add( wall3Mesh );

        // Wall 4 without window or door
        let wall4 = new MyWall(this.app, wallsMaterial);
        let wall4Mesh = wall4.mesh;
        wall4Mesh.position.z = 10;
        wall4Mesh.position.y = 5;
        wall4Mesh.rotation.y = Math.PI;
        this.wallMeshes.push(wall4Mesh);
        this.app.scene.add( wall4Mesh );

        // Landscape
        let landscape = new MyLandscape(this.app, this.planeMaterial);
        this.landscapeMesh = landscape.mesh;
        this.landscapeMesh.position.y = 0;
        this.wallMeshes.push(this.landscapeMesh);
        this.app.scene.add(this.landscapeMesh);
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

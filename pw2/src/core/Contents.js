import { App } from './App.js';
import * as THREE from 'three';

/**
 * This class contains the contents of the scene
 */
class Contents {
    /**
     * constructs the object
     * @param {App} app The application object
     */
    constructor(app) {
        this.app = app;
        
        // Box properties
        this.boxMeshSize = 2;
        this.boxEnabled = true;
        this.boxDisplacement = { x: 0, y: 1, z: 0 };
        this.boxMesh = null;
        
        // Axis
        this.axisEnabled = true;
        this.axis = null;
        
        // Random effect
        this.randomEffectValue = 0;
    }

    /**
     * initializes the contents
     */
    init() {
        // Create axis helper
        this.axis = new THREE.AxesHelper(5);
        this.axis.visible = this.axisEnabled;
        this.app.scene.add(this.axis);

        // Create a simple cube
        this.buildBox();

        // Add basic lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.app.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 5);
        this.app.scene.add(directionalLight);

        // Add a simple ground plane
        const planeGeometry = new THREE.PlaneGeometry(20, 20);
        const planeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x808080,
            side: THREE.DoubleSide 
        });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        this.app.scene.add(plane);
    }

    /**
     * Builds the box mesh
     */
    buildBox() {
        if (this.boxMesh) {
            this.app.scene.remove(this.boxMesh);
        }

        const geometry = new THREE.BoxGeometry(this.boxMeshSize, this.boxMeshSize, this.boxMeshSize);
        const material = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
        this.boxMesh = new THREE.Mesh(geometry, material);
        this.boxMesh.position.set(
            this.boxDisplacement.x,
            this.boxDisplacement.y,
            this.boxDisplacement.z
        );
        
        if (this.boxEnabled) {
            this.app.scene.add(this.boxMesh);
        }
    }

    /**
     * Rebuilds the box (called from GUI)
     */
    rebuildBox() {
        this.buildBox();
    }

    /**
     * Updates the scene based on box enabled state
     */
    update() {
        if (this.boxMesh) {
            this.boxMesh.visible = this.boxEnabled;
            this.boxMesh.position.set(
                this.boxDisplacement.x,
                this.boxDisplacement.y,
                this.boxDisplacement.z
            );
        }
    }

}

export { Contents };

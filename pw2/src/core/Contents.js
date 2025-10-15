import { App } from './App.js';
import * as THREE from 'three';
import { Aquarium } from '../objects/Aquarium.js';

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
        
        // Aquarium properties
        this.aquariumEnabled = true;
        this.aquariumScale = 1.0;
        this.aquarium = null;
        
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

        // Add basic lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 2);
        this.app.scene.add(ambientLight);

        // Add a simple ground plane
        const planeGeometry = new THREE.PlaneGeometry(20, 20);
        const planeMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x808080,
            side: THREE.DoubleSide 
        });
        const plane = new THREE.Mesh(planeGeometry, planeMaterial);
        plane.rotation.x = -Math.PI / 2;
        this.app.scene.add(plane);

        // Create aquarium and expose it so other systems can query bounds
        this.aquarium = new Aquarium(40, 20, 40, 0.05);
        this.aquarium.group.position.set(0, 0, -30);
        this.app.scene.add(this.aquarium.object3D);

    }


    /**
     * Updates the scene based on aquarium enabled state
     */
    update() {
        if (this.aquarium) {
            this.aquarium.visible = this.aquariumEnabled;
        }
    }
    
}

export { Contents };

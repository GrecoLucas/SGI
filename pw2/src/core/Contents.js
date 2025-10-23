import * as THREE from 'three';
import { Aquarium } from '../objects/Aquarium.js';
import { ComplexFish } from '../objects/ComplexFish.js';
import { App } from './App.js';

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

        // Light options 
        this.lightOptions = {
            ambientEnabled: true,
            ambientIntensity: 0.5,
            ambientColor: 0xffffff,
            directionalEnabled: true,
            directionalIntensity: 1.0,
            directionalColor: 0xffffff,
            directionalX: 5,
            directionalY: 10,
            directionalZ: 7.5
        };

        // Light objects
        this.ambientLight = null;
        this.dirLight = null;
    }

    /**
     * initializes the contents
     */
    init() {
        // Create axis helper
        this.axis = new THREE.AxesHelper(5);
        this.axis.visible = this.axisEnabled;
        this.app.scene.add(this.axis);

        // Ambient light 
        this.ambientLight = new THREE.AmbientLight(this.lightOptions.ambientColor, this.lightOptions.ambientIntensity);
        this.ambientLight.visible = !!this.lightOptions.ambientEnabled;
        this.app.scene.add(this.ambientLight);

        // Directional light 
        this.dirLight = new THREE.DirectionalLight(this.lightOptions.directionalColor, this.lightOptions.directionalIntensity);
        this.dirLight.position.set(this.lightOptions.directionalX, this.lightOptions.directionalY, this.lightOptions.directionalZ);
        this.dirLight.castShadow = true;
        this.dirLight.visible = !!this.lightOptions.directionalEnabled;
        this.app.scene.add(this.dirLight);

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

        // Add a fish inside the aquarium
        // const fish = new Fish(0.5);
        // fish.position.set(0, 0, 0);
        // this.app.scene.add(fish);

        // Add a complex fish inside the aquarium
        this.complexFish = new ComplexFish(0.5);
        this.complexFish.position.set(0, 2, 0);
        this.app.scene.add(this.complexFish);


    }


    /**
     * Updates the scene based on aquarium enabled state
     */
    update(elapsedTime) {
        if (this.aquarium) {
            this.aquarium.visible = this.aquariumEnabled;
        }
        // Sync lights with options (allow GUI to update values live)
        if (this.ambientLight) {
            this.ambientLight.intensity = this.lightOptions.ambientIntensity;
            this.ambientLight.color.set(this.lightOptions.ambientColor);
            this.ambientLight.visible = !!this.lightOptions.ambientEnabled;
        }
        if (this.dirLight) {
            this.dirLight.intensity = this.lightOptions.directionalIntensity;
            this.dirLight.color.set(this.lightOptions.directionalColor);
            this.dirLight.visible = !!this.lightOptions.directionalEnabled;
            this.dirLight.position.set(this.lightOptions.directionalX, this.lightOptions.directionalY, this.lightOptions.directionalZ);
        }
        this.complexFish.update(elapsedTime);
    }

}

export { Contents };

import * as THREE from 'three';
import { Aquarium } from '../objects/Aquarium.js';
import { ComplexFish } from '../objects/life/ComplexFish.js';
import { Jellyfish } from '../objects/life/Jellyfish.js';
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

        // Jellyfish animations
        this.jellyTentacleSpinEnabled = true;
        this.jellyTentacleSpinSpeed = 0.12;

        // Plant animations
        this.plantSwayEnabled = true;
        this.plantSwaySpeed = 0.1;

        // Random effect
        this.randomEffectValue = 0;

        // Wireframe mode
        this.wireframeMode = false;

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

        // Bubble machine enabled
        this.bubbleMachineEnabled = false;

        // Complex fish parameters
        this.headLength = 1.0;
        this.headHeight = 1.3;
        this.headWidth = 1.6;
        this.bodyLength = 5.0;
        this.finHeight = 1.0;
        this.finLength = 1.0;
        this.dorsalFinHeight = 0.7;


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
        plane.position.y = -0.01;
        this.app.scene.add(plane);

        // Create aquarium and expose it so other systems can query bounds
        this.aquarium = new Aquarium(50, 30, 50, 0.05);
        this.aquarium.group.position.set(0, 0, -30);
        this.app.scene.add(this.aquarium.object3D);

        // Add a fish inside the aquarium
        // const fish = new Fish(0.5);
        // fish.position.set(0, 0, 0);
        // this.app.scene.add(fish);

        let all_the_fishes = []; // global array to hold all fishes

        // Add a complex fish at 0,0
        // this.complexFish = new ComplexFish(0.5);
        // this.complexFish.position.set(0, 2, 0);
        // this.app.scene.add(this.complexFish);
        // all_the_fishes.push(this.complexFish);


    }

    updateFishGeometry() {
        // if (this.complexFish) {
        //     // Call a new method on the fish itself, passing all the GUI parameters
        //     console.log("Updating fish geometry from Contents");
        //     console.log("Parameters:", this.headLength, this.headHeight, this.headWidth, this.bodyLength, this.finHeight, this.finLength, this.dorsalFinHeight);
        //     this.complexFish.updateGeometry(
        //         this.headLength,
        //         this.headHeight,
        //         this.headWidth,
        //         this.bodyLength,
        //         this.finHeight,
        //         this.finLength,
        //         this.dorsalFinHeight
        //     );
        // }

        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof Jellyfish) {

            }
            if (obj instanceof ComplexFish) {
                obj.updateGeometry(
                    this.headLength,
                    this.headHeight,
                    this.headWidth,
                    this.bodyLength,
                    this.finHeight,
                    this.finLength,
                    this.dorsalFinHeight
                );
            }
        });

    }


    /**
     * Updates the scene based on aquarium enabled state
     */
    update(delta, elapsedTime = 0) {
        delta = 0.5;

        // advance global elapsed time 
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
        // Update bubble machine (only when enabled and present)
        if (this.bubbleMachineEnabled) {
            this.aquarium?.bubbleMachine?.update?.();
        }
        // Only update Jellyfish instances 
        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof Jellyfish) {
                obj.update(delta, { spinEnabled: this.jellyTentacleSpinEnabled, spinSpeed: this.jellyTentacleSpinSpeed });
            }
            if (obj instanceof ComplexFish) {
                obj.update(elapsedTime);
            }
        });


        // Update complex fish animation using accumulated time so its internal
        // if (this.complexFish && typeof this.complexFish.update === 'function') {
        //     this.complexFish.update(elapsedTime);
        // }

        const terrain = this.aquarium?.terrain;
        if (terrain) {
            if (this.plantSwayEnabled && terrain.plantsGroup) {
                terrain.plantsGroup.children.forEach((child) => {
                    if (typeof child['update'] === 'function') {
                        child['update'](delta, this.plantSwaySpeed);
                    }
                });
            }
        }
    }

    /**
     * Sets wireframe mode for all materials in the scene
     * @param {boolean} enabled - Whether to enable wireframe mode
     */
    setWireframeMode(enabled) {
        this.wireframeMode = enabled;
        this.app.scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(mat => {
                        if (mat.isMaterial) {
                            mat.wireframe = enabled;
                        }
                    });
                } else if (object.material && object.material.isMaterial) {
                    object.material.wireframe = enabled;
                }
            }
        });
    }

}

export { Contents };

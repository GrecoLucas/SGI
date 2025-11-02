import * as THREE from 'three';
import { Aquarium } from '../objects/Aquarium.js';
import { ComplexFish } from '../objects/life/ComplexFish.js';
import { Jellyfish } from '../objects/life/Jellyfish.js';
import Shoal from '../objects/life/Shoal.js';
import { App } from './App.js';
import { Lights } from './Lights.js';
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
        this.axisEnabled = false;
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
            directionalZ: 7.5,
        };

        this.lights = null;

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

        // Shoal parameters
        this.shoalSeparationRadius = 2.6;
        this.shoalMaxSpeed = 4.95;
        this.shoalMaxForce = 5.22;
        this.shoalWeightSeparation = 1.8;
        this.shoalWeightAlignment = 0.8;
        this.shoalWeightCohesion = 0.8;
        this.shoalWeightGoal = 0.9;
        this.shoalArrivalRadius = 1.2;


    }

    /**
     * Apply the current Contents shoal parameters to any Shoal instances
     * present in the aquarium.lifeGroup.
     */
    applyShoalSettings() {
        if (!this.aquarium || !this.aquarium.lifeGroup) return;
        this.aquarium.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                if (typeof this.shoalSeparationRadius === 'number') obj['separationRadius'] = this.shoalSeparationRadius;
                if (typeof this.shoalMaxSpeed === 'number') obj['maxSpeed'] = this.shoalMaxSpeed;
                if (typeof this.shoalMaxForce === 'number') obj['maxForce'] = this.shoalMaxForce;
                if (typeof this.shoalWeightSeparation === 'number') obj['weightSeparation'] = this.shoalWeightSeparation;
                if (typeof this.shoalWeightAlignment === 'number') obj['weightAlignment'] = this.shoalWeightAlignment;
                if (typeof this.shoalWeightCohesion === 'number') obj['weightCohesion'] = this.shoalWeightCohesion;
                if (typeof this.shoalWeightGoal === 'number') obj['weightGoal'] = this.shoalWeightGoal;
                if (typeof this.shoalArrivalRadius === 'number') obj['arrivalRadius'] = this.shoalArrivalRadius;
            }

        });
    }

    /**
     * initializes the contents
     */
    init() {
        // Create axis helper
        this.axis = new THREE.AxesHelper(5);
        this.axis.visible = this.axisEnabled;
        this.app.scene.add(this.axis);

        // Initialize lights via Lights manager
        this.lights = new Lights(this.app.scene, this.lightOptions);

        // Create aquarium and expose it so other systems can query bounds
        this.aquarium = new Aquarium(70, 50, 70, 0.05);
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
        this.lights?.update(this.lightOptions);

        // Update bubble machine (only when enabled and present)
        if (this.bubbleMachineEnabled) {
            this.aquarium?.bubbleMachine?.update?.();
        }
        // Only update Jellyfish instances 
        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof Jellyfish) {
                obj.update(delta, { spinEnabled: this.jellyTentacleSpinEnabled, spinSpeed: this.jellyTentacleSpinSpeed });
            }
            if (obj instanceof Shoal) {
                obj.update(delta, elapsedTime);
            }
            if (obj instanceof ComplexFish) {
                // per-fish animation update
                obj.update(elapsedTime);
                if (typeof obj.stepMovement === 'function') obj.stepMovement(delta);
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
                    if (child instanceof THREE.LOD) {
                        // ensure camera is available from the app
                        const cam = this.app && this.app.activeCamera ? this.app.activeCamera : null;
                        if (cam) child.update(cam);

                        // call update on the highest-detail level object if it defines update
                        if (child.levels && child.levels.length > 0) {
                            const highObj = child.levels[0].object;
                            if (highObj && typeof highObj['update'] === 'function') {
                                highObj['update'](delta, this.plantSwaySpeed);
                            }
                        }
                    } else if (typeof child['update'] === 'function') {
                        // non-LOD child (older code paths)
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

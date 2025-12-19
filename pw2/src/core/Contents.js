

import * as THREE from 'three';
import { Aquarium } from '../objects/Aquarium.js';
import { Coral1 } from '../objects/coral/Coral1.js';
import { BlenderFish } from '../objects/life/BlenderFish.js';
import { ComplexFish } from '../objects/life/ComplexFish.js';
import { Jellyfish } from '../objects/life/Jellyfish.js';
import Shoal from '../objects/life/Shoal.js';
import { Submarine } from '../objects/submarine/Submarine.js';
import { BVH } from '../utils/BVH.js';
import { App } from './App.js';
import { Lights } from './Lights.js';
import { SkySphere } from './SkySphere.js';
import { TextureHelper } from './TextureHelper.js';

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

        this.wireframeMode = false;

        // BVH acceleration
        this.useBVH = false;
        this.bvh = new BVH();

        // Light options 
        this.lightOptions = {
            ambientEnabled: true,
            ambientIntensity: 0.6,
            ambientColor: 0xffffff,
            directionalEnabled: true,
            directionalIntensity: 2.0,
            directionalColor: 0xffffff,
            directionalX: 5,
            directionalY: 10,
            directionalZ: 7.5,
        };

        this.lights = null;

        // Warning Light Params (Red, Flashing)
        this.warningLightColor = 0xff0000;
        this.warningLightIntensity = 5.0;
        this.warningFlashFrequency = 2.0;

        // Bubble machine enabled
        this.bubbleMachineEnabled = true;

        // Complex fish parameters
        this.headLength = 1.0;
        this.headHeight = 1.3;
        this.headWidth = 1.6;
        this.bodyLength = 5.0;
        this.finHeight = 1.0;
        this.finLength = 1.0;
        this.dorsalFinHeight = 0.7;
        this.swimSpeed = 2.5;
        this.swimAmplitude = 0.25;

        this.fishHelpersVisible = false;
        this.fishHelperMap = new Map();

        // Shoal parameters
        this.shoalSeparationRadius = 2.6;
        this.shoalMaxSpeed = 4.95;
        this.shoalMaxForce = 5.22;
        this.shoalWeightSeparation = 1.8;
        this.shoalWeightAlignment = 0.8;
        this.shoalWeightCohesion = 0.8;
        this.shoalWeightGoal = 0.9;
        this.shoalArrivalRadius = 1.2;

        // Avoidance parameters
        this.submarineAvoidanceRadius = 2.0;
        this.submarineHelperVisible = false;
        this.jellyfishAvoidanceRadius = 1.5;
        this.jellyfishHelperVisible = false;

        // Submarine
        this.submarineAcceleration = 30;
        this.maxSpeed = 25;
        this.verticalSpeed = 6;
        this.rotationSpeed = 4;
        this.friction = 0.96;

        // Texture helper
        this.textureHelper = new TextureHelper();

        // Configure anisotropy to GPU maximum for best grazing-angle quality
        const caps = this.app?.renderer?.capabilities;
        if (caps && typeof caps.getMaxAnisotropy === 'function') {
            const maxAniso = caps.getMaxAnisotropy();
            if (maxAniso && maxAniso > 1) this.textureHelper.setAnisotropy(maxAniso);
        }

        // Sky sphere
        this.skySphere = null;

        // enable raycasting
        this.raycastingEnabled = false;

        // Visibility toggles for different object types
        this.fishVisible = true;
        this.submarineVisible = true;
        this.waterVisible = true;
        this.jellyfishVisible = true;
        this.plantsVisible = true;
        this.bubblesVisible = true;
        this.groundVisible = true;
        this.rocksVisible = true;
        this.coralVisible = true;
        this.wallsVisible = true;

        // Terrain item counts
        this.rocksCount = 8;
        this.coralsCount = 25;
        this.plantsCount = 20;

        // Terrain texture toggles
        this.coralTexturesEnabled = false; // Default off for performance
        this.rockTexturesEnabled = true;
        this.plantTexturesEnabled = true;

        // Front Light Params (Spotlights)
        this.frontLightIntensity = 1000.0;
        this.frontLightColor = 0xffffaa;
        this.submarineSpotLightEnabled = true;

        // Dark Mode
        this.darkEnabled = false;
        // Store initial values to restore later
        this.originalAmbientIntensity = this.lightOptions.ambientIntensity;
        this.originalDirectionalIntensity = this.lightOptions.directionalIntensity;
    }

    updateTerrainItems() {
        if (this.aquarium && this.aquarium.terrain) {
            this.aquarium.terrain.updateCounts(this.rocksCount, this.coralsCount, this.plantsCount);
        }
    }

    updateTerrainTextures() {
        if (this.aquarium && this.aquarium.terrain) {
            // We need to implement these methods in the Terrain/Group classes or handle it here
            // For now, let's assume we'll add methods to the groups or traverse them

            // Update Corals
            if (this.aquarium.terrain.coralsGroup) {
                this.aquarium.terrain.coralsGroup.traverse(child => {
                    if (typeof child.setTextureEnabled === 'function') {
                        child.setTextureEnabled(this.coralTexturesEnabled);
                    }
                });
            }

            // Update Rocks
            if (this.aquarium.terrain.rocksGroup) {
                this.aquarium.terrain.rocksGroup.traverse(child => {
                    if (typeof child.setTextureEnabled === 'function') {
                        child.setTextureEnabled(this.rockTexturesEnabled);
                    }
                });
            }

            // Update Plants
            if (this.aquarium.terrain.plantsGroup) {
                this.aquarium.terrain.plantsGroup.traverse(child => {
                    if (typeof child.setTextureEnabled === 'function') {
                        child.setTextureEnabled(this.plantTexturesEnabled);
                    }
                });
            }
        }
    }

    // this.opacity = 0.5;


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
        this.aquarium = new Aquarium(70, 50, 70, 0.05, this.textureHelper);
        this.aquarium.group.position.set(0, 0, -30);
        this.app.scene.add(this.aquarium.object3D);

        // Create sky sphere
        this.skySphere = new SkySphere(this.textureHelper, { textureId: 'SkySphere', radius: 1000, segments: 32 });
        this.app.scene.add(this.skySphere.object3D);

        if (typeof this.aquarium.setWallsVisible === 'function') {
            this.aquarium.setWallsVisible(this.wallsVisible);
        }

        // Ensure terrain textures are in correct state
        this.updateTerrainTextures();


        this._registerFishHelpers(this.aquarium?.lifeGroup);

        // Apply shoal settings (including aquarium dimensions) after aquarium and lifeGroup are created
        this.applyShoalSettings();

        // Add a fish inside the aquarium
        // const fish = new Fish(0.5);
        // fish.position.set(0, 0, 0);
        // this.app.scene.add(fish);

        // Add a complex fish at 0,0
        // this.complexFish = new ComplexFish(0.5);
        // this.complexFish.position.set(0, 4, 0);
        // this.app.scene.add(this.complexFish);
        // this._addSkeletonHelper(this.complexFish);

        // Add a submarine at 0 5 0
        this.submarine = new Submarine();
        this.submarine.position.set(-7.5, 22, -28.5);
        this.submarine.rotation.y = Math.PI;
        this.app.scene.add(this.submarine);
        this.app.cameraManager.cameras['Submarine'] = this.submarine.camera;
        this.app.cameraManager.cameras['Periscope'] = this.submarine.periscopeCamera;
        // this.blenderFish = new BlenderFish(5.5);
        // this.blenderFish.position.set(2, 6, 2);
        // this.app.scene.add(this.blenderFish);
        // this._addSkeletonHelper(this.blenderFish);
        // this.aquarium?.lifeGroup?.add(this.blenderFish);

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
                // Get wanderBox from Aquarium (centralized)
                const wanderBox = (this.aquarium && typeof this.aquarium.getWanderBox === 'function')
                    ? this.aquarium.getWanderBox(obj?.wanderMargin) : null;
                if (wanderBox) {
                    obj.wanderBox = wanderBox;
                    if (typeof obj.generateWanderGoalSet === 'function') obj.generateWanderGoalSet();
                }
            }
            // ComplexFish also need wanderBox setup
            if (obj instanceof ComplexFish) {
                const wanderBox = (this.aquarium && typeof this.aquarium.getWanderBox === 'function')
                    ? this.aquarium.getWanderBox(obj?.wanderMargin) : null;
                if (wanderBox) {
                    obj.wanderBox = wanderBox;
                    if (typeof obj.generateNewWanderGoal === 'function') obj.generateNewWanderGoal();
                }
            }
        });
    }

    setFishHelpersVisible(visible) {
        this.fishHelpersVisible = !!visible;
        this.fishHelperMap.forEach((helper) => {
            if (helper) helper.visible = this.fishHelpersVisible;
        });
    }

    _addSkeletonHelper(fish) {
        // if (!(fish instanceof ComplexFish) || !(fish instanceof BlenderFish)) return;
        // if (!fish.uuid || this.fishHelperMap.has(fish.uuid)) return;

        const helper = new THREE.SkeletonHelper(fish);
        if (!Array.isArray(helper.material)) {
            const material = helper.material;
            material.depthTest = false; // X-ray style overlay
            material.depthWrite = false;
        }
        helper.visible = this.fishHelpersVisible;
        this.app.scene.add(helper);
        this.fishHelperMap.set(fish.uuid, helper);
    }

    _registerFishHelpers(root) {
        if (!root) return;
        root.traverse((obj) => {
            if (obj instanceof ComplexFish) this._addSkeletonHelper(obj);
        });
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
        //         this.dorsalFinHeight,
        //         this.swimSpeed,
        //         this.swimAmplitude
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
                    this.dorsalFinHeight,
                    this.swimSpeed,
                    this.swimAmplitude
                );
            }
        });

    }


    /**
     * Updates the scene based on aquarium enabled state
     */
    update(delta, elapsedTime = 0) {
        // Cap delta to prevent physics instability (max ~16.67ms = 60 FPS)
        delta = Math.min(delta, 1 / 60);
        const oldDelta = 0.5;

        this.aquarium.update(delta, elapsedTime);

        // Apply visibility settings
        if (this.submarine) {
            this.submarine.visible = this.submarineVisible;
        }

        // Apply water visibility
        if (this.aquarium && typeof this.aquarium.setWaterVisible === 'function') {
            this.aquarium.setWaterVisible(this.waterVisible);
        }

        // Apply walls visibility
        if (this.aquarium && typeof this.aquarium.setWallsVisible === 'function') {
            this.aquarium.setWallsVisible(this.wallsVisible);
        }

        // Apply terrain components visibility
        if (this.aquarium && this.aquarium.terrain) {
            const terrain = this.aquarium.terrain;

            // Ground (terrain mesh)
            if (terrain.mesh) {
                terrain.mesh.visible = this.groundVisible;
            }

            // Rocks
            if (terrain.rocksGroup) {
                terrain.rocksGroup.visible = this.rocksVisible;
            }

            // Coral
            if (terrain.coralsGroup) {
                terrain.coralsGroup.visible = this.coralVisible;
            }
        }

        // keep skySphere centered on the active camera so camera is always inside it
        const cam = this.app && this.app.cameraManager && this.app.cameraManager.activeCamera ? this.app.cameraManager.activeCamera : null;
        if (this.skySphere && cam) {
            const camPos = new THREE.Vector3();
            cam.getWorldPosition(camPos);
            this.skySphere.setPosition(camPos);
        }

        // 1 - update submarine first
        if (this.submarine && typeof this.submarine.update === 'function') {
            this.submarine.update(delta);
        }

        // --- BVH Build Step ---
        let bvhTree = null;
        if (this.useBVH) {
            const collidables = [];
            if (this.submarine) {
                // Ensure submarine has radius
                if (this.submarine.userData.radius === undefined) this.submarine.userData.radius = 6.0;
                collidables.push(this.submarine);
            }

            // Collect all life forms (Sharks, Boids, Jellyfish)
            // Optimized collection: avoid traverse, iterate known groups
            if (this.aquarium && this.aquarium.lifeGroup) {
                const children = this.aquarium.lifeGroup.children;
                for (let i = 0; i < children.length; i++) {
                    const child = children[i];
                    if (child instanceof Shoal) {
                        // Add all fish in shoal
                        const shoalFish = child.children;
                        for (let j = 0; j < shoalFish.length; j++) {
                            if (shoalFish[j].userData.radius === undefined) shoalFish[j].userData.radius = 1.0;
                            collidables.push(shoalFish[j]);
                        }
                    } else if (child instanceof ComplexFish || child instanceof Jellyfish) {
                        if (child.userData.radius === undefined) child.userData.radius = 4.0;
                        collidables.push(child);
                    }
                }
            }

            // Collect terrain objects (Corals, Plants, Rocks)
            if (this.aquarium && this.aquarium.terrain) {
                const terrain = this.aquarium.terrain;

                // Helper to add objects with a default radius if missing
                const collectWithRadius = (group, radius) => {
                    if (!group) return;
                    const children = group.children;
                    for (let i = 0; i < children.length; i++) {
                        const obj = children[i];
                        if (obj.userData.radius === undefined) obj.userData.radius = radius;
                        collidables.push(obj);
                    }
                };

                collectWithRadius(terrain.coralsGroup, 1.5);
                collectWithRadius(terrain.plantsGroup, 0.5);
                collectWithRadius(terrain.rocksGroup, 2.0);
            }

            // Only rebuild if we have objects
            if (collidables.length > 0) {
                this.bvh.build(collidables);
                bvhTree = this.bvh;
            }
        }

        // 2 - collect all obstacles
        const obstacles = [];

        // Add submarine as obstacle
        if (this.submarine) {
            const worldPos = new THREE.Vector3();
            this.submarine.getWorldPosition(worldPos);
            obstacles.push({
                position: worldPos,
                avoidanceRadius: this.submarine.avoidanceRadius
            });
        }

        // Traverse the lifeGroup ONCE to collect other obstacles (e.g., Jellyfish)
        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof Jellyfish) {
                const worldPos = new THREE.Vector3();
                obj.getWorldPosition(worldPos);
                obstacles.push({
                    position: worldPos,
                    avoidanceRadius: obj.avoidanceRadius
                });
            }
        });

        this.lights?.update(this.lightOptions);

        // Update bubbles via Coral1 instances
        if (this.bubblesVisible) {
            this.aquarium?.object3D?.traverse?.((obj) => {
                if (obj instanceof Coral1 && typeof obj.update === 'function') {
                    try { obj._emitBubbles = true; } catch (e) { }
                    obj.update();
                }
            });
        }

        // this.blenderFish.update(elapsedTime);

        // 4 - update all life forms (ONCE)
        const lifeGroup = this.aquarium?.lifeGroup;
        if (lifeGroup) {
            for (const obj of lifeGroup.children) {
                // Shoal: use update(delta, obstacles, bvhTree)
                if (obj instanceof Shoal) {
                    obj.visible = this.fishVisible;
                    // Pass the global BVH tree instead of just a boolean
                    obj.update(delta, obstacles, bvhTree);
                    for (const fish of obj.children) {
                        fish["update"](elapsedTime, obstacles);
                    }
                    continue;
                }
                // Individual fish (ComplexFish): move/avoid obstacles via stepMovement
                if (obj instanceof ComplexFish) {
                    obj.visible = this.fishVisible;
                    if (typeof obj.stepMovement === 'function') {
                        obj.stepMovement(delta, obstacles);
                    }
                    // also updates internal bone animation
                    if (typeof obj.update === 'function') {
                        obj.update(elapsedTime, obstacles);
                    }
                    continue;
                }
                // Jellyfish: specific update
                if (obj instanceof Jellyfish) {
                    obj.visible = this.jellyfishVisible;
                    obj.update(oldDelta, {
                        spinEnabled: this.jellyTentacleSpinEnabled,
                        spinSpeed: this.jellyTentacleSpinSpeed
                    });
                    continue;
                }
                if (obj instanceof BlenderFish) {
                    obj.visible = this.fishVisible;
                    obj.update(elapsedTime);
                    continue;
                }
                // if (obj instanceof BlenderFish) {
                //     // if (typeof obj.stepMovement === 'function') {
                //     //     obj.stepMovement(delta, obstacles);
                //     // }\n                //     // also updates internal bone animation
                //     if (typeof obj.update === 'function') {
                //         obj.update(elapsedTime);
                //     }
                //     continue;
                // }
            }
        }

        // 5 - update plants and terrain
        if (elapsedTime % 0.05 < delta) {
            const terrain = this.aquarium?.terrain;
            if (terrain) {
                // Apply plants visibility
                if (terrain.plantsGroup) {
                    terrain.plantsGroup.visible = this.plantsVisible;
                }

                if (this.plantSwayEnabled && terrain.plantsGroup) {
                    terrain.plantsGroup.children.forEach((child) => {
                        if (child instanceof THREE.LOD) {
                            const cam = this.app && this.app.cameraManager && this.app.cameraManager.activeCamera ? this.app.cameraManager.activeCamera : null;
                            if (cam) child.update(cam);
                            if (child.levels && child.levels.length > 0) {
                                const highObj = child.levels[0].object;
                                if (highObj && typeof highObj['update'] === 'function') {
                                    highObj['update'](oldDelta, this.plantSwaySpeed);
                                }
                            }
                        } else if (typeof child['update'] === 'function') {
                            child['update'](oldDelta, this.plantSwaySpeed);
                        }
                    });
                }
            }
            // Update bubbles via Coral1 instances
            if (this.bubbleMachineEnabled) {
                this.aquarium?.object3D?.traverse?.((obj) => {
                    if (obj instanceof Coral1 && typeof obj.update === 'function') {
                        try { obj._emitBubbles = true; } catch (e) { }
                        obj.update();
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

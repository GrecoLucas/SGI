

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

        // Shoal fish type toggle
        this.useBlenderFish = false;
        this.blenderFishScale = 3.55;

        this.lodEnabled = false;
        this.lodDistance = 35.0; // Distance threshold for switching
        this._lastLodState = null; // Track last LOD state to avoid unnecessary updates

        // Particles LOD parameters
        this.particlesLodEnabled = false;
        this.particlesLodDistance = 60.0;
        this._lastParticlesLodState = null; // null: unknown, true: reduced, false: full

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

        // Raycasting visualization (from LOD branch)
        this.visualizeRaycasting = false;
        this.raycastLinesGroup = null;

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

        // Initialize raycasting visualization group
        this.raycastLinesGroup = new THREE.Group();
        this.app.scene.add(this.raycastLinesGroup);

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

        // Add a submarine at 0 5 0
        this.submarine = new Submarine();
        this.submarine.position.set(-7.5, 22, -28.5);
        this.submarine.rotation.y = Math.PI;
        this.app.scene.add(this.submarine);
        this.app.cameraManager.cameras['Submarine'] = this.submarine.camera;
        this.app.cameraManager.cameras['Periscope'] = this.submarine.periscopeCamera;

        // TEST: Add a huge BlenderFish in the center to verify it's visible
        // console.log('Creating test BlenderFish...');
        // this.testBlenderFish = new BlenderFish(this.textureHelper, 5.0); // Huge scale
        // this.testBlenderFish.position.set(0, 25, -30); // Center of aquarium
        // this.app.scene.add(this.testBlenderFish);
        // console.log('Test BlenderFish added at position:', this.testBlenderFish.position);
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

    /**
     * Rebuild all shoals with the new fish type (ComplexFish or BlenderFish)
     */
    rebuildShoals() {
        if (!this.aquarium || !this.aquarium.lifeGroup) return;

        const FishClass = this.useBlenderFish ? BlenderFish : ComplexFish;
        const shoalsToRebuild = [];

        // Find all shoals and collect their data including fish positions
        this.aquarium.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                const fishData = [];
                obj.children.forEach(fish => {
                    fishData.push({
                        position: fish.position.clone(),
                        rotation: fish.rotation.clone(),
                        scale: fish.scale.clone(),
                        velocity: fish.userData.velocity ? fish.userData.velocity.clone() : new THREE.Vector3()
                    });
                });

                shoalsToRebuild.push({
                    parent: obj.parent,
                    position: obj.position.clone(),
                    rotation: obj.rotation.clone(),
                    scale: obj.scale.clone(),
                    shoalSize: obj.shoalSize,
                    spread: obj.spread,
                    fishData: fishData,
                    // Store shoal parameters
                    separationRadius: obj.separationRadius,
                    maxSpeed: obj.maxSpeed,
                    maxForce: obj.maxForce,
                    weightSeparation: obj.weightSeparation,
                    weightAlignment: obj.weightAlignment,
                    weightCohesion: obj.weightCohesion,
                    weightGoal: obj.weightGoal,
                    arrivalRadius: obj.arrivalRadius,
                    wanderBox: obj.wanderBox,
                    _currentGoal: obj._currentGoal ? obj._currentGoal.clone() : new THREE.Vector3(),
                    path: obj.path ? obj.path.map(p => p.clone()) : [],
                    pathIndex: obj.pathIndex || 0
                });
            }
        });

        // Remove old shoals and create new ones
        shoalsToRebuild.forEach(data => {
            // Find and remove the old shoal
            const oldShoal = data.parent.children.find(child => child instanceof Shoal);
            if (oldShoal) {
                data.parent.remove(oldShoal);
            }

            // Create new shoal with the selected fish type and same size
            const color = new THREE.Color().setHSL(Math.random(), 0.6, 0.6);
            const fishScale = this.useBlenderFish ? this.blenderFishScale : 0.3;
            const newShoal = new Shoal(color, data.shoalSize, fishScale, this.textureHelper, false, FishClass);

            // Restore shoal position and rotation
            newShoal.position.copy(data.position);
            newShoal.rotation.copy(data.rotation);

            // Restore individual fish positions and properties
            newShoal.children.forEach((fish, i) => {
                if (i < data.fishData.length) {
                    const fishInfo = data.fishData[i];
                    fish.position.copy(fishInfo.position);
                    fish.rotation.copy(fishInfo.rotation);
                    // Use the scale passed to Shoal constructor (already set in newShoal.children)
                    // fish.scale.copy(fishInfo.scale); 
                    fish.userData.velocity = fishInfo.velocity.clone();
                }
            });

            // Restore shoal parameters
            newShoal.separationRadius = data.separationRadius;
            newShoal.maxSpeed = data.maxSpeed;
            newShoal.maxForce = data.maxForce;
            newShoal.weightSeparation = data.weightSeparation;
            newShoal.weightAlignment = data.weightAlignment;
            newShoal.weightCohesion = data.weightCohesion;
            newShoal.weightGoal = data.weightGoal;
            newShoal.arrivalRadius = data.arrivalRadius;
            newShoal.wanderBox = data.wanderBox;
            newShoal._currentGoal.copy(data._currentGoal);
            newShoal.path = data.path;
            newShoal.pathIndex = data.pathIndex;

            data.parent.add(newShoal);
        });

        // Apply shoal settings to the new shoals
        this.applyShoalSettings();
    }

    /**
     * Update LOD based on camera distance
     * @param {THREE.Camera} camera - The active camera
     */
    updateLOD(camera) {
        if (!this.lodEnabled || !camera || !this.aquarium || !this.aquarium.lifeGroup) return;

        const cameraPos = new THREE.Vector3();
        camera.getWorldPosition(cameraPos);

        // Calculate average distance to all shoals and individual fish
        let totalDistance = 0;
        let entityCount = 0;

        this.aquarium.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                const shoalPos = new THREE.Vector3();
                obj.getWorldPosition(shoalPos);
                totalDistance += cameraPos.distanceTo(shoalPos);
                entityCount++;
            } else if (obj instanceof ComplexFish || obj instanceof BlenderFish) {
                // Only count direct children (not fish inside shoals)
                if (obj.parent === this.aquarium.lifeGroup) {
                    const fishPos = new THREE.Vector3();
                    obj.getWorldPosition(fishPos);
                    totalDistance += cameraPos.distanceTo(fishPos);
                    entityCount++;
                }
            }
        });

        if (entityCount === 0) return;

        const avgDistance = totalDistance / entityCount;
        const shouldUseBlenderFish = avgDistance < this.lodDistance;

        // Only rebuild if LOD state changed
        if (this._lastLodState !== shouldUseBlenderFish) {
            this._lastLodState = shouldUseBlenderFish;
            this.useBlenderFish = shouldUseBlenderFish;
            this.rebuildShoals();
            this.rebuildIndividualFish();
            console.log(`LOD switched to ${shouldUseBlenderFish ? 'BlenderFish' : 'ComplexFish'} (distance: ${avgDistance.toFixed(2)})`);
        }
    }

    /**
     * Update Particles LOD based on camera distance
     * @param {THREE.Camera} camera 
     */
    updateParticlesLOD(camera) {
        if (!this.aquarium) return;

        // If disabled, ensure full quality (factor 1.0)
        if (!this.particlesLodEnabled) {
            if (this._lastParticlesLodState !== false) {
                this.aquarium.setLODFactor(1.0);
                this._lastParticlesLodState = false;
            }
            return;
        }

        const cameraPos = new THREE.Vector3();
        camera.getWorldPosition(cameraPos);

        // Calculate distance to aquarium center
        const aquariumPos = new THREE.Vector3();
        this.aquarium.object3D.getWorldPosition(aquariumPos);
        // Adjust for center of aquarium (approximate)
        aquariumPos.y += this.aquarium.height / 2;

        const distance = cameraPos.distanceTo(aquariumPos);
        const shouldReduce = distance > this.particlesLodDistance;

        if (this._lastParticlesLodState !== shouldReduce) {
            this._lastParticlesLodState = shouldReduce;
            const factor = shouldReduce ? 0.1 : 1.0;
            this.aquarium.setLODFactor(factor);
            console.log(`Particles LOD switched to ${shouldReduce ? 'Reduced (50%)' : 'Full'} (distance: ${distance.toFixed(2)})`);
        }
    }

    /**
     * Rebuild individual fish (not in shoals) with the new fish type
     */
    rebuildIndividualFish() {
        if (!this.aquarium || !this.aquarium.lifeGroup) return;

        const FishClass = this.useBlenderFish ? BlenderFish : ComplexFish;
        const fishToRebuild = [];

        // Find all individual fish (direct children of lifeGroup)
        this.aquarium.lifeGroup.children.forEach(obj => {
            if (obj instanceof ComplexFish || obj instanceof BlenderFish) {
                fishToRebuild.push({
                    position: obj.position.clone(),
                    rotation: obj.rotation.clone(),
                    scale: obj.scale.clone(),
                    originalScale: obj.userData.originalScale,
                    velocity: obj.userData.velocity ? obj.userData.velocity.clone() : new THREE.Vector3(),
                    targets: obj.userData.targets || [],
                    targetIndex: obj.userData._targetIndex || 0
                });
            }
        });

        // Remove old fish and create new ones
        fishToRebuild.forEach(data => {
            // Remove old fish
            for (let i = this.aquarium.lifeGroup.children.length - 1; i >= 0; i--) {
                const child = this.aquarium.lifeGroup.children[i];
                if (child instanceof ComplexFish || child instanceof BlenderFish) {
                    this.aquarium.lifeGroup.remove(child);
                    break; // Remove one at a time to match the rebuild order
                }
            }

            // Create new fish with same type as shoals
            const newFish = new FishClass(this.textureHelper);
            newFish.position.copy(data.position);
            newFish.rotation.copy(data.rotation);

            // Fix: Use originalScale when switching back to ComplexFish
            const s = this.useBlenderFish ? this.blenderFishScale : (data.originalScale || 0.3);
            newFish.scale.set(s, s, s);
            newFish.userData.originalScale = data.originalScale || s;

            newFish.userData.velocity = data.velocity.clone();
            newFish.userData.targets = data.targets;
            newFish.userData._targetIndex = data.targetIndex;

            // Restore target if ComplexFish
            if (newFish instanceof ComplexFish && data.targets.length > 0) {
                const currentTarget = data.targets[data.targetIndex];
                if (currentTarget && typeof newFish.setTarget === 'function') {
                    newFish.setTarget(currentTarget.clone());
                }
            }

            this.aquarium.lifeGroup.add(newFish);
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

    updateBlenderFishScale() {
        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof BlenderFish) {
                obj.scale.set(this.blenderFishScale, this.blenderFishScale, this.blenderFishScale);
            }
        });
        // Also update test fish if it exists
        if (this.testBlenderFish) {
            this.testBlenderFish.scale.set(this.blenderFishScale, this.blenderFishScale, this.blenderFishScale);
        }
    }


    /**
     * Updates the scene based on aquarium enabled state
     */
    update(delta, elapsedTime = 0) {
        // Cap delta to prevent physics instability (max ~16.67ms = 60 FPS)
        delta = Math.min(delta, 1 / 60);
        const oldDelta = 0.5;

        // Update LOD based on camera distance (before updating entities)
        if (this.app && this.app.cameraManager && this.app.cameraManager.activeCamera) {
            this.updateLOD(this.app.cameraManager.activeCamera);
            this.updateParticlesLOD(this.app.cameraManager.activeCamera);
        }

        if (this.visualizeRaycasting) {
            this.updateRaycasting();
        }

        // Update test BlenderFish
        if (this.testBlenderFish && typeof this.testBlenderFish.update === 'function') {
            this.testBlenderFish.update(elapsedTime);
        }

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
                    // Update individual fish within the shoal
                    for (const fish of obj.children) {
                        if (fish instanceof BlenderFish && typeof fish.update === 'function') {
                            fish.update(elapsedTime);
                        } else if (fish instanceof ComplexFish && typeof fish.update === 'function') {
                            fish.update(elapsedTime, obstacles);
                        }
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
     * Updates the raycasting visualization
     */
    updateRaycasting() {
        this.raycastLinesGroup.clear();

        if (!this.visualizeRaycasting || !this.app.cameraManager || !this.app.cameraManager.activeCamera) {
            return;
        }

        const cameraPosition = new THREE.Vector3();
        this.app.cameraManager.activeCamera.getWorldPosition(cameraPosition);

        const fishMeshes = [];
        this.app.scene.traverse((object) => {
            if (object instanceof ComplexFish || object instanceof BlenderFish) {
                // Traverse the fish object to find the mesh
                object.traverse((child) => {
                    if (child instanceof THREE.Mesh || child instanceof THREE.SkinnedMesh) {
                        fishMeshes.push(child);
                    }
                });
            }
        });

        const raycaster = new THREE.Raycaster();
        const uniqueFishMeshes = [...new Set(fishMeshes)];

        for (const fishMesh of uniqueFishMeshes) {
            const fishPosition = new THREE.Vector3();
            fishMesh.getWorldPosition(fishPosition);

            const direction = fishPosition.clone().sub(cameraPosition).normalize();
            raycaster.set(cameraPosition, direction);

            const intersects = raycaster.intersectObject(fishMesh, false);

            if (intersects.length > 0) {
                const distance = intersects[0].distance;
                const points = [cameraPosition, fishPosition];
                const geometry = new THREE.BufferGeometry().setFromPoints(points);
                const material = new THREE.LineBasicMaterial({ color: 0xff0000 });
                const line = new THREE.Line(geometry, material);
                this.raycastLinesGroup.add(line);

                // You can log the distance or display it somehow
                console.log(`Distance to fish: ${distance.toFixed(2)}`);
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

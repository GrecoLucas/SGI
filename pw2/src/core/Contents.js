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
        this.aquarium = null;
        this.axis = null;
        this.lights = null;
        this.skySphere = null;
        this.submarine = null;
        this.bvh = new BVH();
        this.fishHelperMap = new Map();
        this.raycastLinesGroup = null;
        this.testBlenderFish = null;

        this.textureHelper = new TextureHelper();
        // Configure anisotropy to GPU maximum for best grazing-angle quality
        const caps = this.app?.renderer?.capabilities;
        if (caps && typeof caps.getMaxAnisotropy === 'function') {
            const maxAniso = caps.getMaxAnisotropy();
            if (maxAniso && maxAniso > 1) this.textureHelper.setAnisotropy(maxAniso);
        }

        // Configuration
        this.config = {
            aquarium: {
                enabled: true,
                scale: 1.0,
                visible: true,
                waterVisible: true,
                wallsVisible: true,
            },
            axis: {
                enabled: false,
            },
            jellyfish: {
                spinEnabled: true,
                spinSpeed: 0.12,
                avoidanceRadius: 1.5,
                helperVisible: false,
                visible: true,
            },
            plants: {
                swayEnabled: true,
                swaySpeed: 0.1,
                visible: true,
                texturesEnabled: true,
                count: 20,
            },
            lights: {
                ambient: {
                    enabled: true,
                    intensity: 0.6,
                    color: 0xffffff,
                },
                directional: {
                    enabled: true,
                    intensity: 2.0,
                    color: 0xffffff,
                    position: { x: 5, y: 10, z: 7.5 }
                },
                warning: {
                    color: 0xff0000,
                    intensity: 5.0,
                    flashFrequency: 2.0,
                },
                front: {
                    intensity: 1000.0,
                    color: 0xffffaa,
                },
                darkEnabled: false,
            },
            bvh: {
                enabled: false,
            },
            bubbles: {
                enabled: true,
                visible: true,
            },
            fish: {
                headLength: 1.0,
                headHeight: 1.3,
                headWidth: 1.6,
                bodyLength: 5.0,
                finHeight: 1.0,
                finLength: 1.0,
                dorsalFinHeight: 0.7,
                swimSpeed: 2.5,
                swimAmplitude: 0.25,
                helpersVisible: false,
                visible: true,
            },
            shoal: {
                separationRadius: 2.6,
                maxSpeed: 4.95,
                maxForce: 5.22,
                weightSeparation: 1.8,
                weightAlignment: 0.8,
                weightCohesion: 0.8,
                weightGoal: 0.9,
                arrivalRadius: 1.2,
                useBlenderFish: false,
                blenderFishScale: 3.55,
            },
            lod: {
                enabled: false,
                distance: 35.0,
                particlesEnabled: false,
                particlesDistance: 60.0,
            },
            submarine: {
                avoidanceRadius: 2.0,
                helperVisible: false,
                acceleration: 30,
                maxSpeed: 25,
                verticalSpeed: 6,
                rotationSpeed: 4,
                friction: 0.96,
                visible: true,
                spotLightEnabled: true,
                shieldVisible: false,
            },
            raycasting: {
                enabled: false,
                visualize: false,
            },
            terrain: {
                groundVisible: true,
                rocksVisible: true,
                coralVisible: true,
                rocksCount: 8,
                coralsCount: 25,
                plantsCount: 25,
                coralTexturesEnabled: false,
                rockTexturesEnabled: true,
            },
            rendering: {
                wireframeMode: false,
            },
            randomEffectValue: 0,
        };

        // Internal state
        this._lastLodState = null;
        this._lastParticlesLodState = null;

        // Store initial values for dark mode
        this.originalAmbientIntensity = this.config.lights.ambient.intensity;
        this.originalDirectionalIntensity = this.config.lights.directional.intensity;
    }

    /**
     * initializes the contents
     */
    init() {
        // Create axis helper
        this.axis = new THREE.AxesHelper(5);
        this.axis.visible = this.config.axis.enabled;
        this.app.scene.add(this.axis);

        // Initialize raycasting visualization group
        this.raycastLinesGroup = new THREE.Group();
        this.app.scene.add(this.raycastLinesGroup);

        // Initialize lights via Lights manager
        const lightOpts = {
            ambientEnabled: this.config.lights.ambient.enabled,
            ambientIntensity: this.config.lights.ambient.intensity,
            ambientColor: this.config.lights.ambient.color,
            directionalEnabled: this.config.lights.directional.enabled,
            directionalIntensity: this.config.lights.directional.intensity,
            directionalColor: this.config.lights.directional.color,
            directionalX: this.config.lights.directional.position.x,
            directionalY: this.config.lights.directional.position.y,
            directionalZ: this.config.lights.directional.position.z,
        };
        this.lights = new Lights(this.app.scene, lightOpts);

        // Create aquarium and expose it so other systems can query bounds
        this.aquarium = new Aquarium(70, 50, 70, 0.05, this.textureHelper);
        this.aquarium.group.position.set(0, 0, -30);
        this.app.scene.add(this.aquarium.object3D);

        // Create sky sphere
        this.skySphere = new SkySphere(this.textureHelper, { textureId: 'SkySphere', radius: 1000, segments: 32 });
        this.app.scene.add(this.skySphere.object3D);

        if (typeof this.aquarium.setWallsVisible === 'function') {
            this.aquarium.setWallsVisible(this.config.aquarium.wallsVisible);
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
    }

    updateTerrainItems() {
        if (this.aquarium && this.aquarium.terrain) {
            this.aquarium.terrain.updateCounts(
                this.config.terrain.rocksCount,
                this.config.terrain.coralsCount,
                this.config.terrain.plantsCount
            );
        }
    }

    updateTerrainTextures() {
        if (this.aquarium && this.aquarium.terrain) {
            // Update Corals
            if (this.aquarium.terrain.coralsGroup) {
                this.aquarium.terrain.coralsGroup.traverse(child => {
                    if (typeof child.setTextureEnabled === 'function') {
                        child.setTextureEnabled(this.config.terrain.coralTexturesEnabled);
                    }
                });
            }

            // Update Rocks
            if (this.aquarium.terrain.rocksGroup) {
                this.aquarium.terrain.rocksGroup.traverse(child => {
                    if (typeof child.setTextureEnabled === 'function') {
                        child.setTextureEnabled(this.config.terrain.rockTexturesEnabled);
                    }
                });
            }

            // Update Plants
            if (this.aquarium.terrain.plantsGroup) {
                this.aquarium.terrain.plantsGroup.traverse(child => {
                    if (typeof child.setTextureEnabled === 'function') {
                        child.setTextureEnabled(this.config.terrain.texturesEnabled);
                    }
                });
            }
        }
    }

    /**
     * Apply the current Contents shoal parameters to any Shoal instances
     * present in the aquarium.lifeGroup.
     */
    applyShoalSettings() {
        if (!this.aquarium || !this.aquarium.lifeGroup) return;
        const s = this.config.shoal;
        this.aquarium.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                obj['separationRadius'] = s.separationRadius;
                obj['maxSpeed'] = s.maxSpeed;
                obj['maxForce'] = s.maxForce;
                obj['weightSeparation'] = s.weightSeparation;
                obj['weightAlignment'] = s.weightAlignment;
                obj['weightCohesion'] = s.weightCohesion;
                obj['weightGoal'] = s.weightGoal;
                obj['arrivalRadius'] = s.arrivalRadius;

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

        const FishClass = this.config.shoal.useBlenderFish ? BlenderFish : ComplexFish;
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
            const fishScale = this.config.shoal.useBlenderFish ? this.config.shoal.blenderFishScale : 0.3;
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
        if (!this.config.lod.enabled || !camera || !this.aquarium || !this.aquarium.lifeGroup) return;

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
        const shouldUseBlenderFish = avgDistance < this.config.lod.distance;

        // Only rebuild if LOD state changed
        if (this._lastLodState !== shouldUseBlenderFish) {
            this._lastLodState = shouldUseBlenderFish;
            this.config.shoal.useBlenderFish = shouldUseBlenderFish;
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
        if (!this.config.lod.particlesEnabled) {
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
        const shouldReduce = distance > this.config.lod.particlesDistance;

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

        const FishClass = this.config.shoal.useBlenderFish ? BlenderFish : ComplexFish;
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
            const s = this.config.shoal.useBlenderFish ? this.config.shoal.blenderFishScale : (data.originalScale || 0.3);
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
        this.config.fish.helpersVisible = !!visible;
        this.fishHelperMap.forEach((helper) => {
            if (helper) helper.visible = this.config.fish.helpersVisible;
        });
    }

    _addSkeletonHelper(fish) {
        const helper = new THREE.SkeletonHelper(fish);
        if (!Array.isArray(helper.material)) {
            const material = helper.material;
            material.depthTest = false; // X-ray style overlay
            material.depthWrite = false;
        }
        helper.visible = this.config.fish.helpersVisible;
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
        const f = this.config.fish;
        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof ComplexFish) {
                obj.updateGeometry(
                    f.headLength,
                    f.headHeight,
                    f.headWidth,
                    f.bodyLength,
                    f.finHeight,
                    f.finLength,
                    f.dorsalFinHeight,
                    f.swimSpeed,
                    f.swimAmplitude
                );
            }
        });
    }

    updateBlenderFishScale() {
        this.aquarium?.lifeGroup?.traverse((obj) => {
            if (obj instanceof BlenderFish) {
                obj.scale.set(this.config.shoal.blenderFishScale, this.config.shoal.blenderFishScale, this.config.shoal.blenderFishScale);
            }
        });
        // Also update test fish if it exists
        if (this.testBlenderFish) {
            this.testBlenderFish.scale.set(this.config.shoal.blenderFishScale, this.config.shoal.blenderFishScale, this.config.shoal.blenderFishScale);
        }
    }

    /**
     * Updates the scene based on aquarium enabled state
     */
    update(delta, elapsedTime = 0) {
        // Cap delta to prevent physics instability (max ~16.67ms = 60 FPS)
        delta = Math.min(delta, 1 / 60);

        // Update LODs
        if (this.app && this.app.cameraManager && this.app.cameraManager.activeCamera) {
            this.updateLOD(this.app.cameraManager.activeCamera);
            this.updateParticlesLOD(this.app.cameraManager.activeCamera);
        }

        if (this.config.raycasting.visualize) {
            this.updateRaycasting();
        }

        // Update test BlenderFish
        if (this.testBlenderFish && typeof this.testBlenderFish.update === 'function') {
            this.testBlenderFish.update(elapsedTime);
        }

        this.aquarium.update(delta, elapsedTime);

        // Apply visibility settings
        this._updateVisibility();

        // Keep skySphere centered
        const cam = this.app && this.app.cameraManager && this.app.cameraManager.activeCamera ? this.app.cameraManager.activeCamera : null;
        if (this.skySphere && cam) {
            const camPos = new THREE.Vector3();
            cam.getWorldPosition(camPos);
            this.skySphere.setPosition(camPos);
        }

        // Update submarine
        if (this.submarine && typeof this.submarine.update === 'function') {
            this.submarine.update(delta);
        }

        // Build BVH
        const bvhTree = this._buildBVH();

        // Collect Obstacles
        const obstacles = this._collectObstacles();

        // Update Lights
        const lightOpts = {
            ambientEnabled: this.config.lights.ambient.enabled,
            ambientIntensity: this.config.lights.ambient.intensity,
            ambientColor: this.config.lights.ambient.color,
            directionalEnabled: this.config.lights.directional.enabled,
            directionalIntensity: this.config.lights.directional.intensity,
            directionalColor: this.config.lights.directional.color,
            directionalX: this.config.lights.directional.position.x,
            directionalY: this.config.lights.directional.position.y,
            directionalZ: this.config.lights.directional.position.z,
        };
        this.lights?.update(lightOpts);

        // Update Entities (Fish, Jellyfish, etc.)
        this._updateEntities(delta, elapsedTime, obstacles, bvhTree);

        // Update Terrain (Plants, Bubbles)
        this._updateTerrain(delta, elapsedTime);
    }

    _updateVisibility() {
        if (this.submarine) {
            this.submarine.visible = this.config.submarine.visible;
        }
        if (this.aquarium) {
            if (typeof this.aquarium.setWaterVisible === 'function') {
                this.aquarium.setWaterVisible(this.config.aquarium.waterVisible);
            }
            if (typeof this.aquarium.setWallsVisible === 'function') {
                this.aquarium.setWallsVisible(this.config.aquarium.wallsVisible);
            }
            if (this.aquarium.terrain) {
                const terrain = this.aquarium.terrain;
                if (terrain.mesh) terrain.mesh.visible = this.config.terrain.groundVisible;
                if (terrain.rocksGroup) terrain.rocksGroup.visible = this.config.terrain.rocksVisible;
                if (terrain.coralsGroup) terrain.coralsGroup.visible = this.config.terrain.coralVisible;
            }
        }
    }

    _buildBVH() {
        if (!this.config.bvh.enabled) return null;

        const collidables = [];
        if (this.submarine) {
            if (this.submarine.userData.radius === undefined) this.submarine.userData.radius = 6.0;
            collidables.push(this.submarine);
        }

        if (this.aquarium && this.aquarium.lifeGroup) {
            const children = this.aquarium.lifeGroup.children;
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child instanceof Shoal) {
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

        if (this.aquarium && this.aquarium.terrain) {
            const terrain = this.aquarium.terrain;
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

        if (collidables.length > 0) {
            this.bvh.build(collidables);
            return this.bvh;
        }
        return null;
    }

    _collectObstacles() {
        const obstacles = [];

        if (this.submarine) {
            const worldPos = new THREE.Vector3();
            this.submarine.getWorldPosition(worldPos);
            obstacles.push({
                position: worldPos,
                avoidanceRadius: this.config.submarine.avoidanceRadius
            });
        }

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

        return obstacles;
    }

    _updateEntities(delta, elapsedTime, obstacles, bvhTree) {
        const lifeGroup = this.aquarium?.lifeGroup;
        if (!lifeGroup) return;

        const oldDelta = 0.5; // Kept from original logic

        for (const obj of lifeGroup.children) {
            // Shoal
            if (obj instanceof Shoal) {
                obj.visible = this.config.fish.visible;
                obj.update(delta, obstacles, bvhTree);
                for (const fish of obj.children) {
                    if (fish instanceof BlenderFish && typeof fish.update === 'function') {
                        fish.update(elapsedTime);
                    } else if (fish instanceof ComplexFish && typeof fish.update === 'function') {
                        fish.update(elapsedTime, obstacles);
                    }
                }
                continue;
            }
            // ComplexFish
            if (obj instanceof ComplexFish) {
                obj.visible = this.config.fish.visible;
                if (typeof obj.stepMovement === 'function') {
                    obj.stepMovement(delta, obstacles);
                }
                if (typeof obj.update === 'function') {
                    obj.update(elapsedTime, obstacles);
                }
                continue;
            }
            // Jellyfish
            if (obj instanceof Jellyfish) {
                obj.visible = this.config.jellyfish.visible;
                obj.update(oldDelta, {
                    spinEnabled: this.config.jellyfish.spinEnabled,
                    spinSpeed: this.config.jellyfish.spinSpeed
                });
                continue;
            }
            // BlenderFish
            if (obj instanceof BlenderFish) {
                obj.visible = this.config.fish.visible;
                obj.update(elapsedTime);
                continue;
            }
        }
    }

    _updateTerrain(delta, elapsedTime) {
        if (elapsedTime % 0.05 < delta) {
            const terrain = this.aquarium?.terrain;
            if (terrain) {
                if (terrain.plantsGroup) {
                    terrain.plantsGroup.visible = this.config.plants.visible;
                }

                if (this.config.plants.swayEnabled && terrain.plantsGroup) {
                    const oldDelta = 0.5;
                    terrain.plantsGroup.children.forEach((child) => {
                        if (child instanceof THREE.LOD) {
                            const cam = this.app && this.app.cameraManager && this.app.cameraManager.activeCamera ? this.app.cameraManager.activeCamera : null;
                            if (cam) child.update(cam);
                            if (child.levels && child.levels.length > 0) {
                                const highObj = child.levels[0].object;
                                if (highObj && typeof highObj['update'] === 'function') {
                                    highObj['update'](oldDelta, this.config.plants.swaySpeed);
                                }
                            }
                        } else if (typeof child['update'] === 'function') {
                            child['update'](oldDelta, this.config.plants.swaySpeed);
                        }
                    });
                }
            }

            if (this.config.bubbles.enabled) {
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

        if (!this.config.raycasting.visualize || !this.app.cameraManager || !this.app.cameraManager.activeCamera) {
            return;
        }

        const cameraPosition = new THREE.Vector3();
        this.app.cameraManager.activeCamera.getWorldPosition(cameraPosition);

        const fishMeshes = [];
        this.app.scene.traverse((object) => {
            if (object instanceof ComplexFish || object instanceof BlenderFish) {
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
                console.log(`Distance to fish: ${distance.toFixed(2)}`);
            }
        }
    }

    /**
     * Sets wireframe mode for all materials in the scene
     * @param {boolean} enabled - Whether to enable wireframe mode
     */
    setWireframeMode(enabled) {
        this.config.rendering.wireframeMode = enabled;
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

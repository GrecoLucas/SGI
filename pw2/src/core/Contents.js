import * as THREE from 'three';
import { Aquarium } from '../objects/Aquarium.js';
import { Submarine } from '../objects/submarine/Submarine.js';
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

        // this.bvh is now managed by Aquarium, but we expose a getter for compatibility
        this.fishHelperMap = new Map();
        this.raycastLinesGroup = null;
        this.testBlenderFish = null;

        this.textureHelper = new TextureHelper();
        // Configure anisotropy to GPU maximum for best grazing-angle quality
        const caps = this.app?.renderer?.capabilities;
        if (caps) {
            const maxAniso = caps.getMaxAnisotropy();
            if (maxAniso > 1) this.textureHelper.setAnisotropy(maxAniso);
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
                    position: { x: -79.5, y: 66.1, z: -200 },
                    helperVisible: false
                },
                directional2: {
                    enabled: true,
                    intensity: 1.0,
                    color: 0xffffff,
                    position: { x: 0, y: 50, z: 0 },
                    helperVisible: false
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
                visualize: false,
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



                distance: 65.0,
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
            collisions: {
                enabled: true,
                submarineHelper: false,
                fishHelper: false,
                wallsHelper: false,
                groundHelper: false,
                waterHelper: false,
                sharkHelper: false,
            },
            randomEffectValue: 0,
        };

        // Internal state
        this._lastLodState = null;
        this._lastParticlesLodState = null;

        // Store initial values for dark mode
        this.originalAmbientIntensity = this.config.lights.ambient.intensity;
        this.originalDirectionalIntensity = this.config.lights.directional.intensity;
        this.originalDirectional2Intensity = this.config.lights.directional2.intensity;
    }

    get bvh() {
        return this.aquarium ? this.aquarium.bvh : null;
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
            directional2Enabled: this.config.lights.directional2.enabled,
            directional2Intensity: this.config.lights.directional2.intensity,
            directional2Color: this.config.lights.directional2.color,
            directional2X: this.config.lights.directional2.position.x,
            directional2Y: this.config.lights.directional2.position.y,
            directional2Z: this.config.lights.directional2.position.z,
        };
        this.lights = new Lights(this.app.scene, lightOpts);

        // Create aquarium and expose it so other systems can query bounds
        this.aquarium = new Aquarium(70, 50, 70, 0.05, this.textureHelper);
        this.aquarium.group.position.set(0, 0, -30);
        this.app.scene.add(this.aquarium.object3D);

        // Create sky sphere
        this.skySphere = new SkySphere(this.textureHelper, { textureId: 'SkySphere', radius: 1000, segments: 32 });
        this.app.scene.add(this.skySphere.object3D);


        this.aquarium.setWallsVisible(this.config.aquarium.wallsVisible);


        // Ensure terrain textures are in correct state
        this.updateTerrainTextures();

        // Apply shoal settings (including aquarium dimensions) after aquarium and lifeGroup are created
        if (this.aquarium) {
            this.aquarium.applyShoalSettings(this.config.shoal);
        }

        // Add a submarine at 0 5 0
        this.submarine = new Submarine();
        this.submarine.position.set(-7.5, 22, -28.5);
        this.submarine.rotation.y = Math.PI;
        this.app.scene.add(this.submarine);
        this.app.cameraManager.cameras['Submarine'] = this.submarine.camera;
        this.app.cameraManager.cameras['Periscope'] = this.submarine.periscopeCamera;
    }

    // --- Delegation Methods ---

    updateTerrainItems() {
        if (this.aquarium) {
            this.aquarium.updateTerrainCounts(this.config.terrain);
        }
    }

    updateTerrainTextures() {
        if (this.aquarium) {
            this.aquarium.updateTerrainTextures(this.config.terrain, this.config.plants);
        }
    }

    updateJellyfishSettings() {
        if (this.aquarium) {
            this.aquarium.updateJellyfishSettings(this.config.jellyfish);
        }
    }

    updateFishSettings() {
        if (this.aquarium) {
            this.aquarium.updateFishGeometry(this.config.fish);
        }
    }

    updateBlenderFishScale() {
        if (this.aquarium) {
            this.aquarium.updateBlenderFishScale(this.config.shoal);
        }
    }

    setFishHelpersVisible(visible) {
        if (this.aquarium) {
            this.aquarium.setFishHelpersVisible(visible);
        }
    }

    applyShoalSettings() {
        if (this.aquarium) {
            this.aquarium.applyShoalSettings(this.config.shoal);
        }
    }

    rebuildShoals() {
        if (this.aquarium) {
            this.aquarium.rebuildShoals(this.config.shoal);
        }
    }

    rebuildIndividualFish() {
        if (this.aquarium) {
            this.aquarium.rebuildIndividualFish(this.config.shoal);
        }
    }

    setCollisionsEnabled(enabled) {
        this.config.collisions.enabled = enabled;
        if (this.aquarium) {
            this.aquarium.collisionsEnabled = enabled;
        }
    }

    setSubmarineCollisionHelperVisible(visible) {
        this.config.collisions.submarineHelper = visible;
        if (this.submarine && this.submarine.avoidanceHelper) {
            this.submarine.avoidanceHelper.visible = visible;
        }
    }

    setWallsCollisionHelperVisible(visible) {
        this.config.collisions.wallsHelper = visible;
        if (this.aquarium) {
            this.aquarium.setWallsCollisionHelperVisible(visible);
        }
    }

    setGroundCollisionHelperVisible(visible) {
        this.config.collisions.groundHelper = visible;
        if (this.aquarium) {
            this.aquarium.setGroundCollisionHelperVisible(visible);
        }
    }

    setWaterCollisionHelperVisible(visible) {
        this.config.collisions.waterHelper = visible;
        if (this.aquarium) {
            this.aquarium.setWaterCollisionHelperVisible(visible);
        }
    }

    setSharkCollisionHelperVisible(visible) {
        this.config.collisions.sharkHelper = visible;
        if (this.aquarium) {
            this.aquarium.setSharkCollisionHelperVisible(visible);
        }
    }

    /**
     * Updates the scene based on aquarium enabled state
     */
    update(delta, elapsedTime = 0) {
        // Cap delta to prevent physics instability (max ~16.67ms = 60 FPS)
        delta = Math.min(delta, 1 / 60);

        // 1. Update Managers
        if (this.app && this.app.cameraManager) {
            this.app.cameraManager.update();
        }

        if (this.config.raycasting.visualize) {
            this.updateRaycasting();
        }

        // 2. Delegate World Update to Aquarium
        if (this.aquarium) {
            this.aquarium.update(delta, elapsedTime, {
                fish: this.config.fish,
                shoal: this.config.shoal,
                bvh: this.config.bvh,
                jellyfish: this.config.jellyfish,
                plants: this.config.plants,
                bubbles: this.config.bubbles,
                terrain: this.config.terrain,
                submarine: this.submarine,
                submarineConfig: this.config.submarine,
                camera: this.app && this.app.cameraManager ? this.app.cameraManager.activeCamera : null,
                lod: this.config.lod,
                debug: this.config.rendering
            });
        }

        // Apply visibility settings
        this._updateVisibility();

        // Keep skySphere centered
        const cam = this.app && this.app.cameraManager && this.app.cameraManager.activeCamera ? this.app.cameraManager.activeCamera : null;
        if (this.skySphere && cam) {
            const camPos = new THREE.Vector3();
            cam.getWorldPosition(camPos);
            this.skySphere.setPosition(camPos);
        }

        // Update submarine with collision info
        if (this.submarine) {
            // Prepare collision info for submarine
            let collisionInfo = null;
            if (this.aquarium && this.config.collisions.enabled) {
                collisionInfo = {
                    terrain: this.aquarium.terrain,
                    bounds: this.aquarium.getWanderBox(0), // Use 0 margin for actual wall collision
                    aquariumPosition: this.aquarium.group.position,
                    shark: this.aquarium.getShark()
                };
            }

            this.submarine.update(delta, collisionInfo);
        }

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
            directional2Enabled: this.config.lights.directional2.enabled,
            directional2Intensity: this.config.lights.directional2.intensity,
            directional2Color: this.config.lights.directional2.color,
            directional2X: this.config.lights.directional2.position.x,
            directional2Y: this.config.lights.directional2.position.y,
            directional2Z: this.config.lights.directional2.position.z,
        };
        this.lights?.update(lightOpts);
    }

    setDirectionalLightHelperVisible(visible) {
        this.config.lights.directional.helperVisible = visible;
        if (this.lights) {
            this.lights.setDirectionalLightHelperVisible(visible);
        }
    }

    setDirectionalLight2HelperVisible(visible) {
        this.config.lights.directional2.helperVisible = visible;
        if (this.lights) {
            this.lights.setDirectionalLight2HelperVisible(visible);
        }
    }

    _updateVisibility() {
        if (this.submarine) {
            this.submarine.visible = this.config.submarine.visible;
        }
        if (this.aquarium) {

            this.aquarium.setWaterVisible(this.config.aquarium.waterVisible);
            this.aquarium.setWallsVisible(this.config.aquarium.wallsVisible);

            if (this.aquarium.terrain) {
                const terrain = this.aquarium.terrain;
                if (terrain.mesh) terrain.mesh.visible = this.config.terrain.groundVisible;
                if (terrain.rocksGroup) terrain.rocksGroup.visible = this.config.terrain.rocksVisible;
                if (terrain.coralsGroup) terrain.coralsGroup.visible = this.config.terrain.coralVisible;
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
            if (object.constructor.name === 'ComplexFish' || object.constructor.name === 'BlenderFish') {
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
                // Green for visible fish, thicker line
                const material = new THREE.LineBasicMaterial({
                    color: 0x00ff00,
                    linewidth: 2,
                    transparent: true,
                    opacity: 0.6
                });
                const line = new THREE.Line(geometry, material);
                this.raycastLinesGroup.add(line);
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

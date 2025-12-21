import { GUI } from '../../../lib/jsm/libs/lil-gui.module.min.js';
import { App } from "./App.js";

/**
    This class customizes the gui interface for the app
*/
class GuiInterface {

    /**
     * 
     * @param {App} app The application object 
     */
    constructor(app) {
        this.app = app
        this.datgui = new GUI();
        this.contents = null
    }

    setContents(contents) {
        this.contents = contents
    }

    axisFolder() {
        const axisFolder = this.datgui.addFolder('Axis');
        axisFolder.add(this.contents, 'axisEnabled', true).name("enabled").onChange((value) => {
            if (this.contents.axis) this.contents.axis.visible = value
        });
        axisFolder.close()
    }

    lightFolder() {
        const lightFolder = this.datgui.addFolder('Light');

        // Ambient controls
        const AmbientLight = lightFolder.addFolder('Ambient Light');
        AmbientLight.add(this.contents.lightOptions, 'ambientEnabled').name('enabled').onChange((v) => {
            if (this.contents.ambientLight) this.contents.ambientLight.visible = !!v;
        });
        AmbientLight.add(this.contents.lightOptions, 'ambientIntensity', 0, 2, 0.01).name('intensity').onChange((v) => {
            if (this.contents.ambientLight) this.contents.ambientLight.intensity = v;
        });
        AmbientLight.close();

        // Directional controls
        const DirectionalLight = lightFolder.addFolder('Directional Light');
        DirectionalLight.add(this.contents.lightOptions, 'directionalEnabled').name('enabled').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.visible = !!v;
        });
        DirectionalLight.add(this.contents.lightOptions, 'directionalIntensity', 0, 4, 0.01).name('intensity').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.intensity = v;
        });

        // Position controls for the directional light
        const posFolder = DirectionalLight.addFolder('position');
        posFolder.add(this.contents.lightOptions, 'directionalX', -50, 50, 0.1).name('x').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.position.x = v;
        });
        posFolder.add(this.contents.lightOptions, 'directionalY', -50, 50, 0.1).name('y').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.position.y = v;
        });
        posFolder.add(this.contents.lightOptions, 'directionalZ', -50, 50, 0.1).name('z').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.position.z = v;
        });
        posFolder.close();

        DirectionalLight.close();
        lightFolder.close();
    }

    aquariumFolder() {
        const aquariumFolder = this.datgui.addFolder('Aquarium');

        const jellyfish = aquariumFolder.addFolder('Jellyfish');
        jellyfish.add(this.contents, 'jellyTentacleSpinEnabled', true).name('jelly spin enabled').onChange(() => {
        });
        jellyfish.add(this.contents, 'jellyTentacleSpinSpeed', 0, 0.5, 0.01).name('jelly spin speed (rad/s)').onChange(() => {
        });
        jellyfish.close();

        const plant = aquariumFolder.addFolder('Plants');
        plant.add(this.contents, 'plantSwayEnabled', true).name('plant sway enabled').onChange(() => {
        });
        plant.add(this.contents, 'plantSwaySpeed', 0, 1.0, 0.01).name('plant sway speed').onChange(() => {
        });
        plant.close();

        // Visibility and uniform scale are stored on Contents
        aquariumFolder.add(this.contents, 'aquariumEnabled', true).name('enabled').onChange((v) => {
            // Contents.update() will apply visibility on next frame, but we can apply immediately
            if (this.contents && this.contents.aquarium && this.contents.aquarium.object3D) {
                this.contents.aquarium.object3D.visible = !!v;
            }
        });

        aquariumFolder.add(this.contents, 'aquariumScale', 0.1, 5.0, 0.01).name('scale').onChange((v) => {
            if (this.contents && this.contents.aquarium && this.contents.aquarium.object3D) {
                this.contents.aquarium.object3D.scale.set(v, v, v);
            }
        });



        aquariumFolder.close();
    }

    renderingFolder() {
        const renderingFolder = this.datgui.addFolder('Rendering');

        // Wireframe/Fill mode toggle
        renderingFolder.add(this.contents, 'wireframeMode').name('wireframe mode').onChange((v) => {
            if (this.contents) {
                this.contents.setWireframeMode(v);
            }
        });

        renderingFolder.close();
    }

    cameraFolder() {// adds a folder to the gui interface for the camera
        const cameraFolder = this.datgui.addFolder('Camera')
        // camera selection
        const cameraNames = ['FreeFly', 'Underwater', 'Aquarium', 'Submarine', 'Periscope'];
        // create a proxy object so changing the dropdown triggers app logic
        const cameraProxy = { activeCamera: this.app.cameraManager.activeCameraName || 'FreeFly' };
        cameraFolder.add(cameraProxy, 'activeCamera', cameraNames).name('active camera').onChange((val) => {
            this.app.cameraManager.setActiveCamera(val);
        });

        // controls enable/disable
        cameraFolder.add(this.app.cameraManager.options, 'controlsEnabled').name('controls enabled').onChange((v) => {
            if (this.app.cameraManager.controls) this.app.cameraManager.controls.enabled = !!v;
        });

        // underwater fog density 
        cameraFolder.add(this.app.cameraManager.options, 'underwaterFogDensity', 0.0, 0.2, 0.005).name('underwater fog').onChange((v) => {
            // update scene fog if underwater is active
            const cam = this.app.cameraManager.activeCamera;
            if (cam && cam.userData && cam.userData.type === 'underwater') {
                const fog = this.app.scene.fog;
                // only FogExp2 has density — use bracket access to avoid static type errors
                if (fog && typeof fog['density'] !== 'undefined') fog['density'] = v;
            }
        });

        // button that calls printCameraInfo in the App.js
        cameraFolder.add({ printCameraInfo: () => this.app.cameraManager.printCameraInfo() }, 'printCameraInfo').name('Print Camera Info');



        // Depth of Field controls
        const dofFolder = cameraFolder.addFolder('Depth of Field');
        dofFolder.add(this.app.cameraManager.options, 'dofEnabled').name('enabled');
        dofFolder.add(this.app.cameraManager.dofParams, 'focus', 0.0, 200.0, 0.5).name('focus distance');
        dofFolder.add(this.app.cameraManager.dofParams, 'aperture', 0.00001, 0.001, 0.00001).name('aperture');
        dofFolder.add(this.app.cameraManager.dofParams, 'maxblur', 0.0, 0.02, 0.0001).name('max blur');

        // Output Pass Toggle
        dofFolder.add(this.app.cameraOptions, 'outputPassEnabled').name('Output Pass').onChange((v) => {
            this.app.cameraManager.setOutputPassEnabled(v);
        });
        dofFolder.close();

        cameraFolder.close()
    }

    fishFolder() {
        // 1. Set default values on the 'contents' object
        if (typeof this.contents.headLength === 'undefined') this.contents.headLength = 1.0;
        if (typeof this.contents.headHeight === 'undefined') this.contents.headHeight = 1.3;
        if (typeof this.contents.headWidth === 'undefined') this.contents.headWidth = 1.6;
        if (typeof this.contents.bodyLength === 'undefined') this.contents.bodyLength = 4.0;
        if (typeof this.contents.finHeight === 'undefined') this.contents.finHeight = 1.0;
        if (typeof this.contents.finLength === 'undefined') this.contents.finLength = 1.0;
        if (typeof this.contents.dorsalFinHeight === 'undefined') this.contents.dorsalFinHeight = 0.7;
        if (typeof this.contents.swimSpeed === 'undefined') this.contents.swimSpeed = 2.5;
        if (typeof this.contents.swimAmplitude === 'undefined') this.contents.swimAmplitude = 0.25;
        if (typeof this.contents.fishHelpersVisible === 'undefined') this.contents.fishHelpersVisible = false;
        if (typeof this.contents.blenderFishScale === 'undefined') this.contents.blenderFishScale = 0.5;

        // 2. Define an update function for Complex Fish
        const regenerateFish = () => {
            if (this.app && typeof this.app.updateFishGeometry === 'function') {
                this.app.updateFishGeometry();
            }
        };

        // 3. Define an update function for Blender Fish
        const updateBlenderScale = () => {
            if (this.contents && typeof this.contents.updateBlenderFishScale === 'function') {
                this.contents.updateBlenderFishScale();
            }
        };

        // 4. Create the GUI folder
        const fishFolder = this.datgui.addFolder('Fish');

        // 5. Add general controls
        fishFolder.add(this.contents, 'fishHelpersVisible').name('show skeleton helper').onChange((v) => {
            if (typeof this.contents.setFishHelpersVisible === 'function') {
                this.contents.setFishHelpersVisible(v);
            }
        });

        // 6. Add Blender Fish specific controls
        fishFolder.add(this.contents, 'blenderFishScale', 0.1, 5.0, 0.05).name('blender fish scale').onChange(updateBlenderScale);

        // 7. Add Complex Fish specific controls in a subfolder
        const complexFishFolder = fishFolder.addFolder('Complex Fish');
        complexFishFolder.add(this.contents, 'headLength', 0.1, 3.0, 0.05).name('head length').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'headHeight', 0.1, 3.0, 0.05).name('head height').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'headWidth', 0.1, 4.0, 0.05).name('head width').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'bodyLength', 4, 10.0, 0.1).name('body length').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'finHeight', 0.1, 3.0, 0.05).name('fin height').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'finLength', 0.1, 3.0, 0.05).name('fin length').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'dorsalFinHeight', 0.1, 3.0, 0.05).name('dorsal fin height').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'swimSpeed', 0.1, 10.0, 0.1).name('swim speed').onChange(regenerateFish);
        complexFishFolder.add(this.contents, 'swimAmplitude', 0.05, 1.0, 0.01).name('swim amplitude').onChange(regenerateFish);
        complexFishFolder.close();

        fishFolder.close();
    }

    shoalFolder() {
        if (typeof this.contents.shoalSeparationRadius === 'undefined') this.contents.shoalSeparationRadius = 2.6;
        if (typeof this.contents.shoalMaxSpeed === 'undefined') this.contents.shoalMaxSpeed = 4.95;
        if (typeof this.contents.shoalMaxForce === 'undefined') this.contents.shoalMaxForce = 5.22;
        if (typeof this.contents.shoalWeightSeparation === 'undefined') this.contents.shoalWeightSeparation = 1.8;
        if (typeof this.contents.shoalWeightAlignment === 'undefined') this.contents.shoalWeightAlignment = 0.8;
        if (typeof this.contents.shoalWeightCohesion === 'undefined') this.contents.shoalWeightCohesion = 0.8;
        if (typeof this.contents.shoalWeightGoal === 'undefined') this.contents.shoalWeightGoal = 0.9;
        if (typeof this.contents.shoalArrivalRadius === 'undefined') this.contents.shoalArrivalRadius = 1.2;

        const applySettings = () => {
            if (this.contents && typeof this.contents.applyShoalSettings === 'function') {
                this.contents.applyShoalSettings();
            } else if (this.app && this.app.contents && typeof this.app.contents.applyShoalSettings === 'function') {
                this.app.contents.applyShoalSettings();
            }
        };

        const shoalFolder = this.datgui.addFolder('Shoal');

        // Fish type toggle (manual control when LOD is disabled)
        const fishTypeController = shoalFolder.add(this.contents, 'useBlenderFish').name('Use Blender Fish (manual)').onChange(() => {
            if (!this.contents.lodEnabled && this.contents && typeof this.contents.rebuildShoals === 'function') {
                this.contents.rebuildShoals();
            }
        });

        // Dynamics subfolder: separation radius, max speed, max force
        const dynamicsFolder = shoalFolder.addFolder('Dynamics');
        dynamicsFolder.add(this.contents, 'shoalSeparationRadius', 0, 20, 0.05).name('separation radius').onChange(applySettings);
        dynamicsFolder.add(this.contents, 'shoalMaxSpeed', 0, 20, 0.05).name('max speed').onChange(applySettings);
        dynamicsFolder.add(this.contents, 'shoalMaxForce', 0, 20, 0.05).name('max force').onChange(applySettings);
        dynamicsFolder.close();

        // Weights subfolder: separation, alignment, cohesion, goal
        const weightsFolder = shoalFolder.addFolder('Weights');
        weightsFolder.add(this.contents, 'shoalWeightSeparation', 0, 20, 0.05).name('separation').onChange(applySettings);
        weightsFolder.add(this.contents, 'shoalWeightAlignment', 0, 20, 0.05).name('alignment').onChange(applySettings);
        weightsFolder.add(this.contents, 'shoalWeightCohesion', 0, 20, 0.05).name('cohesion').onChange(applySettings);
        weightsFolder.add(this.contents, 'shoalWeightGoal', 0, 20, 0.05).name('goal').onChange(applySettings);
        weightsFolder.close();

        // Arrival / other parameters
        const otherFolder = shoalFolder.addFolder('Other');
        otherFolder.add(this.contents, 'shoalArrivalRadius', 0, 20, 0.05).name('arrival radius').onChange(applySettings);
        otherFolder.close();

        shoalFolder.close();
    }


    avoidanceFolder() {
        const avoidanceFolder = this.datgui.addFolder('Avoidance');

        // Submarine subfolder
        const submarineFolder = avoidanceFolder.addFolder('Submarine');

        submarineFolder.add(this.contents, 'submarineAvoidanceRadius', 0, 10, 0.1)
            .name('avoidance radius')
            .onChange((v) => {
                if (this.contents.submarine) {
                    this.contents.submarine.avoidanceRadius = v;
                    this.contents.submarine.updateAvoidanceHelper();
                }
            });

        submarineFolder.add(this.contents, 'submarineHelperVisible')
            .name('show helper')
            .onChange((v) => {
                if (this.contents.submarine && this.contents.submarine.avoidanceHelper) {
                    this.contents.submarine.avoidanceHelper.visible = !!v;
                }
            });

        submarineFolder.close();

        // Jellyfish subfolder
        const jellyfishFolder = avoidanceFolder.addFolder('Jellyfish');

        jellyfishFolder.add(this.contents, 'jellyfishAvoidanceRadius', 0, 10, 0.1)
            .name('avoidance radius')
            .onChange((v) => {
                // Update all jellyfish in the aquarium
                if (this.contents.aquarium && this.contents.aquarium.lifeGroup) {
                    this.contents.aquarium.lifeGroup.traverse((obj) => {
                        if (obj.constructor.name === 'Jellyfish') {
                            obj.avoidanceRadius = v;
                            if (typeof obj.updateAvoidanceHelper === 'function') {
                                obj.updateAvoidanceHelper();
                            }
                        }
                    });
                }
            });

        jellyfishFolder.add(this.contents, 'jellyfishHelperVisible')
            .name('show helper')
            .onChange((v) => {
                // Update all jellyfish helpers visibility
                if (this.contents.aquarium && this.contents.aquarium.lifeGroup) {
                    this.contents.aquarium.lifeGroup.traverse((obj) => {
                        if (obj.constructor.name === 'Jellyfish' && obj.avoidanceHelper) {
                            obj.avoidanceHelper.visible = !!v;
                        }
                    });
                }
            });

        jellyfishFolder.close();
        avoidanceFolder.close();
    }

    submarineFolder() {
        const submarineFolder = this.datgui.addFolder('Submarine');

        // Submarine Lights
        const lightsFolder = submarineFolder.addFolder('Lights');
        const warningLightFolder = lightsFolder.addFolder('Warning Light');
        // Warning Light Frequency (On Periscope)
        if (typeof this.contents.warningFlashFrequency === 'undefined') this.contents.warningFlashFrequency = 2.0;
        warningLightFolder.add(this.contents, 'warningFlashFrequency', 0.1, 10, 0.1).name('warning freq (Hz)').onChange((v) => {
            if (this.contents.submarine && this.contents.submarine.periscope) {
                this.contents.submarine.periscope.flashFrequency = v;
            }
        });

        // Warning Light Intensity
        if (typeof this.contents.warningLightIntensity === 'undefined') this.contents.warningLightIntensity = 5.0;
        warningLightFolder.add(this.contents, 'warningLightIntensity', 0, 10, 0.1).name('warning intensity').onChange((v) => {
            if (this.contents.submarine && this.contents.submarine.periscope) {
                this.contents.submarine.periscope.lightIntensity = v;
            }
        });

        // Warning Light Color
        const warnLightConf = { color: this.contents.warningLightColor || 0xff0000 };
        warningLightFolder.addColor(warnLightConf, 'color').name('warning color').onChange((v) => {
            this.contents.warningLightColor = v;
            if (this.contents.submarine && this.contents.submarine.periscope) {
                this.contents.submarine.periscope.lightColor = v;
            }
        });

        warningLightFolder.close();

        const spotLightFolder = lightsFolder.addFolder('Spotlights');

        spotLightFolder.add(this.contents, 'frontLightIntensity', 0, 50, 0.1).name('intensity').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.frontLightIntensity = v;
                this.contents.submarine.updateFrontLights();
            }
        });

        const spotLightConf = { color: this.contents.frontLightColor || 0xffffaa };
        spotLightFolder.addColor(spotLightConf, 'color').name('color').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.frontLightColor = v;
                this.contents.submarine.updateFrontLights();
            }
        });

        // Helper boolean (not stored in submarine permanently, or can use a dummy object)
        const helperConf = { visible: false };
        spotLightFolder.add(helperConf, 'visible').name('show helper').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.setFrontLightHelpersVisible(v);
            }
        });

        spotLightFolder.add(this.contents, 'submarineSpotLightEnabled').name('spotlight enabled').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.setSpotLightEnabled(v);
            }
        });

        spotLightFolder.close();

        lightsFolder.close();

        // acceleration
        submarineFolder.add(this.contents, 'submarineAcceleration', 0, 500, 0.1).name('acceleration').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine acceleration to ", v);
                this.contents.submarine.acceleration = v;
            }
        });

        // maxSpeed
        submarineFolder.add(this.contents, 'maxSpeed', 0, 50, 0.1).name('max speed').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine max speed to ", v);
                this.contents.submarine.maxSpeed = v;
            }
        });

        // verticalSpeed
        submarineFolder.add(this.contents, 'verticalSpeed', 0, 20, 0.1).name('vertical speed').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine vertical speed to ", v);
                this.contents.submarine.verticalSpeed = v;
            }
        });

        // rotationSpeed
        submarineFolder.add(this.contents, 'rotationSpeed', 0, 3, 0.1).name('rotation speed').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine rotation speed to ", v);
                this.contents.submarine.rotationSpeed = v;
            }
        });

        // friction
        if (typeof this.contents.friction === 'undefined') this.contents.friction = 0.96;
        submarineFolder.add(this.contents, 'friction', 0.90, 0.999, 0.001).name('friction').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine friction to ", v);
                this.contents.submarine.friction = v;
            }
        });

        // Shield Toggle
        if (typeof this.contents.submarineShieldVisible === 'undefined') this.contents.submarineShieldVisible = false;
        submarineFolder.add(this.contents, 'submarineShieldVisible').name('shields enabled').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.setShieldVisible(!!v);
            }
        })

        // Simple Model Toggle
        const simpleModelConf = { enabled: false };
        submarineFolder.add(simpleModelConf, 'enabled').name('simple model').onChange((v) => {
            if (this.contents.submarine && typeof this.contents.submarine.toggleModel === 'function') {
                this.contents.submarine.toggleModel(v);
            }
        });

        submarineFolder.close();
    }

    accelerationFolder() {
        const accelerationFolder = this.datgui.addFolder('Acceleration');

        accelerationFolder.add(this.contents, 'useBVH')
            .name('Enable BVH')
            .onChange((v) => {
                console.log(`BVH acceleration ${v ? 'enabled' : 'disabled'}`);
            });

        accelerationFolder.close();
    }
    raycastingFolder() {
        const raycastingFolder = this.datgui.addFolder('Raycasting');

        raycastingFolder.add(this.contents, 'raycastingEnabled', true)
            .name('enabled')
            .onChange((v) => {
                if (this.contents) {
                    this.contents.raycastingEnabled = !!v;
                    // If disabling raycasting, clear any current selection for clarity
                    if (!v && this.app && typeof this.app.deselectObject === 'function') {
                        this.app.deselectObject();
                    }
                }
            });

        raycastingFolder.add(this.contents, 'visualizeRaycasting').name('Visualize Rays');

        raycastingFolder.close();
    }

    waterFolder() {
        const waterFolder = this.datgui.addFolder('Water');
        if (this.contents.aquarium) {
            // Bind directly to the properties we defined in Getters/Setters
            waterFolder.addColor(this.contents.aquarium, 'waterColor').name('color');
            waterFolder.add(this.contents.aquarium, 'opacity', 0.0, 1.0, 0.01);
            waterFolder.add(this.contents.aquarium, 'waveHeight', 0.0, 1.0, 0.01);
            waterFolder.add(this.contents.aquarium, 'waveFrequency', 0.0, 10.0, 0.1);
            waterFolder.add(this.contents.aquarium, 'waveSpeed', 0.0, 5.0, 0.1);
        }

        waterFolder.close();
    }

    visibilityFolder() {
        const visibilityFolder = this.datgui.addFolder('Visibility');

        // Fish visibility toggle
        visibilityFolder.add(this.contents, 'fishVisible')
            .name('fish')
            .onChange((v) => {
                console.log(`Fish visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Submarine visibility toggle
        visibilityFolder.add(this.contents, 'submarineVisible')
            .name('submarine')
            .onChange((v) => {
                console.log(`Submarine visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Water visibility toggle
        visibilityFolder.add(this.contents, 'waterVisible')
            .name('water')
            .onChange((v) => {
                console.log(`Water visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Jellyfish visibility toggle
        visibilityFolder.add(this.contents, 'jellyfishVisible')
            .name('jellyfish')
            .onChange((v) => {
                console.log(`Jellyfish visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Plants visibility toggle
        visibilityFolder.add(this.contents, 'plantsVisible')
            .name('plants')
            .onChange((v) => {
                console.log(`Plants visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Bubbles visibility toggle
        visibilityFolder.add(this.contents, 'bubblesVisible')
            .name('bubbles')
            .onChange((v) => {
                console.log(`Bubbles visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Walls visibility toggle
        visibilityFolder.add(this.contents, 'wallsVisible')
            .name('walls')
            .onChange((v) => {
                console.log(`Walls visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Ground visibility toggle
        visibilityFolder.add(this.contents, 'groundVisible')
            .name('ground')
            .onChange((v) => {
                console.log(`Ground visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Rocks visibility toggle
        visibilityFolder.add(this.contents, 'rocksVisible')
            .name('rocks')
            .onChange((v) => {
                console.log(`Rocks visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Coral visibility toggle
        visibilityFolder.add(this.contents, 'coralVisible')
            .name('coral')
            .onChange((v) => {
                console.log(`Coral visibility: ${v ? 'visible' : 'hidden'}`);
            });

        visibilityFolder.open();
    }



    terrainFolder() {
        const terrainFolder = this.datgui.addFolder('Terrain');

        const updateTerrain = () => {
            if (this.contents && typeof this.contents.updateTerrainItems === 'function') {
                this.contents.updateTerrainItems();
            }
        };

        const updateTextures = () => {
            if (this.contents && typeof this.contents.updateTerrainTextures === 'function') {
                this.contents.updateTerrainTextures();
            }
        };

        // Corals Subfolder
        const coralsFolder = terrainFolder.addFolder('Corals');
        coralsFolder.add(this.contents, 'coralsCount', 0, 80, 1).name('count').onChange(updateTerrain);
        coralsFolder.add(this.contents, 'coralTexturesEnabled').name('video textures').onChange(updateTextures);
        coralsFolder.close();

        // Rocks Subfolder
        const rocksFolder = terrainFolder.addFolder('Rocks');
        rocksFolder.add(this.contents, 'rocksCount', 0, 80, 1).name('count').onChange(updateTerrain);
        rocksFolder.add(this.contents, 'rockTexturesEnabled').name('textures enabled').onChange(updateTextures);
        rocksFolder.close();

        // Plants Subfolder
        const plantsFolder = terrainFolder.addFolder('Plants');
        plantsFolder.add(this.contents, 'plantsCount', 0, 80, 1).name('count').onChange(updateTerrain);
        plantsFolder.add(this.contents, 'plantTexturesEnabled').name('textures enabled').onChange(updateTextures);
        plantsFolder.close();

        terrainFolder.close();
    }

    darkFolder() {
        const darkFolder = this.datgui.addFolder('Dark');
        darkFolder.add(this.contents, 'darkEnabled').name('dark enabled').onChange((v) => {
            if (v) {
                this.contents.lightOptions.ambientIntensity = 0.02;
                this.contents.lightOptions.directionalIntensity = 0.0;
            } else {
                this.contents.lightOptions.ambientIntensity = this.contents.originalAmbientIntensity;
                this.contents.lightOptions.directionalIntensity = this.contents.originalDirectionalIntensity;
            }
            if (this.contents.lights) {
                this.contents.lights.update(this.contents.lightOptions);
            }
        });
        darkFolder.close();
    }

    lodFolder() {
        const lodFolder = this.datgui.addFolder('LOD (Level of Detail)');

        lodFolder.add(this.contents, 'lodEnabled').name('LOD enabled').onChange((v) => {
            if (!v) {
                // When disabling LOD, reset to default state
                this.contents._lastLodState = null;
            }
        });

        lodFolder.add(this.contents, 'lodDistance', 10, 200, 1).name('switch distance').onChange(() => {
            // Force re-evaluation on next frame
            this.contents._lastLodState = null;
        });

        lodFolder.close();
    }

    particlesFolder() {
        const particlesFolder = this.datgui.addFolder('Particles');

        // LOD Controls
        const lodFolder = particlesFolder.addFolder('LOD');
        lodFolder.add(this.contents, 'particlesLodEnabled').name('enabled').onChange((v) => {
            if (!v) {
                // Reset to full quality immediately when disabled
                this.contents._lastParticlesLodState = null;
                if (this.contents.aquarium) {
                    this.contents.aquarium.setLODFactor(1.0);
                }
            }
        });
        lodFolder.add(this.contents, 'particlesLodDistance', 10, 200, 1).name('distance').onChange(() => {
            // Force re-evaluation
            this.contents._lastParticlesLodState = null;
        });
        lodFolder.open();

        // Marine Snow
        const marineSnow = particlesFolder.addFolder('Marine Snow');
        marineSnow.add(this.contents.aquarium, 'marineSnowEnabled').name('enabled');
        marineSnow.add(this.contents.aquarium, 'marineSnowCount', 0, 10000, 100).name('count');
        marineSnow.add(this.contents.aquarium, 'marineSnowSize', 0.1, 2.0, 0.1).name('size');
        marineSnow.add(this.contents.aquarium, 'marineSnowSpeed', 0.1, 5.0, 0.1).name('speed');
        marineSnow.addColor(this.contents.aquarium, 'marineSnowColor').name('color');
        marineSnow.close();

        // Bubbles
        const bubbles = particlesFolder.addFolder('Bubbles');
        bubbles.add(this.contents.aquarium, 'bubblesEnabled').name('enabled');
        bubbles.add(this.contents.aquarium, 'bubblesCount', 0, 1000, 10).name('count');
        bubbles.add(this.contents.aquarium, 'bubblesSpeed', 0.1, 5.0, 0.1).name('speed');
        bubbles.addColor(this.contents.aquarium, 'bubblesColor').name('color');

        bubbles.add(this.contents.aquarium, 'bubblesSpawnCount', 1, 20, 1).name('spawn count');
        bubbles.add(this.contents.aquarium, 'bubblesSize', 0.1, 5.0, 0.1).name('size');
        bubbles.add(this.contents.aquarium, 'bubblesOpacity', 0.0, 1.0, 0.01).name('opacity');
        bubbles.add(this.contents.aquarium, 'bubblesWobbleStrength', 0.0, 3.0, 0.1).name('wobble strength');
        bubbles.add(this.contents.aquarium, 'bubblesLifespanVariation', 0.0, 1.0, 0.01).name('lifespan variation');
        bubbles.close();

        particlesFolder.close();
    }


    /**
     * Initialize the gui interface
     */
    init() {
        this.axisFolder()
        this.cameraFolder()

        this.aquariumFolder()
        this.particlesFolder()
        this.terrainFolder()
        this.lightFolder()
        this.renderingFolder()
        this.fishFolder()
        this.shoalFolder()
        this.avoidanceFolder()
        this.submarineFolder()
        this.accelerationFolder()
        this.lodFolder()
        this.raycastingFolder()
        this.waterFolder()
        this.visibilityFolder()
        this.darkFolder()
    }
}
export { GuiInterface };

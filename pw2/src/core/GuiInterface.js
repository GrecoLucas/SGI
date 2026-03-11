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
        axisFolder.add(this.contents.config.axis, 'enabled').name("enabled").onChange((value) => {
            if (this.contents.axis) this.contents.axis.visible = value
        });
        axisFolder.close()
    }

    lightFolder() {
        const lightFolder = this.datgui.addFolder('Light');

        // Ambient controls
        const AmbientLight = lightFolder.addFolder('Ambient Light');
        AmbientLight.add(this.contents.config.lights.ambient, 'enabled').name('enabled').onChange((v) => {
            if (this.contents.ambientLight) this.contents.ambientLight.visible = !!v;
        });
        AmbientLight.add(this.contents.config.lights.ambient, 'intensity', 0, 2, 0.01).name('intensity').onChange((v) => {
            if (this.contents.ambientLight) this.contents.ambientLight.intensity = v;
        });
        AmbientLight.close();

        // Directional controls
        const DirectionalLight = lightFolder.addFolder('Directional Light');
        DirectionalLight.add(this.contents.config.lights.directional, 'enabled').name('enabled').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.visible = !!v;
        });
        DirectionalLight.add(this.contents.config.lights.directional, 'intensity', 0, 4, 0.01).name('intensity').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.intensity = v;
        });
        DirectionalLight.add(this.contents.config.lights.directional, 'helperVisible').name('show helper').onChange((v) => {
            this.contents.setDirectionalLightHelperVisible(v);
        });

        // Position controls for the directional light
        const posFolder = DirectionalLight.addFolder('position');
        posFolder.add(this.contents.config.lights.directional.position, 'x', -200, 200, 0.1).name('x').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.position.x = v;
        });
        posFolder.add(this.contents.config.lights.directional.position, 'y', -200, 200, 0.1).name('y').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.position.y = v;
        });
        posFolder.add(this.contents.config.lights.directional.position, 'z', -200, 200, 0.1).name('z').onChange((v) => {
            if (this.contents.dirLight) this.contents.dirLight.position.z = v;
        });
        posFolder.close();

        DirectionalLight.close();

        // Directional Light 2 controls
        const DirectionalLight2 = lightFolder.addFolder('Directional Light 2 (Top)');
        DirectionalLight2.add(this.contents.config.lights.directional2, 'enabled').name('enabled').onChange((v) => {
            if (this.contents.lights && this.contents.lights.dirLight2) this.contents.lights.dirLight2.visible = !!v;
        });
        DirectionalLight2.add(this.contents.config.lights.directional2, 'intensity', 0, 4, 0.01).name('intensity').onChange((v) => {
            if (this.contents.lights && this.contents.lights.dirLight2) this.contents.lights.dirLight2.intensity = v;
        });
        DirectionalLight2.add(this.contents.config.lights.directional2, 'helperVisible').name('show helper').onChange((v) => {
            this.contents.setDirectionalLight2HelperVisible(v);
        });

        const posFolder2 = DirectionalLight2.addFolder('position');
        posFolder2.add(this.contents.config.lights.directional2.position, 'x', -200, 200, 0.1).name('x').onChange((v) => {
            if (this.contents.lights && this.contents.lights.dirLight2) this.contents.lights.dirLight2.position.x = v;
        });
        posFolder2.add(this.contents.config.lights.directional2.position, 'y', -200, 200, 0.1).name('y').onChange((v) => {
            if (this.contents.lights && this.contents.lights.dirLight2) this.contents.lights.dirLight2.position.y = v;
        });
        posFolder2.add(this.contents.config.lights.directional2.position, 'z', -200, 200, 0.1).name('z').onChange((v) => {
            if (this.contents.lights && this.contents.lights.dirLight2) this.contents.lights.dirLight2.position.z = v;
        });
        posFolder2.close();
        DirectionalLight2.close();
        lightFolder.close();
    }

    aquariumFolder() {
        const aquariumFolder = this.datgui.addFolder('Aquarium');

        const jellyfish = aquariumFolder.addFolder('Jellyfish');
        jellyfish.add(this.contents.config.jellyfish, 'spinEnabled').name('jelly spin enabled').onChange(() => {
        });
        jellyfish.add(this.contents.config.jellyfish, 'spinSpeed', 0, 10, 0.1).name('jelly spin speed').onChange(() => {
        });
        jellyfish.close();

        const plant = aquariumFolder.addFolder('Plants');
        plant.add(this.contents.config.plants, 'swayEnabled').name('plant sway enabled').onChange(() => {
        });
        plant.add(this.contents.config.plants, 'swaySpeed', 0, 1.0, 0.01).name('plant sway speed').onChange(() => {
        });
        plant.close();

        // Visibility and uniform scale are stored on Contents
        aquariumFolder.add(this.contents.config.aquarium, 'enabled').name('enabled').onChange((v) => {
            // Contents.update() will apply visibility on next frame, but we can apply immediately
            if (this.contents && this.contents.aquarium && this.contents.aquarium.object3D) {
                this.contents.aquarium.object3D.visible = !!v;
            }
        });

        aquariumFolder.add(this.contents.config.aquarium, 'scale', 0.1, 5.0, 0.01).name('scale').onChange((v) => {
            if (this.contents && this.contents.aquarium && this.contents.aquarium.object3D) {
                this.contents.aquarium.object3D.scale.set(v, v, v);
            }
        });



        aquariumFolder.close();
    }

    renderingFolder() {
        const renderingFolder = this.datgui.addFolder('Rendering');

        // Wireframe/Fill mode toggle
        renderingFolder.add(this.contents.config.rendering, 'wireframeMode').name('wireframe mode').onChange((v) => {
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
        // 1. Set default values on the 'contents' object (No longer needed as they are in config)
        // Kept for safety if something else relies on them, but we should rely on config
        const c = this.contents.config.fish;
        const s = this.contents.config.shoal;


        // 2. Define an update function for Complex Fish
        const regenerateFish = () => {
            this.contents.updateFishSettings();
        };

        // 3. Define an update function for Blender Fish
        const updateBlenderScale = () => {
            this.contents.updateBlenderFishScale();
        };

        // 4. Create the GUI folder
        const fishFolder = this.datgui.addFolder('Fish');

        // 5. Add general controls
        fishFolder.add(this.contents.config.fish, 'helpersVisible').name('show skeleton helper').onChange((v) => {
            this.contents.setFishHelpersVisible(v);
        });

        // 6. Add Blender Fish specific controls
        fishFolder.add(this.contents.config.shoal, 'blenderFishScale', 0.1, 5.0, 0.05).name('blender fish scale').onChange(updateBlenderScale);

        // 7. Add Complex Fish specific controls in a subfolder
        const complexFishFolder = fishFolder.addFolder('Complex Fish');
        complexFishFolder.add(this.contents.config.fish, 'headLength', 0.1, 3.0, 0.05).name('head length').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'headHeight', 0.1, 3.0, 0.05).name('head height').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'headWidth', 0.1, 4.0, 0.05).name('head width').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'bodyLength', 4, 10.0, 0.1).name('body length').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'finHeight', 0.1, 3.0, 0.05).name('fin height').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'finLength', 0.1, 3.0, 0.05).name('fin length').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'dorsalFinHeight', 0.1, 3.0, 0.05).name('dorsal fin height').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'swimSpeed', 0.1, 10.0, 0.1).name('swim speed').onChange(regenerateFish);
        complexFishFolder.add(this.contents.config.fish, 'swimAmplitude', 0.05, 1.0, 0.01).name('swim amplitude').onChange(regenerateFish);
        complexFishFolder.close();

        fishFolder.close();
    }

    shoalFolder() {
        // Defaults handled in Contents constructor


        const applySettings = () => {
            this.contents.applyShoalSettings();
        };

        const shoalFolder = this.datgui.addFolder('Shoal');

        // Fish type toggle (manual control when LOD is disabled)
        const fishTypeController = shoalFolder.add(this.contents.config.shoal, 'useBlenderFish').name('Use Blender Fish (manual)').onChange(() => {
            if (!this.contents.config.lod.enabled) {
                this.contents.rebuildShoals();
                this.contents.rebuildIndividualFish();
            }
        });

        // Dynamics subfolder: separation radius, max speed, max force
        const dynamicsFolder = shoalFolder.addFolder('Dynamics');
        dynamicsFolder.add(this.contents.config.shoal, 'separationRadius', 0, 20, 0.05).name('separation radius').onChange(applySettings);
        dynamicsFolder.add(this.contents.config.shoal, 'maxSpeed', 0, 20, 0.05).name('max speed').onChange(applySettings);
        dynamicsFolder.add(this.contents.config.shoal, 'maxForce', 0, 20, 0.05).name('max force').onChange(applySettings);
        dynamicsFolder.close();

        // Weights subfolder: separation, alignment, cohesion, goal
        const weightsFolder = shoalFolder.addFolder('Weights');
        weightsFolder.add(this.contents.config.shoal, 'weightSeparation', 0, 20, 0.05).name('separation').onChange(applySettings);
        weightsFolder.add(this.contents.config.shoal, 'weightAlignment', 0, 20, 0.05).name('alignment').onChange(applySettings);
        weightsFolder.add(this.contents.config.shoal, 'weightCohesion', 0, 20, 0.05).name('cohesion').onChange(applySettings);
        weightsFolder.add(this.contents.config.shoal, 'weightGoal', 0, 20, 0.05).name('goal').onChange(applySettings);
        weightsFolder.close();

        // Arrival / other parameters
        const otherFolder = shoalFolder.addFolder('Other');
        otherFolder.add(this.contents.config.shoal, 'arrivalRadius', 0, 20, 0.05).name('arrival radius').onChange(applySettings);
        otherFolder.close();

        shoalFolder.close();
    }


    avoidanceFolder() {
        const avoidanceFolder = this.datgui.addFolder('Avoidance');

        // Submarine subfolder
        const submarineFolder = avoidanceFolder.addFolder('Submarine');

        submarineFolder.add(this.contents.config.submarine, 'avoidanceRadius', 0, 10, 0.1)
            .name('avoidance radius')
            .onChange((v) => {
                if (this.contents.submarine) {
                    this.contents.submarine.avoidanceRadius = v;
                    if (typeof this.contents.submarine.updateAvoidanceHelper === 'function') {
                        this.contents.submarine.updateAvoidanceHelper();
                    }
                }
            });

        submarineFolder.add(this.contents.config.submarine, 'helperVisible')
            .name('show helper')
            .onChange((v) => {
                if (this.contents.submarine && this.contents.submarine.avoidanceHelper) {
                    this.contents.submarine.avoidanceHelper.visible = !!v;
                }
            });

        submarineFolder.close();

        // Jellyfish subfolder
        const jellyfishFolder = avoidanceFolder.addFolder('Jellyfish');

        jellyfishFolder.add(this.contents.config.jellyfish, 'avoidanceRadius', 0, 10, 0.1)
            .name('avoidance radius')
            .onChange((v) => {
                this.contents.updateJellyfishSettings();
            });

        jellyfishFolder.add(this.contents.config.jellyfish, 'helperVisible')
            .name('show helper')
            .onChange((v) => {
                this.contents.updateJellyfishSettings();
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
        warningLightFolder.add(this.contents.config.lights.warning, 'flashFrequency', 0.1, 10, 0.1).name('warning freq (Hz)').onChange((v) => {
            if (this.contents.submarine && this.contents.submarine.periscope) {
                this.contents.submarine.periscope.flashFrequency = v;
            }
        });

        // Warning Light Intensity
        warningLightFolder.add(this.contents.config.lights.warning, 'intensity', 0, 10, 0.1).name('warning intensity').onChange((v) => {
            if (this.contents.submarine && this.contents.submarine.periscope) {
                this.contents.submarine.periscope.lightIntensity = v;
            }
        });

        // Warning Light Color
        const warnLightConf = { color: this.contents.config.lights.warning.color || 0xff0000 };
        warningLightFolder.addColor(warnLightConf, 'color').name('warning color').onChange((v) => {
            this.contents.config.lights.warning.color = v;
            if (this.contents.submarine && this.contents.submarine.periscope) {
                this.contents.submarine.periscope.lightColor = v;
            }
        });

        warningLightFolder.close();

        const spotLightFolder = lightsFolder.addFolder('Spotlights');

        spotLightFolder.add(this.contents.config.lights.front, 'intensity', 0, 500, 0.1).name('intensity').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.frontLightIntensity = v;
                this.contents.submarine.updateFrontLights();
            }


        });

        const spotLightConf = { color: this.contents.config.lights.front.color || 0xffffaa };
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

        spotLightFolder.add(this.contents.config.submarine, 'spotLightEnabled').name('spotlight enabled').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.setSpotLightEnabled(v);
            }
        });

        spotLightFolder.close();

        lightsFolder.close();

        // acceleration
        submarineFolder.add(this.contents.config.submarine, 'acceleration', 0, 500, 0.1).name('acceleration').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine acceleration to ", v);
                this.contents.submarine.acceleration = v;
            }
        });

        // maxSpeed
        submarineFolder.add(this.contents.config.submarine, 'maxSpeed', 0, 50, 0.1).name('max speed').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine max speed to ", v);
                this.contents.submarine.maxSpeed = v;
            }
        });

        // verticalSpeed
        submarineFolder.add(this.contents.config.submarine, 'verticalSpeed', 0, 20, 0.1).name('vertical speed').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine vertical speed to ", v);
                this.contents.submarine.verticalSpeed = v;
            }
        });

        // rotationSpeed
        submarineFolder.add(this.contents.config.submarine, 'rotationSpeed', 0, 3, 0.1).name('rotation speed').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine rotation speed to ", v);
                this.contents.submarine.rotationSpeed = v;
            }
        });

        // friction
        submarineFolder.add(this.contents.config.submarine, 'friction', 0.90, 0.999, 0.001).name('friction').onChange((v) => {
            if (this.contents.submarine) {
                console.log("Setting submarine friction to ", v);
                this.contents.submarine.friction = v;
            }
        });

        // Shield Toggle
        submarineFolder.add(this.contents.config.submarine, 'shieldVisible').name('shields enabled').onChange((v) => {
            if (this.contents.submarine) {
                this.contents.submarine.setShieldVisible(!!v);
            }
        })

        // Simple Model Toggle
        const simpleModelConf = { enabled: false };
        submarineFolder.add(simpleModelConf, 'enabled').name('simple model').onChange((v) => {
            this.contents.submarine.toggleModel(v);
        });

        submarineFolder.close();
    }

    accelerationFolder() {
        const accelerationFolder = this.datgui.addFolder('Acceleration');

        accelerationFolder.add(this.contents.config.bvh, 'enabled')
            .name('Enable BVH')
            .onChange((v) => {
                console.log(`BVH acceleration ${v ? 'enabled' : 'disabled'}`);
            });

        accelerationFolder.add(this.contents.config.bvh, 'visualize')
            .name('Visualize BVH')
            .onChange((v) => {
                if (this.contents.aquarium) {
                    this.contents.aquarium.setBVHHelperVisible(v);
                }
                console.log(`BVH visualization ${v ? 'enabled' : 'disabled'}`);
            });

        accelerationFolder.close();
    }
    raycastingFolder() {
        const raycastingFolder = this.datgui.addFolder('Raycasting');

        raycastingFolder.add(this.contents.config.raycasting, 'enabled')
            .name('enabled')
            .onChange((v) => {
                this.contents.config.raycasting.enabled = !!v;
                if (!v && this.app) {
                    this.app.deselectObject();
                }
            });

        raycastingFolder.add(this.contents.config.raycasting, 'visualize').name('Visualize Rays');

        raycastingFolder.close();
    }

    waterFolder() {
        const waterFolder = this.datgui.addFolder('Water');
        if (this.contents.aquarium) {
            // Bind directly to the properties we defined in Getters/Setters
            waterFolder.addColor(this.contents.aquarium, 'waterColor').name('color').onChange((value) => {
                this.contents.aquarium.waterColor = value;
            });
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
        visibilityFolder.add(this.contents.config.fish, 'visible')
            .name('fish')
            .onChange((v) => {
                console.log(`Fish visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Submarine visibility toggle
        visibilityFolder.add(this.contents.config.submarine, 'visible')
            .name('submarine')
            .onChange((v) => {
                console.log(`Submarine visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Water visibility toggle
        visibilityFolder.add(this.contents.config.aquarium, 'waterVisible')
            .name('water')
            .onChange((v) => {
                console.log(`Water visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Jellyfish visibility toggle
        visibilityFolder.add(this.contents.config.jellyfish, 'visible')
            .name('jellyfish')
            .onChange((v) => {
                console.log(`Jellyfish visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Plants visibility toggle
        visibilityFolder.add(this.contents.config.plants, 'visible')
            .name('plants')
            .onChange((v) => {
                console.log(`Plants visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Bubbles visibility toggle
        visibilityFolder.add(this.contents.config.bubbles, 'visible')
            .name('bubbles')
            .onChange((v) => {
                console.log(`Bubbles visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Walls visibility toggle
        visibilityFolder.add(this.contents.config.aquarium, 'wallsVisible')
            .name('walls')
            .onChange((v) => {
                console.log(`Walls visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Ground visibility toggle
        visibilityFolder.add(this.contents.config.terrain, 'groundVisible')
            .name('ground')
            .onChange((v) => {
                console.log(`Ground visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Rocks visibility toggle
        visibilityFolder.add(this.contents.config.terrain, 'rocksVisible')
            .name('rocks')
            .onChange((v) => {
                console.log(`Rocks visibility: ${v ? 'visible' : 'hidden'}`);
            });

        // Coral visibility toggle
        visibilityFolder.add(this.contents.config.terrain, 'coralVisible')
            .name('coral')
            .onChange((v) => {
                console.log(`Coral visibility: ${v ? 'visible' : 'hidden'}`);
            });

        visibilityFolder.open();
    }



    terrainFolder() {
        const terrainFolder = this.datgui.addFolder('Terrain');

        const updateTerrain = () => {
            this.contents.updateTerrainItems();
        };

        const updateTextures = () => {
            this.contents.updateTerrainTextures();
        };

        // Corals Subfolder
        const coralsFolder = terrainFolder.addFolder('Corals');
        coralsFolder.add(this.contents.config.terrain, 'coralsCount', 0, 80, 1).name('count').onChange(updateTerrain);
        coralsFolder.add(this.contents.config.terrain, 'coralTexturesEnabled').name('video textures').onChange(updateTextures);
        coralsFolder.close();

        // Rocks Subfolder
        const rocksFolder = terrainFolder.addFolder('Rocks');
        rocksFolder.add(this.contents.config.terrain, 'rocksCount', 0, 80, 1).name('count').onChange(updateTerrain);
        rocksFolder.add(this.contents.config.terrain, 'rockTexturesEnabled').name('textures enabled').onChange(updateTextures);
        rocksFolder.close();

        // Plants Subfolder
        const plantsFolder = terrainFolder.addFolder('Plants');
        plantsFolder.add(this.contents.config.terrain, 'plantsCount', 0, 80, 1).name('count').onChange(updateTerrain);
        plantsFolder.add(this.contents.config.plants, 'texturesEnabled').name('textures enabled').onChange(updateTextures);
        plantsFolder.close();

        terrainFolder.close();
    }

    darkFolder() {
        const darkFolder = this.datgui.addFolder('Dark');
        darkFolder.add(this.contents.config.lights, 'darkEnabled').name('dark enabled').onChange((v) => {
            if (v) {
                this.contents.config.lights.ambient.intensity = 0.02;
                this.contents.config.lights.directional.intensity = 0.0;
                this.contents.config.lights.directional2.intensity = 0.0;
            } else {
                this.contents.config.lights.ambient.intensity = this.contents.originalAmbientIntensity;
                this.contents.config.lights.directional.intensity = this.contents.originalDirectionalIntensity;
                this.contents.config.lights.directional2.intensity = this.contents.originalDirectional2Intensity;
            }
            if (this.contents.lights) {
                const lightOpts = {
                    ambientEnabled: this.contents.config.lights.ambient.enabled,
                    ambientIntensity: this.contents.config.lights.ambient.intensity,
                    ambientColor: this.contents.config.lights.ambient.color,
                    directionalEnabled: this.contents.config.lights.directional.enabled,
                    directionalIntensity: this.contents.config.lights.directional.intensity,
                    directionalColor: this.contents.config.lights.directional.color,
                    directionalX: this.contents.config.lights.directional.position.x,
                    directionalY: this.contents.config.lights.directional.position.y,
                    directionalZ: this.contents.config.lights.directional.position.z,
                    directional2Enabled: this.contents.config.lights.directional2.enabled,
                    directional2Intensity: this.contents.config.lights.directional2.intensity,
                    directional2Color: this.contents.config.lights.directional2.color,
                    directional2X: this.contents.config.lights.directional2.position.x,
                    directional2Y: this.contents.config.lights.directional2.position.y,
                    directional2Z: this.contents.config.lights.directional2.position.z,
                };
                this.contents.lights.update(lightOpts);
            }
        });
        darkFolder.close();
    }

    lodFolder() {
        const lodFolder = this.datgui.addFolder('LOD (Level of Detail)');

        lodFolder.add(this.contents.config.lod, 'enabled').name('LOD enabled').onChange((v) => {
            if (!v) {
                // When disabling LOD, reset to default state
                this.contents._lastLodState = null;
            }
        });

        lodFolder.add(this.contents.config.lod, 'distance', 10, 200, 1).name('switch distance').onChange(() => {
            // Force re-evaluation on next frame
            this.contents._lastLodState = null;
        });

        lodFolder.close();
    }

    particlesFolder() {
        const particlesFolder = this.datgui.addFolder('Particles');

        // LOD Controls
        const lodFolder = particlesFolder.addFolder('LOD');
        lodFolder.add(this.contents.config.lod, 'particlesEnabled').name('enabled').onChange((v) => {
            if (!v) {
                // Reset to full quality immediately when disabled
                this.contents._lastParticlesLodState = null;
                if (this.contents.aquarium) {
                    this.contents.aquarium.setLODFactor(1.0);
                }
            }
        });
        lodFolder.add(this.contents.config.lod, 'particlesDistance', 10, 200, 1).name('distance').onChange(() => {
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

        // Sand Puffs
        const sandPuffs = particlesFolder.addFolder('Sand Puffs');
        sandPuffs.add(this.contents.aquarium, 'sandPuffCount', 10, 500, 10).name('particle count');
        sandPuffs.add(this.contents.aquarium, 'sandPuffSpeed', 0.1, 10.0, 0.1).name('initial speed');
        sandPuffs.add(this.contents.aquarium, 'sandPuffGravity', -5.0, 0.0, 0.1).name('gravity');
        sandPuffs.add(this.contents.aquarium, 'sandPuffLifetime', 0.1, 10.0, 0.1).name('lifetime');
        sandPuffs.add(this.contents.aquarium, 'sandPuffSize', 0.01, 0.5, 0.01).name('particle size');
        sandPuffs.close();

        particlesFolder.close();
    }


    collisionsFolder() {
        const collisionsFolder = this.datgui.addFolder('Collisions');

        collisionsFolder.add(this.contents.config.collisions, 'enabled').name('toggle collisions').onChange((v) => {
            this.contents.setCollisionsEnabled(v);
        });

        collisionsFolder.add(this.contents.config.collisions, 'submarineHelper').name('show sub collision').onChange((v) => {
            this.contents.setSubmarineCollisionHelperVisible(v);
        });

        collisionsFolder.add(this.contents.config.collisions, 'fishHelper').name('show fish collision').onChange((v) => {
            this.contents.setFishHelpersVisible(v);
        });

        collisionsFolder.add(this.contents.config.collisions, 'wallsHelper').name('show walls collision').onChange((v) => {
            this.contents.setWallsCollisionHelperVisible(v);
        });

        collisionsFolder.add(this.contents.config.collisions, 'groundHelper').name('show floor collision').onChange((v) => {
            this.contents.setGroundCollisionHelperVisible(v);
        });

        collisionsFolder.add(this.contents.config.collisions, 'waterHelper').name('show water collision').onChange((v) => {
            this.contents.setWaterCollisionHelperVisible(v);
        });

        collisionsFolder.add(this.contents.config.collisions, 'sharkHelper').name('show shark collision').onChange((v) => {
            this.contents.setSharkCollisionHelperVisible(v);
        });

        collisionsFolder.close();
    }

    /**
     * Initialize the gui interface
     */
    init() {
        this.axisFolder()
        this.cameraFolder()

        this.aquariumFolder()
        this.collisionsFolder()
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

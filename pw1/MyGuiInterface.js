import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { MyApp } from './MyApp.js';
import { MyContents } from './MyContents.js';

/**
    This class customizes the gui interface for the app
*/
class MyGuiInterface {

    /**
     * 
     * @param {MyApp} app The application object 
     */
    constructor(app) {
        this.app = app
        this.datgui = new GUI();
        this.contents = null
    }

    /**
     * Set the contents object
     * @param {MyContents} contents the contents objects 
     */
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
    boxFolder() { // add a folder to the gui interface for the box
        const boxFolder = this.datgui.addFolder('Box');
        // note that we are using a property from the contents object 
        boxFolder.add(this.contents, 'boxMeshSize', 0, 10).name("size").onChange(() => { this.contents.rebuildBox() });
        boxFolder.add(this.contents, 'boxEnabled', true).name("enabled");
        boxFolder.add(this.contents.boxDisplacement, 'x', -5, 5)
        boxFolder.add(this.contents.boxDisplacement, 'y', -5, 5)
        boxFolder.add(this.contents.boxDisplacement, 'z', -5, 5)
        boxFolder.close()
    }
    wallsFolder() {
        const wallsFolder = this.datgui.addFolder('Walls');
        wallsFolder.add(this.contents, 'wallsEnabled', true).name("enabled");
        wallsFolder.close()
    }
    tableFolder() {
        const tableFolder = this.datgui.addFolder('Table');
        tableFolder.add(this.contents, 'tableEnabled', true).name("enabled");
        // Add controllers to change table dimensions live
        // Ensure the contents.tableObject exists before adding controllers
        if (this.contents && this.contents.tableObject) {
            const tbl = this.contents.tableObject;
            // Width, Depth, Thickness, Leg Radius, Leg Height
            tableFolder.add(tbl, 'topWidth', 0.5, 10).name('top width').onChange(() => { tbl.updateLayout(); });
            tableFolder.add(tbl, 'topDepth', 0.5, 10).name('top depth').onChange(() => { tbl.updateLayout(); });
            tableFolder.add(tbl, 'legHeight', 0.1, 5).name('leg height').onChange(() => { tbl.updateLayout(); });
        }
        tableFolder.close()
    }
    textureFolder() {
        const textureFolder = this.datgui.addFolder('Textures');
        textureFolder.add(this.contents, 'floorWrapMode', ['Repeat', 'ClampToEdge']).name("Floor Wrap Mode").onChange((value) => {
            this.contents.updateFloorWrapMode(value)
        });
        textureFolder.add(this.contents, 'windowWrapMode', ['Repeat', 'ClampToEdge']).name("Window Wrap Mode").onChange((value) => {
            this.contents.updateWindowWrapMode(value)
        });
        textureFolder.add(this.contents, 'disableTextures').name("Disable Textures").onChange(() => {
            this.contents.toggleTextures()
        });
        textureFolder.close();
    }
    planeFolder() {
        const data = {
            'diffuse color': this.contents.diffusePlaneColor,
            'specular color': this.contents.specularPlaneColor,
        };

        // adds a folder to the gui interface for the plane
        const planeFolder = this.datgui.addFolder('Plane');
        planeFolder.addColor(data, 'diffuse color').onChange((value) => { this.contents.updateDiffusePlaneColor(value) });
        planeFolder.addColor(data, 'specular color').onChange((value) => { this.contents.updateSpecularPlaneColor(value) });
        planeFolder.add(this.contents, 'planeShininess', 0, 1000).name("shininess").onChange((value) => { this.contents.updatePlaneShininess(value) });
        planeFolder.close();
    }
    lightFolder() {// Super folder para todas as luzes
        const lightsFolder = this.datgui.addFolder('Lights');

        // --- Ambient Light Subfolder ---
        const ambientFolder = lightsFolder.addFolder('Ambient Light');
        const ambientControls = {
            enabled: this.contents.ambientLight ? this.contents.ambientLight.visible : true,
            intensity: this.contents.ambientLight ? this.contents.ambientLight.intensity : 8,
            color: this.contents.ambientLightColor
        };

        ambientFolder.add(ambientControls, 'enabled').name("Enabled").onChange((value) => {
            this.contents.setAmbientLightVisible(value);
        });
        ambientFolder.add(ambientControls, 'intensity', 0, 20).name("Intensity").onChange((value) => {
            this.contents.setAmbientLightIntensity(value);
        });
        ambientFolder.addColor(ambientControls, 'color').name("Color").onChange((value) => {
            this.contents.setAmbientLightColor(value);
        });
        ambientFolder.close();

        // --- Directional Light Subfolder ---
        const dirLightFolder = lightsFolder.addFolder('Directional Light');
        const dirControls = {
            enabled: this.contents.directionalLight ? this.contents.directionalLight.visible : true,
            intensity: this.contents.directionalLight ? this.contents.directionalLight.intensity : 2,
            posX: this.contents.directionalLight ? this.contents.directionalLight.position.x : 0,
            posY: this.contents.directionalLight ? this.contents.directionalLight.position.y : 10,
            posZ: this.contents.directionalLight ? this.contents.directionalLight.position.z : 0,
            targetX: this.contents.directionalLight && this.contents.directionalLight.target ? this.contents.directionalLight.target.position.x : 0,
            targetY: this.contents.directionalLight && this.contents.directionalLight.target ? this.contents.directionalLight.target.position.y : 0,
            targetZ: this.contents.directionalLight && this.contents.directionalLight.target ? this.contents.directionalLight.target.position.z : 0
        };

        dirLightFolder.add(dirControls, 'enabled').name("Enabled").onChange((value) => {
            if (this.contents.directionalLight) this.contents.directionalLight.visible = value;
        });
        dirLightFolder.add(dirControls, 'intensity', 0, 50).name("Intensity").onChange((value) => {
            this.contents.setDirectionalLightIntensity(value);
        });

        // Posição da Directional Light
        dirLightFolder.add(dirControls, 'posX', -20, 20).name("Position X").onChange((value) => {
            this.contents.setDirectionalLightPosition(value, dirControls.posY, dirControls.posZ);
        });
        dirLightFolder.add(dirControls, 'posY', 0, 20).name("Position Y").onChange((value) => {
            this.contents.setDirectionalLightPosition(dirControls.posX, value, dirControls.posZ);
        });
        dirLightFolder.add(dirControls, 'posZ', -20, 20).name("Position Z").onChange((value) => {
            this.contents.setDirectionalLightPosition(dirControls.posX, dirControls.posY, value);
        });

        // Target da Directional Light
        dirLightFolder.add(dirControls, 'targetX', -10, 10).name("Target X").onChange((value) => {
            this.contents.setDirectionalLightTarget(value, dirControls.targetY, dirControls.targetZ);
        });
        dirLightFolder.add(dirControls, 'targetY', -10, 10).name("Target Y").onChange((value) => {
            this.contents.setDirectionalLightTarget(dirControls.targetX, value, dirControls.targetZ);
        });
        dirLightFolder.add(dirControls, 'targetZ', -10, 10).name("Target Z").onChange((value) => {
            this.contents.setDirectionalLightTarget(dirControls.targetX, dirControls.targetY, value);
        });

        // Presets da Directional Light
        const dirPresets = {
            'Reset Light': () => {
                this.contents.setDirectionalLightIntensity(1);
                this.contents.setDirectionalLightPosition(0, 10, 0);
                this.contents.setDirectionalLightTarget(0, 0, 0);
                dirControls.intensity = 1;
                dirControls.posX = 0;
                dirControls.posY = 10;
                dirControls.posZ = 0;
                dirControls.targetX = 0;
                dirControls.targetY = 0;
                dirControls.targetZ = 0;
            },
            'Move to (5,10,2)': () => {
                this.contents.setDirectionalLightPosition(5, 10, 2);
                dirControls.posX = 5;
                dirControls.posY = 10;
                dirControls.posZ = 2;
            },
            'Target (1,0,1)': () => {
                this.contents.setDirectionalLightTarget(1, 0, 1);
                dirControls.targetX = 1;
                dirControls.targetY = 0;
                dirControls.targetZ = 1;
            }
        };
        Object.keys(dirPresets).forEach(key => {
            dirLightFolder.add(dirPresets, key);
        });
        dirLightFolder.close();

        // --- Spotlight Subfolder ---
        const spot = this.contents.spotLight || {};
        const spotLightFolder = lightsFolder.addFolder('Spotlight');
        const spotControls = {
            enabled: this.contents.spotLight ? this.contents.spotLight.visible : true,
            intensity: spot.intensity ?? 8,
            posY: (this.contents.spotLight && this.contents.spotLight.position) ? this.contents.spotLight.position.y : 10,
            targetY: (this.contents.spotLight && this.contents.spotLight.target) ? this.contents.spotLight.target.position.y : 0,
            distance: spot.distance ?? 14,
            penumbra: spot.penumbra ?? 0,
            decay: spot.decay ?? 0
        };

        spotLightFolder.add(spotControls, 'enabled').name('Enabled').onChange((v) => {
            this.contents.setSpotLightVisible(v);
        });

        spotLightFolder.add(spotControls, 'intensity', 0, 50).name('Intensity').onChange((v) => {
            this.contents.setSpotLightIntensity(v);
        });

        // Posição Y do Spotlight
        spotLightFolder.add(spotControls, 'posY', -10, 50).name('Position Y').onChange((v) => {
            this.contents.setSpotLightPositionY(v);
        });

        // Target Y do Spotlight
        spotLightFolder.add(spotControls, 'targetY', -10, 50).name('Target Y').onChange((v) => {
            this.contents.setSpotLightTargetY(v);
        });

        // Outros controles do Spotlight
        spotLightFolder.add(spotControls, 'distance', 0, 100).name('Distance').onChange((v) => {
            this.contents.setSpotLightDistance(v);
        });
        spotLightFolder.add(spotControls, 'penumbra', 0, 1, 0.01).name('Penumbra').onChange((v) => {
            this.contents.setSpotLightPenumbra(v);
        });
        spotLightFolder.add(spotControls, 'decay', 0, 2, 0.01).name('Decay').onChange((v) => {
            this.contents.setSpotLightDecay(v);
        });

        // Presets do Spotlight
        const spotPresets = {
            'Angle 35°': () => {
                this.contents.setSpotLightAngleDegrees(35);
            },
            'Penumbra 20%': () => {
                this.contents.setSpotLightPenumbra(0.2);
                spotControls.penumbra = 0.2;
            },
            'Penumbra 70%': () => {
                this.contents.setSpotLightPenumbra(0.7);
                spotControls.penumbra = 0.7;
            },
            'Penumbra 100%': () => {
                this.contents.setSpotLightPenumbra(1.0);
                spotControls.penumbra = 1.0;
            }
        };
        Object.keys(spotPresets).forEach(k => spotLightFolder.add(spotPresets, k));
        spotLightFolder.close();

        lightsFolder.close();
    }

    cameraFolder() {// adds a folder to the gui interface for the camera
        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', ['Perspective1', 'Left', 'Right', 'Top', 'Front', 'Back', 'Perspective2']).name("active camera");
        // note that we are using a property from the app 
        cameraFolder.add(this.app.activeCamera.position, 'x', 0, 10).name("x coord")
        cameraFolder.close()
    }

    /**
     * Initialize the gui interface
     */
    init() {

        this.boxFolder()
        this.wallsFolder()
        this.tableFolder()
        this.textureFolder()
        this.planeFolder()
        this.lightFolder()
        this.cameraFolder()
    }
}
export { MyGuiInterface };

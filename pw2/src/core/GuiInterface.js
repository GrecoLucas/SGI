import { App } from "./App.js";
import { GUI } from '../../../lib/jsm/libs/lil-gui.module.min.js';
import { Jellyfish } from "../objects/life/Jellyfish.js";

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

        aquariumFolder.add(this.contents, 'bubbleMachineEnabled', true).name('bubbles enabled').onChange((v) => {
            // Contents.update() will apply visibility on next frame, but we can apply immediately
            if (this.contents && this.contents.aquarium && this.contents.aquarium.bubbleMachine) {
                this.contents.aquarium.bubbleMachine.visible = !!v;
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
        const cameraNames = ['FreeFly', 'Underwater', 'Aquarium'];
        // create a proxy object so changing the dropdown triggers app logic
        const cameraProxy = { activeCamera: this.app.activeCameraName || 'FreeFly' };
        cameraFolder.add(cameraProxy, 'activeCamera', cameraNames).name('active camera').onChange((val) => {
            this.app.setActiveCamera(val);
        });

        // controls enable/disable
        cameraFolder.add(this.app.cameraOptions, 'controlsEnabled').name('controls enabled').onChange((v) => {
            if (this.app.controls) this.app.controls.enabled = !!v;
        });

        // underwater fog density 
        cameraFolder.add(this.app.cameraOptions, 'underwaterFogDensity', 0.0, 0.2, 0.005).name('underwater fog').onChange((v) => {
            // update scene fog if underwater is active
            const cam = this.app.activeCamera;
            if (cam && cam.userData && cam.userData.type === 'underwater') {
                const fog = this.app.scene.fog;
                // only FogExp2 has density — use bracket access to avoid static type errors
                if (fog && typeof fog['density'] !== 'undefined') fog['density'] = v;
            }
        });

        cameraFolder.close()
    }


    /**
     * Initialize the gui interface
     */
    init() {
        this.axisFolder()
        this.cameraFolder()
        this.aquariumFolder()
        this.lightFolder()
        this.renderingFolder()
    }
}
export { GuiInterface };
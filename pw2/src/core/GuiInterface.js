import { App } from "./App.js";
import { GUI } from '../../../lib/jsm/libs/lil-gui.module.min.js';
import { Contents } from "./Contents.js";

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

    auqariumFolder() {
        const aquariumFolder = this.datgui.addFolder('Aquarium');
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
        this.auqariumFolder()
    }
}
export { GuiInterface };
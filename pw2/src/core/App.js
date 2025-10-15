import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GuiInterface } from './GuiInterface.js';
import { Contents } from './Contents.js';
import { createFreeFlyCamera, createUnderwaterCamera, createAquariumCamera } from './Cameras.js';

/**
 * This class contains the application object
 */
class App {
    /**
     * the constructor
     */
    constructor() {
        this.scene = null
        this.stats = null

        // camera related attributes
        this.activeCamera = null
        this.activeCameraName = null
        this.lastCameraName = null
        this.cameras = []
        this.frustumSize = 20

        // other attributes
        this.renderer = null
        this.controls = null
        this.gui = null
        this.axis = null
        this._lastTime = null
        this.contents = null

        // options that the GUI can control
        this.cameraOptions = {
            controlsEnabled: true,
            underwaterFogDensity: 0.06
        }
    }
    /**
     * initializes the application
     */
    init() {

        // Create an empty scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x101010);

        this.stats = new Stats()
        this.stats.showPanel(1) // 0: fps, 1: ms, 2: mb, 3+: custom
        document.body.appendChild(this.stats.dom)

        this.initCameras();
        // default active camera
        this.setActiveCamera('FreeFly')

        // Create a renderer with Antialiasing
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setClearColor("#000000");

        // Configure renderer size
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        // Append Renderer to DOM
        document.getElementById("canvas").appendChild(this.renderer.domElement);

        // Create and initialize contents
        this.contents = new Contents(this);
        this.contents.init();

        // manage window resizes
        window.addEventListener('resize', this.onResize.bind(this), false);
    }

    /**
     * initializes all the cameras
     */
    initCameras() {
        const aspect = window.innerWidth / window.innerHeight;

        // Create specialized cameras using the camera factory helpers
        this.cameras['FreeFly'] = createFreeFlyCamera(aspect);
        this.cameras['Underwater'] = createUnderwaterCamera(aspect);
        this.cameras['Aquarium'] = createAquariumCamera(aspect);

        // ensure names are in sync
        Object.values(this.cameras).forEach((c) => { if (!c.name) c.name = 'camera' });

    }

    /**
     * sets the active camera by name
     * @param {String} cameraName 
     */
    setActiveCamera(cameraName) {
        this.activeCameraName = cameraName
        this.activeCamera = this.cameras[this.activeCameraName]
    }

    /**
     * updates the active camera if required
     * this function is called in the render loop
     * when the active camera name changes
     * it updates the active camera and the controls
     */
    updateCameraIfRequired() {

        // camera changed?
        if (this.lastCameraName !== this.activeCameraName) {
            this.lastCameraName = this.activeCameraName;
            this.activeCamera = this.cameras[this.activeCameraName]
            document.getElementById("camera").innerHTML = this.activeCameraName

            // call on resize to update the camera aspect ratio
            // among other things
            this.onResize()

            // are the controls yet?
            if (this.controls === null) {
                // Orbit controls allow the camera to orbit around a target.
                this.controls = new OrbitControls(this.activeCamera, this.renderer.domElement);
                this.controls.enableZoom = true;
                this.controls.update();
            }
            else {
                this.controls.object = this.activeCamera
            }

            const camType = this.activeCamera.userData && this.activeCamera.userData.type ? this.activeCamera.userData.type : null;
            if (camType === 'underwater') {
                // create exponential fog to simulate murkiness underwater
                this.scene.fog = new THREE.FogExp2(0x0f4c81, this.cameraOptions.underwaterFogDensity);
                // slightly bluish background while underwater
                this.scene.background = new THREE.Color(0x041630);
            } else {
                // clear fog for other cameras
                this.scene.fog = null;
                this.scene.background = new THREE.Color(0x101010);
            }

            // enable/disable controls depending on camera and user option
            const fixed = this.activeCamera.userData && this.activeCamera.userData.fixed;
            const controlsEnabled = !!this.cameraOptions.controlsEnabled && !fixed;
            if (this.controls) this.controls.enabled = controlsEnabled;
        }
    }

    /**
     * the window resize handler
     */
    onResize() {
        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            this.activeCamera.aspect = window.innerWidth / window.innerHeight;
            this.activeCamera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        }
    }


    /**
     * @param {GuiInterface} gui the gui interface object
     */
    setGui(gui) {
        this.gui = gui
    }

    /**
    * the main render function. Called in a requestAnimationFrame loop
    */
    render() {
        this.stats.begin()
        this.updateCameraIfRequired()

        // Update contents
        if (this.contents) {
            this.contents.update();
        }

        // required if controls.enableDamping or controls.autoRotate are set to true
        if (this.controls && this.controls.enabled) this.controls.update();

        // render the scene
        this.renderer.render(this.scene, this.activeCamera);

        // subsequent async calls to the render loop
        requestAnimationFrame(this.render.bind(this));

        this.lastCameraName = this.activeCameraName
        this.stats.end()
    }
}


export { App };
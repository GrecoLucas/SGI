import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { MyApp } from './MyApp.js';
import { MyContents } from './MyContents.js';

/**
    This class customizes the gui interface for the app
*/
class MyGuiInterface  {

    /**
     * 
     * @param {MyApp} app The application object 
     */
    constructor(app) {
        this.app = app
        this.datgui =  new GUI();
        this.contents = null
    }

    /**
     * Set the contents object
     * @param {MyContents} contents the contents objects 
     */
    setContents(contents) {
        this.contents = contents
    }

    /**
     * Initialize the gui interface
     */
    init() {

        const axisFolder = this.datgui.addFolder( 'Axis' );
        axisFolder.add(this.contents, 'axisEnabled', true).name("enabled").onChange( (value) => { 
            if (this.contents.axis) this.contents.axis.visible = value
        });

        // add a folder to the gui interface for the box
        const boxFolder = this.datgui.addFolder( 'Box' );
        // note that we are using a property from the contents object 
        boxFolder.add(this.contents, 'boxMeshSize', 0, 10).name("size").onChange( () => { this.contents.rebuildBox() } );
        boxFolder.add(this.contents, 'boxEnabled', true).name("enabled");
        boxFolder.add(this.contents.boxDisplacement, 'x', -5, 5)
        boxFolder.add(this.contents.boxDisplacement, 'y', -5, 5)
        boxFolder.add(this.contents.boxDisplacement, 'z', -5, 5)
        boxFolder.close()
        
        const wallsFolder = this.datgui.addFolder( 'Walls' );
        wallsFolder.add(this.contents, 'wallsEnabled', true).name("enabled");
        wallsFolder.close()
        const tableFolder = this.datgui.addFolder( 'Table' );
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

        const textureFolder = this.datgui.addFolder( 'Textures' );
        textureFolder.add(this.contents, 'floorWrapMode', ['Repeat', 'ClampToEdge']).name("Floor Wrap Mode").onChange( (value) => { 
            this.contents.updateFloorWrapMode(value) 
        });
        textureFolder.add(this.contents, 'windowWrapMode', ['Repeat', 'ClampToEdge']).name("Window Wrap Mode").onChange( (value) => { 
            this.contents.updateWindowWrapMode(value) 
        });
        textureFolder.add(this.contents, 'disableTextures').name("Disable Textures").onChange( () => { 
            this.contents.toggleTextures() 
        });
        textureFolder.close();
        
        const data = {  
            'diffuse color': this.contents.diffusePlaneColor,
            'specular color': this.contents.specularPlaneColor,
        };

        // adds a folder to the gui interface for the plane
        const planeFolder = this.datgui.addFolder( 'Plane' );
        planeFolder.addColor( data, 'diffuse color' ).onChange( (value) => { this.contents.updateDiffusePlaneColor(value) } );
        planeFolder.addColor( data, 'specular color' ).onChange( (value) => { this.contents.updateSpecularPlaneColor(value) } );
        planeFolder.add(this.contents, 'planeShininess', 0, 1000).name("shininess").onChange( (value) => { this.contents.updatePlaneShininess(value) } );
        planeFolder.close();
        // adds a folder to the gui interface for the directional light
        const lightFolder = this.datgui.addFolder('Directional Light');
        
        // Light enable/disable and intensity controls
        lightFolder.add({ enabled: true }, 'enabled').name("Enabled").onChange((value) => {
            this.contents.directionalLight.visible = value;
        });
        
        lightFolder.add({ intensity: 15 }, 'intensity', 0, 50).name("Intensity").onChange((value) => {
            this.contents.setDirectionalLightIntensity(value);
        });
        
        // Light position controls
        const lightPositionFolder = lightFolder.addFolder('Position');
        lightPositionFolder.add({ x: 0 }, 'x', -20, 20).name("X").onChange((value) => {
            this.contents.setDirectionalLightPosition(value, this.contents.directionalLight.position.y, this.contents.directionalLight.position.z);
        });
        lightPositionFolder.add({ y: 10 }, 'y', 0, 20).name("Y").onChange((value) => {
            this.contents.setDirectionalLightPosition(this.contents.directionalLight.position.x, value, this.contents.directionalLight.position.z);
        });
        lightPositionFolder.add({ z: 0 }, 'z', -20, 20).name("Z").onChange((value) => {
            this.contents.setDirectionalLightPosition(this.contents.directionalLight.position.x, this.contents.directionalLight.position.y, value);
        });
        
        // Light target controls
        const lightTargetFolder = lightFolder.addFolder('Target');
        lightTargetFolder.add({ x: 0 }, 'x', -10, 10).name("Target X").onChange((value) => {
            this.contents.setDirectionalLightTarget(value, this.contents.directionalLight.target.position.y, this.contents.directionalLight.target.position.z);
        });
        lightTargetFolder.add({ y: 0 }, 'y', -10, 10).name("Target Y").onChange((value) => {
            this.contents.setDirectionalLightTarget(this.contents.directionalLight.target.position.x, value, this.contents.directionalLight.target.position.z);
        });
        lightTargetFolder.add({ z: 0 }, 'z', -10, 10).name("Target Z").onChange((value) => {
            this.contents.setDirectionalLightTarget(this.contents.directionalLight.target.position.x, this.contents.directionalLight.target.position.y, value);
        });
        
        // Quick preset buttons
        const presets = {
            'Reset Light': () => {
                this.contents.setDirectionalLightIntensity(1);
                this.contents.setDirectionalLightPosition(0, 10, 0);
                this.contents.setDirectionalLightTarget(0, 0, 0);
            },
            'Move to (5,10,2)': () => {
                this.contents.setDirectionalLightPosition(5, 10, 2);
            },
            'Target (1,0,1)': () => {
                this.contents.setDirectionalLightTarget(1, 0, 1);
            }
        };
        
        Object.keys(presets).forEach(key => {
            lightFolder.add(presets, key);
        });

        lightFolder.close();

        const spot = this.contents.spotLight || {};
        const spotFolder = this.datgui.addFolder('Spotlight');

        // Spotlight enable/disable and intensity controls
        spotFolder.add({ enabled: this.contents.spotLight ? !!this.contents.spotLight.visible : true }, 'enabled').name('Enabled').onChange((v) => {
            this.contents.setSpotLightVisible(v);
        });
        
        spotFolder.add({ intensity: spot.intensity ?? 15 }, 'intensity', 0, 50).name('Intensity').onChange((v) => {
            this.contents.setSpotLightIntensity(v);
        });
    
        spotFolder.add({ distance: spot.distance ?? 14 }, 'distance', 0, 100).name('Distance').onChange((v) => {
            this.contents.setSpotLightDistance(v);
        });
        spotFolder.add({ penumbra: spot.penumbra ?? 0 }, 'penumbra', 0, 1, 0.01).name('Penumbra').onChange((v) => {
            this.contents.setSpotLightPenumbra(v);
        });
        spotFolder.add({ decay: spot.decay ?? 0 }, 'decay', 0, 2, 0.01).name('Decay').onChange((v) => {
            this.contents.setSpotLightDecay(v);
        });

        // Y coordinate position and target Y
        const posY = (this.contents.spotLight && this.contents.spotLight.position) ? this.contents.spotLight.position.y : 10;
        spotFolder.add({ y: posY }, 'y', -10, 50).name('Position Y').onChange((v) => {
            this.contents.setSpotLightPositionY(v);
        });
        const tgtY = (this.contents.spotLight && this.contents.spotLight.target) ? this.contents.spotLight.target.position.y : 0;
        spotFolder.add({ ty: tgtY }, 'ty', -10, 50).name('Target Y').onChange((v) => {
            this.contents.setSpotLightTargetY(v);
        });

        // Spotlight presets (angle + penumbra quick tests)
        const spotPresets = {
            'Angle 35°': () => { this.contents.setSpotLightAngleDegrees(35); },
            'Penumbra 20%': () => { this.contents.setSpotLightPenumbra(0.2); },
            'Penumbra 70%': () => { this.contents.setSpotLightPenumbra(0.7); },
            'Penumbra 100%': () => { this.contents.setSpotLightPenumbra(1.0); }
        };
        Object.keys(spotPresets).forEach(k => spotFolder.add(spotPresets, k));
        spotFolder.close();


        // adds a folder to the gui interface for the camera
        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', [ 'Perspective1', 'Left', 'Right', 'Top', 'Front', 'Back', 'Perspective2' ] ).name("active camera");
        // note that we are using a property from the app 
        cameraFolder.add(this.app.activeCamera.position, 'x', 0, 10).name("x coord")
        cameraFolder.close()
    }
}

export { MyGuiInterface };
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { createAquariumCamera, createFreeFlyCamera, createUnderwaterCamera } from './Cameras.js';

export class CameraManager {
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;

        this.cameras = {};
        this.activeCamera = null;
        this.activeCameraName = null;
        this.lastCameraName = null;

        this.controls = null;

        // Options
        this.options = {
            controlsEnabled: true,
            underwaterFogDensity: 0.02
        };

        // DoF params
        this.dofParams = {
            focus: 50.0,
            aperture: 0.0001,
            maxblur: 0.0005
        };

        // Post-processing
        this.composer = null;
        this.renderPass = null;
        this.bokehPass = null;

        this.aquarium = null; // To be set later
    }

    init() {
        const aspect = window.innerWidth / window.innerHeight;

        // Create cameras
        this.cameras['FreeFly'] = createFreeFlyCamera(aspect);
        this.cameras['Underwater'] = createUnderwaterCamera(aspect);
        this.cameras['Aquarium'] = createAquariumCamera(aspect);

        // Ensure names
        Object.values(this.cameras).forEach((c) => { if (!c.name) c.name = 'camera' });

        // Set default
        this.setActiveCamera('FreeFly');

        // Init Post-processing for DoF
        this.initPostProcessing();
    }

    initPostProcessing() {
        this.composer = new EffectComposer(this.renderer);
        this.renderPass = new RenderPass(this.scene, this.cameras['FreeFly']);
        this.composer.addPass(this.renderPass);

        this.bokehPass = new BokehPass(this.scene, this.cameras['FreeFly'], {
            focus: this.dofParams.focus,
            aperture: this.dofParams.aperture,
            maxblur: this.dofParams.maxblur
        });
        this.composer.addPass(this.bokehPass);

        const outputPass = new OutputPass();
        this.composer.addPass(outputPass);
    }

    setAquarium(aquarium) {
        this.aquarium = aquarium;
    }

    setActiveCamera(cameraName) {
        this.activeCameraName = cameraName;
        this.activeCamera = this.cameras[this.activeCameraName];
    }

    update() {
        // Handle camera switching logic
        if (this.lastCameraName !== this.activeCameraName) {
            this.lastCameraName = this.activeCameraName;
            this.activeCamera = this.cameras[this.activeCameraName];

            // Update UI if exists
            const camUi = document.getElementById("camera");
            if (camUi) camUi.innerHTML = this.activeCameraName;

            this.onResize();

            // Controls
            if (this.controls === null) {
                this.controls = new OrbitControls(this.activeCamera, this.renderer.domElement);
                this.controls.enableZoom = true;
                this.controls.update();
            } else {
                this.controls.object = this.activeCamera;
            }

            // Initial setup for specific cameras
            const camType = this.activeCamera.userData?.type;
            if (camType === 'underwater') {
                // The underwater camera has fixed fog/background logic in the original code
                // We will handle dynamic underwater logic in checkUnderwaterEffect()
            }

            // Enable/disable controls
            const fixed = this.activeCamera.userData?.fixed;
            const controlsEnabled = !!this.options.controlsEnabled && !fixed;
            if (this.controls) this.controls.enabled = controlsEnabled;
        }

        // Update controls
        if (this.controls && this.controls.enabled) {
            this.controls.update();
        }

        // Check underwater effect
        this.checkUnderwaterEffect();

        // Clamp underwater camera if needed
        this.clampUnderwaterCamera();

        // Update DoF uniforms if FreeFly
        if (this.activeCameraName === 'FreeFly' && this.bokehPass) {
            this.bokehPass.uniforms['focus'].value = this.dofParams.focus;
            this.bokehPass.uniforms['aperture'].value = this.dofParams.aperture;
            this.bokehPass.uniforms['maxblur'].value = this.dofParams.maxblur;
        }
    }

    checkUnderwaterEffect() {
        let isUnderwater = false;

        // 1. If explicitly the 'Underwater' camera
        if (this.activeCamera.userData?.type === 'underwater') {
            isUnderwater = true;
        }
        // 2. If FreeFly camera is inside the aquarium
        else if (this.activeCameraName === 'FreeFly' && this.aquarium) {
            isUnderwater = this.isCameraInsideAquarium(this.activeCamera);
        }

        if (isUnderwater) {
            if (!this.scene.fog) {
                this.scene.fog = new THREE.FogExp2(0x0f4c81, this.options.underwaterFogDensity);
                this.scene.background = new THREE.Color(0x041630);
            } else {
                // Update density
                this.scene.fog.density = this.options.underwaterFogDensity;
            }
        } else {
            if (this.scene.fog) {
                this.scene.fog = null;
                this.scene.background = new THREE.Color(0x101010);
            }
        }
    }

    isCameraInsideAquarium(camera) {
        if (!this.aquarium || !this.aquarium.group) return false;

        const aq = this.aquarium;
        const apos = aq.group.position;
        // Assuming uniform scale for simplicity or taking max
        const scale = aq.group.scale || { x: 1, y: 1, z: 1 };

        // Calculate bounds in world space
        // Aquarium is centered at apos, but check Aquarium.js logic
        // In Aquarium.js:
        // minX = apos.x - halfW + thickness
        // etc.

        const halfW = (aq.width * scale.x) / 2;
        const halfD = (aq.depth * scale.z) / 2;
        const thickness = aq.thickness * ((scale.x + scale.y + scale.z) / 3); // Approx thickness in world

        // We want to check if camera is INSIDE the water volume
        // Water starts at y = thickness (local)
        // Water height = height - thickness - 0.2

        const minX = apos.x - halfW + thickness;
        const maxX = apos.x + halfW - thickness;
        const minY = apos.y + thickness; // Assuming apos.y is bottom? No, Aquarium.js builds walls around 0,0,0?
        // Let's re-read Aquarium.js
        // buildWalls: y position is calculated.
        // buildBottom: position.set(0, thickness/2, 0)
        // It seems the aquarium group origin is at the bottom center of the aquarium?
        // Let's check App.js usage or Aquarium.js build logic.
        // Aquarium.js: this.group.add(...)
        // buildBottom: y = thickness/2. So bottom is at 0 locally?
        // buildWater: y = t + waterHeight/2.

        // So local Y=0 is the bottom of the aquarium frame.
        // Water is from Y=thickness to Y=thickness+waterHeight.

        const waterHeight = Math.max(0, aq.height - aq.thickness - 0.2);
        const maxY = apos.y + aq.thickness + waterHeight;

        const camPos = camera.position;

        return (
            camPos.x > minX && camPos.x < maxX &&
            camPos.y > (apos.y + thickness) && camPos.y < maxY &&
            camPos.z > apos.z - halfD + thickness && camPos.z < apos.z + halfD - thickness
        );
    }

    clampUnderwaterCamera() {
        const camType = this.activeCamera.userData?.type;
        if (camType === 'underwater' && this.aquarium) {
            const aq = this.aquarium;
            const apos = aq.group.position;
            const scale = aq.group.scale || { x: 1, y: 1, z: 1 };

            const halfW = (aq.width * scale.x) / 2;
            const halfD = (aq.depth * scale.z) / 2;
            const thickness = aq.thickness * ((scale.x + scale.y + scale.z) / 3);

            const minX = apos.x - halfW + thickness;
            const maxX = apos.x + halfW - thickness;
            const minY = apos.y + thickness;
            const maxY = apos.y + (aq.height * scale.y) - thickness;
            const minZ = apos.z - halfD + thickness;
            const maxZ = apos.z + halfD - thickness;

            this.activeCamera.position.x = Math.max(minX, Math.min(maxX, this.activeCamera.position.x));
            this.activeCamera.position.y = Math.max(minY, Math.min(maxY, this.activeCamera.position.y));
            this.activeCamera.position.z = Math.max(minZ, Math.min(maxZ, this.activeCamera.position.z));
        }
    }

    onResize() {
        if (this.activeCamera) {
            this.activeCamera.aspect = window.innerWidth / window.innerHeight;
            this.activeCamera.updateProjectionMatrix();
        }
        if (this.composer) {
            this.composer.setSize(window.innerWidth, window.innerHeight);
        }
    }

    render() {
        if (this.activeCameraName === 'FreeFly' && this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.activeCamera);
        }
    }

    printCameraInfo() {
        if (this.activeCamera) {
            console.log(this.activeCamera.position.x, this.activeCamera.position.y, this.activeCamera.position.z);
            console.log(this.activeCamera.rotation.x, this.activeCamera.rotation.y, this.activeCamera.rotation.z);
            console.log(this.activeCamera.quaternion.x, this.activeCamera.quaternion.y, this.activeCamera.quaternion.z, this.activeCamera.quaternion.w);
        }
    }
}

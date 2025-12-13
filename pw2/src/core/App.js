import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import Stats from 'three/addons/libs/stats.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createAquariumCamera, createFreeFlyCamera, createUnderwaterCamera } from './Cameras.js';
import { Contents } from './Contents.js';
import { GuiInterface } from './GuiInterface.js';
import { PeriscopeHUD } from '../objects/submarine/PeriscopeHud.js';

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

        // Periscope HUD
        this.periscopeHUD = null

        // Post-processing
        this.composer = null
        this.renderPass = null
        this.bokehPass = null

        // options that the GUI can control
        this.cameraOptions = {
            controlsEnabled: true,
            underwaterFogDensity: 0.020,
            dofEnabled: false,
            dofFocus: 11.0,
            dofAperture: 0.00020,
            dofMaxBlur: 0.0075
        }

        // Picking
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.selectionHelper = null;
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

        // Enable shadows
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Configure renderer size
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        // Setup post-processing
        this.setupPostProcessing();

        // Append Renderer to DOM
        document.getElementById("canvas").appendChild(this.renderer.domElement);

        // Create and initialize contents
        this.contents = new Contents(this);
        this.contents.init();

        // manage window resizes
        window.addEventListener('resize', this.onResize.bind(this), false);

        // Mouse picking
        window.addEventListener('pointerdown', this.onPointerDown.bind(this));

        this.clock = new THREE.Clock();
    }

    onPointerDown(event) {
        // If raycasting is disabled via GUI/Contents, do nothing
        if (!this.contents || this.contents.raycastingEnabled === false) {
            return;
        }

        // Calculate mouse position in normalized device coordinates
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.activeCamera);

        let intersects = [];
        if (this.contents && this.contents.useBVH && this.contents.bvh && this.contents.bvh.root) {
            // Use BVH for picking
            intersects = this.contents.bvh.raycast(this.raycaster);
        } else {
            // Brute force picking
            intersects = this.raycaster.intersectObjects(this.scene.children, true);
        }

        if (intersects.length > 0) {
            // Find the first object that is a Mesh or has a Mesh child
            // The BVH returns the object itself (which might be a Group like ComplexFish)
            // The standard raycaster returns intersections with Meshes

            let hitObject = null;

            if (this.contents && this.contents.useBVH && this.contents.bvh && this.contents.bvh.root) {
                // BVH returns the object directly (e.g. ComplexFish instance)
                if (intersects.length > 0) {
                    hitObject = intersects[0].object;
                }
            } else {
                // Standard raycaster returns { object: Mesh, ... }
                const hit = intersects.find(i => i.object.isMesh);
                if (hit) {
                    // Traverse up to find a meaningful parent
                    let obj = hit.object;
                    while (obj.parent && obj.parent !== this.scene && obj.parent.type !== 'Scene') {
                        // FIX: Check for userData.radius (our collision flag) OR specific class names
                        // This ensures Rocks, Corals, Plants are also selectable
                        if (obj.userData.radius !== undefined ||
                            ['ComplexFish', 'Submarine', 'Jellyfish', 'Coral1', 'Coral2', 'Plant1', 'Plant2', 'Rock1', 'Rock2'].includes(obj.constructor.name)) {
                            break;
                        }
                        obj = obj.parent;
                    }
                    hitObject = obj;
                }
            }

            if (hitObject) {
                this.selectObject(hitObject);
            } else {
                this.deselectObject();
            }
        } else {
            this.deselectObject();
        }
    }

    selectObject(object) {
        if (this.selectedObject === object) return;

        this.deselectObject();

        this.selectedObject = object;
        console.log("Selected:", object);

        // Create a visual helper
        this.selectionHelper = new THREE.BoxHelper(object, 0xffff00);
        this.scene.add(this.selectionHelper);

        // Recursive highlight for all child meshes
        object.traverse((child) => {
            if (child.isMesh && child.material) {
                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach(mat => {
                    if (mat.emissive) {
                        // Handle shared materials safely
                        mat.userData = mat.userData || {};
                        if (!mat.userData.isHighlighted) {
                            mat.userData.originalEmissive = mat.emissive.clone();
                            mat.userData.isHighlighted = true;
                            mat.emissive.setHex(0x555555);
                        }
                    }
                });
            }
        });
    }

    deselectObject() {
        if (this.selectedObject) {
            // Restore material recursively
            this.selectedObject.traverse((child) => {
                if (child.isMesh && child.material) {
                    const materials = Array.isArray(child.material) ? child.material : [child.material];
                    materials.forEach(mat => {
                        if (mat.userData && mat.userData.isHighlighted) {
                            mat.emissive.copy(mat.userData.originalEmissive);
                            mat.userData.isHighlighted = false;
                            delete mat.userData.originalEmissive;
                        }
                    });
                }
            });
            this.selectedObject = null;
        }

        if (this.selectionHelper) {
            this.scene.remove(this.selectionHelper);
            this.selectionHelper.dispose();
            this.selectionHelper = null;
        }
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




        this.printCameraInfo();
    }

    printCameraInfo() {
        console.log(this.cameras['FreeFly'].position.x, this.cameras['FreeFly'].position.y, this.cameras['FreeFly'].position.z);
        console.log(this.cameras['FreeFly'].rotation.x, this.cameras['FreeFly'].rotation.y, this.cameras['FreeFly'].rotation.z);
        console.log(this.cameras['FreeFly'].quaternion.x, this.cameras['FreeFly'].quaternion.y, this.cameras['FreeFly'].quaternion.z, this.cameras['FreeFly'].quaternion.w);

    }

    /**
     * sets the active camera by name
     * @param {String} cameraName 
     */
    setActiveCamera(cameraName) {
        this.activeCameraName = cameraName
        this.activeCamera = this.cameras[this.activeCameraName]

        const camType = this.activeCamera.userData && this.activeCamera.userData.type ? this.activeCamera.userData.type : null;

        if (this.contents && this.contents.submarine) {

            const submarineFogEnabled = (camType !== 'submarine');
            this.contents.submarine.setMaterialFog(submarineFogEnabled);
        }

        if (camType === 'underwater' || camType === 'submarine') {
            this.scene.fog = new THREE.FogExp2(0x0a2e3d, this.cameraOptions.underwaterFogDensity);
        } else {
            this.scene.fog = null;
        }

        if (this.controls) {
            this.controls.update();
        }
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

            // Dispose old periscope HUD if switching away from periscope camera
            if (this.periscopeHUD && this.activeCamera?.userData?.useHUD !== true) {
                this.periscopeHUD.dispose();
                this.periscopeHUD = null;
            }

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



            if (camType === 'underwater' || camType === 'submarine') {
                // create exponential fog to simulate murkiness underwater
                this.scene.fog = new THREE.FogExp2(0x0f4c81, this.cameraOptions.underwaterFogDensity);
                // slightly bluish background while underwater
                this.scene.background = new THREE.Color(0x041630);
                // if we have an aquarium, try to look at its center
                const aqGroup = this.contents?.aquarium?.group;
                if (aqGroup) {
                    aqGroup.updateMatrixWorld(true);
                    // Compute bounding box safely — some objects may have undefined geometry
                    let target = aqGroup.position.clone();
                    this.activeCamera.userData = this.activeCamera.userData || {};
                    this.activeCamera.userData.target = target.clone();
                    this.activeCamera.lookAt(target);
                    if (this.controls) { this.controls.target.copy(target); this.controls.update(); }
                }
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

    updateFishGeometry() {
        if (this.contents) {
            // Call a new method on your Contents class
            this.contents.updateFishGeometry();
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

            // Update composer size
            if (this.composer) {
                this.composer.setSize(window.innerWidth, window.innerHeight);
            }

            // Update periscope HUD if it exists
            if (this.periscopeHUD) {
                this.periscopeHUD.setSize(window.innerWidth, window.innerHeight);
            }
        }
    }


    /**
     * Setup post-processing effects
     */
    setupPostProcessing() {
        this.composer = new EffectComposer(this.renderer);

        // Render pass
        this.renderPass = new RenderPass(this.scene, this.activeCamera);
        this.composer.addPass(this.renderPass);

        // Bokeh (Depth of Field) pass
        this.bokehPass = new BokehPass(this.scene, this.activeCamera, {
            focus: this.cameraOptions.dofFocus,
            aperture: this.cameraOptions.dofAperture,
            maxblur: this.cameraOptions.dofMaxBlur
        });
        this.bokehPass.enabled = false;

        // Output pass to handle color space and tone mapping correctly
        const outputPass = new OutputPass();
        this.composer.addPass(outputPass);
        this.composer.addPass(this.bokehPass);
    }

    /**
     * Update post-processing passes with current camera and settings
     */
    updatePostProcessing() {
        if (!this.composer) return;

        // Update camera references
        if (this.renderPass && 'camera' in this.renderPass) {
            this.renderPass.camera = this.activeCamera;
        }
        if (this.bokehPass && 'camera' in this.bokehPass) {
            this.bokehPass.camera = this.activeCamera;
        }

        // Update bokeh parameters
        if (this.bokehPass) {
            const camType = this.activeCamera?.userData?.type;
            this.bokehPass.enabled = this.cameraOptions.dofEnabled && (camType === 'freefly' || camType === 'underwater');
            this.bokehPass.uniforms['focus'].value = this.cameraOptions.dofFocus;
            this.bokehPass.uniforms['aperture'].value = this.cameraOptions.dofAperture;
            this.bokehPass.uniforms['maxblur'].value = this.cameraOptions.dofMaxBlur;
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
        this.stats.begin();

        this.updateCameraIfRequired()

        // Get delta time (time since last frame) and elapsed time (total time)
        const delta = this.clock.getDelta();
        const elapsedTime = this.clock.getElapsedTime();

        // Update contents
        if (this.contents) {
            this.contents.update(delta, elapsedTime);
        }

        // required if controls.enableDamping or controls.autoRotate are set to true
        if (this.controls && this.controls.enabled) this.controls.update();

        this.contents.aquarium.updateWater(elapsedTime);

        // clamp underwater camera to stay within aquarium bounds
        const camType = this.activeCamera && this.activeCamera.userData ? this.activeCamera.userData.type : null;
        if (camType === 'underwater' && this.contents && this.contents.aquarium) {
            const aquarium = this.contents.aquarium;
            const apos = aquarium.group.position;
            // account for aquarium group scale (may be uniform or non-uniform)
            const scale = aquarium.group.scale || { x: 1, y: 1, z: 1 };
            const halfW = (aquarium.width * scale.x) / 2;
            const halfD = (aquarium.depth * scale.z) / 2;
            const thickness = aquarium.thickness * ((scale.x + scale.y + scale.z) / 3);

            const minX = apos.x - halfW + thickness;
            const maxX = apos.x + halfW - thickness;
            const minY = apos.y + thickness;
            const maxY = apos.y + (aquarium.height * scale.y) - thickness;
            const minZ = apos.z - halfD + thickness;
            const maxZ = apos.z + halfD - thickness;

            this.activeCamera.position.x = Math.max(minX, Math.min(maxX, this.activeCamera.position.x));
            this.activeCamera.position.y = Math.max(minY, Math.min(maxY, this.activeCamera.position.y));
            this.activeCamera.position.z = Math.max(minZ, Math.min(maxZ, this.activeCamera.position.z));
        }
        // Update SubmarineInfo DOM with submarine world coordinates (if available)
        const subInfoEl = document.getElementById('SubmarineInfo');
        if (subInfoEl) {
            const sub = this.contents && this.contents.submarine ? this.contents.submarine : null;
            if (sub) {
                const worldPos = new THREE.Vector3();
                if (typeof sub.getWorldPosition === 'function') {
                    sub.getWorldPosition(worldPos);
                } else if (sub.position) {
                    worldPos.copy(sub.position);
                }
                const x = worldPos.x.toFixed(2);
                const y = worldPos.y.toFixed(2);
                const z = worldPos.z.toFixed(2);
                subInfoEl.innerText = `Submarine (${x}, ${y}, ${z})`;
            } else {
                subInfoEl.innerText = '';
            }
        }

        // Dynamic fog control for submarine camera based on water level
        if (this.activeCamera && this.activeCamera.userData?.type === 'submarine') {
            const submarine = this.contents?.submarine;
            if (submarine) {
                const waterLevel = 50;
                const submarineY = submarine.position.y;

                // Disable fog above water, enable below water
                if (submarineY > waterLevel && this.scene.fog) {
                    this.scene.fog = null;
                } else if (submarineY <= waterLevel && !this.scene.fog) {
                    this.scene.fog = new THREE.FogExp2(0x0a2e3d, this.cameraOptions.underwaterFogDensity);
                }
            }
        }

        // Update post-processing
        this.updatePostProcessing();

        // Check if we should use the periscope HUD
        const useHUD = this.activeCamera?.userData?.useHUD === true;
        const useDoF = this.cameraOptions.dofEnabled && (camType === 'freefly' || camType === 'underwater');

        if (useHUD) {
            // Initialize periscope HUD if needed
            if (!this.periscopeHUD) {
                this.periscopeHUD = new PeriscopeHUD(
                    this.renderer,
                    this.scene,
                    this.activeCamera
                );
            }

            // Update Text with Submarine Position
            if (this.contents && this.contents.submarine) {
                const sub = this.contents.submarine;
                const pos = new THREE.Vector3();
                if (typeof sub.getWorldPosition === 'function') {
                    sub.getWorldPosition(pos);
                } else if (sub.position) {
                    pos.copy(sub.position);
                }
                const formatCoord = (val) => {
                    const str = val.toFixed(1);
                    return str.padStart(6, ' '); // Pad to 6 chars (e.g., " 22.9" or "-22.9")
                };
                const textX = `X:${formatCoord(pos.x)}`;
                const textY = `Y:${formatCoord(pos.y)}`;
                const textZ = `Z:${formatCoord(pos.z)}`;

                this.periscopeHUD.updateText(textX, textY, textZ);
            }

            // Render with HUD shader
            this.periscopeHUD.render();
        } else if (useDoF && this.composer) {
            // Render with depth of field effect
            this.composer.render();
        } else {
            // Normal rendering
            this.renderer.render(this.scene, this.activeCamera);
        }

        this.scene.traverse(obj => {
            if (obj instanceof THREE.LOD) obj.update(this.activeCamera);
        });

        // subsequent async calls to the render loop
        requestAnimationFrame(this.render.bind(this));

        this.lastCameraName = this.activeCameraName
        this.stats.end()
    }
}


export { App };

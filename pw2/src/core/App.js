import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { CameraManager } from './CameraManager.js';
import { Contents } from './Contents.js';
import { GuiInterface } from './GuiInterface.js';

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

        // Camera Manager
        this.cameraManager = null

        // other attributes
        this.renderer = null
        this.gui = null
        this.axis = null
        this._lastTime = null
        this.contents = null

        // options that the GUI can control
        this.cameraOptions = {
            controlsEnabled: true,
            underwaterFogDensity: 0.020,
            dofEnabled: true,
            dofFocus: 11.0,
            dofAperture: 0.00020,
            dofMaxBlur: 0.0075,
            outputPassEnabled: true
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

        // Create a renderer with Antialiasing
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setClearColor("#000000");

        // Enable shadows
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Configure renderer size
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        // Append Renderer to DOM
        document.getElementById("canvas").appendChild(this.renderer.domElement);

        // Initialize Camera Manager
        this.cameraManager = new CameraManager(this.scene, this.renderer);
        this.cameraManager.init();

        // Create and initialize contents
        this.contents = new Contents(this);
        this.contents.init();

        // Pass contents and aquarium to camera manager
        this.cameraManager.setContents(this.contents);
        if (this.contents.aquarium) {
            this.cameraManager.setAquarium(this.contents.aquarium);
        }

        // manage window resizes
        window.addEventListener('resize', this.onResize.bind(this), false);

        // Mouse picking
        window.addEventListener('pointerdown', this.onPointerDown.bind(this));

        this.clock = new THREE.Clock();
    }

    onPointerDown(event) {
        // Calculate mouse position in normalized device coordinates
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.cameraManager.activeCamera);

        // Always check for terrain clicks for sand puff effect (separate from object selection)
        if (this.contents && this.contents.aquarium && this.contents.aquarium.terrain && event.button === 0) {
            const terrainMesh = this.contents.aquarium.terrain.mesh;
            if (terrainMesh) {
                const terrainIntersects = this.raycaster.intersectObject(terrainMesh, false);
                if (terrainIntersects.length > 0) {
                    const hitPoint = terrainIntersects[0].point;
                    // Spawn sand puff at the hit location
                    this.contents.aquarium.spawnSandPuff(hitPoint);
                    // Don't return - so that object selection still works
                }
            }
        }

        // If raycasting is disabled via GUI/Contents, skip object selection
        if (!this.contents || this.contents.config.raycasting.enabled === false) {
            return;
        }

        let intersects = [];
        if (this.contents && this.contents.config.bvh.enabled && this.contents.bvh && this.contents.bvh.root) {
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

            if (this.contents && this.contents.config.bvh.enabled && this.contents.bvh && this.contents.bvh.root) {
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

    updateFishGeometry() {
        this.contents.aquarium.updateFishGeometry(this.contents.config.fish);
    }

    /**
     * the window resize handler
     */
    onResize() {
        if (this.cameraManager) {
            this.cameraManager.onResize();
        }
        this.renderer.setSize(window.innerWidth, window.innerHeight);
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

        if (this.cameraManager) {
            this.cameraManager.update();
        }

        // Get delta time (time since last frame) and elapsed time (total time)
        const delta = this.clock.getDelta();
        const elapsedTime = this.clock.getElapsedTime();

        // Update contents
        if (this.contents) {
            this.contents.update(delta, elapsedTime);
        }

        // this.contents.aquarium.updateWater(elapsedTime); // Handled in contents.update

        // Update SubmarineInfo DOM with submarine world coordinates (if available)
        const subInfoEl = document.getElementById('SubmarineInfo');
        if (subInfoEl) {
            const sub = this.contents && this.contents.submarine ? this.contents.submarine : null;
            if (sub) {
                const worldPos = new THREE.Vector3();
                sub.getWorldPosition(worldPos);
                const x = worldPos.x.toFixed(2);
                const y = worldPos.y.toFixed(2);
                const z = worldPos.z.toFixed(2);
                subInfoEl.innerText = `Submarine (${x}, ${y}, ${z})`;
            } else {
                subInfoEl.innerText = '';
            }
        }

        if (this.cameraManager) {
            this.cameraManager.render();
        }

        this.scene.traverse(obj => {
            if (obj instanceof THREE.LOD && this.cameraManager && this.cameraManager.activeCamera) {
                obj.update(this.cameraManager.activeCamera);
            }
        });

        // subsequent async calls to the render loop
        requestAnimationFrame(this.render.bind(this));

        this.stats.end()
    }
}


export { App };

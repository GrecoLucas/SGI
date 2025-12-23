import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createShieldMaterial } from '../../utils/shieldEffect.js';
import { Periscope } from './Periscope.js';
import { SubmarineFrontLight } from './SubmarineFrontLight.js';

export class Submarine extends THREE.Group {
    constructor(includePeriscope = true) {
        super();

        // IMPORTANT: Set userData.radius FIRST before any children are added
        // This ensures BVH uses sphere approximation instead of expensive setFromObject()
        this.userData = {
            radius: 3.5  // Tighter fit around submarine body (diameter ~7 units)
        };

        this.includePeriscope = includePeriscope;

        // Movement properties
        this.acceleration = 30;
        this.maxSpeed = 25;
        this.currentSpeed = 0;
        this.verticalSpeed = 6;
        this.rotationSpeed = 2;
        this.friction = 0.96; // Speed dampening when not accelerating

        // Rotation limits and smoothing
        this.maxPitch = Math.PI / 8; // Max inclination on X axis
        this.maxRoll = Math.PI / 8;  // Max inclination on Z axis
        this.rotationSmoothing = 3.0;

        // Avoidance properties
        this.avoidanceRadius = 3.7;
        this.avoidanceHelper = null;

        // Keyboard state
        this.keys = {
            w: false,
            a: false,
            s: false,
            d: false,
            p: false,
            l: false
        };

        // Set rotation order to YXZ so Yaw (Y) is applied first (global), then Pitch (X), then Roll (Z)
        this.rotation.order = 'YXZ';

        //this.buildSubmarine();
        this.addAvoidanceHelper();
        this.setupKeyboardControls();
        // create an attached camera so one can view from the submarine

        this.cameraposX = 0;
        this.cameraposY = 0;
        this.cameraposZ = 2;

        this.createCamera(this.cameraposX, this.cameraposY, this.cameraposZ);

        // try to load external GLB model
        this.mixer = null;
        this._loadedModel = null;
        this.loadModel('./src/assets/Seamoth.glb');

        // Lights configuration
        this.frontLightColor = 0xffffaa;
        this.frontLightIntensity = 100.0;
        this.frontLightDistance = 80.0;
        this.frontLightDecay = 2.0;


        this.createLights();

        // 8. Shield state
        this.shieldVisible = false;

        this.createPeriscope();
    }

    // updateAvoidanceHelper() {
    //     if (this.avoidanceHelper) {
    //         this.avoidanceHelper.position.copy(this.position);
    //     }
    // }

    setShieldVisible(visible) {
        this.shieldVisible = visible;
        if (this.shield) {
            this.shield.visible = visible;
        }
    }

    loadModel(url) {
        const loader = new GLTFLoader();
        loader.load(
            url,
            (gltf) => {
                this._loadedModel = gltf.scene;
                this._loadedModel.scale.set(2.5, 2.5, 2.5);
                this._loadedModel.position.set(0, 0, 0);

                gltf.scene.traverse(function (node) {

                    if (node instanceof THREE.Mesh) {
                        node.castShadow = true;
                        node.receiveShadow = true;

                        // Disable fog for submarine materials so it doesn't get foggy
                        if (node.material) {
                            if (Array.isArray(node.material)) {
                                node.material.forEach(mat => mat.fog = false);
                            } else {
                                node.material.fog = false;
                            }
                        }
                    }
                });

                this.add(this._loadedModel);

                // Initial visibility check
                if (this.useSimpleModel) {
                    this._loadedModel.visible = false;
                }

                // If there are animations, set up the mixer
                if (gltf.animations && gltf.animations.length > 0) {
                    this.mixer = new THREE.AnimationMixer(this._loadedModel);
                    gltf.animations.forEach((clip) => {
                        this.mixer.clipAction(clip).play();
                    });
                }

                // Create conformal shield after model is loaded
                this.createShield();
            },
            undefined,
            (error) => {
                console.error('An error occurred while loading the submarine model:', error);
            }
        );
    }

    createCamera(posx, posy, posz) {
        // create perspective camera and parent it to the submarine so it moves/rotates with it
        const aspect = (window && window.innerWidth && window.innerHeight) ? window.innerWidth / window.innerHeight : 16 / 9;
        const cam = new THREE.PerspectiveCamera(80, aspect, 0.1, 1000); // FOV aumentado de 60 para 90
        cam.name = 'Submarine';
        cam.userData = cam.userData || {};
        cam.userData.type = 'submarine';
        cam.userData.fixed = true;

        // place camera at rear-top relative to submarine
        cam.position.set(posx, posy, -posz);

        // create a local forward target so the camera always looks in the sub's forward direction
        this.cameraTarget = new THREE.Object3D();
        this.cameraTarget.position.set(0, 0, 1);
        this.add(this.cameraTarget);

        // parent the camera so it follows submarine transforms
        this.add(cam);

        // initial orientation: look at local forward
        const targetWorld = new THREE.Vector3();
        this.cameraTarget.getWorldPosition(targetWorld);
        cam.lookAt(targetWorld);

        // expose camera and helper setter for resize
        this.camera = cam;
        this.setCameraAspect = (aspectVal) => {
            if (this.camera && typeof aspectVal === 'number') {
                this.camera.aspect = aspectVal;
                this.camera.updateProjectionMatrix();
            }
        };
    }


    addAvoidanceHelper() {
        const geometry = new THREE.SphereGeometry(this.avoidanceRadius, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0.15,
            wireframe: false
        });
        const helper = new THREE.Mesh(geometry, material);

        helper.visible = false;
        this.avoidanceHelper = helper;
        this.add(helper);
    }

    createLights() {
        // Left Spotlight
        this.leftFrontLight = new SubmarineFrontLight(
            this.frontLightColor,
            this.frontLightIntensity,
            this.frontLightDistance,
            this.frontLightDecay
        );
        // Position: X offset (left), Y offset (slightly down), Z offset (forward)
        this.leftFrontLight.position.set(-1.15, -0.6, 4);
        this.add(this.leftFrontLight);

        // Right Spotlight
        this.rightFrontLight = new SubmarineFrontLight(
            this.frontLightColor,
            this.frontLightIntensity,
            this.frontLightDistance,
            this.frontLightDecay
        );
        this.rightFrontLight.position.set(1.15, -0.6, 4);
        this.add(this.rightFrontLight);
    }

    updateFrontLights() {
        if (this.leftFrontLight && this.rightFrontLight) {
            this.leftFrontLight.light.intensity = this.frontLightIntensity;
            this.leftFrontLight.light.color.setHex(this.frontLightColor);

            this.rightFrontLight.light.intensity = this.frontLightIntensity;
            this.rightFrontLight.light.color.setHex(this.frontLightColor);
        }
    }

    setFrontLightHelpersVisible(visible) {
        if (this.leftFrontLight) this.leftFrontLight.setHelperVisible(visible);
        if (this.rightFrontLight) this.rightFrontLight.setHelperVisible(visible);
    }

    setSpotLightEnabled(enabled) {
        if (this.leftFrontLight) this.leftFrontLight.setSpotLightEnabled(enabled);
        if (this.rightFrontLight) this.rightFrontLight.setSpotLightEnabled(enabled);
    }

    createShield() {
        if (!this._loadedModel) return;

        // 1. Calculate the bounding box of the loaded model to estimate size and center
        const box = new THREE.Box3().setFromObject(this._loadedModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const center = new THREE.Vector3();
        box.getCenter(center);

        // Convert center to local space 
        this.worldToLocal(center);

        // 2. Create a simple proxy geometry (Sphere)
        const geometry = new THREE.SphereGeometry(1, 32, 32);

        // 3. Create the shield material
        const material = createShieldMaterial(new THREE.Color(0x00ffff));

        const shieldMesh = new THREE.Mesh(geometry, material);

        // 4. Scale the sphere to wrap the object
        const margin = 0.53;
        shieldMesh.scale.set(
            size.x / 2 + margin,
            size.y / 2 + margin,
            size.z / 2 + margin
        );

        // 5. Position the shield at the visual center of the model
        shieldMesh.position.copy(center);

        // Disable shadows for the shield itself
        shieldMesh.castShadow = false;
        shieldMesh.receiveShadow = false;

        // Respect initial visibility state
        shieldMesh.visible = this.shieldVisible;

        this.add(shieldMesh);
        this.shield = shieldMesh;
    }

    createPeriscope() {
        if (!this.includePeriscope) return;
        this.periscope = new Periscope();
        this.periscope.position.set(0, 1, -2.5);
        this.add(this.periscope);

        // Reference to the periscope camera for external access
        this.periscopeCamera = this.periscope.camera;
    }

    toggleModel(useSimple) {
        this.useSimpleModel = useSimple;

        if (this.useSimpleModel) {
            if (this._loadedModel) this._loadedModel.visible = false;

            if (!this._simpleModel) {
                const material = new THREE.MeshStandardMaterial({ color: 0xffff00, roughness: 0.4, metalness: 0.6 });
                this.createBody(material);
            }
            this._simpleModel.visible = true;
        } else {
            if (this._simpleModel) this._simpleModel.visible = false;
            if (this._loadedModel) this._loadedModel.visible = true;
        }
    }

    createBody(material) {
        if (this._simpleModel) return;

        this._simpleModel = new THREE.Group();

        // Main body: horizontal capsule (cylinder with hemisphere caps)
        const bodyLength = 4.5;
        const bodyRadius = 2;

        // Central cylinder
        const cylinderGeometry = new THREE.CylinderGeometry(
            bodyRadius,
            bodyRadius,
            bodyLength,
            32
        );
        const cylinder = new THREE.Mesh(cylinderGeometry, material);
        // Rotate to make it horizontal (along X-axis, pointing forward in Z direction)
        cylinder.rotation.x = Math.PI / 2;
        this._simpleModel.add(cylinder);

        // Front hemisphere (nose) - points in +Z direction
        const frontHemisphereGeometry = new THREE.SphereGeometry(
            bodyRadius,
            32,
            16,
            0,
            Math.PI * 2,
            0,
            Math.PI / 2
        );
        const frontHemisphere = new THREE.Mesh(frontHemisphereGeometry, material);
        frontHemisphere.position.z = bodyLength / 2;
        frontHemisphere.rotation.x = Math.PI / 2;
        this._simpleModel.add(frontHemisphere);

        // Back hemisphere (tail) - points in -Z direction
        const backHemisphereGeometry = new THREE.SphereGeometry(
            bodyRadius,
            32,
            16,
            0,
            Math.PI * 2,
            0,
            Math.PI / 2
        );
        const backHemisphere = new THREE.Mesh(backHemisphereGeometry, material);
        backHemisphere.position.z = -bodyLength / 2;
        backHemisphere.rotation.x = -Math.PI / 2;
        this._simpleModel.add(backHemisphere);

        this.add(this._simpleModel);
    }

    /**
     * Setup keyboard event listeners
     */
    setupKeyboardControls() {
        this.onKeyDown = (event) => {
            const key = event.key.toLowerCase();
            if (key in this.keys) {
                this.keys[key] = true;
            }
        };

        this.onKeyUp = (event) => {
            const key = event.key.toLowerCase();
            if (key in this.keys) {
                this.keys[key] = false;
            }
        };

        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
    }

    /**
     * Remove keyboard event listeners (call when removing submarine)
     */
    dispose() {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
    }

    /**
     * Update method for animation and movement
     * @param {number} deltaTime - Time since last frame
     * @param {Object} collisionInfo - Optional collision info { terrain, bounds, aquariumPosition }
     */
    update(deltaTime, collisionInfo = null) {
        if (!deltaTime) return;

        if (this.mixer) {
            this.mixer.update(deltaTime);
        }

        // Store previous position for collision rollback
        const prevX = this.position.x;
        const prevY = this.position.y;
        const prevZ = this.position.z;

        // Acceleration/deceleration (W/S)
        if (this.keys.w) {
            this.currentSpeed += this.acceleration * deltaTime;
            if (this.currentSpeed > this.maxSpeed) {
                this.currentSpeed = this.maxSpeed;
            }
        }
        if (this.keys.s) {
            this.currentSpeed -= this.acceleration * deltaTime;
            if (this.currentSpeed < -this.maxSpeed) {
                this.currentSpeed = -this.maxSpeed;
            }
        }

        // Apply friction when not accelerating
        if (!this.keys.w && !this.keys.s) {
            this.currentSpeed *= this.friction;
            // Stop completely when speed is very low
            if (Math.abs(this.currentSpeed) < 0.001) {
                this.currentSpeed = 0;
            }
        }

        // Move in the direction the submarine is pointing (Yaw)
        // We use rotation.y because that's our heading
        this.position.x += Math.sin(this.rotation.y) * this.currentSpeed * deltaTime;
        this.position.z += Math.cos(this.rotation.y) * this.currentSpeed * deltaTime;

        // Left/right rotation (A/D) - Yaw
        if (this.keys.a) {
            this.rotation.y += this.rotationSpeed * deltaTime;
        }
        if (this.keys.d) {
            this.rotation.y -= this.rotationSpeed * deltaTime;
        }

        // Vertical movement (P = up, L = down)
        if (this.keys.p) {
            this.position.y += this.verticalSpeed * deltaTime;
        }
        if (this.keys.l) {
            this.position.y -= this.verticalSpeed * deltaTime;
        }

        // --- Collision Detection ---
        if (collisionInfo) {
            this._resolveCollisions(collisionInfo, prevX, prevY, prevZ);
        }

        // --- Pitch and Roll Logic ---

        // Calculate target pitch (X-axis)
        // P (Up) -> Nose Up -> Negative X rotation
        // L (Down) -> Nose Down -> Positive X rotation
        let targetPitch = 0;
        if (this.keys.p) targetPitch -= this.maxPitch;
        if (this.keys.l) targetPitch += this.maxPitch;

        // Calculate target roll (Z-axis)
        // A (Left) -> Bank Left -> Positive Z rotation (Right side up)
        // D (Right) -> Bank Right -> Negative Z rotation (Right side down)
        let targetRoll = 0;
        if (this.keys.a) targetRoll -= this.maxRoll;
        if (this.keys.d) targetRoll += this.maxRoll;

        // Smoothly interpolate current rotation towards target
        // Using a simple lerp-like approach with deltaTime
        const factor = Math.min(1, this.rotationSmoothing * deltaTime);

        this.rotation.x += (targetPitch - this.rotation.x) * factor;
        this.rotation.z += (targetRoll - this.rotation.z) * factor;


        // Dynamic FOV based on speed
        if (this.camera) {
            const baseFov = 80;
            const fovRange = 10; // Degrees to widen/narrow
            // Calculate target FOV: >80 when moving forward, <80 when moving backward
            const targetFov = baseFov + (this.currentSpeed / this.maxSpeed) * fovRange;

            // Smoothly interpolate FOV
            const fovLerpFactor = Math.min(2, 8.0 * deltaTime);
            this.camera.fov += (targetFov - this.camera.fov) * fovLerpFactor;
            this.camera.updateProjectionMatrix();
        }

        if (this.camera && this.cameraTarget) {
            const worldTarget = new THREE.Vector3();
            this.cameraTarget.getWorldPosition(worldTarget);
            this.camera.lookAt(worldTarget);
        }

        // Update Periscope (warning light and camera)
        if (this.periscope && typeof this.periscope.update === 'function') {
            this.periscope.update(deltaTime);
        }
    }

    /**
     * Resolve collisions with terrain and aquarium walls
     * @param {Object} collisionInfo - { terrain, bounds, aquariumPosition }
     * @param {number} prevX - Previous X position
     * @param {number} prevY - Previous Y position  
     * @param {number} prevZ - Previous Z position
     */
    _resolveCollisions(collisionInfo, prevX, prevY, prevZ) {
        const { terrain, bounds, aquariumPosition } = collisionInfo;

        // Submarine collision radius
        const subRadius = this.avoidanceRadius;

        // Convert submarine position to aquarium local space for terrain/bounds checks
        const localX = this.position.x - (aquariumPosition?.x || 0);
        const localY = this.position.y - (aquariumPosition?.y || 0);
        const localZ = this.position.z - (aquariumPosition?.z || 0);

        let collided = false;

        // 1. Check terrain collision (floor)
        if (terrain && typeof terrain.getHeightAt === 'function') {
            // Get terrain height at submarine's local XZ position
            const terrainHeight = terrain.getHeightAt(localX, localZ);
            // Add aquarium base offset (thickness) and terrain group Y offset
            const terrainY = (aquariumPosition?.y || 0) + (terrain.group?.position?.y || 0) + terrainHeight;
            const minY = terrainY + subRadius;

            if (this.position.y < minY) {
                this.position.y = minY;
                collided = true;
            }
        }

        // 2. Check aquarium bounds (walls and ceiling)
        if (bounds) {
            const { min, max } = bounds;

            // Convert bounds to world space
            const worldMinX = (aquariumPosition?.x || 0) + min.x + subRadius;
            const worldMaxX = (aquariumPosition?.x || 0) + max.x - subRadius;
            const worldMinZ = (aquariumPosition?.z || 0) + min.z + subRadius;
            const worldMaxZ = (aquariumPosition?.z || 0) + max.z - subRadius;
            const worldMaxY = (aquariumPosition?.y || 0) + max.y - subRadius;

            // Clamp X
            if (this.position.x < worldMinX) {
                this.position.x = worldMinX;
                collided = true;
            } else if (this.position.x > worldMaxX) {
                this.position.x = worldMaxX;
                collided = true;
            }

            // Clamp Z
            if (this.position.z < worldMinZ) {
                this.position.z = worldMinZ;
                collided = true;
            } else if (this.position.z > worldMaxZ) {
                this.position.z = worldMaxZ;
                collided = true;
            }

            // Clamp Y to water level (ceiling)
            if (this.position.y > worldMaxY + 5) {
                this.position.y = worldMaxY + 5;
                collided = true;
            }
        }

        // If collided, reduce speed to prevent "pushing" into walls
        if (collided) {
            this.currentSpeed *= 0.5;
        }

        // 3. Check shark collision
        if (collisionInfo.shark && collisionInfo.shark.collisionHelper) {
            const shark = collisionInfo.shark;

            // Get shark collision box in world space
            const sharkBox = new THREE.Box3().setFromObject(shark.collisionHelper);

            // Define submarine collision sphere in world space
            const subSphere = new THREE.Sphere(this.position.clone(), this.avoidanceRadius);

            if (sharkBox.intersectsSphere(subSphere)) {
                // Simple collision response: push back
                // Vector from shark to sub
                const pushDir = this.position.clone().sub(shark.position).normalize();

                // If centers are too close, pick random direction
                if (pushDir.lengthSq() < 0.001) {
                    pushDir.set(0, 1, 0);
                }

                // Push submarine away
                const pushStrength = 0.5;
                this.position.addScaledVector(pushDir, pushStrength);

                // Also reduce speed
                this.currentSpeed *= -0.5; // Bounce back slightly
            }
        }
    }

    setMaterialFog(enabled) {
        if (!this._loadedModel) return;

        this._loadedModel.traverse((node) => {
            if (node instanceof THREE.Mesh && node.material) {
                if (Array.isArray(node.material)) {
                    node.material.forEach(mat => mat.fog = enabled);
                } else {
                    node.material.fog = enabled;
                }
            }
        });
    }
}

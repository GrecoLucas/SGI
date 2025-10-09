import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { MyTable } from './Objects/MyTable.js';
import { MyWalls } from './MyWalls.js';
import { MyCabinet } from './Objects/MyCabinet.js';
import { MyOfficeChair } from './Objects/MyOfficeChair.js';
import { MyCoffeeTable } from './Objects/MyCoffeeTable.js';
import { MyWindow } from './Objects/MyWindow.js';
import { MyRug } from './Objects/MyRug.js';

/**
 *  This class contains the contents of out application
 */
class MyContents {

    /**
       constructs the object
       @param {MyApp} app The application object
    */
    constructor(app) {
        this.app = app
        this.axis = null
        this.axisEnabled = false
        // box related attributes
        this.boxMesh = null
        this.boxMeshSize = 1.0
        this.boxEnabled = false  // Turing box to false
        this.lastBoxEnabled = null
        this.lastWallsEnabled = null
        this.tableEnabled = true
        this.lastTableEnabled = null
        this.wallsEnabled = true
        this.boxDisplacement = new THREE.Vector3(0, 2, 0)

        this.wallMeshes = []

        this.wallsObject = null

        this.floorTexture = null
        this.windowTexture = null
        this.floorWrapMode = 'Repeat'
        this.windowWrapMode = 'ClampToEdge'
        this.disableTextures = false
        // plane related attributes 
        // 50% gray
        this.diffusePlaneColor = "#808080"
        this.specularPlaneColor = "#808080"

        this.planeShininess = 100 // increasing the shininess to 100
        this.planeMaterial = new THREE.MeshPhongMaterial({
            color: this.diffusePlaneColor,
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess
        })

        this.tableObject = null
        this.ambientLightColor = 0x444444
        this.ambientLight = null; // store ambient light so we can adjust it later if needed

        // directional light references
        this.directionalLight = null

        this.randomEffectValue = 0 // default value for random effect
        // This array will hold all objects that should be affected by the slider.
        this.randomizableObjects = [];

        this.collidableObjects = []; // New: An array for ALL objects we can collide with


        // Spotlight removed (controls are in GUI) - no local spotlight reference
    }

    /**
     * builds the box mesh with material assigned
     */
    buildBox() {
        let boxMaterial = new THREE.MeshPhongMaterial({
            color: "#ffff77",
            specular: "#000000", emissive: "#000000", shininess: 90
        })

        // Create a Cube Mesh with basic material
        let box = new THREE.BoxGeometry(this.boxMeshSize, this.boxMeshSize, this.boxMeshSize);
        this.boxMesh = new THREE.Mesh(box, boxMaterial);

        this.boxMesh.scale.set(3, 2, 1);
        this.boxMesh.rotateX(THREE.MathUtils.degToRad(30))
        this.boxMesh.rotateX(THREE.MathUtils.degToRad(30))

    }
    /**
     * initializes the contents
     */
    init() {

        // create once 
        if (this.axis === null) {
            // create and attach the axis to the scene
            this.axis = new MyAxis(this)
            this.app.scene.add(this.axis)
        }
        this.ambientLight = new THREE.AmbientLight(this.ambientLightColor, 8);
        this.app.scene.add(this.ambientLight);

        // Create a directional light with white color, intensity 1 cd, position (0,10,0)
        this.directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        this.directionalLight.position.set(0, 10, 0);

        // Set the target position and add both light and target to the scene
        this.directionalLight.target.position.set(0, 0, 0);
        this.app.scene.add(this.directionalLight);
        this.app.scene.add(this.directionalLight.target);

        // directional light is created and added to the scene
        this.directionalLight.intensity = 2;

        this.buildBox()

        // Create floor material with pure red diffuse color and texture
        let floorMaterial = this.planeMaterial.clone();
        const floorSize = 20;
        const textureScale = floorSize / 5;
        // Loading floor texture using TextureLoader
        const loader = new THREE.TextureLoader();
        const floorUrl = new URL('../textures/floor.png', import.meta.url).href;
        loader.load(
            floorUrl,
            (texture) => {
                texture.encoding = THREE.sRGBEncoding;
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.repeat.set(textureScale, textureScale);
                floorMaterial.map = texture;
                floorMaterial.needsUpdate = true;
                this.floorTexture = texture;
                this.floorMaterial = floorMaterial; // Store reference to floor material
            }
        );

        // Create a Plane Mesh with floor material
        let plane = new THREE.PlaneGeometry(20, 20);
        this.planeMesh = new THREE.Mesh(plane, floorMaterial);
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = 0;
        this.app.scene.add(this.planeMesh);

        // Create separate double-sided material for walls (without floor texture)
        let wallsMaterial = this.planeMaterial.clone();
        wallsMaterial.side = THREE.DoubleSide;
        wallsMaterial.emissive = new THREE.Color(this.diffusePlaneColor);
        wallsMaterial.needsUpdate = true;
        // create walls via MyWalls
        this.wallsObject = new MyWalls(this.app, this.planeMaterial, this.diffusePlaneColor)
        this.wallsObject.init()
        // keep a reference to wallMeshes for backward compatibility
        this.wallMeshes = this.wallsObject.wallMeshes
        // this.addCollidable(this.wallsObject);

        this.tableObject = new MyTable()
        this.tableObject.position.set(0, 0.22, 0)
        this.app.scene.add(this.tableObject)
        this.addRandomizable(this.tableObject);
        this.addCollidable(this.tableObject);

        this.MyCoffeeTableObject = new MyCoffeeTable()
        this.MyCoffeeTableObject.position.set(-6, 0.0, 6)
        this.app.scene.add(this.MyCoffeeTableObject)
        // this.addRandomizable(this.MyCoffeeTableObject);
        // this.addCollidable(this.MyCoffeeTableObject);


        this.cabinetObject = new MyCabinet()
        this.cabinetObject.position.set(8.4, 0.01, 5)
        this.cabinetObject.rotateY(THREE.MathUtils.degToRad(-90))
        this.cabinetObject.scale.set(6, 6, 6)
        this.app.scene.add(this.cabinetObject)
        // this.addCollidable(this.cabinetObject);

        this.officeChairObject = new MyOfficeChair(2.5)
        this.officeChairObject.position.set(0, 0.285, -4.5)
        this.officeChairObject.rotation.y = THREE.MathUtils.degToRad(180)
        this.officeChairObject.rotateY(THREE.MathUtils.degToRad(180))
        this.app.scene.add(this.officeChairObject)
        this.addRandomizable(this.officeChairObject);
        this.addCollidable(this.officeChairObject);

        this.windowObject = new MyWindow()
        this.windowObject.position.set(0, 6, -9.9)
        this.app.scene.add(this.windowObject)

        this.rugObject = new MyRug(4.5)
        this.rugObject.position.set(0, 0.02, 0)
        this.app.scene.add(this.rugObject)
        this.addRandomizable(this.rugObject);
        this.addCollidable(this.rugObject);
    }

    addCollidable(object) {
        // We use Box3 to represent the bounding box.
        object.userData.boundingBox = new THREE.Box3().setFromObject(object);
        this.collidableObjects.push(object);
    }

    addRandomizable(object) {
        object.userData.initialPosition = object.position.clone();
        object.userData.initialRotation = object.rotation.clone();
        this.randomizableObjects.push(object);
    }

    // A simple seeded random number generator. This is key to making the effect consistent.
    // A given seed will always produce the same sequence of numbers.
    mulberry32(a) {
        return function () {
            var t = a += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        }
    }

    applyRandomEffect(magnitude) {
        const MAX_ATTEMPTS = 50;

        // --- PREPARATION ---
        // First, ensure all collidable objects have an up-to-date bounding box to check against.
        // Also, store the initial state for any object that might be randomized.
        for (const obj of this.collidableObjects) {
            // Store initial state if it hasn't been stored yet.
            if (obj.userData.initialPosition === undefined) {
                obj.userData.initialPosition = obj.position.clone();
                obj.userData.initialRotation = obj.rotation.clone();
            }

            // Ensure every object has a `currentBoundingBox` property to work with.
            if (obj.userData.currentBoundingBox === undefined) {
                obj.userData.currentBoundingBox = new THREE.Box3();
            }

            // Update the object's world matrix and calculate its current bounding box.
            obj.updateWorldMatrix(true, false);
            obj.userData.currentBoundingBox.setFromObject(obj);
        }


        // --- PLACEMENT LOOP ---
        // Now, iterate through each object that needs to be moved.
        for (const object of this.randomizableObjects) {
            let objectWasPlaced = false;

            // Try to place the object up to MAX_ATTEMPTS times.
            for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {

                // 1. CALCULATE A POTENTIAL NEW TRANSFORM
                // The position is always calculated from the object's initial state
                // to ensure consistent behavior based on the magnitude.
                const seed = object.id + magnitude + attempt; // Add attempt to seed for new values
                const random = this.mulberry32(seed);

                const newPos = object.userData.initialPosition.clone();
                const newRot = object.userData.initialRotation.clone();

                const maxPosOffset = 6.0;
                const maxRotOffset = Math.PI * 2;
                const effectStrength = magnitude / 10.0; // Normalize magnitude to 0.0 - 1.0

                // Apply random offsets. (random() - 0.5) gives a range from -0.5 to 0.5.
                newPos.x += (random() - 0.5) * maxPosOffset * effectStrength;
                newPos.z += (random() - 0.5) * maxPosOffset * effectStrength;
                newRot.y += (random() - 0.5) * maxRotOffset * effectStrength;


                // 2. TEMPORARILY APPLY TRANSFORM & GET BOUNDING BOX
                // We move the object to its potential new spot to calculate its world bounding box.
                object.position.copy(newPos);
                object.rotation.copy(newRot);
                object.updateWorldMatrix(true, false); // Must update matrix before calculating BBox

                const potentialBBox = new THREE.Box3().setFromObject(object);


                // 3. CHECK FOR COLLISIONS
                let hasCollision = false;
                for (const other of this.collidableObjects) {
                    if (object === other) {
                        continue; // An object cannot collide with itself.
                    }

                    // Check if the potential new box intersects with any *other* object's current box.
                    if (potentialBBox.intersectsBox(other.userData.currentBoundingBox)) {
                        hasCollision = true;
                        break; // Collision found, no need to check others. Exit the inner loop.
                    }
                }


                // 4. FINALIZE PLACEMENT IF NO COLLISION
                if (!hasCollision) {
                    // The position is valid! The object is already there from step 2.
                    // We now officially update its `currentBoundingBox` for future checks.
                    object.userData.currentBoundingBox.copy(potentialBBox);
                    objectWasPlaced = true;
                    // console.log(`Object ${object.id} placed successfully after ${attempt + 1} attempts.`);

                    break; // Success! Exit the `attempts` loop and move to the next object.
                }

            } // --- End of attempts loop ---


            // 5. HANDLE FAILURE
            // If, after all attempts, the object couldn't be placed, revert it to its original position.
            if (!objectWasPlaced) {
                object.position.copy(object.userData.initialPosition);
                object.rotation.copy(object.userData.initialRotation);
                object.updateWorldMatrix(true, false);
                object.userData.currentBoundingBox.setFromObject(object); // Reset BBox too

                console.warn(`Failed to place object ${object.id} without collision after ${MAX_ATTEMPTS} attempts. Reverting to original position.`);
            }
        }
    }

    // applyRandomEffect(magnitude) {
    //     // If magnitude is 0, reset everything to its initial state.
    //     if (magnitude === 0) {
    //         for (const object of this.randomizableObjects) {
    //             object.position.copy(object.userData.initialPosition);
    //             object.rotation.copy(object.userData.initialRotation);
    //         }
    //         return;
    //     }

    //     // Loop through each object and apply a unique, but predictable, transformation.
    //     for (const object of this.randomizableObjects) {
    //         let objectWasPlaced = false;
    //         let attemptsToPlace = 0;
    //         while (!objectWasPlaced) {
    //             // Create a seed from the object's unique ID and the slider value.
    //             // This ensures each object moves differently, but the same way for the same magnitude.
    //             const seed = object.id + magnitude + attemptsToPlace;
    //             const random = this.mulberry32(seed);

    //             // Restore initial state before applying new random offset
    //             const newPos = object.userData.initialPosition.clone();
    //             const newRot = object.userData.initialRotation.clone();

    //             // Define max randomness (e.g., max 2 units of position change, 90 degrees rotation)
    //             const maxPosOffset = 6.0;
    //             const maxRotOffset = Math.PI * 2; // 90 degrees

    //             // Calculate the offset based on the magnitude
    //             const effectStrength = magnitude / 10.0; // Normalize magnitude to 0.0 - 1.0

    //             // Apply random offsets. (random() - 0.5) gives a range from -0.5 to 0.5.
    //             newPos.x += (random() - 0.5) * maxPosOffset * effectStrength;
    //             // newPos.y += (random() - 0.5) * maxPosOffset * effectStrength;
    //             newPos.z += (random() - 0.5) * maxPosOffset * effectStrength;
    //             newRot.y += (random() - 0.5) * maxRotOffset * effectStrength;

    //             // --- COLLISION CHECK ---
    //             let hasCollision = false;
    //             // Create a temporary bounding box for the object's potential new position
    //             const potentialBBox = new THREE.Box3().copy(object.userData.boundingBox);
    //             const offset = newPos.clone().sub(object.userData.initialPosition);
    //             potentialBBox.translate(offset);

    //             // visualize bounding boxes for debugging
    //             const boxHelper = new THREE.Box3Helper(potentialBBox, 0xffff00);
    //             this.app.scene.add(boxHelper);
    //             setTimeout(() => { this.app.scene.remove(boxHelper); }, 10000);

    //             // Check against every other collidable object
    //             for (const other of this.collidableObjects) {
    //                 if (object === other) {
    //                     continue; // Don't check an object against itself!
    //                 }

    //                 if (potentialBBox.intersectsBox(other.userData.boundingBox)) {
    //                     hasCollision = true;
    //                     // console.log(`Collision detected between object ${object.id} and object ${other.id}`);
    //                     // try again with a different random seed
    //                     attemptsToPlace++;
    //                     break;
    //                 }
    //             }
    //             objectWasPlaced = true;
    //             console.log(`Object ${object.id} placed after ${attemptsToPlace} attempts.`);

    //             // --- APPLY TRANSFORMATION ---
    //             // Only update the position if no collision was detected.
    //             if (!hasCollision) {
    //                 object.position.copy(newPos);
    //             }
    //             object.rotation.copy(newRot);
    //         }
    //     }
    // }

    /**
     * updates the diffuse plane color and the material
     * @param {THREE.Color} value 
     */
    updateDiffusePlaneColor(value) {
        this.diffusePlaneColor = value
        this.planeMaterial.color.set(this.diffusePlaneColor)
    }


    updateWallsIfRequired() {
        if (this.wallsEnabled !== this.lastWallsEnabled) {
            this.lastWallsEnabled = this.wallsEnabled
            if (this.wallsObject) {
                if (this.wallsEnabled) this.wallsObject.addToScene()
                else this.wallsObject.removeFromScene()
            } else {
                if (this.wallsEnabled) {
                    this.wallMeshes.forEach(wall => { this.app.scene.add(wall) })
                } else {
                    this.wallMeshes.forEach(wall => { this.app.scene.remove(wall) })
                }
            }
        }
    }


    updateTableIfRequired() {
        if (this.tableEnabled !== this.lastTableEnabled) {
            this.lastTableEnabled = this.tableEnabled
            if (this.tableEnabled) {
                if (this.tableObject) {
                    this.app.scene.add(this.tableObject)
                }
            }
            else {
                if (this.tableObject) {
                    this.app.scene.remove(this.tableObject)
                }
            }
        }
    }

    /**
     * updates the specular plane color and the material
     * @param {THREE.Color} value 
     */
    updateSpecularPlaneColor(value) {
        this.specularPlaneColor = value
        this.planeMaterial.specular.set(this.specularPlaneColor)
    }

    /**
     * updates the plane shininess and the material
     * @param {number} value 
     */
    updatePlaneShininess(value) {
        this.planeShininess = value
        this.planeMaterial.shininess = this.planeShininess
    }

    /**
     * rebuilds the box mesh if required
     * this method is called from the gui interface
     */
    rebuildBox() {
        // remove boxMesh if exists
        if (this.boxMesh !== undefined && this.boxMesh !== null) {
            this.app.scene.remove(this.boxMesh)
        }
        this.buildBox();
        this.lastBoxEnabled = null
    }

    /**
     * updates the box mesh if required
     * this method is called from the render method of the app
     * updates are trigered by boxEnabled property changes
     */
    updateBoxIfRequired() {
        if (this.boxEnabled !== this.lastBoxEnabled) {
            this.lastBoxEnabled = this.boxEnabled
            if (this.boxEnabled) {
                this.app.scene.add(this.boxMesh)
            }
            else {
                this.app.scene.remove(this.boxMesh)
            }
        }
    }


    /**
     * Updates the floor texture wrap mode
     * @param {string} wrapMode - 'Repeat' or 'ClampToEdge'
     */
    updateFloorWrapMode(wrapMode) {
        this.floorWrapMode = wrapMode;
        if (this.floorTexture) {
            const wrapType = wrapMode === 'Repeat' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            this.floorTexture.wrapS = wrapType;
            this.floorTexture.wrapT = wrapType;
            this.floorTexture.needsUpdate = true;
        }
    }

    toggleTextures() {
        // Toggle floor texture
        if (this.floorMaterial) {
            if (this.disableTextures) {
                this.floorMaterial.map = null;
            } else {
                this.floorMaterial.map = this.floorTexture;
            }
            this.floorMaterial.needsUpdate = true;
        }

        // Toggle window texture on the first wall (wall with window)
        if (this.wallsObject) {
            this.wallsObject.toggleTextures(this.disableTextures, this.diffusePlaneColor)
        } else if (this.wallMeshes.length > 0) {
            const windowWall = this.wallMeshes[0];
            if (this.disableTextures) {
                windowWall.material = new THREE.MeshBasicMaterial({
                    color: this.diffusePlaneColor,
                    side: THREE.DoubleSide
                });
            } else {
                const mat = this.originalWindowMaterial && this.originalWindowMaterial.clone ? this.originalWindowMaterial.clone() : this.originalWindowMaterial;
                if (mat) mat.side = THREE.DoubleSide;
                windowWall.material = mat;
            }
        }
    }
    /**
     * Updates the window texture wrap mode
     * @param {string} wrapMode - 'Repeat' or 'ClampToEdge'
     */
    updateWindowWrapMode(wrapMode) {
        this.windowWrapMode = wrapMode;
        if (this.wallsObject) {
            this.wallsObject.updateWindowWrapMode(wrapMode)
        } else if (this.windowTexture) {
            const wrapType = wrapMode === 'Repeat' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
            this.windowTexture.wrapS = wrapType;
            this.windowTexture.wrapT = wrapType;
            this.windowTexture.needsUpdate = true;
        }
    }
    /**
     * updates the contents
     * this method is called from the render method of the app
     * 
     */
    // delta: time elapsed in seconds since last frame
    update(delta) {
        // check if box mesh needs to be updated
        this.updateBoxIfRequired()

        // sets the box mesh position based on the displacement vector
        this.boxMesh.position.x = this.boxDisplacement.x
        this.boxMesh.position.y = this.boxDisplacement.y
        this.boxMesh.position.z = this.boxDisplacement.z

        // check if walls need to be updated
        this.updateWallsIfRequired()

        // check if table needs to be updated
        this.updateTableIfRequired()
        // forward update to table object so child animations run
        if (this.tableObject && typeof this.tableObject.update === 'function') {
            this.tableObject.update(delta);
        }
    }


    /**
     * set directional light intensity (updates helper when present)
     * @param {number} value
     */
    setDirectionalLightIntensity(value) {
        if (this.directionalLight) {
            this.directionalLight.intensity = value;
        }
    }

    /**
     * set directional light position (updates helper)
     * @param {number} x
     * @param {number} y
     * @param {number} z
     */
    setDirectionalLightPosition(x, y, z) {
        if (this.directionalLight) {
            this.directionalLight.position.set(x, y, z);
        }
    }

    /**
     * set directional light target (updates helper)
     * @param {number} x
     * @param {number} y
     * @param {number} z
     */
    setDirectionalLightTarget(x, y, z) {
        if (this.directionalLight) {
            this.directionalLight.target.position.set(x, y, z);
            // Make sure the target is in the scene
            this.app.scene.add(this.directionalLight.target);
        }
    }

    // Spotlight removed: control is no longer in MyContents

    // Ambient Light methods
    setAmbientLightIntensity(value) {
        if (this.ambientLight) {
            this.ambientLight.intensity = value;
        }
    }

    setAmbientLightColor(value) {
        if (this.ambientLight) {
            this.ambientLight.color.set(value);
        }
    }

    setAmbientLightVisible(flag) {
        if (this.ambientLight) {
            this.ambientLight.visible = !!flag;
        }
    }
}

export { MyContents };
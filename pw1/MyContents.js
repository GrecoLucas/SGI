import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { MyTable } from './Objects/MyTable.js';
import { MyWalls } from './MyWalls.js';
import { MyCabinet } from './Objects/MyCabinet.js';
import { MyOfficeChair } from './Objects/MyOfficeChair.js';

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

        // Spotlight references
        this.spotLight = null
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

        // spotlight
        this.spotLight = new THREE.SpotLight(0xffffff, 8, 14, THREE.MathUtils.degToRad(20), 0, 0);
        this.spotLight.position.set(5, 10, 2);
        this.spotLight.target.position.set(1, 3, 1); // Set target's Y coordinate to 3
        this.app.scene.add(this.spotLight);
        this.app.scene.add(this.spotLight.target);


        // directional light and spotlight are created and added to the scene
        this.directionalLight.intensity = 2;
        this.directionalLight.position.copy(this.spotLight.position);
        this.directionalLight.target.position.copy(this.spotLight.target.position);

        this.buildBox()

        // Create floor material with pure red diffuse color and texture
        let floorMaterial = this.planeMaterial.clone();
        const floorSize = 20;
        const textureScale = floorSize / 5;
        // Loading floor texture using TextureLoader
        const loader = new THREE.TextureLoader();
        const floorUrl = new URL('./textures/floor.png', import.meta.url).href;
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

        this.tableObject = new MyTable()
        this.tableObject.position.set(0, 0, 0)
        this.app.scene.add(this.tableObject)

        this.cabinetObject = new MyCabinet()
        this.cabinetObject.position.set(7.7, 0.01, 5)
        this.cabinetObject.rotateY(THREE.MathUtils.degToRad(-90))
        this.cabinetObject.scale.set(4, 4, 4)
        this.app.scene.add(this.cabinetObject)

        this.officeChairObject = new MyOfficeChair(2.5)
        this.officeChairObject.position.set(0, 0.01, -3.5)
        this.officeChairObject.rotation.y = THREE.MathUtils.degToRad(180)
        this.officeChairObject.rotateY(THREE.MathUtils.degToRad(180))
        this.app.scene.add(this.officeChairObject)
    }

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
    update() {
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

    // Spotight methods
    setSpotLightColor(value) {
        if (this.spotLight) {
            this.spotLight.color.set(value);
        }
    }

    setSpotLightIntensity(value) {
        if (this.spotLight) {
            this.spotLight.intensity = value;
        }
    }

    setSpotLightDistance(value) {
        if (this.spotLight) {
            this.spotLight.distance = value;
        }
    }

    setSpotLightAngleDegrees(deg) {
        if (this.spotLight) {
            this.spotLight.angle = THREE.MathUtils.degToRad(deg);
        }
    }

    setSpotLightPenumbra(value) {
        if (this.spotLight) {
            this.spotLight.penumbra = value;
        }
    }

    setSpotLightDecay(value) {
        if (this.spotLight) {
            this.spotLight.decay = value;
        }
    }

    setSpotLightPositionY(y) {
        if (this.spotLight) {
            this.spotLight.position.y = y;
        }
        // also update directional to match position for visual comparison
        if (this.directionalLight) {
            this.directionalLight.position.copy(this.spotLight.position);
        }
    }

    setSpotLightTargetY(y) {
        if (this.spotLight) {
            this.spotLight.target.position.y = y;
            this.app.scene.add(this.spotLight.target);
        }
        // also update directional target
        if (this.directionalLight) {
            this.directionalLight.target.position.copy(this.spotLight.target.position);
            this.app.scene.add(this.directionalLight.target);
        }
    }

    setSpotLightVisible(flag) {
        if (this.spotLight) {
            this.spotLight.visible = !!flag;
        }
    }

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
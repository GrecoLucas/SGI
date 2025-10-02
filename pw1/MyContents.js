import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { MyTable } from './MyTable.js';

/**
 *  This class contains the contents of out application
 */
class MyContents  {

    /**
       constructs the object
       @param {MyApp} app The application object
    */ 
    constructor(app) {
        this.app = app
        this.axis = null

        // box related attributes
        this.boxMesh = null
        this.boxMeshSize = 1.0
        this.boxEnabled = false  // Turing box to false
        this.lastBoxEnabled = null
        this.lastWallsEnabled = null
        this.tableEnabled = true
        this.lastTableEnabled = null
        this.wallsEnabled = true
        this.boxDisplacement = new THREE.Vector3(0,2,0)


        this.wallMeshes = []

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
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess })

        this.tableObject = null
        this.ambientLightColor = 0x444444

        // directional light references
        this.directionalLight = null
        this.directionalLightHelper = null

        // Spotlight references
        this.spotLight = null
        this.spotLightHelper = null
        }

    /**
     * builds the box mesh with material assigned
     */
    buildBox() {    
        let boxMaterial = new THREE.MeshPhongMaterial({ color: "#ffff77", 
        specular: "#000000", emissive: "#000000", shininess: 90 })

        // Create a Cube Mesh with basic material
        let box = new THREE.BoxGeometry(  this.boxMeshSize,  this.boxMeshSize,  this.boxMeshSize );
        this.boxMesh = new THREE.Mesh( box, boxMaterial );

        this.boxMesh.scale.set(3,2,1);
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

        //  // add a point light on top of the model
        //  const pointLight = new THREE.PointLight( 0xffffff, 500, 0 );
        //  pointLight.position.set( 0, 20, 0 );
        //  this.app.scene.add( pointLight );
        //  
        //  // add a point light helper for the previous point light
        //  const sphereSize = 0.5;
        //  const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        //  this.app.scene.add( pointLightHelper );

        // add an ambient light
        const ambientLight = new THREE.AmbientLight( this.ambientLightColor );
        this.app.scene.add( ambientLight );

        // Create a directional light with white color, intensity 1 cd, position (0,10,0)
        this.directionalLight = new THREE.DirectionalLight( 0xffffff, 1 );
        this.directionalLight.position.set( 0, 10, 0 );

        // Set the target position and add both light and target to the scene
        this.directionalLight.target.position.set(0, 0, 0);
        this.app.scene.add(this.directionalLight);
        this.app.scene.add(this.directionalLight.target);

        
        // Create and add a helper for the directional light (size 1)
        this.directionalLightHelper = new THREE.DirectionalLightHelper(this.directionalLight, 1);
        this.app.scene.add(this.directionalLightHelper);
        
        // spotlight
        this.spotLight = new THREE.SpotLight(0xffffff, 15, 14, THREE.MathUtils.degToRad(20), 0, 0);
        this.spotLight.position.set(5, 10, 2);
        this.spotLight.target.position.set(1, 3, 1); // Set target's Y coordinate to 3
        this.app.scene.add(this.spotLight);
        this.app.scene.add(this.spotLight.target);

        this.spotLightHelper = new THREE.SpotLightHelper(this.spotLight);
        this.app.scene.add(this.spotLightHelper);

        // directional light and spotlight are created and added to the scene
        this.directionalLight.intensity = 15;
        this.directionalLight.position.copy(this.spotLight.position);
        this.directionalLight.target.position.copy(this.spotLight.target.position);
        if (this.directionalLightHelper) this.directionalLightHelper.update();
        if (this.spotLightHelper) this.spotLightHelper.update();


        this.buildBox()
        
        // Create floor material with pure red diffuse color and texture
        let floorMaterial = this.planeMaterial.clone();
        const floorSize = 20;
        const textureScale = floorSize / 5;
        // Loading floor texture using TextureLoader
        const loader = new THREE.TextureLoader();
        loader.load(
            './textures/uv_grid.jpg',
            (texture) => {
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.repeat.set(textureScale, textureScale); // Set repeat: 3 times in U, 4 times in V
                floorMaterial.map = texture;
                floorMaterial.needsUpdate = true;
                this.floorTexture = texture;
                this.floorMaterial = floorMaterial; // Store reference to floor material
            },
        );

        // Create a Plane Mesh with floor material
        let plane = new THREE.PlaneGeometry( 20, 20 );
        this.planeMesh = new THREE.Mesh( plane, floorMaterial );
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = 0;
        this.app.scene.add( this.planeMesh );

        // Create separate double-sided material for walls (without floor texture)
        let wallsMaterial = this.planeMaterial.clone();
        wallsMaterial.side = THREE.DoubleSide;
        const windowTexture = new THREE.TextureLoader().load('textures/window.jpg');
        windowTexture.wrapS = THREE.ClampToEdgeWrapping;
        windowTexture.wrapT = THREE.ClampToEdgeWrapping;
        windowTexture.repeat.set(1.5, 1.5); 
        windowTexture.offset.set(-0.25, -0.25);
        this.windowTexture = windowTexture;
        let windowMaterial = new THREE.MeshBasicMaterial({
            map: windowTexture,
            side: THREE.DoubleSide
        });
        this.originalWindowMaterial = windowMaterial;
        
        let wall1 = new THREE.PlaneGeometry( 20, 20 );
        let wall1Mesh = new THREE.Mesh( wall1, windowMaterial );
        wall1Mesh.position.z = -10;
        wall1Mesh.position.y = 10;
        this.wallMeshes.push(wall1Mesh);
        this.app.scene.add( wall1Mesh );

        let wall2 = new THREE.PlaneGeometry( 20, 5);
        let wall2Mesh = new THREE.Mesh( wall2, wallsMaterial );
        wall2Mesh.position.x = -10;
        wall2Mesh.position.y = 2.5;
        wall2Mesh.rotation.y = Math.PI / 2;
        this.wallMeshes.push(wall2Mesh);
        this.app.scene.add( wall2Mesh );

        let wall3 = new THREE.PlaneGeometry( 20, 5 );
        let wall3Mesh = new THREE.Mesh( wall3, wallsMaterial );
        wall3Mesh.position.x = 10;
        wall3Mesh.position.y = 2.5;
        wall3Mesh.rotation.y = -Math.PI / 2;
        this.wallMeshes.push(wall3Mesh);
        this.app.scene.add( wall3Mesh );

        let wall4 = new THREE.PlaneGeometry( 20, 5 );
        let wall4Mesh = new THREE.Mesh( wall4, wallsMaterial );
        wall4Mesh.position.z = 10;
        wall4Mesh.position.y = 2.5;
        wall4Mesh.rotation.y = Math.PI;
        this.wallMeshes.push(wall4Mesh);
        this.app.scene.add( wall4Mesh );

        this.tableObject = new MyTable()
        this.tableObject.position.set(0,0,0)
        this.app.scene.add(this.tableObject)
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
            if (this.wallsEnabled) {
                this.wallMeshes.forEach(wall => {
                    this.app.scene.add(wall)
                })
            }
            else {
                this.wallMeshes.forEach(wall => {
                    this.app.scene.remove(wall)
                })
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
        if (this.wallMeshes.length > 0) {
            const windowWall = this.wallMeshes[0];
            if (this.disableTextures) {
                // Create plain material without texture
                windowWall.material = new THREE.MeshBasicMaterial({
                    color: "#808080",
                    side: THREE.DoubleSide
                });
            } else {
                // Restore original textured material
                windowWall.material = this.originalWindowMaterial;
            }
        }
    }
    /**
     * Updates the window texture wrap mode
     * @param {string} wrapMode - 'Repeat' or 'ClampToEdge'
     */
    updateWindowWrapMode(wrapMode) {
        this.windowWrapMode = wrapMode;
        if (this.windowTexture) {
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
        
        if (this.directionalLightHelper) this.directionalLightHelper.update();
        if (this.spotLightHelper) this.spotLightHelper.update();
    }


    /**
     * set directional light intensity (updates helper when present)
     * @param {number} value
     */
    setDirectionalLightIntensity(value) {
        if (this.directionalLight) {
            this.directionalLight.intensity = value;
            if (this.directionalLightHelper) this.directionalLightHelper.update();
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
            if (this.directionalLightHelper) this.directionalLightHelper.update();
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
            if (this.directionalLightHelper) this.directionalLightHelper.update();
        }
    }

    // Spotight methods
    setSpotLightColor(value) {
        if (this.spotLight) {
            this.spotLight.color.set(value);
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }

    setSpotLightIntensity(value) {
        if (this.spotLight) {
            this.spotLight.intensity = value;
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }

    setSpotLightDistance(value) {
        if (this.spotLight) {
            this.spotLight.distance = value;
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }

    setSpotLightAngleDegrees(deg) {
        if (this.spotLight) {
            this.spotLight.angle = THREE.MathUtils.degToRad(deg);
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }

    setSpotLightPenumbra(value) {
        if (this.spotLight) {
            // value expected in [0,1]
            this.spotLight.penumbra = value;
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }

    setSpotLightDecay(value) {
        if (this.spotLight) {
            this.spotLight.decay = value;
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }

    setSpotLightPositionY(y) {
        if (this.spotLight) {
            this.spotLight.position.y = y;
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
        // also update directional to match position for visual comparison
        if (this.directionalLight) {
            this.directionalLight.position.copy(this.spotLight.position);
            if (this.directionalLightHelper) this.directionalLightHelper.update();
        }
    }

    setSpotLightTargetY(y) {
        if (this.spotLight) {
            this.spotLight.target.position.y = y;
            this.app.scene.add(this.spotLight.target);
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
        // also update directional target
        if (this.directionalLight) {
            this.directionalLight.target.position.copy(this.spotLight.target.position);
            this.app.scene.add(this.directionalLight.target);
            if (this.directionalLightHelper) this.directionalLightHelper.update();
        }
    }

    setSpotLightVisible(flag) {
        if (this.spotLight) {
            this.spotLight.visible = !!flag;
            if (this.spotLightHelper) this.spotLightHelper.update();
        }
    }
}

export { MyContents };
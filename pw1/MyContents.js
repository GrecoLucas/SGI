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
        this.tableEnabled = false
        this.lastTableEnabled = null
        this.wallsEnabled = true
        this.boxDisplacement = new THREE.Vector3(0,2,0)


        this.wallMeshes = []

        this.floorTexture = null
        this.windowTexture = null
        this.floorWrapMode = 'Repeat'
        this.windowWrapMode = 'ClampToEdge'
        // plane related attributes 
        // 50% gray
        this.diffusePlaneColor = "#808080"
        this.specularPlaneColor = "#808080"

        this.planeShininess = 100 // increasing the shininess to 100
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess })

        this.tableObject = null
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

        // add a point light on top of the model
        const pointLight = new THREE.PointLight( 0xffffff, 500, 0 );
        pointLight.position.set( 0, 20, 0 );
        this.app.scene.add( pointLight );

        // add a point light helper for the previous point light
        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        this.app.scene.add( pointLightHelper );

        // add an ambient light
        const ambientLight = new THREE.AmbientLight( 0xffffff);
        this.app.scene.add( ambientLight );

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
        
        let wall1 = new THREE.PlaneGeometry( 5, 5 );
        let wall1Mesh = new THREE.Mesh( wall1, windowMaterial );
        wall1Mesh.position.z = -10;
        wall1Mesh.position.y = 2.5;
        this.wallMeshes.push(wall1Mesh);
        this.app.scene.add( wall1Mesh );

        let wall2 = new THREE.PlaneGeometry( 20, 5 );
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
        
    }

}

export { MyContents };
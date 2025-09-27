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
        this.boxDisplacement = new THREE.Vector3(0,2,0)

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
        pointLight.position.set( 0, -20, 0 );
        this.app.scene.add( pointLight );

        // add a point light helper for the previous point light
        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper( pointLight, sphereSize );
        this.app.scene.add( pointLightHelper );

        // add an ambient light
        const ambientLight = new THREE.AmbientLight( 0xff0000);
        this.app.scene.add( ambientLight );

        this.buildBox()
        
        // Double sided material for the walls and floor
        let doubleSidedMaterial = this.planeMaterial.clone();

        // Create a Plane Mesh with basic material
        let plane = new THREE.PlaneGeometry( 20, 20 );
        this.planeMesh = new THREE.Mesh( plane, doubleSidedMaterial );
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = -0;
        this.app.scene.add( this.planeMesh );

        let wall1 = new THREE.PlaneGeometry( 20, 5 );
        doubleSidedMaterial.side = THREE.DoubleSide;
        let wall1Mesh = new THREE.Mesh( wall1, doubleSidedMaterial );
        wall1Mesh.position.z = -10;
        wall1Mesh.position.y = 2.5;
        this.app.scene.add( wall1Mesh );

        let wall2 = new THREE.PlaneGeometry( 20, 5 );
        let wall2Mesh = new THREE.Mesh( wall2, doubleSidedMaterial );
        wall2Mesh.position.x = -10;
        wall2Mesh.position.y = 2.5;
        wall2Mesh.rotation.y = Math.PI / 2;
        this.app.scene.add( wall2Mesh );

        let wall3 = new THREE.PlaneGeometry( 20, 5 );
        let wall3Mesh = new THREE.Mesh( wall3, doubleSidedMaterial );
        wall3Mesh.position.x = 10;
        wall3Mesh.position.y = 2.5;
        wall3Mesh.rotation.y = -Math.PI / 2;
        this.app.scene.add( wall3Mesh );

        let wall4 = new THREE.PlaneGeometry( 20, 5 );
        let wall4Mesh = new THREE.Mesh( wall4, doubleSidedMaterial );
        wall4Mesh.position.z = 10;
        wall4Mesh.position.y = 2.5;
        wall4Mesh.rotation.y = Math.PI;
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
        
    }

}

export { MyContents };
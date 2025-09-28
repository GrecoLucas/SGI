import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';

class BoxItem {
    constructor() {
        this.app = null
        this.boxMesh = null
        this.boxMeshSize = 1.0
        this.boxEnabled = true
        this.lastBoxEnabled = null
        this.boxDisplacement = new THREE.Vector3(0, 2, 0)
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


        // Option 1 - How it was originally
        // this.boxMesh.rotation.x = -Math.PI / 2;
        // this.boxMesh.position.y = this.boxDisplacement.y;

        // Option 2 - Changed the scale and rotation angle
        // this.boxMesh.rotation.x = 30 * (Math.PI / 180);
        // this.boxMesh.position.y = this.boxDisplacement.y;
        // this.boxMesh.scale.set(3,2,1)

        // Option 3 - Changed the order of transformations
        // this.boxMesh.position.y = this.boxDisplacement.y;
        // this.boxMesh.rotation.x = 30 * (Math.PI / 180);
        // this.boxMesh.scale.set(3,2,1)

        // Option 4 - Duplicated rotations
        // this.boxMesh.position.y = this.boxDisplacement.y;
        // this.boxMesh.rotation.x = 30 * (Math.PI / 180);
        // this.boxMesh.rotation.x = 30 * (Math.PI / 180);
        // this.boxMesh.scale.set(3,2,1)

        // Option 5 - Replaced .rotation with .rotateX
        this.boxMesh.position.y = this.boxDisplacement.y;
        this.boxMesh.rotateX(30 * (Math.PI / 180));
        this.boxMesh.rotateX(30 * (Math.PI / 180));
        this.boxMesh.scale.set(3, 2, 1)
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


}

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

        this.boxItem = new BoxItem()
        this.boxItem.app = app  // assign the app reference
        // boxItem.buildBox()
        // boxItem.updateBoxIfRequired()

        // plane related attributes
        this.diffusePlaneColor = "#00ffff"
        this.specularPlaneColor = "#777777"
        this.planeShininess = 30
        this.planeMaterial = new THREE.MeshPhongMaterial({
            color: this.diffusePlaneColor,
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess
        })


        // circle related attributes
        this.circleMesh = null
        this.circleRadius = 1.0
        this.circleSegments = 32
        this.circleThetaStart = 0
        this.circleThetaLength = Math.PI * 2


        // sphere related attributes
        // cylinder related attributes
        // cone related attributes
        // polyhedron related attributes
    }



    buildCircle() {
        let circleMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        let circle = new THREE.CircleGeometry(this.circleRadius, this.circleSegments, this.circleThetaStart, this.circleThetaLength);
        this.circleMesh = new THREE.Mesh(circle, circleMaterial);
        this.app.scene.add(this.circleMesh);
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
        const pointLight = new THREE.PointLight(0xffffff, 500, 0);
        pointLight.position.set(0, 20, 0);
        this.app.scene.add(pointLight);

        // add a point light helper for the previous point light
        const sphereSize = 0.5;
        const pointLightHelper = new THREE.PointLightHelper(pointLight, sphereSize);
        this.app.scene.add(pointLightHelper);

        // add an ambient light
        const ambientLight = new THREE.AmbientLight(0x555555);
        this.app.scene.add(ambientLight);



        this.boxItem.buildBox()
        this.buildCircle()

        // Create a Plane Mesh with basic material

        let plane = new THREE.PlaneGeometry(10, 10);
        this.planeMesh = new THREE.Mesh(plane, this.planeMaterial);
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = -0;
        this.app.scene.add(this.planeMesh);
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
     * updates the contents
     * this method is called from the render method of the app
     * 
     */
    update() {
        // check if box mesh needs to be updated
        this.boxItem.updateBoxIfRequired()

        // sets the box mesh position based on the displacement vector
        this.boxItem.boxMesh.position.x = this.boxItem.boxDisplacement.x
        this.boxItem.boxMesh.position.y = this.boxItem.boxDisplacement.y
        this.boxItem.boxMesh.position.z = this.boxItem.boxDisplacement.z

    }

}

export { MyContents };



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


class CircleItem {
    constructor() {
        this.app = null
        this.circleMesh = null
        this.circleRadius = 1.0
        this.circleSegments = 32
        this.circleThetaStart = 0
        this.circleThetaLength = Math.PI * 2
    }

    /**
     * builds the mesh with material assigned
     */
    build() {
        let circleMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
        let circle = new THREE.CircleGeometry(this.circleRadius, this.circleSegments, this.circleThetaStart, this.circleThetaLength);
        this.circleMesh = new THREE.Mesh(circle, circleMaterial);
        this.app.scene.add(this.circleMesh);
    }
}

class SphereItem {
    constructor() {
        this.app = null
        this.sphereMesh = null
        this.sphereRadius = 1.0
        this.sphereWidthSegments = 32
        this.sphereHeightSegments = 16
        this.spherePhiStart = 0
        this.spherePhiLength = Math.PI * 2
        this.sphereThetaStart = 0
        this.sphereThetaLength = Math.PI
    }

    build() {
        let sphereMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        let sphere = new THREE.SphereGeometry(this.sphereRadius, this.sphereWidthSegments, this.sphereHeightSegments, this.spherePhiStart, this.spherePhiLength, this.sphereThetaStart, this.sphereThetaLength);
        this.sphereMesh = new THREE.Mesh(sphere, sphereMaterial);
        this.app.scene.add(this.sphereMesh);
    }
}

class ConeItem {
    constructor() {
        this.app = null
        this.size = 1.0
    }

    build() {
        let coneMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
        let cone = new THREE.ConeGeometry(this.size, this.size * 2, 32);
        this.coneMesh = new THREE.Mesh(cone, coneMaterial);
        this.app.scene.add(this.coneMesh);
    }
}

class CylinderItem {
    constructor() {
        this.app = null
        this.size = 1.0
    }

    build() {
        let cylinderMaterial = new THREE.MeshBasicMaterial({ color: 0x0000ff });
        let cylinder = new THREE.CylinderGeometry(this.size, this.size, this.size * 2, 32);
        this.cylinderMesh = new THREE.Mesh(cylinder, cylinderMaterial);
        this.app.scene.add(this.cylinderMesh);
    }
}

class PolyhedronItem {
    constructor() {
        this.app = null
        this.size = 1.0
    }

    build() {
        let polyhedronMaterial = new THREE.MeshBasicMaterial({ color: 0xff00ff });
        let polyhedron = new THREE.OctahedronGeometry(this.size);
        this.polyhedronMesh = new THREE.Mesh(polyhedron, polyhedronMaterial);
        this.app.scene.add(this.polyhedronMesh);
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

        this.circleItem = new CircleItem()
        this.circleItem.app = app  // assign the app reference

        this.sphereItem = new SphereItem()
        this.sphereItem.app = app  // assign the app reference

        this.coneItem = new ConeItem()
        this.coneItem.app = app

        this.cylinderItem = new CylinderItem()
        this.cylinderItem.app = app

        this.polyhedronItem = new PolyhedronItem()
        this.polyhedronItem.app = app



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

        // cylinder related attributes
        // cone related attributes
        // polyhedron related attributes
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
        // this.circleItem.build()
        // this.sphereItem.build()
        // this.coneItem.build()
        // this.cylinderItem.build()
        // this.polyhedronItem.build()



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



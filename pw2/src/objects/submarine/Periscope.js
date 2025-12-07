import * as THREE from 'three';

class Periscope extends THREE.Object3D {
    constructor() {
        super();

        this.tubeHeight = 2.0;
        this.tubeRadius = 0.1;

        this.warningLight = null;
        this.camera = null;
        this.cameraTarget = null;

        this.buildPeriscope();
        this.createWarningLight();
        this.createCamera();
    }

    createCamera() {
        const aspect = (window && window.innerWidth && window.innerHeight) ? window.innerWidth / window.innerHeight : 16 / 9;
        this.camera = new THREE.PerspectiveCamera(80, aspect, 0.1, 1000);
        this.camera.name = 'Periscope';
        this.camera.userData = { type: 'submarine', fixed: true, useHUD: true };

        this.camera.position.set(0, 2.0, 0.6); // Position slightly in front of the lens

        // Create target for periscope camera
        this.cameraTarget = new THREE.Object3D();
        this.cameraTarget.position.set(0, 2.0, 50); // Look far forward (Z+)
        this.add(this.cameraTarget);

        this.add(this.camera);
    }

    setCameraAspect(aspectVal) {
        if (this.camera && typeof aspectVal === 'number') {
            this.camera.aspect = aspectVal;
            this.camera.updateProjectionMatrix();
        }
    }

    createWarningLight() {
        this.lightColor = 0xff0000;
        this.lightIntensity = 5.0;
        this.flashFrequency = 2.0; // Hz
        this.timer = 0;

        // PointLight
        this.warningLight = new THREE.PointLight(this.lightColor, this.lightIntensity, 5, 2);
        // Position on top of the joint (y=2.0 + ~0.15)
        this.warningLight.position.set(0, 2.2, 0);
        this.add(this.warningLight);

        // Bulb Mesh
        const bulbGeo = new THREE.SphereGeometry(0.05, 8, 8);
        this.bulbMat = new THREE.MeshStandardMaterial({
            color: 0x330000,
            emissive: 0x330000,
            emissiveIntensity: 1.0
        });
        this.warningBulb = new THREE.Mesh(bulbGeo, this.bulbMat);
        this.warningBulb.position.copy(this.warningLight.position);
        this.add(this.warningBulb);
    }

    update(dt) {
        if (!this.warningLight) return;

        this.timer += dt;
        const period = 1.0 / this.flashFrequency;
        const phase = (this.timer % period) / period;
        // Square wave flashing
        const isOn = phase < 0.5;

        this.warningLight.intensity = isOn ? this.lightIntensity : 0;

        // Update bulb emissive color
        const color = isOn ? this.lightColor : 0x330000;
        this.bulbMat.emissive.setHex(color);

        // Update camera lookAt
        if (this.camera && this.cameraTarget) {
            const targetWorld = new THREE.Vector3();
            this.cameraTarget.getWorldPosition(targetWorld);
            this.camera.lookAt(targetWorld);
        }
    }

    buildPeriscope() {
        // Material: Bluish-grey to match submarine hull
        const material = new THREE.MeshStandardMaterial({
            color: 0x445566,
            roughness: 0.5,
            metalness: 0.6
        });

        // 1. Main Vertical Tube
        const tubeGeo = new THREE.CylinderGeometry(this.tubeRadius, this.tubeRadius, this.tubeHeight, 16);
        const tube = new THREE.Mesh(tubeGeo, material);
        tube.position.y = this.tubeHeight / 2; // pivot at bottom
        tube.castShadow = true;
        tube.receiveShadow = true;
        this.add(tube);

        // 2. Top Joint 
        const jointGeo = new THREE.CylinderGeometry(this.tubeRadius * 1.2, this.tubeRadius * 1.2, 0.3, 16);
        const joint = new THREE.Mesh(jointGeo, material);
        joint.position.y = this.tubeHeight;
        joint.castShadow = true;
        this.add(joint);

        // 3. Horizontal Scope Part
        const scopeLen = 0.4;
        const scopeGeo = new THREE.CylinderGeometry(this.tubeRadius * 1.1, this.tubeRadius * 1.1, scopeLen, 16);
        const scope = new THREE.Mesh(scopeGeo, material);
        scope.rotation.x = Math.PI / 2;
        scope.position.y = this.tubeHeight;
        scope.position.z = scopeLen / 2;
        scope.castShadow = true;
        this.add(scope);

        // 4. Cap at the back of the horizontal part
        const capGeo = new THREE.CircleGeometry(this.tubeRadius * 1.1, 16);
        const cap = new THREE.Mesh(capGeo, material);
        cap.rotation.y = Math.PI; // Face back
        cap.position.y = this.tubeHeight;
        cap.position.z = 0; // Center of tube
        this.add(cap);
    }
}

export { Periscope };

import * as THREE from 'three';


class SubmarineFrontLight extends THREE.Group {
    constructor(color = 0xffffaa, intensity = 10, distance = 20, decay = 2) {
        super();

        this.lightColor = color;
        this.lightIntensity = intensity;
        this.lightDistance = distance;
        this.lightDecay = decay;

        this.helper = null;
        this.light = null;
        this.enabled = true;

        this.buildSpotLight();
        this.createLight();
    }

    buildSpotLight() {
        // Casing material
        const material = new THREE.MeshStandardMaterial({
            color: 0x445566,
            roughness: 0.5,
            metalness: 0.6
        });

        // Cylinder geometry: radiusTop, radiusBottom, height, radialSegments
        // Aligned along Z-axis by rotating
        const geometry = new THREE.CylinderGeometry(0.15, 0.15, 0.6, 32);
        geometry.rotateX(Math.PI / 2);

        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.add(mesh);

        // Optional: Add a "bulb" or lens object at the front
        const lensGeometry = new THREE.CircleGeometry(0.12, 32);
        const lensMaterial = new THREE.MeshBasicMaterial({ color: 0xffffaa });
        const lens = new THREE.Mesh(lensGeometry, lensMaterial);
        lens.position.z = 0.31; // Slightly in front of the cylinder (0.6/2)
        this.add(lens);
    }

    createLight() {
        this.light = new THREE.SpotLight(this.lightColor, this.lightIntensity);
        this.light.distance = this.lightDistance;
        this.light.angle = Math.PI / 5;
        this.light.castShadow = true;

        this.light.shadow.mapSize.width = 1024;
        this.light.shadow.mapSize.height = 1024;
        this.light.shadow.camera.near = 0.1;
        this.light.shadow.camera.far = this.lightDistance;
        this.light.shadow.bias = -0.0001;

        // Position light slightly in front of the mesh
        this.light.position.set(0, 0, 0.35);
        // Target points forward and downwards (towards seafloor)
        this.light.target.position.set(0, -5, 10);

        this.add(this.light);
        this.add(this.light.target);

        // Create helper
        this.helper = new THREE.SpotLightHelper(this.light);
        this.helper.visible = false;
        this.add(this.helper);
    }

    setHelperVisible(visible) {
        if (this.helper) {
            this.helper.visible = visible;
            // Update the helper to match the light's current state
            this.helper.update();
        }
    }
    setSpotLightEnabled(enabled) {
        if (this.light) this.light.visible = enabled;
    }
}

export { SubmarineFrontLight };

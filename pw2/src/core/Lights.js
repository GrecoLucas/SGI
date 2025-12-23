import * as THREE from 'three';

class Lights {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.options = Object.assign({
            ambientEnabled: true,
            ambientIntensity: 0.5,
            ambientColor: 0xffffff,
            directionalEnabled: true,
            directionalIntensity: 1.0,
            directionalColor: 0x88ccee, // Blueish tone
            directionalX: 10,
            directionalY: 20,
            directionalZ: 10,
            directional2Enabled: false,
            directional2Intensity: 1.0,
            directional2Color: 0xffffff,
            directional2X: 0,
            directional2Y: 50,
            directional2Z: 0,
        }, options);

        // Ambient light
        this.ambientLight = new THREE.AmbientLight(this.options.ambientColor, this.options.ambientIntensity);
        this.ambientLight.visible = !!this.options.ambientEnabled;
        this.scene.add(this.ambientLight);

        // Directional light 1
        this.dirLight = new THREE.DirectionalLight(this.options.directionalColor, this.options.directionalIntensity);
        this.dirLight.position.set(this.options.directionalX, this.options.directionalY, this.options.directionalZ);
        this.dirLight.castShadow = true;

        // Shadow configuration for Light 1
        this.dirLight.shadow.mapSize.width = 1024;
        this.dirLight.shadow.mapSize.height = 1024;
        this.dirLight.shadow.camera.near = 0.5;
        this.dirLight.shadow.camera.far = 100;
        this.dirLight.shadow.camera.left = -50;
        this.dirLight.shadow.camera.right = 50;
        this.dirLight.shadow.camera.top = 50;
        this.dirLight.shadow.camera.bottom = -50;

        this.dirLight.visible = !!this.options.directionalEnabled;
        this.scene.add(this.dirLight);

        // Directional light 2
        this.dirLight2 = new THREE.DirectionalLight(this.options.directional2Color, this.options.directional2Intensity);
        this.dirLight2.position.set(this.options.directional2X, this.options.directional2Y, this.options.directional2Z);
        this.dirLight2.castShadow = true;

        // Shadow configuration for Light 2
        this.dirLight2.shadow.mapSize.width = 1024;
        this.dirLight2.shadow.mapSize.height = 1024;
        this.dirLight2.shadow.camera.near = 0.5;
        this.dirLight2.shadow.camera.far = 100;
        this.dirLight2.shadow.camera.left = -50;
        this.dirLight2.shadow.camera.right = 50;
        this.dirLight2.shadow.camera.top = 50;
        this.dirLight2.shadow.camera.bottom = -50;

        this.dirLight2.visible = !!this.options.directional2Enabled;
        this.scene.add(this.dirLight2);

    }

    setDirectionalLightHelperVisible(visible) {
        if (visible) {
            if (!this.dirLightHelper) {
                this.dirLightHelper = new THREE.DirectionalLightHelper(this.dirLight, 5);
                this.scene.add(this.dirLightHelper);
            }
            this.dirLightHelper.visible = true;
            this.dirLightHelper.update();
        } else {
            if (this.dirLightHelper) {
                this.dirLightHelper.visible = false;
            }
        }
    }

    setDirectionalLight2HelperVisible(visible) {
        if (visible) {
            if (!this.dirLight2Helper) {
                this.dirLight2Helper = new THREE.DirectionalLightHelper(this.dirLight2, 5);
                this.scene.add(this.dirLight2Helper);
            }
            this.dirLight2Helper.visible = true;
            this.dirLight2Helper.update();
        } else {
            if (this.dirLight2Helper) {
                this.dirLight2Helper.visible = false;
            }
        }
    }

    update(options = {}) {
        // merge and keep reference
        Object.assign(this.options, options);

        // ambient
        if (this.ambientLight) {
            this.ambientLight.intensity = this.options.ambientIntensity;
            this.ambientLight.color.set(this.options.ambientColor);
            this.ambientLight.visible = !!this.options.ambientEnabled;
        }

        // directional 1
        if (this.dirLight) {
            this.dirLight.intensity = this.options.directionalIntensity;
            this.dirLight.color.set(this.options.directionalColor);
            this.dirLight.visible = !!this.options.directionalEnabled;
            this.dirLight.position.set(this.options.directionalX, this.options.directionalY, this.options.directionalZ);

            if (this.dirLightHelper && this.dirLightHelper.visible) {
                this.dirLightHelper.update();
            }
        }

        // directional 2
        if (this.dirLight2) {
            this.dirLight2.intensity = this.options.directional2Intensity;
            this.dirLight2.color.set(this.options.directional2Color);
            this.dirLight2.visible = !!this.options.directional2Enabled;
            this.dirLight2.position.set(this.options.directional2X, this.options.directional2Y, this.options.directional2Z);

            if (this.dirLight2Helper && this.dirLight2Helper.visible) {
                this.dirLight2Helper.update();
            }
        }
    }

    dispose() {
        if (this.ambientLight) {
            this.scene.remove(this.ambientLight);
            this.ambientLight = null;
        }
        if (this.dirLight) {
            this.scene.remove(this.dirLight);
            this.dirLight = null;
        }
        if (this.dirLightHelper) {
            this.scene.remove(this.dirLightHelper);
            this.dirLightHelper = null;
        }
        if (this.dirLight2) {
            this.scene.remove(this.dirLight2);
            this.dirLight2 = null;
        }
        if (this.dirLight2Helper) {
            this.scene.remove(this.dirLight2Helper);
            this.dirLight2Helper = null;
        }
    }
}

export { Lights };

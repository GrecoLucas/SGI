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
            directionalColor: 0xffffff,
            directionalX: 5,
            directionalY: 10,
            directionalZ: 7.5,
        }, options);

        // Ambient light
        this.ambientLight = new THREE.AmbientLight(this.options.ambientColor, this.options.ambientIntensity);
        this.ambientLight.visible = !!this.options.ambientEnabled;
        this.scene.add(this.ambientLight);

        // Directional light
        this.dirLight = new THREE.DirectionalLight(this.options.directionalColor, this.options.directionalIntensity);
        this.dirLight.position.set(this.options.directionalX, this.options.directionalY, this.options.directionalZ);
        this.dirLight.castShadow = true;
        this.dirLight.visible = !!this.options.directionalEnabled;
        this.scene.add(this.dirLight);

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

        // directional
        if (this.dirLight) {
            this.dirLight.intensity = this.options.directionalIntensity;
            this.dirLight.color.set(this.options.directionalColor);
            this.dirLight.visible = !!this.options.directionalEnabled;
            this.dirLight.position.set(this.options.directionalX, this.options.directionalY, this.options.directionalZ);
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
    }
}

export { Lights };

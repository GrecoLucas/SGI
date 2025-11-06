import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export default class BlenderFish extends THREE.Object3D {
    constructor(scale_factor = 1) {
        super();

        this.scale_factor = scale_factor;
        this.loader = new GLTFLoader();

        // Load the GLB file
        this.loadModel();
    }

    loadModel() {
        this.loader.load(
            './blender/fish.glb',
            (gltf) => {
                // Model loaded successfully
                const model = gltf.scene;

                // Apply scale
                model.scale.set(this.scale_factor, this.scale_factor, this.scale_factor);

                // Enable shadows
                model.traverse((child) => {
                    if (child instanceof THREE.Mesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                // Add the model to this object
                this.add(model);

                console.log('Fish GLB model loaded successfully');
            },
            (xhr) => {
                // Loading progress
                console.log((xhr.loaded / xhr.total * 100) + '% loaded');
            },
            (error) => {
                // Error handling
                console.error('An error occurred loading the fish model:', error);
            }
        );
    }
}

export { BlenderFish };

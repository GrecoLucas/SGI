import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getRandomBetweenInclusive } from '../../utils/utils.js';

export default class BlenderFish extends THREE.Object3D {
    constructor(textureHelper = null, scale_factor = 0.12) {
        super();

        this.headLength = 1.0;
        this.headHeight = 1.3;
        this.headWidth = 1.6;
        this.bodyLength = 4.0;
        this.finHeight = 1.0;
        this.finLength = 1.0;
        this.dorsalFinHeight = 0.7;

        this.scale_factor = scale_factor;
        this.textureHelper = textureHelper;
        this.loader = new GLTFLoader();

        // Load the GLB file
        this.loadModel();

        this.bones = [];
        const bone0 = new THREE.Bone(); // Head/Root
        const bone1 = new THREE.Bone(); // Mid-body
        const bone2 = new THREE.Bone(); // Tail
        const bone3 = new THREE.Bone(); // Tail
        const bone4 = new THREE.Bone(); // Tail

        // Set bone hierarchy
        bone0.add(bone1);
        bone1.add(bone2);
        bone2.add(bone3);
        bone3.add(bone4);

        // Position bones along the "spine" (x-axis)
        bone0.position.x = 0; // Head-point
        bone1.position.x = -this.headLength; // At head/body junction
        bone2.position.x = -this.bodyLength / 2; // Mid-body
        bone3.position.x = -this.bodyLength / 2; // At tail start
        bone4.position.x = -this.finLength; // Tail fin

        this.bones.push(bone0, bone1, bone2, bone3, bone4);

        // Add the root bone to this Object3D
        this.add(this.bones[0]);
    }

    loadModel() {
        console.log('BlenderFish: Starting to load model from ./blender/fish.glb');
        this.loader.load(
            './blender/fish.glb',
            (gltf) => {
                const model = gltf.scene;
                console.log('BlenderFish: GLTF loaded successfully');
                console.log('BlenderFish: Model children count:', model.children.length);

                let foundMesh = false;
                model.traverse((child) => {
                    console.log('BlenderFish: Child type:', child.type, 'name:', child.name);

                    if (child instanceof THREE.SkinnedMesh) {
                        this.skeleton = child.skeleton;
                        this.skinnedMesh = child; // Store reference

                        console.log('BlenderFish: Found SkinnedMesh!');
                        console.log('BlenderFish: Skeleton bones:', this.skeleton.bones.length);
                        this.skeleton.bones.forEach((bone, i) => {
                            console.log(`  Bone ${i}:`, bone.name);
                        });

                        // Ensure the mesh has a visible material
                        if (!child.material) {
                            console.warn('BlenderFish: SkinnedMesh has no material, creating default');
                            child.material = new THREE.MeshStandardMaterial({
                                color: 0xff0000, // Bright red for visibility
                                side: THREE.DoubleSide
                            });
                        } else {
                            console.log('BlenderFish: Material type:', child.material.type);
                            // Make sure material is visible
                            if (child.material.transparent) {
                                child.material.opacity = 1.0;
                            }
                        }

                        // Apply random fish texture
                        if (this.textureHelper) {
                            const x = getRandomBetweenInclusive(1, 3);
                            this.textureHelper.applyTextureToMaterial(child.material, `fish${x}`);
                            child.material.metalness = 0.1;
                            child.material.roughness = 0.5;
                        }

                        child.castShadow = true;
                        child.receiveShadow = true;
                        child.visible = true;
                        foundMesh = true;
                    } else if (child instanceof THREE.Mesh) {
                        console.log('BlenderFish: Found regular Mesh');
                        if (!child.material) {
                            child.material = new THREE.MeshStandardMaterial({
                                color: 0xff0000,
                                side: THREE.DoubleSide
                            });
                        }

                        // Apply random fish texture
                        if (this.textureHelper) {
                            const x = getRandomBetweenInclusive(1, 3);
                            this.textureHelper.applyTextureToMaterial(child.material, `fish${x}`);
                            child.material.metalness = 0.1;
                            child.material.roughness = 0.5;
                        }

                        child.visible = true;
                        foundMesh = true;
                    }
                });

                if (!foundMesh) {
                    console.error('BlenderFish: NO MESH FOUND IN MODEL!');
                }

                // Scale the model to match ComplexFish size
                model.scale.set(this.scale_factor, this.scale_factor, this.scale_factor);
                console.log('BlenderFish: Model scale set to:', this.scale_factor);

                // Ensure model is visible
                model.visible = true;
                model.traverse((child) => {
                    child.visible = true;
                    child.frustumCulled = false; // Disable frustum culling for debugging
                });

                this.add(model);
                this.modelLoaded = true;

                console.log('BlenderFish: Model added to scene');
                console.log('BlenderFish: This object visible:', this.visible);
                console.log('BlenderFish: This object children:', this.children.length);
                console.log('BlenderFish: Model visible:', model.visible);
                console.log('BlenderFish: Final scale:', this.scale_factor);
            },
            (progress) => {
                const percent = progress.total > 0 ? (progress.loaded / progress.total * 100).toFixed(2) : 'unknown';
                console.log('BlenderFish: Loading progress:', percent + '%');
            },
            (error) => {
                console.error('BlenderFish: ERROR loading model:', error);
                console.error('BlenderFish: Error details:', error.message);
            }
        );
    }

    update(delta = 0.016, elapsedTime = 0) {
        if (!this.skeleton) {
            // console.log('No skeleton found yet'); // Debug
            return;
        }

        // console.log('Updating fish at time:', elapsedTime); // Debug

        const swimSpeed = 2.0;
        const swimTime = elapsedTime * swimSpeed;

        // Animate bones (bone 0 is usually root/head, so start at 1)
        if (this.skeleton.bones.length > 1) {
            this.skeleton.bones[1].rotation.x = Math.sin(swimTime) * 0.2;
        }
        if (this.skeleton.bones.length > 2) {
            this.skeleton.bones[2].rotation.x = Math.sin(swimTime + 0.5) * 0.3;
        }
        if (this.skeleton.bones.length > 3) {
            this.skeleton.bones[3].rotation.x = Math.sin(swimTime + 1.0) * 0.4;
        }
        if (this.skeleton.bones.length > 4) {
            this.skeleton.bones[4].rotation.x = Math.sin(swimTime + 1.5) * 0.5;
        }

        // CRITICAL: Update skeleton matrices
        this.skeleton.update();

        // console.log('Fish visible:', this.visible, 'Model visible:', this.children.length); // Debug
    }
}

export { BlenderFish };

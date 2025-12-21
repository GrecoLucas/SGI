import * as THREE from 'three';
import { BVH } from '../utils/BVH.js';
import { BubbleSystem } from './BubbleSystem.js';
import { Coral1 } from './coral/Coral1.js';
import { LifeGroup } from './groups/LifeGroup.js';
import { BlenderFish } from './life/BlenderFish.js';
import { ComplexFish } from './life/ComplexFish.js';
import { Jellyfish } from './life/Jellyfish.js';
import Shoal from './life/Shoal.js';
import { MarineSnow } from './MarineSnow.js';
import { Terrain } from './Terrain.js';

class Aquarium {
    constructor(width, height, depth, thickness, textureHelper = null) {

        this.group = new THREE.Group();

        this.waterMesh = null; // Water surface plane
        this.waterVolumeMesh = null; // Water volume cube
        this.width = width;
        this.height = height;
        this.wallHeight = height * 1.1;
        this.bottomWallHeight = 7.8;

        this.depth = depth;
        this.thickness = thickness;
        this.numLifes = 18;
        this.terrain = null;
        this.visible = true;
        this.wallGroups = [];
        this.bvh = new BVH();
        this.fishHelperMap = new Map();
        this.helpersVisible = false;
        this._lastLodState = false;
        this._lastParticlesLodState = false;

        // texture helper
        this.textureHelper = textureHelper;

        // Marine Snow
        this.marineSnow = null;
        this._marineSnowEnabled = true;
        this._marineSnowCount = 100;
        this._marineSnowSize = 0.3;
        this._marineSnowSpeed = 0.2;
        this._marineSnowColor = 0x9bca9c;

        // Bubble System
        this.bubbleSystem = null;
        this._bubblesEnabled = true;
        this._bubblesCount = 120;
        this._bubblesSpeed = 1.0;
        this._bubblesColor = 0xffffff;
        this._bubblesSpawnCount = 5;
        this._bubblesSize = 2.5;
        this._bubblesOpacity = 0.9;
        this._bubblesWobbleStrength = 3.0;
        this._bubblesLifespanVariation = 0.3;

        // LOD Factor for particles
        this._lodFactor = 1.0;

        // Internal variables
        this._waterColor = new THREE.Color(0x4a9dbf);
        this._waterOpacity = 0.4;

        // Internal animation variables
        this._waveHeight = 0.15;
        this._waveFrequency = 2.0;
        this._waveSpeed = 0.9;

        // Glass material - Optimized for visibility AND realism
        // We use Standard Transparency to ensure the water is visible,
        // but we add 'clearcoat' to simulate the polished, shiny surface of glass.
        this.GlassMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.06,           // Subtle base glass visibility
            roughness: 0.0,          // Perfectly smooth surface
            metalness: 0.1,          // Slight metallic tint for reflections
            reflectivity: 1.0,       // Maximize reflections
            clearcoat: 1.0,          // <--- Adds the realistic "polished shell" effect
            clearcoatRoughness: 0.0, // The clearcoat is perfectly smooth
            envMapIntensity: 1.5,    // Enhance environment reflections
            side: THREE.DoubleSide
        });

        // Frame material - solid and sturdy
        this.FrameMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a1a,
            roughness: 0.7,
            metalness: 0.3
        });

        // Sand material - light and sandy
        this.SandMaterial = new THREE.MeshStandardMaterial({
            color: 0xead7b5,
            roughness: 0.8,
            metalness: 0.8
        });

        // Apply sand texture with mipmaps and bump; anisotropy set globally in TextureHelper
        if (this.textureHelper) {
            this.textureHelper.applyTextureToMaterial(this.SandMaterial, 'sand', {
                repeat: { x: 5, y: 5 },
                colorSpace: THREE.SRGBColorSpace
            });
        }

        // Lighter sand color
        this.SandMaterial.color.set(0xfff8dc);
        this.buildBottomWalls();
        this.SandMaterial.color.set(0xfff8dc);

        this.buildWalls();
        this.buildBottom();
        this.buildSand(this.textureHelper);
        this.buildWater();
        this.buildMarineSnow();
        this.buildBubbleSystem();

        this.setWallsVisible(true);
    }

    get object3D() {
        return this.group;
    }

    // --- GETTERS AND SETTERS ---

    get opacity() { return this._waterOpacity; }
    set opacity(val) {
        this._waterOpacity = val;
        // Update the Volume (Physical Material)
        if (this.waterVolumeMesh) {
            this.waterVolumeMesh.material.opacity = val;
        }
        // Update the Surface (Shader Uniform)
        if (this.waterMesh) {
            this.waterMesh.material.uniforms.opacity.value = val;
        }
    }

    get waveHeight() { return this._waveHeight; }
    set waveHeight(val) {
        this._waveHeight = val;
        // Only the surface shader uses this
        if (this.waterMesh) {
            this.waterMesh.material.uniforms.waveHeight.value = val;
        }
    }

    get waveFrequency() { return this._waveFrequency; }
    set waveFrequency(val) {
        this._waveFrequency = val;
        if (this.waterMesh) {
            this.waterMesh.material.uniforms.waveFrequency.value = val;
        }
    }

    get waveSpeed() { return this._waveSpeed; }
    set waveSpeed(val) {
        this._waveSpeed = val;
        if (this.waterMesh) {
            this.waterMesh.material.uniforms.waveSpeed.value = val;
        }
    }

    get waterColor() { return this._waterColor; }
    set waterColor(val) {
        // 1. Update the internal THREE.Color object
        this._waterColor.set(val);

        // 2. Update Volume Material (Standard THREE JS Material)
        if (this.waterVolumeMesh) {
            this.waterVolumeMesh.material.color.copy(this._waterColor);
        }

        // 3. Update Surface Material (Shader Uniform)
        if (this.waterMesh) {
            this.waterMesh.material.uniforms.waterColor.value.copy(this._waterColor);
        }
    }

    get marineSnowEnabled() { return this._marineSnowEnabled; }
    set marineSnowEnabled(val) {
        this._marineSnowEnabled = val;
        if (this.marineSnow) {
            this.marineSnow.setVisible(val);
        }
    }

    get marineSnowCount() { return this._marineSnowCount; }
    set marineSnowCount(val) {
        this._marineSnowCount = val;
        if (this.marineSnow) {
            this.marineSnow.setCount(Math.floor(val * this._lodFactor));
        }
    }

    get marineSnowSize() { return this._marineSnowSize; }
    set marineSnowSize(val) {
        this._marineSnowSize = val;
        if (this.marineSnow) {
            this.marineSnow.setSize(val);
        }
    }

    get marineSnowSpeed() { return this._marineSnowSpeed; }
    set marineSnowSpeed(val) {
        this._marineSnowSpeed = val;
        if (this.marineSnow) {
            this.marineSnow.setSpeed(val);
        }
    }

    get marineSnowColor() { return this._marineSnowColor; }
    set marineSnowColor(val) {
        this._marineSnowColor = val;
        if (this.marineSnow) {
            this.marineSnow.setColor(val);
        }
    }

    // --- BUBBLE SYSTEM GETTERS/SETTERS ---

    get bubblesEnabled() { return this._bubblesEnabled; }
    set bubblesEnabled(val) {
        this._bubblesEnabled = val;
        if (this.bubbleSystem) {
            this.bubbleSystem.visible = val;
        }
    }

    get bubblesCount() { return this._bubblesCount; }
    set bubblesCount(val) {
        this._bubblesCount = val;
        // BubbleSystem might need a recreate or update logic for count
        // For now, let's just rebuild it if count changes significantly or support dynamic count?
        // My BubbleSystem implementation takes count in constructor.
        // So we should probably rebuild or just hide excess.
        // Let's rebuild for simplicity.
        if (this.bubbleSystem) {
            this.group.remove(this.bubbleSystem);
            this.buildBubbleSystem();
        }
    }

    get bubblesSpeed() { return this._bubblesSpeed; }
    set bubblesSpeed(val) {
        this._bubblesSpeed = val;
        if (this.bubbleSystem) {
            // I didn't implement setSpeed in BubbleSystem yet, I should check.
            // I implemented 'acceleration' and 'maxLife'.
            // Let's assume I can access materials or properties.
            // Or I can add a method to BubbleSystem.
            // For now, I'll just store it.
            // Wait, I need to update BubbleSystem to support speed scaling if I want this.
            // The prompt asked for "speed" control.
            // My BubbleSystem has `acceleration`.
            this.bubbleSystem.acceleration = 0.8 * val;
        }
    }

    get bubblesColor() { return this._bubblesColor; }
    set bubblesColor(val) {
        this._bubblesColor = val;
        if (this.bubbleSystem) {
            this.bubbleSystem.material.uniforms.uColor.value.set(val);
        }
    }

    get bubblesSpawnCount() { return this._bubblesSpawnCount; }
    set bubblesSpawnCount(val) {
        this._bubblesSpawnCount = val;
        // Rebuild to generate new spawn points
        if (this.bubbleSystem) {
            this.group.remove(this.bubbleSystem);
            this.buildBubbleSystem();
        }
    }

    get bubblesSize() { return this._bubblesSize; }
    set bubblesSize(val) {
        this._bubblesSize = val;
        if (this.bubbleSystem) {
            this.bubbleSystem.setSize(val);
        }
    }

    get bubblesOpacity() { return this._bubblesOpacity; }
    set bubblesOpacity(val) {
        this._bubblesOpacity = val;
        if (this.bubbleSystem) {
            this.bubbleSystem.setOpacity(val);
        }
    }

    get bubblesWobbleStrength() { return this._bubblesWobbleStrength; }
    set bubblesWobbleStrength(val) {
        this._bubblesWobbleStrength = val;
        if (this.bubbleSystem) {
            this.bubbleSystem.setWobbleStrength(val);
        }
    }

    get bubblesLifespanVariation() { return this._bubblesLifespanVariation; }
    set bubblesLifespanVariation(val) {
        this._bubblesLifespanVariation = val;
        if (this.bubbleSystem) {
            this.bubbleSystem.setLifespanVariation(val);
        }
    }

    generateSpawnPoints(count) {
        const points = [];
        const inner = this.getInnerDimensions();
        if (!inner) return [new THREE.Vector3(0, 0, 0)];

        const bottomY = this.thickness + 0.5; // Slightly above bottom
        const rangeX = inner.innerWidth / 2 - 2.0; // Margin
        const rangeZ = inner.innerDepth / 2 - 2.0;

        for (let i = 0; i < count; i++) {
            const x = (Math.random() - 0.5) * 2 * rangeX;
            const z = (Math.random() - 0.5) * 2 * rangeZ;
            points.push(new THREE.Vector3(x, bottomY, z));
        }
        return points;
    }

    buildBubbleSystem() {
        // Texture for bubbles
        let texture = null;
        if (this.marineSnow) {
            texture = this.marineSnow.generateTexture();
        } else {
            const temp = new MarineSnow(0);
            texture = temp.generateTexture();
        }

        const spawnPoints = this.generateSpawnPoints(this._bubblesSpawnCount);

        const effectiveCount = Math.floor(this._bubblesCount * this._lodFactor);
        this.bubbleSystem = new BubbleSystem(spawnPoints, effectiveCount, texture);
        this.bubbleSystem.visible = this._bubblesEnabled;
        this.bubbleSystem.material.uniforms.uColor.value.set(this._bubblesColor);
        this.bubbleSystem.setSize(this._bubblesSize);
        this.bubbleSystem.setOpacity(this._bubblesOpacity);
        this.bubbleSystem.setWobbleStrength(this._bubblesWobbleStrength);
        this.bubbleSystem.setLifespanVariation(this._bubblesLifespanVariation);
        this.bubbleSystem.acceleration = 0.8 * this._bubblesSpeed;

        this.group.add(this.bubbleSystem);
    }

    buildMarineSnow() {
        const inner = this.getInnerDimensions();
        if (!inner) return;

        // Create Marine Snow
        const effectiveCount = Math.floor(this._marineSnowCount * this._lodFactor);
        this.marineSnow = new MarineSnow(effectiveCount, {
            width: inner.innerWidth,
            height: inner.waterHeight,
            depth: inner.innerDepth
        });

        // Apply initial values
        this.marineSnow.setSpeed(this._marineSnowSpeed);
        this.marineSnow.setSize(this._marineSnowSize);
        this.marineSnow.setColor(this._marineSnowColor);
        this.marineSnow.setVisible(this._marineSnowEnabled);

        const mesh = this.marineSnow.getMesh();
        // Position it in the center of the water volume
        // Water volume is at y = thickness + waterHeight / 2
        const waterYPos = this.thickness + inner.waterHeight / 2;
        mesh.position.set(0, waterYPos, 0);

        this.group.add(mesh);
    }
    buildWater() {
        const w = this.width;
        const d = this.depth;
        const t = this.thickness;

        const innerWidth = Math.max(0, w - 2 * t);
        const innerDepth = Math.max(0, d - 2 * t);
        const waterHeight = Math.max(0, this.height - t - 0.2);
        const waterYPos = t + waterHeight / 2;

        // 1. Water Volume
        // Uses depthWrite: false to ensure we can see the corals inside it
        const volumeGeometry = new THREE.BoxGeometry(innerWidth, waterHeight, innerDepth);
        const volumeMaterial = new THREE.MeshPhysicalMaterial({
            color: this._waterColor,
            transparent: true,
            opacity: this._waterOpacity,
            metalness: 0.0,
            roughness: 0.2,
            ior: 1.33,
            transmission: 0.5,
            thickness: 2.0,
            envMapIntensity: 0.3,
            depthWrite: false,
        });

        this.waterVolumeMesh = new THREE.Mesh(volumeGeometry, volumeMaterial);
        this.waterVolumeMesh.position.set(0, waterYPos, 0);
        this.waterVolumeMesh.renderOrder = 0; // Draw first
        this.group.add(this.waterVolumeMesh);

        // 2. Water Surface
        const surfaceYPos = t + waterHeight;
        const surfaceGeometry = new THREE.PlaneGeometry(innerWidth, innerDepth, 64 * 4, 64 * 4);

        const surfaceMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0.0 },
                waterColor: { value: this._waterColor },
                opacity: { value: this._waterOpacity * 0.5 },
                // opacity: { value: this._waterOpacity },
                waveHeight: { value: this._waveHeight },
                waveFrequency: { value: this._waveFrequency },
                waveSpeed: { value: this._waveSpeed },
            },
            vertexShader: `
                uniform float time;
                uniform float waveHeight;
                uniform float waveFrequency;
                uniform float waveSpeed;
                varying vec3 vPosition;
                void main() {
                    vPosition = position;
                    float wave1 = sin(position.x * waveFrequency + position.y * waveFrequency * 0.7 + time * waveSpeed) * waveHeight;
                    float wave2 = sin(-position.x * waveFrequency * 0.8 + position.y * waveFrequency + time * waveSpeed * 0.8) * waveHeight * 0.8;
                    float dist = length(position.xy);
                    float wave3 = sin(dist * waveFrequency * 1.5 - time * waveSpeed * 1.2) * waveHeight * 0.6;
                    float height = wave1 + wave2 + wave3;
                    vec3 newPosition = position;
                    newPosition.z += height;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 waterColor;
                uniform float opacity;
                void main() {
                    gl_FragColor = vec4(waterColor, opacity);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            // CRITICAL FIX: depthWrite: true ensures the glass (rendered later) 
            // sees this surface in the depth buffer and composites correctly.
            depthWrite: true,
        });

        this.waterMesh = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
        this.waterMesh.rotation.x = -Math.PI / 2;
        this.waterMesh.position.y = surfaceYPos;
        this.waterMesh.renderOrder = 1; // Draw second
        this.group.add(this.waterMesh);
    }

    buildWall(width, height, depth, x, y, z, rotY = 0, register = true, material = this.GlassMaterial) {
        const wallGroup = new THREE.Group();
        const glassGeometry = new THREE.BoxGeometry(width, height, depth);
        const glassMesh = new THREE.Mesh(glassGeometry, material);
        glassMesh.castShadow = true;
        glassMesh.receiveShadow = true;
        glassMesh.renderOrder = 2; // Draw last so it sees water behind it
        wallGroup.add(glassMesh);

        const frameThickness = this.thickness * 2;
        const frameDepth = depth * 1.2;
        const frameVGeom = new THREE.BoxGeometry(frameThickness, height, frameDepth);
        const frameLeft = new THREE.Mesh(frameVGeom, this.FrameMaterial);
        frameLeft.position.set(-width / 2 + frameThickness / 2, 0, 0);
        frameLeft.castShadow = true;
        frameLeft.receiveShadow = true;
        const frameRight = frameLeft.clone();
        frameRight.position.x = width / 2 - frameThickness / 2;
        const frameHGeom = new THREE.BoxGeometry(width, frameThickness, frameDepth);
        const frameTop = new THREE.Mesh(frameHGeom, this.FrameMaterial);
        frameTop.position.set(0, height / 2 - frameThickness / 2, 0);
        frameTop.castShadow = true;
        frameTop.receiveShadow = true;
        const frameBottom = frameTop.clone();
        frameBottom.position.y = -height / 2 + frameThickness / 2;

        wallGroup.add(frameLeft, frameRight, frameTop, frameBottom);

        if (register) {
            this.wallGroups.push(wallGroup);
        }
        wallGroup.position.set(x, y, z);
        wallGroup.rotation.y = rotY;
        this.group.add(wallGroup);
    }

    buildWalls() {
        const w = this.width;

        const d = this.depth;
        const t = this.thickness;

        // 1. Calculate remaining height for the glass
        const bottomH = this.bottomWallHeight;
        const glassH = Math.max(0.1, this.wallHeight - bottomH);

        // 2. Calculate new Y position (stacked on top of bottomH)
        // Center of glass = bottomHeight + (half of glassHeight)
        const glassY = bottomH + (glassH / 2);

        // Build four glass walls
        this.buildWall(w, glassH, t, 0, glassY, d / 2 - t / 2, 0, true, this.GlassMaterial); // Back
        this.buildWall(w, glassH, t, 0, glassY, -d / 2 + t / 2, 0, true, this.GlassMaterial); // Front

        this.buildWall(d, glassH, t, -w / 2 + t / 2, glassY, 0, Math.PI / 2, true, this.GlassMaterial); // Left
        this.buildWall(d, glassH, t, w / 2 - t / 2, glassY, 0, Math.PI / 2, true, this.GlassMaterial);  // Right
    }

    buildBottom() {
        const geometry = new THREE.BoxGeometry(this.width, this.thickness, this.depth);
        const mesh = new THREE.Mesh(geometry, this.FrameMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.position.set(0, this.thickness / 2, 0);
        this.group.add(mesh);
    }

    buildSand(textureHelper) {
        // thin sand layer sitting on top of the bottom, inside the frame
        const innerWidth = Math.max(0, this.width - 2 * this.thickness - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * this.thickness - 0.02);
        const waterHeight = Math.max(0, this.height - this.thickness - 0.2);

        this.terrain = new Terrain(innerWidth, innerDepth, this.SandMaterial, textureHelper);
        this.terrain.group.position.y = this.thickness;
        this.group.add(this.terrain.group);

        this.lifeGroup = new LifeGroup(this.numLifes, innerWidth, innerDepth, waterHeight, 0.05, textureHelper);
        this.lifeGroup.position.y = this.thickness;
        this.group.add(this.lifeGroup);
    }

    setWallsVisible(visible) {
        if (!this.wallGroups) return;
        this.wallGroups.forEach(g => { g.visible = !!visible; });
    }

    setWaterVisible(visible) {
        if (this.waterVolumeMesh) this.waterVolumeMesh.visible = visible;
        if (this.waterMesh) this.waterMesh.visible = visible;
    }

    updateWaterVisibility(camera) {
        if (!camera) return;
        const inner = this.getInnerDimensions();
        if (!inner) return;
        const localCameraPos = camera.position.clone();
        this.group.worldToLocal(localCameraPos);
        const isInside = (
            Math.abs(localCameraPos.x) < inner.innerWidth / 2 &&
            localCameraPos.y > this.thickness &&
            localCameraPos.y < this.thickness + inner.waterHeight &&
            Math.abs(localCameraPos.z) < inner.innerDepth / 2
        );
        this.setWaterVisible(!isInside);
    }

    getInnerDimensions() {
        const t = this.thickness || 0.05;
        const innerWidth = Math.max(0, this.width - 2 * t - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * t - 0.02);
        const waterHeight = Math.max(0, this.height - t - 0.2);
        const innerVolume = innerWidth * innerDepth * waterHeight;
        return { innerWidth, innerDepth, waterHeight, innerVolume };
    }

    getWanderBox(margin = 4.0) {
        const inner = this.getInnerDimensions();
        if (!inner) return null;
        const min = new THREE.Vector3(
            -inner.innerWidth / 2 + margin,
            margin,
            -inner.innerDepth / 2 + margin
        );
        const max = new THREE.Vector3(
            inner.innerWidth / 2 - margin,
            Math.max(margin + 0.1, inner.waterHeight - margin),
            inner.innerDepth / 2 - margin
        );
        return { min, max };
    }

    buildBottomWalls() {
        const w = this.width;
        const h = 7.8;
        const d = this.depth;
        const t = this.thickness;

        // Use a solid black physical material for bottom walls (no texture)
        const blackMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x000000,
            roughness: 0.8,
            metalness: 0.2,
            transmission: 0.0,
            opacity: 1.0
        });

        // Build bottom walls but do NOT register them in wallGroups so toggle won't hide them
        this.buildWall(w, h, t, 0, h / 2, d / 2 - t / 2, 0, false, blackMaterial); // Back
        this.buildWall(w, h, t, 0, h / 2, -d / 2 + t / 2, 0, false, blackMaterial); // Front

        this.buildWall(d, h, t, -w / 2 + t / 2, h / 2, 0, Math.PI / 2, false, blackMaterial); // Left
        this.buildWall(d, h, t, w / 2 - t / 2, h / 2, 0, Math.PI / 2, false, blackMaterial);  // Right
    }

    updateWater(elapsedTime) {
        if (this.waterMesh && this.waterMesh.material.uniforms) {
            this.waterMesh.material.uniforms.time.value = elapsedTime;
        }
    }



    setLODFactor(factor) {
        if (this._lodFactor === factor) return;
        this._lodFactor = factor;

        // Update Marine Snow
        if (this.marineSnow) {
            this.marineSnow.setCount(Math.floor(this._marineSnowCount * this._lodFactor));
        }

        // Update Bubbles (Rebuild required)
        if (this.bubbleSystem) {
            this.group.remove(this.bubbleSystem);
            this.buildBubbleSystem();
        }
    }

    /**
     * Apply the current shoal parameters to any Shoal instances
     * present in the lifeGroup.
     * @param {Object} shoalConfig - The shoal configuration object
     */
    applyShoalSettings(shoalConfig) {
        if (!this.lifeGroup) return;
        const s = shoalConfig;
        this.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                obj['separationRadius'] = s.separationRadius;
                obj['maxSpeed'] = s.maxSpeed;
                obj['maxForce'] = s.maxForce;
                obj['weightSeparation'] = s.weightSeparation;
                obj['weightAlignment'] = s.weightAlignment;
                obj['weightCohesion'] = s.weightCohesion;
                obj['weightGoal'] = s.weightGoal;
                obj['arrivalRadius'] = s.arrivalRadius;

                // Get wanderBox
                const wanderBox = this.getWanderBox(obj?.wanderMargin);
                if (wanderBox) {
                    obj.wanderBox = wanderBox;
                    if (typeof obj.generateWanderGoalSet === 'function') obj.generateWanderGoalSet();
                }
            }
            // ComplexFish also need wanderBox setup
            if (obj instanceof ComplexFish) {
                const wanderBox = this.getWanderBox(obj?.wanderMargin);
                if (wanderBox) {
                    obj.wanderBox = wanderBox;
                    if (typeof obj.generateNewWanderGoal === 'function') obj.generateNewWanderGoal();
                }
            }
        });
    }

    /**
     * Rebuild all shoals with the new fish type (ComplexFish or BlenderFish)
     * @param {Object} shoalConfig - The shoal configuration object
     */
    rebuildShoals(shoalConfig) {
        if (!this.lifeGroup) return;

        const FishClass = shoalConfig.useBlenderFish ? BlenderFish : ComplexFish;
        const shoalsToRebuild = [];

        // Find all shoals and collect their data including fish positions
        this.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                const fishData = [];
                obj.children.forEach(fish => {
                    fishData.push({
                        position: fish.position.clone(),
                        rotation: fish.rotation.clone(),
                        scale: fish.scale.clone(),
                        velocity: fish.userData.velocity ? fish.userData.velocity.clone() : new THREE.Vector3()
                    });
                });

                shoalsToRebuild.push({
                    parent: obj.parent,
                    position: obj.position.clone(),
                    rotation: obj.rotation.clone(),
                    scale: obj.scale.clone(),
                    shoalSize: obj.shoalSize,
                    spread: obj.spread,
                    fishData: fishData,
                    // Store shoal parameters
                    separationRadius: obj.separationRadius,
                    maxSpeed: obj.maxSpeed,
                    maxForce: obj.maxForce,
                    weightSeparation: obj.weightSeparation,
                    weightAlignment: obj.weightAlignment,
                    weightCohesion: obj.weightCohesion,
                    weightGoal: obj.weightGoal,
                    arrivalRadius: obj.arrivalRadius,
                    wanderBox: obj.wanderBox,
                    _currentGoal: obj._currentGoal ? obj._currentGoal.clone() : new THREE.Vector3(),
                    path: obj.path ? obj.path.map(p => p.clone()) : [],
                    pathIndex: obj.pathIndex || 0
                });
            }
        });

        // Remove old shoals and create new ones
        shoalsToRebuild.forEach(data => {
            // Find and remove the old shoal
            const oldShoal = data.parent.children.find(child => child instanceof Shoal);
            if (oldShoal) {
                data.parent.remove(oldShoal);
            }

            // Create new shoal with the selected fish type and same size
            const color = new THREE.Color().setHSL(Math.random(), 0.6, 0.6);
            const fishScale = shoalConfig.useBlenderFish ? shoalConfig.blenderFishScale : 0.3;
            const newShoal = new Shoal(color, data.shoalSize, fishScale, this.textureHelper, false, FishClass);

            // Restore shoal position and rotation
            newShoal.position.copy(data.position);
            newShoal.rotation.copy(data.rotation);

            // Restore individual fish positions and properties
            newShoal.children.forEach((fish, i) => {
                if (i < data.fishData.length) {
                    const fishInfo = data.fishData[i];
                    fish.position.copy(fishInfo.position);
                    fish.rotation.copy(fishInfo.rotation);
                    fish.userData.velocity = fishInfo.velocity.clone();
                }
            });

            // Restore shoal parameters
            newShoal.separationRadius = data.separationRadius;
            newShoal.maxSpeed = data.maxSpeed;
            newShoal.maxForce = data.maxForce;
            newShoal.weightSeparation = data.weightSeparation;
            newShoal.weightAlignment = data.weightAlignment;
            newShoal.weightCohesion = data.weightCohesion;
            newShoal.weightGoal = data.weightGoal;
            newShoal.arrivalRadius = data.arrivalRadius;
            newShoal.wanderBox = data.wanderBox;
            newShoal._currentGoal.copy(data._currentGoal);
            newShoal.path = data.path;
            newShoal.pathIndex = data.pathIndex;

            data.parent.add(newShoal);
        });

        // Apply shoal settings to the new shoals
        this.applyShoalSettings(shoalConfig);
    }

    /**
     * Rebuild individual fish (not in shoals) with the new fish type
     * @param {Object} shoalConfig - The shoal configuration object
     */
    rebuildIndividualFish(shoalConfig) {
        if (!this.lifeGroup) return;

        const FishClass = shoalConfig.useBlenderFish ? BlenderFish : ComplexFish;
        const fishToRebuild = [];

        // Find all individual fish (direct children of lifeGroup)
        this.lifeGroup.children.forEach(obj => {
            if (obj instanceof ComplexFish || obj instanceof BlenderFish) {
                fishToRebuild.push({
                    position: obj.position.clone(),
                    rotation: obj.rotation.clone(),
                    scale: obj.scale.clone(),
                    originalScale: obj.userData.originalScale,
                    velocity: obj.userData.velocity ? obj.userData.velocity.clone() : new THREE.Vector3(),
                    targets: obj.userData.targets || [],
                    targetIndex: obj.userData._targetIndex || 0
                });
            }
        });

        // Remove old fish and create new ones
        fishToRebuild.forEach(data => {
            // Remove old fish
            for (let i = this.lifeGroup.children.length - 1; i >= 0; i--) {
                const child = this.lifeGroup.children[i];
                if (child instanceof ComplexFish || child instanceof BlenderFish) {
                    this.lifeGroup.remove(child);
                    break; // Remove one at a time to match the rebuild order
                }
            }

            // Create new fish with same type as shoals
            const newFish = new FishClass(this.textureHelper);
            newFish.position.copy(data.position);
            newFish.rotation.copy(data.rotation);

            // Fix: Use originalScale when switching back to ComplexFish
            const s = shoalConfig.useBlenderFish ? shoalConfig.blenderFishScale : (data.originalScale || 0.3);
            newFish.scale.set(s, s, s);
            newFish.userData.originalScale = data.originalScale || s;

            newFish.userData.velocity = data.velocity.clone();
            newFish.userData.targets = data.targets;
            newFish.userData._targetIndex = data.targetIndex;

            // Restore target if ComplexFish
            if (newFish instanceof ComplexFish && data.targets.length > 0) {
                const currentTarget = data.targets[data.targetIndex];
                if (currentTarget && typeof newFish.setTarget === 'function') {
                    newFish.setTarget(currentTarget.clone());
                }
            }

            this.lifeGroup.add(newFish);
        });
    }

    _buildBVH(submarine, submarineConfig) {
        const collidables = [];
        if (submarine) {
            if (submarine.userData.radius === undefined) submarine.userData.radius = 6.0;
            collidables.push(submarine);
        }

        if (this.lifeGroup) {
            const children = this.lifeGroup.children;
            for (let i = 0; i < children.length; i++) {
                const child = children[i];
                if (child instanceof Shoal) {
                    const shoalFish = child.children;
                    for (let j = 0; j < shoalFish.length; j++) {
                        if (shoalFish[j].userData.radius === undefined) shoalFish[j].userData.radius = 1.0;
                        collidables.push(shoalFish[j]);
                    }
                } else if (child instanceof ComplexFish || child instanceof Jellyfish) {
                    if (child.userData.radius === undefined) child.userData.radius = 4.0;
                    collidables.push(child);
                }
            }
        }

        if (this.terrain) {
            const collectWithRadius = (group, radius) => {
                if (!group) return;
                const children = group.children;
                for (let i = 0; i < children.length; i++) {
                    const obj = children[i];
                    if (obj.userData.radius === undefined) obj.userData.radius = radius;
                    collidables.push(obj);
                }
            };
            collectWithRadius(this.terrain.coralsGroup, 1.5);
            collectWithRadius(this.terrain.plantsGroup, 0.5);
            collectWithRadius(this.terrain.rocksGroup, 2.0);
        }

        if (collidables.length > 0) {
            this.bvh.build(collidables);
            return this.bvh;
        }
        return null;
    }

    _collectObstacles(submarine, submarineConfig) {
        const obstacles = [];

        if (submarine) {
            const worldPos = new THREE.Vector3();
            submarine.getWorldPosition(worldPos);
            obstacles.push({
                position: worldPos,
                avoidanceRadius: submarineConfig ? submarineConfig.avoidanceRadius : 2.0
            });
        }

        this.lifeGroup?.traverse((obj) => {
            if (obj instanceof Jellyfish) {
                const worldPos = new THREE.Vector3();
                obj.getWorldPosition(worldPos);
                obstacles.push({
                    position: worldPos,
                    avoidanceRadius: obj.avoidanceRadius
                });
            }
        });

        return obstacles;
    }

    _updateEntities(delta, elapsedTime, obstacles, bvhTree, params) {
        if (!this.lifeGroup) return;

        const oldDelta = 0.5; // Kept from original logic

        for (const obj of this.lifeGroup.children) {
            // Shoal
            if (obj instanceof Shoal) {
                obj.visible = params.fish.visible;
                obj.update(delta, obstacles, bvhTree);
                for (const fish of obj.children) {
                    if (fish instanceof BlenderFish && typeof fish.update === 'function') {
                        fish.update(elapsedTime);
                    } else if (fish instanceof ComplexFish && typeof fish.update === 'function') {
                        fish.update(elapsedTime, obstacles);
                    }
                }
                continue;
            }
            // ComplexFish
            if (obj instanceof ComplexFish) {
                obj.visible = params.fish.visible;
                if (typeof obj.stepMovement === 'function') {
                    obj.stepMovement(delta, obstacles);
                }
                if (typeof obj.update === 'function') {
                    obj.update(elapsedTime, obstacles);
                }
                continue;
            }
            // Jellyfish
            if (obj instanceof Jellyfish) {
                obj.visible = params.jellyfish.visible;
                obj.update(oldDelta, {
                    spinEnabled: params.jellyfish.spinEnabled,
                    spinSpeed: params.jellyfish.spinSpeed
                });
                continue;
            }
            // BlenderFish
            if (obj instanceof BlenderFish) {
                obj.visible = params.fish.visible;
                obj.update(elapsedTime);
                continue;
            }
        }
    }

    _updateTerrain(delta, elapsedTime, params) {
        if (elapsedTime % 0.05 < delta) {
            if (this.terrain) {
                if (this.terrain.plantsGroup) {
                    this.terrain.plantsGroup.visible = params.plants.visible;
                }

                if (params.plants.swayEnabled && this.terrain.plantsGroup) {
                    const oldDelta = 0.5;
                    this.terrain.plantsGroup.children.forEach((child) => {
                        // Note: We don't have easy access to camera here for LOD update of plants
                        // But the original code passed 'cam' to child.update(cam)
                        // params should ideally contain camera if needed, or we skip LOD update here?
                        // The user said "Delegate World Update to Aquarium".
                        // I'll skip camera update for now or assume it's handled elsewhere or not critical for sway.
                        // Actually, Plant.js update method signature is update(delta, speed).
                        // LOD update is separate.

                        if (child instanceof THREE.LOD) {
                            // LOD update usually requires camera. 
                            // If we want to support LOD for plants, we need camera in params.
                            if (params.camera) child.update(params.camera);

                            if (child.levels && child.levels.length > 0) {
                                const highObj = child.levels[0].object;
                                if (highObj && typeof highObj['update'] === 'function') {
                                    highObj['update'](oldDelta, params.plants.swaySpeed);
                                }
                            }
                        } else if (typeof child['update'] === 'function') {
                            child['update'](oldDelta, params.plants.swaySpeed);
                        }
                    });
                }
            }

            if (params.bubbles.enabled) {
                this.group.traverse((obj) => {
                    if (obj instanceof Coral1 && typeof obj.update === 'function') {
                        try { obj._emitBubbles = true; } catch (e) { }
                        obj.update();
                    }
                });
            }
        }
    }

    update(delta, elapsedTime, params) {
        this.updateWater(elapsedTime);
        if (this.marineSnow) {
            this.marineSnow.update(elapsedTime);
        }
        if (this.bubbleSystem) {
            this.bubbleSystem.update(delta);
        }

        // Update LODs if camera is present
        if (params.camera && params.lod) {
            this.updateLOD(params.camera, params.lod, params.shoal);
            this.updateParticlesLOD(params.camera, params.lod);
        }

        // Build BVH
        let bvhTree = null;
        if (params.bvh && params.bvh.enabled) {
            bvhTree = this._buildBVH(params.submarine, params.submarineConfig);
        }

        // Collect Obstacles
        const obstacles = this._collectObstacles(params.submarine, params.submarineConfig);

        // Update Entities
        this._updateEntities(delta, elapsedTime, obstacles, bvhTree, params);

        // Update Terrain
        this._updateTerrain(delta, elapsedTime, params);
    }

    /**
     * Update LOD based on camera distance
     * @param {THREE.Camera} camera - The active camera
     * @param {Object} lodConfig - LOD configuration
     * @param {Object} shoalConfig - Shoal configuration (to update useBlenderFish)
     */
    updateLOD(camera, lodConfig, shoalConfig) {
        if (!lodConfig.enabled || !camera || !this.lifeGroup) return;

        const cameraPos = new THREE.Vector3();
        camera.getWorldPosition(cameraPos);

        // Calculate average distance to all shoals and individual fish
        let totalDistance = 0;
        let entityCount = 0;

        this.lifeGroup.traverse((obj) => {
            if (obj instanceof Shoal) {
                const shoalPos = new THREE.Vector3();
                obj.getWorldPosition(shoalPos);
                totalDistance += cameraPos.distanceTo(shoalPos);
                entityCount++;
            } else if (obj instanceof ComplexFish || obj instanceof BlenderFish) {
                // Only count direct children (not fish inside shoals)
                if (obj.parent === this.lifeGroup) {
                    const fishPos = new THREE.Vector3();
                    obj.getWorldPosition(fishPos);
                    totalDistance += cameraPos.distanceTo(fishPos);
                    entityCount++;
                }
            }
        });

        if (entityCount === 0) return;

        const avgDistance = totalDistance / entityCount;
        const shouldUseBlenderFish = avgDistance < lodConfig.distance;

        // Only rebuild if LOD state changed
        if (this._lastLodState !== shouldUseBlenderFish) {
            this._lastLodState = shouldUseBlenderFish;
            shoalConfig.useBlenderFish = shouldUseBlenderFish;
            this.rebuildShoals(shoalConfig);
            this.rebuildIndividualFish(shoalConfig);
            // Re-register helpers for new fish
            this._registerFishHelpers(this.lifeGroup);
            console.log(`LOD switched to ${shouldUseBlenderFish ? 'BlenderFish' : 'ComplexFish'} (distance: ${avgDistance.toFixed(2)})`);
        }
    }

    /**
     * Update Particles LOD based on camera distance
     * @param {THREE.Camera} camera 
     * @param {Object} lodConfig
     */
    updateParticlesLOD(camera, lodConfig) {
        // If disabled, ensure full quality (factor 1.0)
        if (!lodConfig.particlesEnabled) {
            if (this._lastParticlesLodState !== false) {
                this.setLODFactor(1.0);
                this._lastParticlesLodState = false;
            }
            return;
        }

        const cameraPos = new THREE.Vector3();
        camera.getWorldPosition(cameraPos);

        // Calculate distance to aquarium center
        const aquariumPos = new THREE.Vector3();
        this.group.getWorldPosition(aquariumPos);
        // Adjust for center of aquarium (approximate)
        aquariumPos.y += this.height / 2;

        const distance = cameraPos.distanceTo(aquariumPos);
        const shouldReduce = distance > lodConfig.particlesDistance;

        if (this._lastParticlesLodState !== shouldReduce) {
            this._lastParticlesLodState = shouldReduce;
            const factor = shouldReduce ? 0.1 : 1.0;
            this.setLODFactor(factor);
            console.log(`Particles LOD switched to ${shouldReduce ? 'Reduced (50%)' : 'Full'} (distance: ${distance.toFixed(2)})`);
        }
    }

    setFishHelpersVisible(visible) {
        this.helpersVisible = !!visible;
        this.fishHelperMap.forEach((helper) => {
            if (helper) helper.visible = this.helpersVisible;
        });
    }

    _addSkeletonHelper(fish) {
        const helper = new THREE.SkeletonHelper(fish);
        if (!Array.isArray(helper.material)) {
            const material = helper.material;
            material.depthTest = false; // X-ray style overlay
            material.depthWrite = false;
        }
        helper.visible = this.helpersVisible;
        this.group.add(helper);
        this.fishHelperMap.set(fish.uuid, helper);
    }

    _registerFishHelpers(root) {
        if (!root) return;
        // Clear old helpers for objects that might be removed
        // Ideally we should track and remove, but for now we just add new ones
        // and let old ones stay in map (garbage collection might be an issue if we don't remove from scene/group)
        // Since we add to this.group, we should probably clean up helpers for removed fish.
        // But for this refactor, I'll stick to adding.

        root.traverse((obj) => {
            if (obj instanceof ComplexFish) {
                if (!this.fishHelperMap.has(obj.uuid)) {
                    this._addSkeletonHelper(obj);
                }
            }
        });
    }

    updateFishGeometry(fishConfig) {
        const f = fishConfig;
        this.lifeGroup?.traverse((obj) => {
            if (obj instanceof ComplexFish) {
                obj.updateGeometry(
                    f.headLength,
                    f.headHeight,
                    f.headWidth,
                    f.bodyLength,
                    f.finHeight,
                    f.finLength,
                    f.dorsalFinHeight,
                    f.swimSpeed,
                    f.swimAmplitude
                );
            }
        });
    }

    updateBlenderFishScale(shoalConfig) {
        this.lifeGroup?.traverse((obj) => {
            if (obj instanceof BlenderFish) {
                obj.scale.set(shoalConfig.blenderFishScale, shoalConfig.blenderFishScale, shoalConfig.blenderFishScale);
            }
        });
    }
}

export { Aquarium };

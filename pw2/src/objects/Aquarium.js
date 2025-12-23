import * as THREE from 'three';
import { BVH } from '../utils/BVH.js';
import { AquariumWalls } from './AquariumWalls.js';
import { BubbleSystem } from './BubbleSystem.js';
import { LifeGroup } from './groups/LifeGroup.js';
import { BlenderFish } from './life/BlenderFish.js';
import { ComplexFish } from './life/ComplexFish.js';
import { Jellyfish } from './life/Jellyfish.js';
import Shoal from './life/Shoal.js';
import { MarineSnow } from './MarineSnow.js';
import { SandPuff } from './SandPuff.js';
import { Terrain } from './Terrain.js';
import { Water } from './Water.js';

class Aquarium {
    constructor(width, height, depth, thickness, textureHelper = null) {

        this.group = new THREE.Group();

        this.width = width;
        this.height = height;
        this.wallHeight = height * 1.1;
        this.bottomWallHeight = 7.8;

        this.depth = depth;
        this.thickness = thickness;
        this.numLifes = 18;
        this.terrain = null;
        this.visible = true;
        this.bvh = new BVH();
        this.bvhHelper = null;
        this._bvhHelperVisible = false;
        this.fishHelperMap = new Map();
        this.helpersVisible = false;
        this._lastLodState = false;
        this._lastParticlesLodState = false;
        this.collisionsEnabled = true;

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

        // Sand Puff particle effects
        this.sandPuffs = [];
        this.sandPuffTexture = null;
        this._loadSandPuffTexture();
        this._sandPuffCount = 100;
        this._sandPuffSpeed = 2.0;
        this._sandPuffGravity = -0.8;
        this._sandPuffLifetime = 5.0;
        this._sandPuffSize = 0.12;

        // Internal variables
        this._waterColor = new THREE.Color(0x4a9dbf);
        this._waterOpacity = 0.4;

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

        // Initialize Components
        this.walls = new AquariumWalls(width, height, depth, thickness, this.wallHeight, this.bottomWallHeight);
        this.group.add(this.walls.object3D);

        this.buildSand(this.textureHelper);

        this.water = new Water(width, height, depth, thickness, this._waterColor, this._waterOpacity);
        this.group.add(this.water.object3D);

        this.buildMarineSnow();
        this.buildBubbleSystem();

        this.setWallsVisible(true);
    }

    get object3D() {
        return this.group;
    }

    getShark() {
        if (!this.lifeGroup) return null;
        return this.lifeGroup.children.find(child => child.constructor.name === 'Shark');
    }

    // --- GETTERS AND SETTERS ---

    get opacity() { return this._waterOpacity; }
    set opacity(val) {
        this._waterOpacity = val;
        if (this.water) this.water.opacity = val;
    }

    get waveHeight() { return this.water ? this.water.waveHeight : 0; }
    set waveHeight(val) {
        if (this.water) this.water.waveHeight = val;
    }

    get waveFrequency() { return this.water ? this.water.waveFrequency : 0; }
    set waveFrequency(val) {
        if (this.water) this.water.waveFrequency = val;
    }

    get waveSpeed() { return this.water ? this.water.waveSpeed : 0; }
    set waveSpeed(val) {
        if (this.water) this.water.waveSpeed = val;
    }

    get waterColor() { return this._waterColor; }
    set waterColor(val) {
        this._waterColor.set(val);
        if (this.water) this.water.color = val;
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
        if (this.bubbleSystem) {
            this.group.remove(this.bubbleSystem);
            this.buildBubbleSystem();
        }
    }

    get bubblesSpeed() { return this._bubblesSpeed; }
    set bubblesSpeed(val) {
        this._bubblesSpeed = val;
        if (this.bubbleSystem) {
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

    // --- SAND PUFF GETTERS/SETTERS ---

    get sandPuffCount() { return this._sandPuffCount; }
    set sandPuffCount(val) { this._sandPuffCount = val; }

    get sandPuffSpeed() { return this._sandPuffSpeed; }
    set sandPuffSpeed(val) { this._sandPuffSpeed = val; }

    get sandPuffGravity() { return this._sandPuffGravity; }
    set sandPuffGravity(val) { this._sandPuffGravity = val; }

    get sandPuffLifetime() { return this._sandPuffLifetime; }
    set sandPuffLifetime(val) { this._sandPuffLifetime = val; }

    get sandPuffSize() { return this._sandPuffSize; }
    set sandPuffSize(val) { this._sandPuffSize = val; }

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

    _loadSandPuffTexture() {
        // Load sand texture for sand puff particles
        const loader = new THREE.TextureLoader();
        loader.load('./src/assets/textures/sand.jpg', (texture) => {
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            this.sandPuffTexture = texture;
        });
    }

    /**
     * Spawn a sand puff effect at the given world position
     * @param {THREE.Vector3} worldPosition - The world position where the puff spawns
     */
    spawnSandPuff(worldPosition) {
        if (!this.sandPuffTexture) {
            console.warn('SandPuff texture not loaded yet');
            return;
        }

        // Convert world position to local position relative to aquarium group
        const localPosition = worldPosition.clone();
        this.group.worldToLocal(localPosition);

        // Create sand puff with configuration
        const sandPuff = new SandPuff(localPosition, this.sandPuffTexture, {
            count: this._sandPuffCount,              // Number of particles
            radius: 1.5,             // Spread radius
            initialSpeed: this._sandPuffSpeed,       // Initial upward speed (slow)
            gravity: this._sandPuffGravity,           // Slow gravity for underwater feel
            lifetime: this._sandPuffLifetime,           // Particle lifetime
            particleSize: this._sandPuffSize,      // Particle size
            oscillationStrength: 0.4, // Drift oscillation
            oscillationFreq: 2.0     // Oscillation frequency
        });

        this.group.add(sandPuff);
        this.sandPuffs.push(sandPuff);
    }

    /**
     * Update all active sand puffs and remove completed ones
     * @param {number} delta - Time since last frame
     */
    _updateSandPuffs(delta) {
        // Get terrain height function for collision detection
        const getHeightAt = this.terrain ? (x, z) => {
            // Convert to terrain local coords and get height
            return this.terrain.getHeightAt(x, z) + this.thickness;
        } : null;

        // Update each sand puff
        for (let i = this.sandPuffs.length - 1; i >= 0; i--) {
            const puff = this.sandPuffs[i];
            puff.update(delta, getHeightAt);

            // Remove completed puffs
            if (puff.isComplete()) {
                this.group.remove(puff);
                puff.dispose();
                this.sandPuffs.splice(i, 1);
            }
        }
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
        if (this.walls) this.walls.setVisible(visible);
    }

    setWaterVisible(visible) {
        if (this.water) this.water.setVisible(visible);
    }

    setSharkCollisionHelperVisible(visible) {
        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if (obj.constructor.name === 'Shark') {
                    if (typeof obj.setCollisionHelperVisible === 'function') {
                        obj.setCollisionHelperVisible(visible);
                    }
                }
            });
        }
    }

    updateWaterVisibility(camera) {
        if (!camera) return;
        const inner = this.getInnerDimensions();
        if (!inner) return;

        // Get camera world position (important for submarine camera which is parented)
        const cameraWorldPos = new THREE.Vector3();
        camera.getWorldPosition(cameraWorldPos);

        // Convert to aquarium local space
        const localCameraPos = cameraWorldPos.clone();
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

    updateWater(elapsedTime) {
        if (this.water) this.water.update(elapsedTime);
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
            // Find the old fish object in the group
            const oldFish = this.lifeGroup.children.find(child =>
                (child instanceof ComplexFish || child instanceof BlenderFish) &&
                child.position.equals(data.position)
            );

            if (oldFish) {
                this.lifeGroup.remove(oldFish);
            }

            // Create new fish
            const fishScale = shoalConfig.useBlenderFish ? shoalConfig.blenderFishScale : 0.3;
            const newFish = new FishClass(fishScale, this.textureHelper);

            // Restore properties
            newFish.position.copy(data.position);
            newFish.rotation.copy(data.rotation);
            newFish.userData.velocity = data.velocity;
            newFish.userData.targets = data.targets;
            newFish.userData._targetIndex = data.targetIndex;

            // Important: Set wanderBox for the new fish
            const wanderBox = this.getWanderBox(newFish.wanderMargin);
            if (wanderBox) {
                newFish.wanderBox = wanderBox;
            }

            this.lifeGroup.add(newFish);
        });
    }

    /**
     * Toggle BVH visualization
     * @param {boolean} visible - Whether the BVH helper should be visible
     */
    setBVHHelperVisible(visible) {
        this._bvhHelperVisible = visible;
        if (this.bvhHelper) {
            this.bvhHelper.visible = visible;
            if (!visible) {
                // Remove from scene when hidden
                if (this.bvhHelper.parent) {
                    this.bvhHelper.parent.remove(this.bvhHelper);
                }
                this.bvhHelper = null;
            }
        }
        if (visible) {
            this._updateBVHHelper();
        }
    }

    /**
     * Update the BVH visualization helper
     */
    _updateBVHHelper() {
        // Remove old helper from scene
        if (this.bvhHelper) {
            if (this.bvhHelper.parent) {
                this.bvhHelper.parent.remove(this.bvhHelper);
            }
            // Dispose of all geometries and materials
            this.bvhHelper.traverse((obj) => {
                if (obj instanceof THREE.Mesh) {
                    if (obj.geometry) obj.geometry.dispose();
                    if (obj.material) obj.material.dispose();
                }
            });
            this.bvhHelper = null;
        }

        // Create new helper if enabled and BVH exists
        if (this._bvhHelperVisible && this.bvh && this.bvh.root) {
            this.bvhHelper = this._createBVHVisualization(this.bvh.root);
            this.bvhHelper.visible = true;
            // Add to scene directly (not to group) since BVH boxes are in world space
            if (this.group.parent) {
                this.group.parent.add(this.bvhHelper);
            }
        }
    }

    /**
     * Recursively create wireframe boxes for BVH nodes
     * @param {object} node - The BVH node to visualize
     * @param {number} depth - Current tree depth (for color coding)
     * @returns {THREE.Group} Group containing visualization meshes
     */
    _createBVHVisualization(node, depth = 0) {
        const group = new THREE.Group();
        if (!node || !node.boundingBox) return group;

        // Only visualize leaf nodes - but show INDIVIDUAL object boxes, not the leaf box
        const isLeaf = node.isLeaf || (!node.left && !node.right);
        
        if (isLeaf && node.objects) {
            // Show each individual object's bounding box
            for (const item of node.objects) {
                if (!item || !item.box) continue;
                
                const box = item.box;
                const size = new THREE.Vector3();
                box.getSize(size);
                const center = new THREE.Vector3();
                box.getCenter(center);

                // Skip invalid boxes
                if (size.x === 0 || size.y === 0 || size.z === 0) continue;

                const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
                
                // Use green for individual objects
                const material = new THREE.MeshBasicMaterial({
                    color: 0x00ff00,
                    wireframe: true,
                    transparent: true,
                    opacity: 0.6,
                    depthTest: true
                });

                const mesh = new THREE.Mesh(geometry, material);
                mesh.position.copy(center);
                group.add(mesh);
            }
        }

        // Recursively process children
        if (node.left) {
            group.add(this._createBVHVisualization(node.left, depth + 1));
        }
        if (node.right) {
            group.add(this._createBVHVisualization(node.right, depth + 1));
        }

        return group;
    }

    _buildBVH(config) {
        if (!this.bvh) return;

        // Collect all entities that need to be indexed in BVH
        const objects = [];

        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if (obj.constructor.name === 'ComplexFish' ||
                    obj.constructor.name === 'BlenderFish' ||
                    obj.constructor.name === 'Jellyfish' ||
                    obj.constructor.name === 'Shark') {
                    objects.push(obj);
                }
            });
        }

        // Add submarine to BVH if available (for picking and collision detection)
        if (config && config.submarine) {
            objects.push(config.submarine);
        }

        // Build the BVH tree with all collected objects
        this.bvh.build(objects);
        
        // Update visualization if enabled
        if (this._bvhHelperVisible) {
            this._updateBVHHelper();
        }
    }

    _collectObstacles() {
        const obstacles = [];
        // Add walls
        if (this.walls && this.walls.wallGroups) {
            this.walls.wallGroups.forEach(wall => obstacles.push(wall));
        }
        // Add terrain rocks/corals if needed
        if (this.terrain && this.terrain.rocksGroup) {
            this.terrain.rocksGroup.children.forEach(rock => obstacles.push(rock));
        }
        return obstacles;
    }

    _updateEntities(delta, elapsedTime, config) {
        const obstacles = this.collisionsEnabled ? this._collectObstacles() : [];

        // Add submarine to obstacles so fish can avoid it
        if (config.submarine) {
            obstacles.push(config.submarine);
        }

        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                // Update Fish/Shoals
                if (typeof obj.update === 'function') {
                    // Pass necessary context to update
                    // Standard signature: update(delta, elapsedTime, obstacles, bvh)
                    obj.update(delta, elapsedTime, obstacles, config.bvh.enabled ? this.bvh : null);
                }

                // Update Jellyfish
                if (obj instanceof Jellyfish) {
                    obj.spinEnabled = config.jellyfish.spinEnabled;
                    obj.spinSpeed = config.jellyfish.spinSpeed;
                    obj.avoidanceRadius = config.jellyfish.avoidanceRadius;
                }
            });
        }
    }

    _updateTerrain(delta, elapsedTime, config) {
        if (this.terrain && this.terrain.plantsGroup) {
            this.terrain.plantsGroup.traverse((plant) => {
                // Skip LOD objects to avoid calling their update(camera) method with wrong args
                if (plant.isLOD) return;

                if (typeof plant.update === 'function') {
                    const speed = config.plants.swayEnabled ? config.plants.swaySpeed : 0;
                    // Plant1.update(delta, swaySpeed, swayAmplitude)
                    plant.update(delta, speed, 0.4);
                }
            });
        }
    }

    updateLOD(camera, lodConfig) {
        if (!lodConfig.enabled) {
            if (this._lastLodState !== false) {
                // Reset all fish to visible when LOD is disabled
                if (this.lifeGroup) {
                    this.lifeGroup.traverse((obj) => {
                        if (obj.constructor.name === 'ComplexFish' || 
                            obj.constructor.name === 'BlenderFish') {
                            obj.visible = true;
                        }
                    });
                }
                this._lastLodState = false;
            }
            return;
        }

        if (!camera) return;

        const cameraPos = new THREE.Vector3();
        camera.getWorldPosition(cameraPos);

        // Update visibility of each fish based on distance
        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if (obj.constructor.name === 'ComplexFish' || 
                    obj.constructor.name === 'BlenderFish') {
                    const fishPos = new THREE.Vector3();
                    obj.getWorldPosition(fishPos);
                    const dist = cameraPos.distanceTo(fishPos);
                    
                    // Show/hide fish based on LOD distance
                    obj.visible = dist < lodConfig.distance;
                }
            });
        }
        
        this._lastLodState = true;
    }

    updateParticlesLOD(camera, lodConfig) {
        if (!lodConfig.particlesEnabled) {
            if (this._lastParticlesLodState !== false) {
                this.setLODFactor(1.0);
                this._lastParticlesLodState = false;
            }
            return;
        }

        if (!camera) return;

        const dist = camera.position.distanceTo(this.group.position);
        const reduceParticles = dist > lodConfig.particlesDistance;

        if (this._lastParticlesLodState !== reduceParticles) {
            this._lastParticlesLodState = reduceParticles;
            this.setLODFactor(reduceParticles ? 0.5 : 1.0);
        }
    }

    setFishHelpersVisible(visible) {
        this.helpersVisible = visible;
        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if (obj instanceof ComplexFish || obj instanceof BlenderFish) {
                    // If we have a helper for this fish, toggle it
                    if (this.fishHelperMap.has(obj.id)) {
                        this.fishHelperMap.get(obj.id).visible = visible;
                    } else if (visible) {
                        // Create helper if it doesn't exist and we want it visible
                        this._addSkeletonHelper(obj);
                    }
                }
            });
        }
    }

    _addSkeletonHelper(fish) {
        const mesh = fish.children.find(c => c instanceof THREE.SkinnedMesh) ||
            (fish.children[0] && fish.children[0].children ? fish.children[0].children.find(c => c instanceof THREE.SkinnedMesh) : null);

        if (mesh) {
            const helper = new THREE.SkeletonHelper(mesh);
            helper.visible = this.helpersVisible;
            this.group.add(helper);
            this.fishHelperMap.set(fish.id, helper);
        }
    }

    _registerFishHelpers() {
        // Clean up invalid helpers
        for (const [id, helper] of this.fishHelperMap.entries()) {
            if (!helper.parent) {
                this.fishHelperMap.delete(id);
            }
        }

        // Register new ones if needed
        if (this.helpersVisible && this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if ((obj instanceof ComplexFish || obj instanceof BlenderFish) && !this.fishHelperMap.has(obj.id)) {
                    this._addSkeletonHelper(obj);
                }
            });
        }
    }

    setWallsCollisionHelperVisible(visible) {
        if (visible) {
            if (!this.wallsHelper) {
                const bounds = this.getWanderBox(0);
                if (bounds) {
                    const { min, max } = bounds;
                    // Create a box geometry matching the bounds
                    const width = max.x - min.x;
                    const height = max.y - min.y;
                    const depth = max.z - min.z;

                    const geometry = new THREE.BoxGeometry(width, height, depth);
                    const edges = new THREE.EdgesGeometry(geometry);
                    this.wallsHelper = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xff0000 }));

                    // Position center
                    this.wallsHelper.position.set(
                        (min.x + max.x) / 2,
                        (min.y + max.y) / 2,
                        (min.z + max.z) / 2
                    );

                    this.group.add(this.wallsHelper);
                }
            }
            if (this.wallsHelper) this.wallsHelper.visible = true;
        } else {
            if (this.wallsHelper) this.wallsHelper.visible = false;
        }
    }

    setGroundCollisionHelperVisible(visible) {
        if (this.terrain) this.terrain.setCollisionHelperVisible(visible);
    }

    setWaterCollisionHelperVisible(visible) {
        if (this.water) this.water.setCollisionHelperVisible(visible);
    }

    updateFishGeometry(fishConfig) {
        if (!this.lifeGroup) return;
        this.lifeGroup.traverse((obj) => {
            if (obj instanceof ComplexFish) {
                obj.updateGeometry(fishConfig);
            }
        });
    }

    updateBlenderFishScale(shoalConfig) {
        if (!this.lifeGroup) return;
        this.lifeGroup.traverse((obj) => {
            if (obj instanceof BlenderFish) {
                obj.scale.setScalar(shoalConfig.blenderFishScale);
            }
        });
    }

    updateJellyfishSettings(config) {
        if (!this.lifeGroup) return;
        this.lifeGroup.traverse((obj) => {
            if (obj instanceof Jellyfish) {
                if (config.avoidanceRadius !== undefined) obj.avoidanceRadius = config.avoidanceRadius;
                if (config.helperVisible !== undefined && obj.avoidanceHelper) obj.avoidanceHelper.visible = config.helperVisible;

                if (typeof obj.updateAvoidanceHelper === 'function') {
                    obj.updateAvoidanceHelper();
                }
            }
        });
    }

    updateTerrainTextures(terrainConfig, plantsConfig) {
        if (!this.terrain) return;

        // Update Corals
        if (this.terrain.coralsGroup) {
            this.terrain.coralsGroup.traverse(child => {
                if (typeof child.setTextureEnabled === 'function') {
                    child.setTextureEnabled(terrainConfig.coralTexturesEnabled);
                }
            });
        }

        // Update Rocks
        if (this.terrain.rocksGroup) {
            this.terrain.rocksGroup.traverse(child => {
                if (typeof child.setTextureEnabled === 'function') {
                    child.setTextureEnabled(terrainConfig.rockTexturesEnabled);
                }
            });
        }

        // Update Plants
        if (this.terrain.plantsGroup) {
            this.terrain.plantsGroup.traverse(child => {
                if (typeof child.setTextureEnabled === 'function') {
                    child.setTextureEnabled(plantsConfig.texturesEnabled);
                }
            });
        }
    }

    updateTerrainCounts(terrainConfig) {
        if (this.terrain) {
            this.terrain.updateCounts(
                terrainConfig.rocksCount,
                terrainConfig.coralsCount,
                terrainConfig.plantsCount
            );
        }
    }

    update(delta, elapsedTime, config) {
        // 1. Update Water Shader
        this.updateWater(elapsedTime);

        // 2. Update Water Visibility based on camera
        if (config.camera) {
            this.updateWaterVisibility(config.camera);
        }

        // 3. Update LODs
        this.updateLOD(config.camera, config.lod);
        this.updateParticlesLOD(config.camera, config.lod);

        // 4. Build BVH for collision detection (throttled to avoid performance issues)
        if (config.bvh.enabled) {
            this._bvhRebuildTimer = (this._bvhRebuildTimer || 0) + delta;
            // Rebuild BVH every 100ms instead of every frame
            if (this._bvhRebuildTimer >= 0.1) {
                this._buildBVH(config);
                this._bvhRebuildTimer = 0;
            }
        }

        // 5. Update Entities (Fish, Jellyfish, etc.)
        this._updateEntities(delta, elapsedTime, config);

        // 6. Update Terrain (Plants sway)
        this._updateTerrain(delta, elapsedTime, config);

        // 7. Update Particles
        if (this.marineSnow) {
            this.marineSnow.update(delta);
        }
        if (this.bubbleSystem) {
            this.bubbleSystem.update(delta, elapsedTime);
        }

        // 8. Update Sand Puffs
        this._updateSandPuffs(delta);

        // 9. Update Helpers
        this._registerFishHelpers();
    }
}

export { Aquarium };

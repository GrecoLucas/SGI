import * as THREE from 'three';
import { BVH } from '../utils/BVH.js';
import { AquariumWalls } from './AquariumWalls.js';
import { BubbleSystem } from './BubbleSystem.js';
import { LifeGroup } from './groups/LifeGroup.js';
import { BlenderFish } from './life/BlenderFish.js';
import { ComplexFish } from './life/ComplexFish.js';
import { Jellyfish } from './life/Jellyfish.js';
import Shoal from './life/Shoal.js';
import Shark from './life/Shark.js';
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
        this.fishHelperMap = new Map();
        this.helpersVisible = false;
        this._lastLodState = false;
        this._lastParticlesLodState = false;

        // Shark
        this.shark = null;

        // Collision Helpers
        this.collisionHelpersGroup = new THREE.Group();
        this.group.add(this.collisionHelpersGroup);
        this.collisionHelpersGroup.visible = false;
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

        // Create Shark
        this.buildShark();
    }

    buildShark() {
        // Create shark with scale factor
        this.shark = new Shark(0.6);
        
        // Position shark in the middle-upper area of the aquarium
        const inner = this.getInnerDimensions();
        if (inner) {
            this.shark.position.set(0, inner.waterHeight * 0.6, 0);
        } else {
            this.shark.position.set(0, 25, 0);
        }
        
        // Set up wanderBox for shark (with larger margin because it's long)
        const sharkWanderBox = this.getWanderBox(this.shark.wanderMargin);
        if (sharkWanderBox) {
            this.shark.wanderBox = sharkWanderBox;
            this.shark.generateWanderGoalSet(this.shark.count, this.shark.maxHeight);
        }
        
        this.group.add(this.shark);
    }

    setWallsVisible(visible) {
        if (this.walls) this.walls.setVisible(visible);
    }

    setWaterVisible(visible) {
        if (this.water) this.water.setVisible(visible);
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

    _buildBVH() {
        if (!this.bvh) return;
        this.bvh.clear();

        // Add all entities to BVH
        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if (obj.constructor.name === 'ComplexFish' || obj.constructor.name === 'BlenderFish' || obj.constructor.name === 'Jellyfish') {
                    this.bvh.insert(obj);
                }
            });
        }
    }

    _collectObstacles(submarine = null) {
        const obstacles = [];
        // Add walls
        if (this.walls && this.walls.wallGroups) {
            this.walls.wallGroups.forEach(wall => obstacles.push(wall));
        }
        // Add terrain rocks/corals if needed
        if (this.terrain && this.terrain.rocksGroup) {
            this.terrain.rocksGroup.children.forEach(rock => obstacles.push(rock));
        }
        // Add shark as obstacle
        if (this.shark) {
            obstacles.push(this.shark);
        }
        // Add submarine as obstacle
        if (submarine) {
            obstacles.push(submarine);
        }
        return obstacles;
    }

    _updateEntities(delta, elapsedTime, config) {
        const obstacles = this._collectObstacles(config.submarine);

        // Update Submarine if present (handle collisions)
        if (config.submarine && typeof config.submarine.update === 'function') {


            const inner = this.getInnerDimensions();
            if (inner && this.collisionsEnabled) {
                // Local bounds
                const minLocal = new THREE.Vector3(-inner.innerWidth / 2, this.thickness, -inner.innerDepth / 2);
                const maxLocal = new THREE.Vector3(inner.innerWidth / 2, this.thickness + inner.waterHeight, inner.innerDepth / 2);

                // World bounds (assuming no rotation/scale for now, or just position offset)
                const worldOffset = this.group.position;

                const bounds = {
                    min: minLocal.clone().add(worldOffset),
                    max: maxLocal.clone().add(worldOffset)
                };

                config.submarine.userData.bounds = bounds;
            } else {
                config.submarine.userData.bounds = null;
            }
        }

        // Update Shark
        if (this.shark) {
            this.shark.update(delta, elapsedTime);
        }

        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                // Update Fish/Shoals
                if (typeof obj.update === 'function') {
                    // Pass necessary context to update
                    // Standard signature: update(delta, elapsedTime, obstacles, bvh)
                    obj.update(delta, elapsedTime, obstacles, config.bvh.enabled ? this.bvh : null);
                }

                // Hard collision resolution for fish vs submarine
                if (this.collisionsEnabled && config.submarine && (obj instanceof ComplexFish || obj instanceof BlenderFish)) {
                    if (typeof obj.resolveCollision === 'function') {
                        obj.resolveCollision(config.submarine);
                    }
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

    setFishCollisionHelpersVisible(visible) {
        if (this.lifeGroup) {
            this.lifeGroup.traverse((obj) => {
                if (obj instanceof ComplexFish || obj instanceof BlenderFish) {
                    // Check if helper already exists
                    let helper = obj.children.find(c => c.userData.isCollisionHelper);

                    if (visible) {
                        if (!helper) {
                            // Create helper
                            const box = new THREE.Box3().setFromObject(obj);
                            const size = new THREE.Vector3();
                            box.getSize(size);

                            const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
                            const material = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true });
                            helper = new THREE.Mesh(geometry, material);
                            helper.userData.isCollisionHelper = true;
                            obj.add(helper);
                        }
                        helper.visible = true;
                    } else {
                        if (helper) {
                            helper.visible = false;
                        }
                    }
                }
            });
        }
    }

    setGroundCollisionHelperVisible(visible) {
        if (this.terrain && this.terrain.group) {
            let helper = this.collisionHelpersGroup.children.find(c => c.userData.isGroundCollisionHelper);
            if (visible) {
                if (!helper) {
                    // Terrain bounds
                    if (this.terrain.mesh) {
                        const box = new THREE.Box3().setFromObject(this.terrain.mesh);
                        const helperObj = new THREE.Box3Helper(box, 0xffff00);
                        helperObj.userData.isGroundCollisionHelper = true;
                        this.collisionHelpersGroup.add(helperObj);
                        helper = helperObj;
                    }
                }
                if (helper) helper.visible = true;
            } else {
                if (helper) helper.visible = false;
            }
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
                // Reset to high quality
                this.rebuildShoals({ ...lodConfig, useBlenderFish: false }); // Or whatever default
                this._lastLodState = false;
            }
            return;
        }

        if (!camera) return;

        const dist = camera.position.distanceTo(this.group.position);
        const useLowPoly = dist > lodConfig.distance;

        if (this._lastLodState !== useLowPoly) {
            this._lastLodState = useLowPoly;
            // Switch models
            // We need access to the current shoal config to know what scale to use, etc.
            // For now, let's assume we toggle between BlenderFish (Low Poly?) and ComplexFish (High Poly?)
            // Actually, usually BlenderFish might be the high quality one or vice versa.
            // Let's assume ComplexFish is high detail, BlenderFish is low detail (or vice versa depending on assets).
            // The prompt implies "useBlenderFish" is a toggle.
            // Let's just log for now or implement if we have the config.
            // Ideally this method should receive the full config or store it.
        }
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

        // 4. Build BVH for collision detection
        if (config.bvh.enabled) {
            this._buildBVH();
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


    }
}

export { Aquarium };

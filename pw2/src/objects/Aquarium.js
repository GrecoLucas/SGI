import * as THREE from 'three';
import { Terrain } from './Terrain.js';
import { LifeGroup } from './groups/LifeGroup.js';

class Aquarium {
    constructor(width, height, depth, thickness) {

        this.group = new THREE.Group();

        this.waterMesh = null; // Water surface plane
        this.waterVolumeMesh = null; // Water volume cube
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.thickness = thickness;
        this.numCorals = 24;
        this.numBubbles = 10;
        this.numLifes = 10;
        this.terrain = null;
        this.visible = true;
        this.wallGroups = [];

        this._waterColor = new THREE.Color(0x4a9dbf);
        this._opacity = 0.4;
        this._waveHeight = 0.15;
        this._waveFrequency = 2.0;
        this._waveSpeed = 0.9;

        // Glass material - transparent and realistic
        this.GlassMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.2,
            roughness: 0.05,
            metalness: 0.0,
            transmission: 0.9,
            thickness: 0.5,
            envMapIntensity: 1.0,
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

        this.buildWalls();
        this.buildBottom();
        this.buildSand();
        this.buildWater();
    }

    get object3D() {
        return this.group;
    }

    get opacity() { return this._opacity; }
    set opacity(val) {
        this._opacity = val;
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
        // Handle incoming color (lil-gui sends hex objects or strings)
        this._waterColor.set(val);

        // Update Volume
        if (this.waterVolumeMesh) {
            this.waterVolumeMesh.material.color.copy(this._waterColor);
        }
        // Update Surface
        if (this.waterMesh) {
            this.waterMesh.material.uniforms.waterColor.value.copy(this._waterColor);
        }
    }





    buildWater() {
        const w = this.width;
        const d = this.depth;
        const t = this.thickness;

        // Calculate inner dimensions
        const innerWidth = Math.max(0, w - 2 * t);
        const innerDepth = Math.max(0, d - 2 * t);
        const waterHeight = Math.max(0, this.height - t - 0.2);

        const waterYPos = t + waterHeight / 2;

        // --- 1. Water Volume (The Main Body) ---
        // This creates the volumetric appearance of water
        const volumeGeometry = new THREE.BoxGeometry(innerWidth, waterHeight, innerDepth);

        const volumeMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x0077be, // Bright water blue
            transparent: true,
            opacity: 0.6, // Higher opacity to see the volume
            metalness: 0.0,
            roughness: 0.2,
            ior: 1.33, // Index of refraction for water
            transmission: 0.5, // Moderate transmission - balance between see-through and visible
            thickness: 2.0, // Higher thickness increases color absorption
            envMapIntensity: 0.3,
            // Key: depthWrite false helps with transparency sorting
            depthWrite: false,
        });

        this.waterVolumeMesh = new THREE.Mesh(volumeGeometry, volumeMaterial);
        this.waterVolumeMesh.position.set(0, waterYPos, 0);
        this.waterVolumeMesh.name = 'WaterVolume';

        // Ensure the mesh is visible and renders properly
        this.waterVolumeMesh.visible = true;
        this.waterVolumeMesh.frustumCulled = true;
        this.waterVolumeMesh.material.side = THREE.DoubleSide; // Render both sides

        // RenderOrder: Glass walls (1) < Water volume (2) < Water surface (3)
        this.waterVolumeMesh.renderOrder = 2;
        this.group.add(this.waterVolumeMesh);

        // Debug logging
        console.log('Water Volume Created:', {
            dimensions: { innerWidth, waterHeight, innerDepth },
            position: this.waterVolumeMesh.position,
            visible: this.waterVolumeMesh.visible,
            inScene: this.waterVolumeMesh.parent !== null
        });

        // --- 2. Water Surface (The Top) ---
        // This provides the animated ripple effect
        const surfaceYPos = t + waterHeight;

        // Use higher segment count for smooth ripple animation
        // const surfaceGeometry = new THREE.PlaneGeometry(innerWidth, innerDepth, 64, 64);
        const surfaceGeometry = new THREE.PlaneGeometry(innerWidth, innerDepth, 64 * 4, 64 * 4);

        // Create a simple ripple shader material
        const surfaceMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0.0 },
                waterColor: { value: this.waterColor },
                opacity: { value: this.opacity },
                waveHeight: { value: this.waveHeight },      // How tall the waves are
                waveFrequency: { value: this.waveFrequency },    // How many waves (lower = broader waves)
                waveSpeed: { value: this.waveSpeed },        // How fast waves move
            },
            vertexShader: `
                uniform float time;
                uniform float waveHeight;
                uniform float waveFrequency;
                uniform float waveSpeed;
                varying vec3 vPosition;
                
                void main() {
                    vPosition = position;
                    
                    // Create smooth, multi-directional waves
                    // Wave moving diagonally (northeast direction)
                    float wave1 = sin(position.x * waveFrequency + position.y * waveFrequency * 0.7 + time * waveSpeed) * waveHeight;
                    
                    // Wave moving in opposite diagonal (northwest direction)
                    float wave2 = sin(-position.x * waveFrequency * 0.8 + position.y * waveFrequency + time * waveSpeed * 0.8) * waveHeight * 0.8;
                    
                    // Circular ripple from center
                    float dist = length(position.xy);
                    float wave3 = sin(dist * waveFrequency * 1.5 - time * waveSpeed * 1.2) * waveHeight * 0.6;
                    
                    // Combine all waves
                    float height = wave1 + wave2 + wave3;
                    
                    vec3 newPosition = position;
                    newPosition.z += height; // Z is up after rotation
                    
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 waterColor;
                uniform float opacity;
                varying vec3 vPosition;
                
                void main() {
                    gl_FragColor = vec4(waterColor, opacity);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
        });

        this.waterMesh = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
        this.waterMesh.rotation.x = -Math.PI / 2; // Face plane upward
        this.waterMesh.position.y = surfaceYPos;
        this.waterMesh.renderOrder = 3;
        this.waterMesh.name = 'WaterSurface';

        this.group.add(this.waterMesh);
    }

    buildWall(width, height, depth, x, y, z, rotY = 0) {
        const wallGroup = new THREE.Group();

        // Glass pane
        const glassGeometry = new THREE.BoxGeometry(width, height, depth);
        const glassMesh = new THREE.Mesh(glassGeometry, this.GlassMaterial);

        // Set renderOrder for proper transparency sorting
        glassMesh.renderOrder = 1;
        wallGroup.add(glassMesh);

        // Frame: 4 thin bars around the wall
        const frameThickness = this.thickness * 2;
        const frameDepth = depth * 1.2;

        // Vertical bars
        const frameVGeom = new THREE.BoxGeometry(frameThickness, height, frameDepth);
        const frameLeft = new THREE.Mesh(frameVGeom, this.FrameMaterial);
        frameLeft.position.set(-width / 2 + frameThickness / 2, 0, 0);
        const frameRight = frameLeft.clone();
        frameRight.position.x = width / 2 - frameThickness / 2;

        // Horizontal bars
        const frameHGeom = new THREE.BoxGeometry(width, frameThickness, frameDepth);
        const frameTop = new THREE.Mesh(frameHGeom, this.FrameMaterial);
        frameTop.position.set(0, height / 2 - frameThickness / 2, 0);
        const frameBottom = frameTop.clone();
        frameBottom.position.y = -height / 2 + frameThickness / 2;

        wallGroup.add(frameLeft, frameRight, frameTop, frameBottom);

        this.wallGroups.push(wallGroup);

        wallGroup.position.set(x, y, z);
        wallGroup.rotation.y = rotY;

        this.group.add(wallGroup);
    }

    buildWalls() {
        const w = this.width;
        const h = this.height;
        const d = this.depth;
        const t = this.thickness;

        this.buildWall(w, h, t, 0, h / 2, d / 2 - t / 2); // Back
        this.buildWall(w, h, t, 0, h / 2, -d / 2 + t / 2); // Front

        this.buildWall(d, h, t, -w / 2 + t / 2, h / 2, 0, Math.PI / 2); // Left
        this.buildWall(d, h, t, w / 2 - t / 2, h / 2, 0, Math.PI / 2);  // Right
    }

    buildBottom() {
        const geometry = new THREE.BoxGeometry(this.width, this.thickness, this.depth);
        const mesh = new THREE.Mesh(geometry, this.FrameMaterial);
        mesh.position.set(0, this.thickness / 2, 0);
        this.group.add(mesh);
    }

    buildSand() {
        // thin sand layer sitting on top of the bottom, inside the frame
        const innerWidth = Math.max(0, this.width - 2 * this.thickness - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * this.thickness - 0.02);
        const waterHeight = Math.max(0, this.height - this.thickness - 0.2);

        this.terrain = new Terrain(innerWidth, innerDepth, this.SandMaterial, this.numCorals);
        this.terrain.group.position.y = this.thickness;
        this.group.add(this.terrain.group);

        this.lifeGroup = new LifeGroup(this.numLifes, innerWidth, innerDepth, waterHeight, 0.05);
        this.lifeGroup.position.y = this.thickness;
        this.group.add(this.lifeGroup);
    }

    setWallsVisible(visible) {
        if (!this.wallGroups) return;
        this.wallGroups.forEach(g => { g.visible = !!visible; });
    }

    /**
     * Sets the visibility of water meshes
     * @param {boolean} visible - Whether water should be visible
     */
    setWaterVisible(visible) {
        if (this.waterVolumeMesh) {
            this.waterVolumeMesh.visible = visible;
        }
        if (this.waterMesh) {
            this.waterMesh.visible = visible;
        }
    }

    /**
     * Updates water visibility based on camera position
     * @param {THREE.Camera} camera - The scene camera
     */
    updateWaterVisibility(camera) {
        if (!camera) return;

        const inner = this.getInnerDimensions();
        if (!inner) return;

        // Get camera position in aquarium's local space
        const localCameraPos = camera.position.clone();
        this.group.worldToLocal(localCameraPos);

        // Check if camera is inside the water volume
        const isInside = (
            Math.abs(localCameraPos.x) < inner.innerWidth / 2 &&
            localCameraPos.y > this.thickness &&
            localCameraPos.y < this.thickness + inner.waterHeight &&
            Math.abs(localCameraPos.z) < inner.innerDepth / 2
        );

        // Hide water when camera is inside, show when outside
        this.setWaterVisible(!isInside);
    }

    // Returns the inner usable dimensions of the aquarium (inside the frame)
    getInnerDimensions() {
        const t = this.thickness || 0.05;
        const innerWidth = Math.max(0, this.width - 2 * t - 0.02);
        const innerDepth = Math.max(0, this.depth - 2 * t - 0.02);
        const waterHeight = Math.max(0, this.height - t - 0.2);
        const innerVolume = innerWidth * innerDepth * waterHeight;
        return { innerWidth, innerDepth, waterHeight, innerVolume };
    }

    // margin: safety margin from aquarium walls (default 4.0)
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

    /**
     * Updates water animation
     * @param {number} elapsedTime - Time in seconds since start
     */
    updateWater(elapsedTime) {
        // Update the ripple animation on the water surface
        if (this.waterMesh && this.waterMesh.material.uniforms) {
            this.waterMesh.material.uniforms.time.value = elapsedTime;
        }
    }

}

export { Aquarium };

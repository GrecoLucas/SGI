import * as THREE from 'three';

export class Water {
    constructor(width, height, depth, thickness, waterColor, waterOpacity) {
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.thickness = thickness;

        this._waterColor = new THREE.Color(waterColor);
        this._waterOpacity = waterOpacity;

        this._waveHeight = 0.15;
        this._waveFrequency = 2.0;
        this._waveSpeed = 0.9;

        this.group = new THREE.Group();
        this.waterMesh = null;
        this.waterVolumeMesh = null;

        this.build();
    }

    get object3D() {
        return this.group;
    }

    build() {
        const w = this.width;
        const d = this.depth;
        const t = this.thickness;

        const innerWidth = Math.max(0, w - 2 * t);
        const innerDepth = Math.max(0, d - 2 * t);
        const waterHeight = Math.max(0, this.height - t - 0.2);
        const waterYPos = t + waterHeight / 2;

        // 1. Water Volume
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
        this.waterVolumeMesh.renderOrder = 0;
        this.group.add(this.waterVolumeMesh);

        // 2. Water Surface
        const surfaceYPos = t + waterHeight;
        const surfaceGeometry = new THREE.PlaneGeometry(innerWidth, innerDepth, 64 * 4, 64 * 4);

        const surfaceMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0.0 },
                waterColor: { value: this._waterColor },
                opacity: { value: this._waterOpacity * 0.5 },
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
            depthWrite: true,
        });

        this.waterMesh = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
        this.waterMesh.rotation.x = -Math.PI / 2;
        this.waterMesh.position.y = surfaceYPos;
        this.waterMesh.renderOrder = 1;
        this.group.add(this.waterMesh);
    }

    update(elapsedTime) {
        if (this.waterMesh && this.waterMesh.material.uniforms) {
            this.waterMesh.material.uniforms.time.value = elapsedTime;
        }
    }

    setVisible(visible) {
        if (this.waterVolumeMesh) this.waterVolumeMesh.visible = visible;
        if (this.waterMesh) this.waterMesh.visible = visible;
    }

    setCollisionHelperVisible(visible) {
        if (visible) {
            if (!this.helper && this.waterMesh) {
                this.helper = new THREE.BoxHelper(this.waterMesh, 0xff0000);
                this.group.add(this.helper);
            }
            if (this.helper) {
                this.helper.visible = true;
                this.helper.update();
            }
        } else {
            if (this.helper) this.helper.visible = false;
        }
    }

    // Getters and Setters
    get opacity() { return this._waterOpacity; }
    set opacity(val) {
        this._waterOpacity = val;
        if (this.waterVolumeMesh) this.waterVolumeMesh.material.opacity = val;
        if (this.waterMesh) this.waterMesh.material.uniforms.opacity.value = val;
    }

    get waveHeight() { return this._waveHeight; }
    set waveHeight(val) {
        this._waveHeight = val;
        if (this.waterMesh) this.waterMesh.material.uniforms.waveHeight.value = val;
    }

    get waveFrequency() { return this._waveFrequency; }
    set waveFrequency(val) {
        this._waveFrequency = val;
        if (this.waterMesh) this.waterMesh.material.uniforms.waveFrequency.value = val;
    }

    get waveSpeed() { return this._waveSpeed; }
    set waveSpeed(val) {
        this._waveSpeed = val;
        if (this.waterMesh) this.waterMesh.material.uniforms.waveSpeed.value = val;
    }

    get color() { return this._waterColor; }
    set color(val) {
        this._waterColor.set(val);
        if (this.waterVolumeMesh) this.waterVolumeMesh.material.color.copy(this._waterColor);
        if (this.waterMesh) this.waterMesh.material.uniforms.waterColor.value.copy(this._waterColor);
    }
}

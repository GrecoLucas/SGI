import * as THREE from 'three';

/**
 * MarineSnow class to create a particle system simulating organic debris.
 */
export class MarineSnow {
    /**
     * @param {number} particleCount - Number of particles.
     * @param {Object} bounds - Emission bounds { width, height, depth }.
     * @param {Object} fallSpeedRange - Range of fall speeds { min, max }.
     */
    constructor(particleCount = 3000, bounds = { width: 100, height: 100, depth: 100 }, fallSpeedRange = { min: 0.5, max: 2.0 }) {
        console.log("MarineSnow: Initializing with count", particleCount);
        this.maxParticleCount = 10000; // Max buffer size
        this.particleCount = Math.min(particleCount, this.maxParticleCount);
        this.bounds = bounds;
        this.fallSpeedRange = fallSpeedRange;
        this.speedScale = 1.0;

        this.geometry = new THREE.BufferGeometry();
        this.material = this.createMaterial();
        this.mesh = this.createParticles();

        this.setCount(this.particleCount);
    }

    /**
     * Generates a soft circular texture using a canvas.
     * @returns {THREE.Texture}
     */
    generateTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;

        const context = canvas.getContext('2d');
        const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        context.fillStyle = gradient;
        context.fillRect(0, 0, 32, 32);

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    /**
     * Creates the PointsMaterial.
     * @returns {THREE.PointsMaterial}
     */
    createMaterial() {
        const texture = this.generateTexture();
        return new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.5,
            map: texture,
            transparent: true,
            opacity: 0.8,
            depthWrite: false, // Important for transparency
            blending: THREE.AdditiveBlending
        });
    }

    /**
     * Creates the particle system.
     * @returns {THREE.Points}
     */
    createParticles() {
        const positions = [];
        const speeds = [];
        const offsets = [];

        for (let i = 0; i < this.maxParticleCount; i++) {
            // Random positions within bounds
            const x = (Math.random() - 0.5) * this.bounds.width;
            const y = (Math.random() - 0.5) * this.bounds.height;
            const z = (Math.random() - 0.5) * this.bounds.depth;
            positions.push(x, y, z);

            // Random fall speed
            const speed = Math.random() * (this.fallSpeedRange.max - this.fallSpeedRange.min) + this.fallSpeedRange.min;
            speeds.push(speed);

            // Random offset for horizontal movement
            offsets.push(Math.random() * Math.PI * 2);
        }

        this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        this.geometry.setAttribute('speed', new THREE.Float32BufferAttribute(speeds, 1));
        this.geometry.setAttribute('offset', new THREE.Float32BufferAttribute(offsets, 1));

        return new THREE.Points(this.geometry, this.material);
    }

    /**
     * Updates the particle positions.
     * @param {number} time - Current time or delta time (used for sinusoidal movement).
     */
    update(time) {
        const positions = this.geometry.attributes.position.array;
        const speeds = this.geometry.attributes.speed.array;
        const offsets = this.geometry.attributes.offset.array;

        // Assuming bounds are centered at 0,0,0
        const bottomBound = -this.bounds.height / 2;
        const topBound = this.bounds.height / 2;

        for (let i = 0; i < this.particleCount; i++) {
            const index = i * 3;

            // Vertical movement (falling)
            // We use a fixed delta approximation or rely on the caller to provide consistent updates.
            // For smoother animation independent of frame rate, 'time' should ideally be elapsed time,
            // but here we treat it as a driving factor for the sine wave.
            // To make them fall, we subtract speed.
            // Note: If 'time' is total elapsed time, we can't just subtract speed * time because we need to accumulate position.
            // So we'll assume this update is called every frame and we subtract a small amount based on speed.
            // However, to be robust, let's assume we modify the position directly.

            positions[index + 1] -= speeds[i] * 0.1 * this.speedScale; // 0.1 is a time scale factor, adjust as needed

            // Horizontal meandering
            // x = initial_x + sin(time + offset) * amplitude
            // z = initial_z + cos(time + offset) * amplitude
            // Since we are modifying positions in place, we can add a small drift.
            // But a better way for "meandering" without drifting away is to oscillate around a base.
            // However, since we don't store base positions, we can just add a small sine component to the movement.
            // Or better: x += sin(time + offset) * factor

            positions[index] += Math.sin(time + offsets[i]) * 0.02;
            positions[index + 2] += Math.cos(time + offsets[i]) * 0.02;

            // Recycling
            if (positions[index + 1] < bottomBound) {
                positions[index + 1] = topBound;
                positions[index] = (Math.random() - 0.5) * this.bounds.width;
                positions[index + 2] = (Math.random() - 0.5) * this.bounds.depth;
            }
        }

        this.geometry.attributes.position.needsUpdate = true;
    }

    /**
     * Returns the mesh to be added to the scene.
     * @returns {THREE.Points}
     */
    getMesh() {
        return this.mesh;
    }

    /**
     * Sets the number of active particles.
     * @param {number} count 
     */
    setCount(count) {
        this.particleCount = Math.min(count, this.maxParticleCount);
        this.geometry.setDrawRange(0, this.particleCount);
    }

    /**
     * Sets the size of the particles.
     * @param {number} size 
     */
    setSize(size) {
        this.material.size = size;
    }

    /**
     * Sets the visibility of the particles.
     * @param {boolean} visible 
     */
    setVisible(visible) {
        this.mesh.visible = visible;
    }

    /**
     * Sets the speed scale of the particles.
     * @param {number} scale 
     */
    setSpeed(scale) {
        this.speedScale = scale;
    }

    /**
     * Sets the color of the particles.
     * @param {THREE.Color|string|number} color 
     */
    setColor(color) {
        this.material.color.set(color);
    }
}

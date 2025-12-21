import * as THREE from 'three';

/**
 * This SandPuff class creates a sand particle effect when clicking on the seabed.
 * Particles are projected from click location in a hemisphere distribution with noise
 * and perform a slow parabolic fall with oscillation, fading out over lifetime.
 */
export class SandPuff extends THREE.Points {
    /**
     * @param {THREE.Vector3} origin - The world position where the puff spawns
     * @param {THREE.Texture} texture - Texture for the sand particles
     * @param {Object} options - Configuration options
     */
    constructor(origin, texture, options = {}) {
        const count = options.count ?? 80;
        const radius = options.radius ?? 1.5;
        const initialSpeed = options.initialSpeed ?? 2.5;
        const gravity = options.gravity ?? -1.8;
        const lifetime = options.lifetime ?? 4.0;
        const particleSize = options.particleSize ?? 0.15;
        const oscillationStrength = options.oscillationStrength ?? 0.3;
        const oscillationFreq = options.oscillationFreq ?? 2.5;

        const geometry = new THREE.BufferGeometry();

        // Arrays for attributes
        const positions = [];
        const velocities = [];
        const lives = [];
        const offsets = [];  // Phase offset for oscillation
        const maxLives = [];

        for (let i = 0; i < count; i++) {
            // Start all particles at origin
            positions.push(origin.x, origin.y, origin.z);

            // Generate hemisphere direction with noise (upward bias)
            // Using spherical coordinates for hemisphere distribution
            // More dense in the middle/close to ground
            const phi = Math.random() * Math.PI * 2; // Azimuth angle (0 to 2*PI)
            // Use a distribution that biases towards lower angles (more horizontal)
            // pow(random, 0.5) gives more particles near the edges (horizontal)
            // pow(random, 2) gives more particles near the top
            // For denser middle/close to ground, use a balanced approach
            const theta = Math.acos(1 - Math.random() * 0.8); // Elevation (bias towards horizontal)

            // Add noise to directions
            const noiseX = (Math.random() - 0.5) * 0.3;
            const noiseZ = (Math.random() - 0.5) * 0.3;
            const noiseY = Math.random() * 0.2;

            // Direction vector (hemisphere pointing up)
            const dirX = Math.sin(theta) * Math.cos(phi) + noiseX;
            const dirY = Math.cos(theta) + noiseY;  // Upward component
            const dirZ = Math.sin(theta) * Math.sin(phi) + noiseZ;

            // Normalize and apply variable speed (denser particles closer to origin move slower)
            const speedVariation = 0.5 + Math.random() * 0.8;
            const speed = initialSpeed * speedVariation;

            const len = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
            velocities.push(
                (dirX / len) * speed,
                (dirY / len) * speed,
                (dirZ / len) * speed
            );

            // Stagger particle activation slightly for more natural look
            const stagger = Math.random() * 0.15;
            lives.push(-stagger);

            // Random phase for oscillation
            offsets.push(Math.random() * Math.PI * 2);

            // Variable lifetime - particles that go higher live a bit longer
            const lifetimeVariation = 0.7 + Math.random() * 0.6;
            maxLives.push(lifetime * lifetimeVariation);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('velocity', new THREE.Float32BufferAttribute(velocities, 3));
        geometry.setAttribute('life', new THREE.Float32BufferAttribute(lives, 1));
        geometry.setAttribute('offset', new THREE.Float32BufferAttribute(offsets, 1));
        geometry.setAttribute('maxLife', new THREE.Float32BufferAttribute(maxLives, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTexture: { value: texture },
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(0xd4b896) }, // Sandy color
                uSize: { value: particleSize },
                uOpacity: { value: 1.0 }
            },
            vertexShader: `
                uniform float uTime;
                uniform float uSize;
                attribute float life;
                attribute float maxLife;
                attribute float offset;
                varying float vAlpha;
                
                void main() {
                    // Normalize life
                    float normalizedLife = clamp(life / maxLife, 0.0, 1.0);
                    
                    // Alpha calculation: fade in quickly, fade out slowly
                    float alpha = 1.0;
                    
                    // Quick fade in (first 10%)
                    alpha *= smoothstep(0.0, 0.1, normalizedLife);
                    
                    // Slow fade out (last 40%)
                    alpha *= 1.0 - smoothstep(0.6, 1.0, normalizedLife);
                    
                    vAlpha = alpha;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    
                    // Size attenuation with distance
                    float sizeAttenuation = 300.0 / -mvPosition.z;
                    gl_PointSize = uSize * sizeAttenuation;
                    
                    // Hide particles that haven't started yet
                    if (life <= 0.0) {
                        gl_PointSize = 0.0;
                    }
                    
                    // Shrink as they die
                    gl_PointSize *= (1.0 - smoothstep(0.7, 1.0, normalizedLife));
                }
            `,
            fragmentShader: `
                uniform sampler2D uTexture;
                uniform vec3 uColor;
                uniform float uOpacity;
                varying float vAlpha;
                
                void main() {
                    vec4 texColor = texture2D(uTexture, gl_PointCoord);
                    
                    // Use texture alpha or create circular particle
                    float dist = length(gl_PointCoord - vec2(0.5));
                    float circleAlpha = 1.0 - smoothstep(0.3, 0.5, dist);
                    
                    float finalAlpha = texColor.a * circleAlpha * vAlpha * uOpacity;
                    
                    if (finalAlpha < 0.01) discard;
                    
                    // Mix texture color with sand color
                    vec3 finalColor = mix(uColor, texColor.rgb, 0.3);
                    
                    gl_FragColor = vec4(finalColor, finalAlpha);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending
        });

        super(geometry, material);

        // Store configuration
        this.origin = origin.clone();
        this.count = count;
        this.gravity = gravity;
        this.lifetime = lifetime;
        this.oscillationStrength = oscillationStrength;
        this.oscillationFreq = oscillationFreq;
        this.groundY = origin.y; // Store ground level for collision
        this.elapsedTime = 0;
        this.isDead = false;

        // Copy velocities for CPU-side physics
        this.velocitiesArray = new Float32Array(velocities);

        // Prevent frustum culling issues
        this.frustumCulled = false;
    }

    /**
     * Update particle physics and attributes
     * @param {number} delta - Time since last frame
     * @param {Function} getHeightAt - Optional function to get terrain height at x,z
     */
    update(delta, getHeightAt = null) {
        if (this.isDead) return;

        this.elapsedTime += delta;
        this.material.uniforms.uTime.value = this.elapsedTime;

        const positions = this.geometry.attributes.position.array;
        const velocities = this.velocitiesArray;
        const lives = this.geometry.attributes.life.array;
        const maxLives = this.geometry.attributes.maxLife.array;
        const offsets = this.geometry.attributes.offset.array;

        let allDead = true;

        for (let i = 0; i < this.count; i++) {
            const i3 = i * 3;
            let life = lives[i];

            life += delta;
            lives[i] = life;

            if (life < 0) {
                // Particle hasn't started yet
                allDead = false;
                continue;
            }

            if (life >= maxLives[i]) {
                // Particle is dead, no need to update
                continue;
            }

            allDead = false;

            // Get current position
            let x = positions[i3];
            let y = positions[i3 + 1];
            let z = positions[i3 + 2];

            // Get velocity
            let vx = velocities[i3];
            let vy = velocities[i3 + 1];
            let vz = velocities[i3 + 2];

            // Apply gravity (slow fall like snow)
            vy += this.gravity * delta;

            // Add oscillation for natural drift
            const phase = offsets[i];
            const oscillation = Math.sin(this.elapsedTime * this.oscillationFreq + phase) * this.oscillationStrength;
            const oscillationZ = Math.cos(this.elapsedTime * this.oscillationFreq * 0.7 + phase) * this.oscillationStrength * 0.5;

            // Apply damping for underwater feel
            const damping = 0.98;
            vx *= damping;
            vz *= damping;

            // Limit downward velocity for slow fall effect
            const maxFallSpeed = -1.2;
            if (vy < maxFallSpeed) {
                vy = maxFallSpeed;
            }

            // Update velocities
            velocities[i3] = vx;
            velocities[i3 + 1] = vy;
            velocities[i3 + 2] = vz;

            // Update positions
            x += (vx + oscillation * 0.3) * delta;
            y += vy * delta;
            z += (vz + oscillationZ * 0.3) * delta;

            // Check terrain collision
            let terrainHeight = this.groundY;
            if (getHeightAt) {
                terrainHeight = getHeightAt(x, z);
            }

            // Stop at terrain level
            if (y <= terrainHeight) {
                y = terrainHeight;
                velocities[i3] = 0;
                velocities[i3 + 1] = 0;
                velocities[i3 + 2] = 0;
                // Kill particle faster once it lands
                lives[i] = Math.max(lives[i], maxLives[i] * 0.85);
            }

            positions[i3] = x;
            positions[i3 + 1] = y;
            positions[i3 + 2] = z;
        }

        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.life.needsUpdate = true;

        // Mark as dead if all particles are done
        if (allDead) {
            this.isDead = true;
        }
    }

    /**
     * Check if this puff effect is complete
     */
    isComplete() {
        return this.isDead;
    }

    /**
     * Clean up resources
     */
    dispose() {
        if (this.geometry) {
            this.geometry.dispose();
        }
        if (this.material) {
            this.material.dispose();
        }
    }
}

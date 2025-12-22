import * as THREE from 'three';

/**
 * SandPuff creates a sand particle effect when clicking on the seabed.
 * Particles shoot up in a hemisphere pattern and fall back down with gravity.
 */
export class SandPuff extends THREE.Points {
    constructor(origin, texture, options = {}) {
        const count = options.count ?? 100;
        const initialSpeed = options.initialSpeed ?? 2.0;
        const gravity = options.gravity ?? -0.8;
        const lifetime = options.lifetime ?? 5.0;
        const particleSize = options.particleSize ?? 0.12;

        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const velocities = [];
        const lives = [];

        for (let i = 0; i < count; i++) {
            // All particles start at click position
            positions.push(origin.x, origin.y, origin.z);

            // Random direction in hemisphere (upward)
            const angle = Math.random() * Math.PI * 2;          // Random angle around Y axis
            const elevation = Math.random() * Math.PI * 0.4;     // 0 to ~70 degrees up

            const speed = initialSpeed * (0.5 + Math.random() * 0.5);  // Variable speed

            // Convert to velocity vector
            const vx = Math.cos(angle) * Math.sin(elevation) * speed;
            const vy = Math.cos(elevation) * speed;               // Upward component
            const vz = Math.sin(angle) * Math.sin(elevation) * speed;

            velocities.push(vx, vy, vz);
            lives.push(0);  // All start alive
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('life', new THREE.Float32BufferAttribute(lives, 1));

        // Simple particle material with fade over lifetime
        const material = new THREE.ShaderMaterial({
            uniforms: {
                uColor: { value: new THREE.Color(0xd4b896) },  // Sandy color
                uSize: { value: particleSize },
                uLifetime: { value: lifetime }
            },
            vertexShader: `
                uniform float uSize;
                uniform float uLifetime;
                attribute float life;
                varying float vAlpha;
                
                void main() {
                    // Calculate alpha based on lifetime (fade out as life increases)
                    vAlpha = 1.0 - (life / uLifetime);
                    vAlpha = clamp(vAlpha, 0.0, 1.0);
                    
                    // Standard vertex transformation
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    
                    // Point size with distance attenuation
                    gl_PointSize = uSize * (300.0 / -mvPosition.z);
                    
                    // Hide dead particles
                    if (life >= uLifetime) {
                        gl_PointSize = 0.0;
                        gl_Position = vec4(2.0, 2.0, 2.0, 0.0); // Move out of clip space
                    }
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                varying float vAlpha;
                
                void main() {
                    if (vAlpha <= 0.01) discard;

                    // Create circular particle
                    float dist = length(gl_PointCoord - vec2(0.5));
                    if (dist > 0.5) discard;  // Discard pixels outside circle
                    
                    // Soft edges
                    float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
                    
                    gl_FragColor = vec4(uColor, alpha * vAlpha * 0.6);
                }
            `,
            transparent: true,
            depthWrite: false
        });

        super(geometry, material);

        // Store physics state
        this.count = count;
        this.gravity = gravity;
        this.lifetime = lifetime;
        this.groundY = origin.y;
        this.velocities = velocities;  // Keep velocity array
        this.isDead = false;

        this.frustumCulled = false;
    }

    update(delta, getHeightAt = null) {
        if (this.isDead) return;

        const positions = this.geometry.attributes.position.array;
        const lives = this.geometry.attributes.life.array;
        let anyAlive = false;

        for (let i = 0; i < this.count; i++) {
            const i3 = i * 3;

            // Update lifetime
            lives[i] += delta;
            if (lives[i] >= this.lifetime) continue;  // Particle is dead

            anyAlive = true;

            // Apply gravity to velocity
            this.velocities[i3 + 1] += this.gravity * delta;

            // Update position with velocity
            positions[i3] += this.velocities[i3] * delta;         // x
            positions[i3 + 1] += this.velocities[i3 + 1] * delta; // y
            positions[i3 + 2] += this.velocities[i3 + 2] * delta; // z

            // Check terrain collision
            const terrainHeight = getHeightAt ? getHeightAt(positions[i3], positions[i3 + 2]) : this.groundY;

            if (positions[i3 + 1] <= terrainHeight) {
                positions[i3 + 1] = terrainHeight;  // Stop at ground
                this.velocities[i3 + 1] = 0;        // Stop vertical movement
                lives[i] = this.lifetime * 0.9;     // Speed up fade
            }
        }

        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.life.needsUpdate = true;

        if (!anyAlive) this.isDead = true;
    }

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

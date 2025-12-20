import * as THREE from 'three';

/**
 * BubbleSystem manages a particle system of rising bubbles from multiple sources.
 * Uses THREE.Points for performance and custom shaders for visual effects.
 */
export class BubbleSystem extends THREE.Points {
    /**
     * @param {THREE.Vector3[]} spawnPoints - Array of source positions
     * @param {number} count - Number of bubbles
     * @param {THREE.Texture} texture - Texture for the bubbles
     */
    constructor(spawnPoints, count, texture) {
        const geometry = new THREE.BufferGeometry();

        // Arrays for attributes
        const positions = [];
        const lives = [];
        const offsets = []; // For wobble phase
        const wobbleAmplitudes = []; // Per-particle wobble strength
        const maxLives = []; // Per-particle max lifespan

        // CPU-side physics state
        const velocities = [];

        const baseMaxLife = 11.0;

        // Ensure we have at least one spawn point
        if (!spawnPoints || spawnPoints.length === 0) {
            spawnPoints = [new THREE.Vector3(0, 0, 0)];
        }

        for (let i = 0; i < count; i++) {
            // Pick random spawn point
            const spawn = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
            positions.push(spawn.x, spawn.y, spawn.z);

            // Initialize with random negative life to stagger emissions
            lives.push(-Math.random() * 5.0);

            offsets.push(Math.random() * Math.PI * 2);

            // Random wobble amplitude per particle (0.5 to 1.5)
            wobbleAmplitudes.push(0.5 + Math.random());

            // Random max life per particle (will be scaled by variation setting)
            maxLives.push(baseMaxLife * (0.7 + Math.random() * 0.6)); // 0.7x to 1.3x

            velocities.push({ x: 0, y: 0, z: 0 });
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('life', new THREE.Float32BufferAttribute(lives, 1));
        geometry.setAttribute('offset', new THREE.Float32BufferAttribute(offsets, 1));
        geometry.setAttribute('wobbleAmp', new THREE.Float32BufferAttribute(wobbleAmplitudes, 1));
        geometry.setAttribute('maxLife', new THREE.Float32BufferAttribute(maxLives, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                uTexture: { value: texture },
                uTime: { value: 0 },
                uColor: { value: new THREE.Color(0xffffff) },
                uSize: { value: 1.0 },
                uOpacity: { value: 1.0 },
                uWobbleStrength: { value: 1.0 },
                uLifespanVariation: { value: 0.3 }
            },
            vertexShader: `
                uniform float uTime;
                uniform float uSize;
                uniform float uWobbleStrength;
                attribute float life;
                attribute float offset;
                attribute float wobbleAmp;
                attribute float maxLife;
                varying float vAlpha;
                
                void main() {
                    // Calculate alpha based on normalized life
                    float normalizedLife = life / maxLife;
                    
                    // Base alpha
                    float alpha = 1.0;
                    
                    // Fade in over first 10%
                    alpha *= smoothstep(0.0, 0.1, normalizedLife);
                    
                    // Fade out over last 20%
                    alpha *= 1.0 - smoothstep(0.8, 1.0, normalizedLife);
                    
                    vAlpha = alpha;
                    
                    // Wobble effect with per-particle amplitude
                    vec3 pos = position;
                    if (life > 0.0) {
                        float wobbleAmount = wobbleAmp * uWobbleStrength * 0.05;
                        float wobble = sin(uTime * 3.0 + offset) * wobbleAmount; 
                        pos.x += wobble;
                        pos.z += cos(uTime * 2.0 + offset) * wobbleAmount;
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    
                    // Size attenuation
                    gl_PointSize = 40.0 * uSize * (1.0 / -mvPosition.z);
                    
                    // Hide if waiting
                    if (life <= 0.0) gl_PointSize = 0.0;
                }
            `,
            fragmentShader: `
                uniform sampler2D uTexture;
                uniform vec3 uColor;
                uniform float uOpacity;
                varying float vAlpha;
                
                void main() {
                    vec4 texColor = texture2D(uTexture, gl_PointCoord);
                    if (texColor.a < 0.1) discard;
                    gl_FragColor = vec4(uColor, texColor.a * vAlpha * 0.5 * uOpacity); 
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        super(geometry, material);

        this.spawnPoints = spawnPoints;
        this.count = count;
        this.velocities = velocities;
        this.baseMaxLife = baseMaxLife;
        this.acceleration = 0.8; // Upward acceleration

        // Prevent culling when camera is close or looking away from origin
        this.frustumCulled = false;
    }

    setSize(size) {
        this.material.uniforms.uSize.value = size;
    }

    setOpacity(opacity) {
        this.material.uniforms.uOpacity.value = opacity;
    }

    setWobbleStrength(strength) {
        this.material.uniforms.uWobbleStrength.value = strength;
    }

    setLifespanVariation(variation) {
        this.material.uniforms.uLifespanVariation.value = variation;
        // Update max lives based on variation
        const maxLives = this.geometry.attributes.maxLife.array;
        for (let i = 0; i < this.count; i++) {
            // Variation of 0 = all same (baseMaxLife)
            // Variation of 1 = full range (0.7x to 1.3x)
            const range = variation * 0.6; // 0.6 = (1.3 - 0.7)
            const min = 1.0 - range / 2;
            const max = 1.0 + range / 2;
            maxLives[i] = this.baseMaxLife * (min + Math.random() * (max - min));
        }
        this.geometry.attributes.maxLife.needsUpdate = true;
    }

    update(dt) {
        const positions = this.geometry.attributes.position.array;
        const lives = this.geometry.attributes.life.array;
        const maxLives = this.geometry.attributes.maxLife.array;

        this.material.uniforms.uTime.value += dt;

        for (let i = 0; i < this.count; i++) {
            let life = lives[i];
            life += dt;

            if (life < 0) {
                // Waiting
                this.velocities[i].y = 0;
            } else {
                // Alive
                this.velocities[i].y += this.acceleration * dt;
                positions[i * 3 + 1] += this.velocities[i].y * dt;

                // Check against per-particle max life
                if (life >= maxLives[i]) {
                    // Reset
                    life = -Math.random() * 2.0; // Random delay

                    // Pick new random spawn point
                    const spawn = this.spawnPoints[Math.floor(Math.random() * this.spawnPoints.length)];
                    positions[i * 3] = spawn.x;
                    positions[i * 3 + 1] = spawn.y;
                    positions[i * 3 + 2] = spawn.z;

                    this.velocities[i].y = 0;
                }
            }
            lives[i] = life;
        }

        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.life.needsUpdate = true;
    }
}

import * as THREE from 'three';

/**
 * Creates a Fresnel shader material for a shield effect.
 * @param {THREE.Color} color - The color of the shield.
 * @returns {THREE.ShaderMaterial}
 */
export function createShieldMaterial(color = new THREE.Color(0x00ffff)) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: color },
            uFresnelPower: { value: 3.0 }, // Control the sharpness of the rim
            uIntensity: { value: 1.5 }     // Control overall brightness
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewPosition;

            void main() {
                // Transform normal to view space
                vNormal = normalize(normalMatrix * normal);
                
                // Calculate position in view space
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = -mvPosition.xyz;
                
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            uniform float uFresnelPower;
            uniform float uIntensity;

            varying vec3 vNormal;
            varying vec3 vViewPosition;

            void main() {
                vec3 normal = normalize(vNormal);
                vec3 viewDir = normalize(vViewPosition);
                
                // Calculate dot product between normal and view direction
                // We use abs() to handle back faces if DoubleSide were used, 
                // but for FrontSide it just ensures positive values.
                float dotProduct = dot(normal, viewDir);
                
                // Fresnel calculation: 1.0 - dotProduct gives high values at edges, low at center
                float fresnel = pow(1.0 - abs(dotProduct), uFresnelPower);
                
                // Apply intensity
                float alpha = fresnel * uIntensity;
                
                gl_FragColor = vec4(uColor, alpha);
            }
        `,
        transparent: true,
        side: THREE.FrontSide, // Render only the outside face
        depthWrite: false,     // Disable depth writing for transparency
        blending: THREE.AdditiveBlending // Additive blending for "glowing" look
    });
}

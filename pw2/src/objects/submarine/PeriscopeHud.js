import * as THREE from 'three';


export class PeriscopeHUD {
    constructor(renderer, scene, camera) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;

        // Create render target for the scene
        this.renderTarget = new THREE.WebGLRenderTarget(
            window.innerWidth,
            window.innerHeight,
            {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat
            }
        );

        // Create post-processing scene and camera
        this.postScene = new THREE.Scene();
        this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        // Load crosshair texture
        this.crosshairTexture = new THREE.TextureLoader().load('src/assets/textures/crosshair.jpg');

        // Load scratches texture
        this.scratchesTexture = new THREE.TextureLoader().load('src/assets/textures/scratches.jpg');

        // Create shader material
        this.hudMaterial = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: this.renderTarget.texture },
                tCrosshair: { value: this.crosshairTexture },
                tScratches: { value: this.scratchesTexture },
                resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                clipRadius: { value: 0.5 }, // Circular clip radius (0.0 to 0.5)
                borderWidth: { value: 0.05 }, // Black border width
                crosshairSize: { value: 1 }, // Crosshair size relative to screen
                tintColor: { value: new THREE.Vector3(1.0, 0.9, 0.3) }, // Yellowish tint
                brightness: { value: 2.5 } // Brightness gain
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D tDiffuse;
                uniform sampler2D tCrosshair;
                uniform sampler2D tScratches;
                uniform vec2 resolution;
                uniform float clipRadius;
                uniform float borderWidth;
                uniform float crosshairSize;
                uniform vec3 tintColor;
                uniform float brightness;
                
                varying vec2 vUv;
                
                void main() {
                    float aspect = resolution.x / resolution.y;
                    
                    vec2 center = vec2(0.5, 0.5);
                    vec2 pos = vUv - center;
                    pos.x *= aspect;
                    
                    float dist = length(pos);
                    float outerRadius = clipRadius + borderWidth;
                    
                    if (dist > outerRadius) {
                        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
                    } else if (dist > clipRadius) {
                        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
                    } else {
                        vec4 sceneColor = texture2D(tDiffuse, vUv);
                        vec4 scratches = texture2D(tScratches, vUv);

                        sceneColor.rgb *= tintColor * brightness;
                        sceneColor.rgb += scratches.rgb * 0.4;

                        vec2 crosshairUV = (vUv - center) / crosshairSize + vec2(0.5, 0.5);
                        
                        if (crosshairUV.x >= 0.0 && crosshairUV.x <= 1.0 && 
                            crosshairUV.y >= 0.0 && crosshairUV.y <= 1.0) {
                            vec4 crosshairColor = texture2D(tCrosshair, crosshairUV);
                            gl_FragColor = mix(sceneColor, crosshairColor, crosshairColor.a * 0.8);
                        } else {
                            gl_FragColor = sceneColor;
                        }
                        
                    }
                }
            `,
            depthTest: false,
            depthWrite: false
        });

        // Create full-screen quad
        const quadGeometry = new THREE.PlaneGeometry(2, 2);
        this.quad = new THREE.Mesh(quadGeometry, this.hudMaterial);
        this.postScene.add(this.quad);
    }

    setSize(width, height) {
        this.renderTarget.setSize(width, height);
        this.hudMaterial.uniforms.resolution.value.set(width, height);
    }

    render() {
        // Render scene to render target
        this.renderer.setRenderTarget(this.renderTarget);
        this.renderer.render(this.scene, this.camera);

        // Render post-processing quad to screen
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.postScene, this.postCamera);
    }

    dispose() {
        this.renderTarget.dispose();
        this.hudMaterial.dispose();
        this.quad.geometry.dispose();
        this.crosshairTexture.dispose();
    }
}

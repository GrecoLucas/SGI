import * as THREE from 'three';


export class PeriscopeHUD {
    constructor(renderer, scene, camera) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.imageDictionary = "pw2\src\assets\textures\hud_spritesheet.png";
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
        this.crosshairTexture = new THREE.TextureLoader().load('src/assets/textures/crosshair.png');

        // Load scratches texture
        this.scratchesTexture = new THREE.TextureLoader().load('src/assets/textures/scratches.jpg');

        // Load font texture
        this.fontTexture = new THREE.TextureLoader().load('src/assets/textures/hud_spritesheet.png');
        this.fontTexture.minFilter = THREE.NearestFilter;
        this.fontTexture.magFilter = THREE.NearestFilter;

        // Initialize character map
        this.charMap = {};
        this.makeDictionary();

        // Create shader material
        this.hudMaterial = new THREE.ShaderMaterial({
            uniforms: {
                tDiffuse: { value: this.renderTarget.texture },
                tCrosshair: { value: this.crosshairTexture },
                tScratches: { value: this.scratchesTexture },
                tFont: { value: this.fontTexture },
                resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                clipRadius: { value: 0.5 },
                borderWidth: { value: 0.05 },
                crosshairSize: { value: 1 },
                tintColor: { value: new THREE.Vector3(1.0, 0.98, 0.85) },
                brightness: { value: 2.5 },
                uTextContent1: { value: new Int32Array(12).fill(-1) },
                uTextLength1: { value: 0 },
                uTextContent2: { value: new Int32Array(12).fill(-1) },
                uTextLength2: { value: 0 },
                uTextContent3: { value: new Int32Array(12).fill(-1) },
                uTextLength3: { value: 0 },
                uTextPos: { value: new THREE.Vector2(0.08, 0.6) }, // Top-left anchor position
                uCharSize: { value: 0.04 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform sampler2D tDiffuse, tCrosshair, tScratches, tFont;
                uniform vec2 resolution, uTextPos;
                uniform float clipRadius, borderWidth, crosshairSize, brightness, uCharSize;
                uniform vec3 tintColor;
                
                // Text Data
                uniform int uTextContent1[16], uTextLength1;
                uniform int uTextContent2[16], uTextLength2;
                uniform int uTextContent3[16], uTextLength3;
                
                varying vec2 vUv;
                
                vec4 renderLine(vec2 pos, int con[16], int len, float ratio) {
                    // Aspect correct X
                    vec2 uv = vUv; 
                    uv.x = (uv.x - 0.5) * ratio + 0.5;
                    
                    float w = uCharSize * 0.6; 
                    if (uv.x < pos.x || uv.y < pos.y || uv.y > pos.y + uCharSize) return vec4(0.0);
                    
                    int idx = int((uv.x - pos.x) / w);
                    if (idx >= len || con[idx] < 0) return vec4(0.0);
                    
                    // UV & Padding (15%)
                    vec2 local = vec2(mod(uv.x - pos.x, w) / w, (uv.y - pos.y) / uCharSize);
                    local = 0.15 + local * 0.7;
                    
                    // Spritesheet Map (9 cols x 5 rows)
                    vec2 sheet = vec2((mod(float(con[idx]), 9.0) + local.x) / 9.0, 
                                      (4.0 - floor(float(con[idx]) / 9.0) + local.y) / 5.0);
                    return texture2D(tFont, sheet);
                }
                
                void main() {
                    float ratio = resolution.x / resolution.y;
                    vec2 p = (vUv - 0.5) * vec2(ratio, 1.0);
                    
                    // Circular Mask
                    if (length(p) > clipRadius) {
                        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
                        return;
                    }

                    // Scratches - use circular UV mapping to avoid distortion
                    vec2 scratchUV = p / clipRadius * 0.5 + 0.5;
                    vec4 col = texture2D(tDiffuse, vUv);
                    col.rgb = col.rgb * tintColor * brightness + texture2D(tScratches, scratchUV).rgb * 0.4;

                    // Text Rendering (3 Lines)
                    float split = uCharSize * 0.8;
                    vec4 t1 = renderLine(uTextPos, uTextContent1, uTextLength1, ratio);
                    vec4 t2 = renderLine(uTextPos - vec2(0.0, split), uTextContent2, uTextLength2, ratio);
                    vec4 t3 = renderLine(uTextPos - vec2(0.0, split * 2.0), uTextContent3, uTextLength3, ratio);
                    
                    col = mix(col, t1, t1.a);
                    col = mix(col, t2, t2.a);
                    col = mix(col, t3, t3.a);

                    // Crosshair
                    vec2 chUV = (vUv - 0.5) / crosshairSize + 0.5;
                    if (chUV.x >= 0.0 && chUV.x <= 1.0 && chUV.y >= 0.0 && chUV.y <= 1.0) {
                        vec4 ch = texture2D(tCrosshair, chUV);
                        col = mix(col, ch, ch.a * 0.8);
                    }
                    gl_FragColor = col;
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

    convertTextToIndices(text) {
        const indices = [];
        for (let i = 0; i < text.length && i < 16; i++) {
            const char = text[i];
            const upperChar = char.toUpperCase();
            if (this.charMap[upperChar] !== undefined) {
                indices.push(this.charMap[upperChar]);
            } else if (this.charMap[char] !== undefined) {
                indices.push(this.charMap[char]);
            } else {
                indices.push(-1);
            }
        }
        return indices;
    }

    updateText(line1, line2, line3) {
        if (!this.hudMaterial.uniforms.uTextContent1) return;

        const idx1 = this.convertTextToIndices(line1 || "");
        const idx2 = this.convertTextToIndices(line2 || "");
        const idx3 = this.convertTextToIndices(line3 || "");

        this.hudMaterial.uniforms.uTextLength1.value = idx1.length;
        this.hudMaterial.uniforms.uTextContent1.value.set(idx1);

        this.hudMaterial.uniforms.uTextLength2.value = idx2.length;
        this.hudMaterial.uniforms.uTextContent2.value.set(idx2);

        this.hudMaterial.uniforms.uTextLength3.value = idx3.length;
        this.hudMaterial.uniforms.uTextContent3.value.set(idx3);
    }

    render(composer) {
        if (composer) {
            // 1. Find the last enabled pass to prevent it from rendering to screen
            let lastPass = null;
            for (let i = composer.passes.length - 1; i >= 0; i--) {
                if (composer.passes[i].enabled) {
                    lastPass = composer.passes[i];
                    break;
                }
            }

            if (lastPass) {
                const originalRenderToScreen = lastPass.renderToScreen;
                lastPass.renderToScreen = false; // Force render to buffer

                composer.render();

                lastPass.renderToScreen = originalRenderToScreen; // Restore

                // 2. Use the composer's output as the input for the HUD
                this.hudMaterial.uniforms.tDiffuse.value = composer.readBuffer.texture;
            } else {
                // Fallback
                this.renderer.setRenderTarget(this.renderTarget);
                this.renderer.render(this.scene, this.camera);
                this.hudMaterial.uniforms.tDiffuse.value = this.renderTarget.texture;
            }
        } else {
            // Standard render without composer
            this.renderer.setRenderTarget(this.renderTarget);
            this.renderer.render(this.scene, this.camera);
            this.hudMaterial.uniforms.tDiffuse.value = this.renderTarget.texture;
        }

        // Render post-processing quad (HUD overlay) to screen
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.postScene, this.postCamera);
    }

    dispose() {
        this.renderTarget.dispose();
        this.hudMaterial.dispose();
        this.quad.geometry.dispose();
        this.crosshairTexture.dispose();
        this.fontTexture.dispose();
    }

    makeDictionary() {
        // Grid is 9 Cols x 5 Rows

        // Row 0: A-I (Indices 0-8)
        const row0 = "ABCDEFGHI";
        for (let i = 0; i < row0.length; i++) this.charMap[row0[i]] = i;

        // Row 1: J-R (Indices 9-17)
        const row1 = "JKLMNOPQR";
        for (let i = 0; i < row1.length; i++) this.charMap[row1[i]] = 9 + i;

        // Row 2: S-Z (Indices 18-25)
        const row2 = "STUVWXYZ0";
        for (let i = 0; i < row2.length; i++) this.charMap[row2[i]] = 18 + i;

        // Row 6: 0-8 (Indices 54-62)
        const row6 = "123456789";
        for (let i = 0; i < row6.length; i++) this.charMap[row6[i]] = 27 + i;

        const row7 = ".,:- ";
        for (let i = 0; i < row7.length; i++) this.charMap[row7[i]] = 36 + i;
    }
}

import * as THREE from 'three';

const vertexShader = `
varying vec2 vUv;
varying float vN;
uniform float uTime, uAmp, uNoiseScale;

// Hash simples para gerar aleatoriedade
float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

// Noise 3D compactado
float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f); // Suavização

    // Interpolação trilinear compacta
    float n = mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
                      mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                  mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                      mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    return n;
}

// Fractal Brownian Motion reduzido (3 oitavas são suficientes)
float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 3; i++) {
        v += a * noise(p);
        p *= 2.0; a *= 0.5;
    }
    return v;
}

void main() {
    vUv = uv;
    vec3 worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 npos = worldPos * uNoiseScale + vec3(0.0, 0.0, uTime * 0.15);
    
    vN = fbm(npos); // Calcula ruído (0 a 1)
    
    // Deslocamento dos vértices (Mantendo funcionalidade original)
    vec3 displaced = position + normal * ((vN - 0.5) * uAmp);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
`;

const fragmentShader = `
varying vec2 vUv;
varying float vN;
uniform vec3 uColorA, uColorB;
uniform float uTime, uUseMap, uNoiseStrength, uNoiseContrast;
uniform sampler2D uMap;

void main() {
    // 1. Contraste do ruído
    float t = smoothstep(0.5 - uNoiseContrast, 0.5 + uNoiseContrast, vN);
    vec3 tint = mix(uColorA, uColorB, t);

    // 2. Base: Decide entre textura ou cor sólida sem usar if/else pesado
    vec3 texCol = texture2D(uMap, vUv).rgb;
    vec3 baseCol = mix(mix(uColorA, uColorB, t), texCol, step(0.5, uUseMap));

    // 3. Mistura a base com o tint do ruído
    vec3 col = mix(baseCol, tint, uNoiseStrength);

    // 4. Efeitos extras (Listras + Variação Verde) mantidos originais
    float stripes = 0.5 + 0.5 * sin(8.0 * vUv.y + uTime * 0.7);
    col = mix(col, col * 1.15, stripes * 0.12);

    float greenTone = 0.5 + 0.5 * sin(uTime * 0.5);
    vec3 greenVar = mix(vec3(0.0, 0.2, 0.0), vec3(0.0, 0.7, 0.0), greenTone);
    col = mix(col, greenVar, 0.5);

    gl_FragColor = vec4(col, 1.0);
}
`;

export function makePerlinNoiseMaterial({
  colorA = new THREE.Color(0x2aa6ff),
  colorB = new THREE.Color(0x8cf5b3),
  amp = 0.4,
  noiseScale = 0.5,
  map = null,
  noiseStrength = 0.7,
  noiseContrast = 0.9
} = {}) {
  const mat = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uAmp: { value: amp },
      uNoiseScale: { value: noiseScale },
      uColorA: { value: colorA },
      uColorB: { value: colorB },
      uMap: { value: map },
      uUseMap: { value: map ? 1.0 : 0.0 },
      uNoiseStrength: { value: noiseStrength },
      uNoiseContrast: { value: noiseContrast }
    }
  });

  mat.userData.isNoiseShader = true;
  return mat;
}
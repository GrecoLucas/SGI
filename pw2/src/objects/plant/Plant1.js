import * as THREE from 'three';
import { makePerlinNoiseMaterial } from '../../utils/perlinNoise.js';

class Plant1 extends THREE.Object3D {
    constructor(randomColor, geometry = 4, textureHelper = null) {
        super();

        // If no arguments, this is likely a clone() call, so skip generation
        if (randomColor === undefined) return;

        // L-system parameters
        this.segments = 4; // L-system iteration depth 
        this.baseRadius = 0.03; // base radius for branches
        this.degreeSpan = 25;
        this.height = 0.1; // base length for F
        this.radialSegments = geometry;
        // colors 
        const greenBase = THREE.MathUtils.lerp(0.20, 0.45, randomColor);
        this.branchColor = new THREE.Color().setHSL(greenBase - 0.05, 0.45, 0.35);

        this.axiom = 'X';
        this.rules = {
            'X': [
                { prob: 0.7, rule: 'F[rX]F[dX]F[fX]F[eX]X' },
                { prob: 0.2, rule: 'F[rX]F[fX]X' },
                { prob: 0.1, rule: 'F[dX]F[eX]X' }
            ],
            'F': [
                { prob: 0.8, rule: 'FF' },
                { prob: 0.2, rule: 'F' }
            ]
        };

        // reusable geometries/materials to avoid recreating them
        this._branchGeom = new THREE.CylinderGeometry(1, 1, 1, this.radialSegments, 1);
        this._branchMat = new THREE.MeshStandardMaterial({ color: this.branchColor, flatShading: true });

        this._branchMat.needsUpdate = true;

        if (textureHelper) textureHelper.applyTextureToMaterial(this._branchMat, 'seaweed');

        // Store texture for toggling
        this.branchTexture = this._branchMat.map;
        this.setTextureEnabled(true); // Default to enabled

        // Set radius for BVH optimization
        this.userData.radius = 0.5;

        // generate sentence and render plant
        const sentence = this.generateSentence(this.axiom, this.rules, this.segments);
        this.renderPlant(sentence);

        // sway animation state 
        this._swayPhase = Math.random() * Math.PI * 2;
        this._swayAmplitude = 0.04 + Math.random() * 0.06;
        // time accumulator for vertex-wave animation 
        this.time = 0;
    }


    //generateSentence: expands the axiom using rules for `iterations` times.
    generateSentence(axiom, rules, iterations) {
        let current = axiom;

        // cap instances to avoid runaway growth
        const maxInstances = 500;

        for (let iter = 0; iter < iterations; iter++) {
            let next = '';
            for (let i = 0; i < current.length; i++) {
                const char = current[i];
                const symbolRules = rules[char];

                if (Array.isArray(symbolRules)) {
                    const total = symbolRules.reduce((sum, r) => sum + (r.prob || 0), 0);
                    const roll = Math.random() * total;
                    let acc = 0;

                    for (let r of symbolRules) {
                        acc += (r.prob || 0);
                        if (roll <= acc) {
                            next += r.rule;
                            break;
                        }
                    }
                } else {
                    next += char;
                }
            }
            current = next;
            if ((current.match(/F/g) || []).length > maxInstances) break;
        }

        return current;
    }

    renderPlant(sentence) {
        // Merge all branch geometries into a single BufferGeometry so we can
        const branchMatrices = this.stateMachine(sentence);
        const instanceCount = branchMatrices.length;
        if (instanceCount === 0) return;

        // merge all branch geometries into one BufferGeometry
        const mergedGeometry = new THREE.BufferGeometry();
        const positions = [];
        const normals = [];
        const indices = [];

        let vertexOffset = 0;
        const tempGeom = this._branchGeom.clone();

        for (let i = 0; i < instanceCount; i++) {
            const matrix = branchMatrices[i];
            const clonedGeom = tempGeom.clone();
            clonedGeom.applyMatrix4(matrix);

            const pos = clonedGeom.attributes.position.array;
            const norm = clonedGeom.attributes.normal.array;
            const idx = clonedGeom.index ? clonedGeom.index.array : null;

            // push position and normal arrays
            for (let k = 0; k < pos.length; k++) positions.push(pos[k]);
            for (let k = 0; k < norm.length; k++) normals.push(norm[k]);

            if (idx) {
                for (let j = 0; j < idx.length; j++) {
                    indices.push(idx[j] + vertexOffset);
                }
            }

            vertexOffset += pos.length / 3;
        }

        mergedGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        mergedGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
        if (indices.length > 0) mergedGeometry.setIndex(indices);

        // Create Perlin-noise shader material combining texture + strong noise tint
        this._noiseMat = makePerlinNoiseMaterial({
            // vivid green palette so the noise is clearly visible
            colorA: new THREE.Color().setHSL(0.33, 0.75, 0.30),  // dark green
            colorB: new THREE.Color().setHSL(0.28, 0.55, 0.65),  // yellow-green
            amp: 0.06,        // gentle vertex ripple
            noiseScale: 0.8,  // denser pattern for thin leaves
            noiseStrength: 0.75, // how much the noise tint overrides the base texture
            noiseContrast: 0.18,  // smaller = more contrasty bands around 0.5
            swayStrength: 0.03,   // GPU sway strength
            swaySpeed: 2.0,       // GPU sway speed
            swayFrequency: 2.2    // GPU sway frequency
        });

        const mesh = new THREE.Mesh(mergedGeometry, this._noiseMat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // store mesh
        this.mesh = mesh;
        this.add(mesh);
    }

    // stateMachine: interprets the L-system sentence and returns branch transformation matrices
    stateMachine(sentence) {
        if (!sentence || typeof sentence !== 'string') return [];

        // reusable constants
        const AXIS_X = new THREE.Vector3(1, 0, 0);
        const AXIS_Y = new THREE.Vector3(0, 1, 0);
        const AXIS_Z = new THREE.Vector3(0, 0, 1);
        const DEG = Math.PI / 180;

        const state = {
            pos: new THREE.Vector3(),
            quat: new THREE.Quaternion(),
            len: this.height,
            depth: 0
        };
        const stack = [];
        const matrices = [];
        const maxInstances = 500; // cap


        // interpret sentence
        for (let i = 0; i < sentence.length; i++) {
            const c = sentence[i];
            switch (c) {
                case 'F': {
                    const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(state.quat);
                    const len = state.len;
                    const start = state.pos.clone();
                    const end = start.clone().addScaledVector(dir, len);
                    const mid = start.clone().addScaledVector(dir, len * 0.5);
                    const radius = Math.max(0.005, this.baseRadius * Math.pow(0.75, state.depth));
                    const m = new THREE.Matrix4().compose(
                        mid,
                        state.quat.clone(),
                        new THREE.Vector3(radius, len, radius)
                    );
                    matrices.push(m);
                    state.pos.copy(end);
                    break;
                }
                case '[':
                    stack.push({ pos: state.pos.clone(), quat: state.quat.clone(), len: state.len, depth: state.depth });
                    state.depth++;
                    state.len *= 0.8; // decreasing length for branches
                    break;
                case ']':
                    const s = stack.pop();
                    if (s) { state.pos.copy(s.pos); state.quat.copy(s.quat); state.len = s.len; state.depth = s.depth; }
                    break;
                case 'r': {
                    // rotate around Z by fixed positive degreeSpan
                    const angle = this.degreeSpan * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Z, angle));
                    break;
                }
                case 'd': {
                    // rotate around Z by fixed negative degreeSpan
                    const angle = -this.degreeSpan * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Z, angle));
                    break;
                }
                case 'f': {
                    // rotate around X by fixed positive degreeSpan
                    const angle = this.degreeSpan * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, angle));
                    break;
                }
                case 'e': {
                    // rotate around X by fixed negative degreeSpan
                    const angle = -this.degreeSpan * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, angle));
                    break;
                }
                case '&': {
                    // tilt down by a fixed amount around X
                    const angle = this.degreeSpan * 0.5 * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, angle));
                    break;
                }
                case '^': {
                    // tilt up by a fixed amount around X
                    const angle = -this.degreeSpan * 0.5 * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, angle));
                    break;
                }
                case '|': {
                    // align around Y using fixed rotation for symmetry
                    const angle = Math.PI; // flip 180 degrees deterministically
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Y, angle));
                    break;
                }
            }
            if (matrices.length > maxInstances) break;
        }
        // return result
        return matrices;
    }

    // Animation with sin wave vertex displacement
    update(delta = 0.016, swaySpeed = 0.05, swayAmplitude = 0.4) {
        if (!this._noiseMat) {
            this.traverse(child => {
                // @ts-ignore
                if (child.isMesh && child.material && child.material.uniforms && child.material.uniforms.uTime) {
                    this.mesh = child;
                    // @ts-ignore
                    this._noiseMat = child.material;
                }
            });
        }

        if (!this._noiseMat) return;

        // Update time uniform (accumulate based on external swaySpeed)
        this._noiseMat.uniforms.uTime.value += delta * swaySpeed;

        // Update sway strength based on amplitude
        this._noiseMat.uniforms.uSwayStrength.value = 0.06 * swayAmplitude;
    }

    setTextureEnabled(enabled) {
        if (this._branchMat) {
            this._branchMat.map = enabled ? this.branchTexture : null;
            this._branchMat.needsUpdate = true;
        }
    }

}


// Expose creation parameters
Plant1.prototype.getParameters = function () {
    return {
        geometry: this.radialSegments,
        colors: {
            branch: this.branchColor ? this.branchColor.getHex() : 0x2ea043
        },
        height: this.height || 0.1
    };
};

export { Plant1 };

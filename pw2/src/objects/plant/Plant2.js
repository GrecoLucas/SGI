import * as THREE from 'three';
import { getRandomIntInclusive } from '../../utils/random.js';

class Plant2 extends THREE.Object3D {
    constructor(randomColor, gemometry = 3, textureHelper = null) {
        super();

        // If no arguments, this is likely a clone() call, so skip generation
        if (randomColor === undefined) return;

        // L-system parameters and scale
        this.segments = getRandomIntInclusive(3, 4); // iteration depth 
        this.baseRadius = 0.025;
        this.degreeSpan = 34;
        this.height = getRandomIntInclusive(0.005, 0.007); // base length for segments
        this.radialSegments = gemometry; // number of radial segments for branch geometry

        // Palette: coral/orange tones. `randomColor` tweaks HSL within the range.
        const hue = THREE.MathUtils.lerp(0.01, 0.09, randomColor);
        const saturation = THREE.MathUtils.lerp(0.75, 1.0, randomColor);
        const lightness = THREE.MathUtils.lerp(0.38, 0.72, randomColor);
        this.hue = hue; this.saturation = saturation; this.lightness = lightness;
        this.branchColor = new THREE.Color().setHSL(hue, saturation, lightness);


        this.axiom = 'X';
        // L-system rules: produce dense, early branching
        this.rules = {
            'X': [
                { prob: 0.8, rule: '[rFX][fFX][dFX][eFX]X' },
                { prob: 0.1, rule: '[rFX][fFX][dFX]X' },
                { prob: 0.1, rule: '[fFX][eFX]X' }
            ],
            'F': [
                { prob: 0.8, rule: 'F' },
                { prob: 0.2, rule: 'F' }
            ]
        };

        // reusable geometries/materials to avoid recreating them
        this._branchGeom = new THREE.CylinderGeometry(1, 1, 1, this.radialSegments, 1);
        this._branchMat = new THREE.MeshStandardMaterial({ color: this.branchColor });
        if (textureHelper) textureHelper.applyTextureToMaterial(this._branchMat, 'seaweed2');

        // Set radius for BVH optimization
        this.userData.radius = 0.5;

        // generate sentence and render plant
        const sentence = this.generateSentence(this.axiom, this.rules, this.segments);
        this.renderPlant(sentence);
    }


    //generateSentence: expands the axiom using rules for `iterations` times.
    generateSentence(axiom, rules, iterations) {
        let current = axiom;

        // cap instances to avoid runaway growth 
        const maxInstances = 1000;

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

    // renderPlant: creates instanced meshes for the plant based on the L-system sentence
    renderPlant(sentence) {
        const branchMatrices = this.stateMachine(sentence);
        const instanceCount = branchMatrices.length;

        const inst = new THREE.InstancedMesh(this._branchGeom, this._branchMat, instanceCount);
        for (let i = 0; i < instanceCount; i++) {
            inst.setMatrixAt(i, branchMatrices[i]);
        }

        // ensure matrix updates are applied
        inst.instanceMatrix.needsUpdate = false;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = false;
        inst.castShadow = true;
        inst.receiveShadow = true;
        this.add(inst);
    }

    // stateMachine: interprets the L-system sentence and returns branch transformation matrices
    stateMachine(sentence) {
        if (!sentence || typeof sentence !== 'string') return [];

        // reusable constants
        const AXIS_X = new THREE.Vector3(1, 0, 0);
        const AXIS_Y = new THREE.Vector3(0, 1, 0);
        const AXIS_Z = new THREE.Vector3(0, 0, 1);
        const DEG = Math.PI / 180;

        const matrices = [];
        const maxInstances = 12; // cap

        // multi-seed base
        const seedCount = 2;
        const seedRadius = 0.06;
        const baseHeight = 0.01;

        for (let sIdx = 0; sIdx < seedCount; sIdx++) {
            const theta = (sIdx / seedCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
            const state = {
                pos: new THREE.Vector3(
                    Math.cos(theta) * (seedRadius * THREE.MathUtils.lerp(0.8, 1.2, Math.random())),
                    baseHeight,
                    Math.sin(theta) * (seedRadius * THREE.MathUtils.lerp(0.8, 1.2, Math.random()))
                ),
                quat: new THREE.Quaternion(),
                len: this.height,
                depth: 0
            };

            // start mostly upright (pointing +Y)
            const tinyYaw = (Math.random() - 0.5) * 0.18;
            state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Y, tinyYaw));
            const stack = [];

            for (let i = 0; i < sentence.length; i++) {
                const c = sentence[i];
                switch (c) {
                    case 'F': {
                        const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(state.quat);
                        const len = state.len;
                        const start = state.pos.clone();
                        const end = start.clone().addScaledVector(dir, len);
                        const mid = start.clone().addScaledVector(dir, len * 0.5);
                        // taper radius faster for distant depths to get coral fronds
                        const radius = Math.max(0.003, this.baseRadius * Math.pow(0.7, state.depth));

                        // per-instance small random yaw to increase horizontal spread without altering state
                        const tempQuat = state.quat.clone();

                        // scale Y larger so short segments are visible; keeps overall plant compact
                        const scale = new THREE.Vector3(radius, len * 1.05, radius);
                        const m = new THREE.Matrix4().compose(
                            mid,
                            tempQuat,
                            scale
                        );
                        matrices.push(m);
                        state.pos.copy(end);
                        break;
                    }
                    case '[':
                        stack.push({ pos: state.pos.clone(), quat: state.quat.clone(), len: state.len, depth: state.depth });
                        state.depth++;
                        // keep compact but branch outward
                        state.len *= THREE.MathUtils.lerp(0.82, 0.9, Math.random());
                        // smaller yaw/pitch on push so branches still trend upward
                        const pushYaw = (Math.random() - 0.5) * this.degreeSpan * 0.6 * DEG;
                        const pushPitch = (Math.random() - 0.5) * this.degreeSpan * 0.25 * DEG;
                        state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Y, pushYaw));
                        state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, pushPitch));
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
            }
            if (matrices.length > maxInstances) break;
        }
        return matrices;
    }

}


// Expose creation parameters
Plant2.prototype.getParameters = function () {
    return {
        geometry: this.radialSegments,
        colors: {
            branch: this.branchColor ? this.branchColor.getHex() : 0xff8a33
        },
        height: this.height || 0.006 // Approx default
    };
};

export { Plant2 };

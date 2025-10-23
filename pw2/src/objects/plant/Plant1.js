import * as THREE from 'three';

class Plant1 extends THREE.Object3D {
    constructor(randomColor) {
        super();

        // L-system parameters
        this.segments = 10; // L-system iteration depth
        this.baseRadius = 0.02; // base radius for branches
        this.degreeSpan = 25; 
        this.height = 0.06; // base length for F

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
        this._branchGeom = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
        this._branchMat = new THREE.MeshStandardMaterial({ color: this.branchColor });

        // generate sentence and render plant
        const sentence = this.generateSentence(this.axiom, this.rules, this.segments);
        this.renderPlant(sentence);

        // sway animation state 
        this._swayPhase = Math.random() * Math.PI * 2;
        this._swayAmplitude = 0.04 + Math.random() * 0.06; 
    }


    //generateSentence: expands the axiom using rules for `iterations` times.
    generateSentence(axiom, rules, iterations) {
        let current = axiom;

        // cap instances to avoid runaway growth
        const maxInstances = Math.min(2000, Math.max(200, Math.floor(10 * Math.pow(this.segments + 1, 1.6))));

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
        for (let i = 0; i < instanceCount; i++) inst.setMatrixAt(i, branchMatrices[i]);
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

        const state = {
            pos: new THREE.Vector3(),
            quat: new THREE.Quaternion(),
            len: this.height,
            depth: 0
        };
        const stack = [];
        const matrices = [];
        const maxInstances = 1000; // cap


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


    // Animation update 
    update(delta = 0.016, swaySpeed) {
        this._swayPhase += swaySpeed * delta;

        const sway = Math.sin(this._swayPhase) * this._swayAmplitude;

        this.rotation.x = sway * 0.35;
        this.rotation.z = sway * 0.65;
    }

}

export { Plant1 };

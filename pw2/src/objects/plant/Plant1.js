import * as THREE from 'three';

class Plant1 extends THREE.Object3D {
    constructor(randomColor) {
        super();

        // L-system parameters
        this.segments = 4; // L-system iteration depth
        this.baseRadius = 0.02; // base radius for branches
        this.degreeSpan = 20; // degrees used by + - & ^
        this.height = 0.6; // base length for F

        // colors 
        const greenBase = THREE.MathUtils.lerp(0.20, 0.45, randomColor);
        this.branchColor = new THREE.Color().setHSL(greenBase - 0.05, 0.45, 0.35);

        // L-system presets
        this.axiom = 'X';
        this.rules = {
            'X': [
                { prob: 0.55, rule: 'F&[+X]F[-X]^X' },
                { prob: 0.25, rule: 'F[+X][-X]FX' },
                { prob: 0.15, rule: 'F&[+X]X' },
                { prob: 0.05, rule: 'F' }
            ],
            'F': [
                { prob: 0.70, rule: 'FF' },
                { prob: 0.20, rule: 'F' },
                { prob: 0.10, rule: 'F[+F][-F]' }
            ]
        };

        // reusable geometries/materials to avoid recreating them
        this._branchGeom = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
        this._branchMat = new THREE.MeshStandardMaterial({ color: this.branchColor });

        // generate sentence and render plant
        const sentence = this.generateSentence(this.axiom, this.rules, this.segments);
        this.renderPlant(sentence);
    }


    // findRule: returns a chosen rule string for a symbol using deterministic RNG
    findRule(symbol, rng) {
        const options = this.rules[symbol];
        if (!options) return null;
        const r = rng();
        let acc = 0;
        for (let i = 0; i < options.length; i++) {
            acc += options[i].prob;
            if (r <= acc) return options[i].rule;
        }
        return options[options.length - 1].rule;
    }

    
    //generateSentence: expands the axiom using rules for `iterations` times. 
    generateSentence(axiom, rules, iterations) {
        const rng = () => Math.random();
        let current = axiom;

        // cap instances to avoid runaway growth
        const maxInstances = Math.min(2000, Math.max(200, Math.floor(10 * Math.pow(this.segments + 1, 1.6))));

        for (let iter = 0; iter < iterations; iter++) {
            let next = '';
            for (let i = 0; i < current.length; i++) {
                const c = current[i];
                if (rules[c]) {
                    const rule = this.findRule(c, rng);
                    next += rule;
                } else {
                    next += c;
                }

                // safe-guard growth
                if (next.length > maxInstances * 6) {
                    next += current.slice(i + 1);
                    break;
                }
            }
            current = next;
            const approxF = (current.match(/F/g) || []).length;
            if (approxF > maxInstances) break;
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
                    const len = state.len * (0.9 + Math.random() * 0.3);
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
                    state.len *= 0.5 + Math.random() * 0.25;
                    break;
                case ']':
                    const s = stack.pop();
                    if (s) { state.pos.copy(s.pos); state.quat.copy(s.quat); state.len = s.len; state.depth = s.depth; }
                    break;
                case '+': {
                    const angle = this.degreeSpan * (0.7 + Math.random() * 0.6) * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Z, angle));
                    break;
                }
                case '-': {
                    const angle = -this.degreeSpan * (0.7 + Math.random() * 0.6) * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Z, angle));
                    break;
                }
                case '&': {
                    const angle = this.degreeSpan * (0.4 + Math.random() * 0.6) * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, angle));
                    break;
                }
                case '^': {
                    const angle = -this.degreeSpan * (0.4 + Math.random() * 0.6) * DEG;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_X, angle));
                    break;
                }
                case '|': {
                    const angle = (Math.random() - 0.5) * Math.PI * 2;
                    state.quat.multiply(new THREE.Quaternion().setFromAxisAngle(AXIS_Y, angle));
                    break;
                }
            }
            if (matrices.length > maxInstances) break;
        }
        // return result
        return matrices;
    }

}

export { Plant1 };

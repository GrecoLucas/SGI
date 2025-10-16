import * as THREE from 'three';
import { Bubble } from './Bubble.js';

class BubbleMachine extends THREE.Object3D {

    /** 
     * @param {number} numBubbles - number of bubbles to generate
     */

    constructor(numBubbles = 50) {
        super();
        this.numBubbles = numBubbles;
        this.bubbles = [];

        // Create a simple cubed bubble machine
        const geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        const material = new THREE.MeshStandardMaterial({ color: 0x5555ff });
        const machineMesh = new THREE.Mesh(geometry, material);
        machineMesh.castShadow = true;
        this.add(machineMesh);

        // Create bubbles
        this._createBubbles();
    }

    _createBubbles() {
        for (let i = 0; i < this.numBubbles; i++) {
            const bubble = new Bubble();
            bubble.position.x = (Math.random() * 0.1) - 0.025;
            bubble.position.y = 0.55;
            bubble.position.z = (Math.random() * 0.1) - 0.025;
            this.bubbles.push(bubble);
            this.add(bubble);
        }
    }
    update() {
        this.bubbles.forEach(bubble => bubble.update());
    }
}

export { BubbleMachine };
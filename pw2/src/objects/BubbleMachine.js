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

        // Create a simple dark grey cubed bubble machine, expanding only for the positive y axis
        const geometry = new THREE.BoxGeometry(2, 3, 2);
        geometry.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.5, 0));
        const material = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.6, metalness: 0.3 });
        const machineMesh = new THREE.Mesh(geometry, material);
        machineMesh.castShadow = true;
        this.add(machineMesh);

        // Add a grid sprout on top
        const sproutGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16);
        const sproutMaterial = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.4, metalness: 0.6 });
        const sproutMesh = new THREE.Mesh(sproutGeometry, sproutMaterial);
        sproutMesh.position.y = 3.05;
        sproutMesh.castShadow = true;
        this.add(sproutMesh);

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
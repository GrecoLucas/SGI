import * as THREE from 'three';
import { Rock1 } from '../rock/Rock1.js';

class Rocks extends THREE.Group {
    constructor(count = 10, width = 10, depth = 10, margin = 0.5) {
        super();
        this.name = 'RocksGroup';
        const halfW = width * 0.5;
        const halfD = depth * 0.5;

        for (let i = 0; i < count; i++) {
            const r = new Rock1();

            // random scale and slight flattening to look natural
            const sx = THREE.MathUtils.lerp(0.6, 2.0, Math.random());
            const sy = THREE.MathUtils.lerp(0.6, 1.8, Math.random());
            const sz = THREE.MathUtils.lerp(0.6, 1.6, Math.random());
            r.scale.set(sx, sy, sz);

            // random placement inside bounds with margin
            const x = THREE.MathUtils.lerp(-halfW + margin, halfW - margin, Math.random());
            const z = THREE.MathUtils.lerp(-halfD + margin, halfD - margin, Math.random());
            r.position.set(x, 0, z);

            // store a small random pre-tilt so rocks are not perfectly aligned after snapping to normal
            const axis = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
            const angle = (Math.random() - 0.5) * 0.28; // ~ +/-16 degrees
            r.userData.preTilt = new THREE.Quaternion().setFromAxisAngle(axis, angle);

            // subtle rotation around Y for variety
            r.rotation.y = Math.random() * Math.PI * 2;

            this.add(r);
        }
    }
}

export { Rocks };
import * as THREE from 'three';

class MyKeyboard extends THREE.Object3D {
    constructor() {
        super();

        // Keyboard base
        const baseGeom = new THREE.BoxGeometry(0.38, 0.015, 0.15);
        const baseMat = new THREE.MeshPhongMaterial({ color: 0x222222, reflectivity: 0.5 });
        const base = new THREE.Mesh(baseGeom, baseMat);
        base.position.y = 0.012;
        this.add(base);

        // Key parameters
        const keyRows = 5;
        const keyCols = 14;
        const keyWidth = 0.02;
        const keyHeight = 0.005;
        const keyDepth = 0.02;
        const keyMargin = 0.004;
        const numpadEndCol = 2;
        const gapBetweenNumpadAndMain = 0.01;
        const sideMargin = 0.005;
        const upperMargin = 0.015;

        const totalWidth = keyWidth * keyCols + keyMargin * (keyCols - 1) + gapBetweenNumpadAndMain + sideMargin * 2;
        const startX = -totalWidth / 2 + keyWidth / 2 + sideMargin;
        const totalDepth = keyDepth * keyRows + keyMargin * (keyRows - 1) + upperMargin;
        const startZ = -totalDepth / 2 + keyDepth / 2;

        // LED colors (choose a subtle blue or white for realism)
        const ledColors = [0x66ccff, 0xffffff];

        // Create keys with LED planes below
        for (let row = 0; row < keyRows; row++) {
            for (let col = 0; col < keyCols; col++) {
                let x = startX + col * (keyWidth + keyMargin);
                if (col > numpadEndCol) x += gapBetweenNumpadAndMain;
                let z = startZ + row * (keyDepth + keyMargin);

                // Key mesh (simple, no letter for now)
                const keyGeom = new THREE.BoxGeometry(keyWidth, keyHeight, keyDepth);
                const keyMat = new THREE.MeshPhongMaterial({ color: 0x333333 });
                const key = new THREE.Mesh(keyGeom, keyMat);
                key.position.set(x, 0.024, z);
                this.add(key);

                // LED plane below key
                const ledMat = new THREE.MeshPhongMaterial({
                    color: 0x000000,
                    emissive: ledColors[(col + row) % ledColors.length],
                    emissiveIntensity: 2.5,
                    side: THREE.DoubleSide
                });
                const ledPlane = new THREE.Mesh(
                    new THREE.PlaneGeometry(keyWidth * 0.9, keyDepth * 0.9),
                    ledMat
                );
                ledPlane.position.set(x, 0.021, z); // just below key
                ledPlane.rotation.x = -Math.PI / 2;
                this.add(ledPlane);

                const ledLight = new THREE.PointLight(ledColors[(col + row) % ledColors.length], 0.5, 0.1);
                ledLight.position.set(x, 0.0225, z);
                this.add(ledLight);

            }
        }
    }
}

export { MyKeyboard };
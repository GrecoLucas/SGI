import * as THREE from 'three';

class MyKeyboard extends THREE.Object3D {
    constructor() {
        super();

        // Base do teclado
        const baseGeom = new THREE.BoxGeometry(0.38, 0.015, 0.15);
        const baseMat = new THREE.MeshPhongMaterial({
            color: 0x111111,
            shininess: 60,
            reflectivity: 0.6,
        });
        const base = new THREE.Mesh(baseGeom, baseMat);
        base.position.y = 0.012;
        this.add(base);

        // Luz ambiente suave
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
        this.add(ambientLight);

        // Luz direcional leve para destacar o teclado
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.4);
        dirLight.position.set(0.5, 1, 0.5);
        this.add(dirLight);

        // Parâmetros das teclas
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

        // Criar teclas com LEDs
        for (let row = 0; row < keyRows; row++) {
            for (let col = 0; col < keyCols; col++) {
                let x = startX + col * (keyWidth + keyMargin);
                if (col > numpadEndCol) x += gapBetweenNumpadAndMain;
                let z = startZ + row * (keyDepth + keyMargin);

                // Cor dinâmica para o backlight (gradiente de cor RGB)
                const hue = (col / keyCols) * 360; // variação suave nas colunas
                const color = new THREE.Color(`hsl(${hue}, 100%, 60%)`);

                // Material com emissão (simula o LED)
                const keyMat = new THREE.MeshPhongMaterial({
                    color: 0x222222,
                    emissive: color,
                    emissiveIntensity: 0.4,
                    shininess: 100,
                });

                const keyGeom = new THREE.BoxGeometry(keyWidth, keyHeight, keyDepth);
                const key = new THREE.Mesh(keyGeom, keyMat);
                key.position.set(x, 0.024, z);
                this.add(key);
            }
        }

        // Pequeno efeito de brilho dinâmico nas luzes
        this.time = 0;
    }

}

export { MyKeyboard };

import * as THREE from 'three';


export function createDorsalFin(materials, isMain = true) {
    const fin = new THREE.Group();

    if (isMain) {
        // Base block
        const baseGeometry = new THREE.BoxGeometry(0.6, 0.7, 0.4);
        const baseMesh = new THREE.Mesh(baseGeometry, materials.fin);
        baseMesh.position.set(0, 0.35, 0);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        fin.add(baseMesh);

        // Top block
        const topGeometry = new THREE.BoxGeometry(0.45, 0.8, 0.3);
        const topMesh = new THREE.Mesh(topGeometry, materials.fin);
        topMesh.position.set(-0.05, 1.0, 0);
        topMesh.castShadow = true;
        topMesh.receiveShadow = true;
        fin.add(topMesh);
    } else {
        // Base block
        const baseGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.3);
        const baseMesh = new THREE.Mesh(baseGeometry, materials.fin);
        baseMesh.position.set(0, 0.2, 0);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        fin.add(baseMesh);

        // Top block
        const topGeometry = new THREE.BoxGeometry(0.3, 0.35, 0.25);
        const topMesh = new THREE.Mesh(topGeometry, materials.fin);
        topMesh.position.set(-0.03, 0.55, 0);
        topMesh.castShadow = true;
        topMesh.receiveShadow = true;
        fin.add(topMesh);
    }

    return fin;
}

export function createVentralFin(materials) {
    const fin = new THREE.Group();

    // Base block
    const baseGeometry = new THREE.BoxGeometry(0.4, 0.3, 0.2);
    const baseMesh = new THREE.Mesh(baseGeometry, materials.fin);
    baseMesh.position.set(0, -0.1, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    fin.add(baseMesh);

    // Lower block
    const lowerGeometry = new THREE.BoxGeometry(0.35, 0.3, 0.18);
    const lowerMesh = new THREE.Mesh(lowerGeometry, materials.fin);
    lowerMesh.position.set(-0.02, -0.35, 0);
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    fin.add(lowerMesh);

    return fin;
}

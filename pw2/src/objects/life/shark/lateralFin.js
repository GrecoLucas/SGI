import * as THREE from 'three';


export function createPectoralFin(materials, isRight = true) {
    const fin = new THREE.Group();

    // Base block 
    const baseGeometry = new THREE.BoxGeometry(0.8, 0.25, 0.5);
    const baseMesh = new THREE.Mesh(baseGeometry, materials.fin);
    baseMesh.position.set(0, 0, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    fin.add(baseMesh);

    // Outer block
    const outerGeometry = new THREE.BoxGeometry(1.0, 0.2, 0.45);
    const outerMesh = new THREE.Mesh(outerGeometry, materials.fin);
    outerMesh.position.set(0.8, -0.05, 0);
    outerMesh.castShadow = true;
    outerMesh.receiveShadow = true;
    fin.add(outerMesh);

    // Mirror for left fin
    if (!isRight) {
        fin.scale.z = -1;
    }

    return fin;
}


export function createPelvicFin(materials, isRight = true) {
    const fin = new THREE.Group();

    // Base block
    const baseGeometry = new THREE.BoxGeometry(0.4, 0.15, 0.3);
    const baseMesh = new THREE.Mesh(baseGeometry, materials.fin);
    baseMesh.position.set(0, 0, 0);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    fin.add(baseMesh);

    // Outer block
    const outerGeometry = new THREE.BoxGeometry(0.45, 0.12, 0.25);
    const outerMesh = new THREE.Mesh(outerGeometry, materials.fin);
    outerMesh.position.set(0.4, -0.03, 0);
    outerMesh.castShadow = true;
    outerMesh.receiveShadow = true;
    fin.add(outerMesh);

    // Mirror for left fin
    if (!isRight) {
        fin.scale.z = -1;
    }

    return fin;
}

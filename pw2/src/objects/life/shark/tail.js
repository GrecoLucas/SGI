import * as THREE from 'three';


export function createTail(materials) {
    const tail = new THREE.Group();

    // Upper tail fin block
    const upperTailGeometry = new THREE.BoxGeometry(1.2, 1.4, 0.35);
    const upperTailMesh = new THREE.Mesh(upperTailGeometry, materials.fin);
    upperTailMesh.position.set(-0.8, 0.8, 0);
    upperTailMesh.rotation.z = Math.PI * 0.2;
    upperTailMesh.castShadow = true;
    upperTailMesh.receiveShadow = true;
    tail.add(upperTailMesh);

    // Lower tail fin block
    const lowerTailGeometry = new THREE.BoxGeometry(0.8, 0.7, 0.3);
    const lowerTailMesh = new THREE.Mesh(lowerTailGeometry, materials.fin);
    lowerTailMesh.position.set(-0.6, -0.4, 0);
    lowerTailMesh.rotation.z = -Math.PI * 0.15;
    lowerTailMesh.castShadow = true;
    lowerTailMesh.receiveShadow = true;
    tail.add(lowerTailMesh);

    return tail;
}

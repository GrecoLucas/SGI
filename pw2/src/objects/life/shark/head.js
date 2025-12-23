import * as THREE from 'three';

export function createHead(materials) {
    const head = new THREE.Group();

    // Main head block - rectangular elongated shape
    const headGeometry = new THREE.BoxGeometry(2.5, 1.4, 1.6);
    const headMesh = new THREE.Mesh(headGeometry, materials.body);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    head.add(headMesh);

    // Snout - front part of head (slightly narrower)
    const snoutGeometry = new THREE.BoxGeometry(1.2, 1.0, 1.2);
    const snoutMesh = new THREE.Mesh(snoutGeometry, materials.body);
    snoutMesh.position.set(1.6, -0.1, 0);
    snoutMesh.castShadow = true;
    snoutMesh.receiveShadow = true;
    head.add(snoutMesh);

    // Nose tip
    const noseTipGeometry = new THREE.BoxGeometry(0.5, 0.6, 0.8);
    const noseTipMesh = new THREE.Mesh(noseTipGeometry, materials.bodyLight);
    noseTipMesh.position.set(2.35, -0.15, 0);
    noseTipMesh.castShadow = true;
    noseTipMesh.receiveShadow = true;
    head.add(noseTipMesh);

    // Lower jaw / underbelly of head
    const jawGeometry = new THREE.BoxGeometry(2.0, 0.4, 1.3);
    const jawMesh = new THREE.Mesh(jawGeometry, materials.belly);
    jawMesh.position.set(0.3, -0.8, 0);
    jawMesh.castShadow = true;
    jawMesh.receiveShadow = true;
    head.add(jawMesh);

    // Mouth line (dark stripe)
    const mouthGeometry = new THREE.BoxGeometry(1.5, 0.1, 1.0);
    const mouthMesh = new THREE.Mesh(mouthGeometry, materials.dark);
    mouthMesh.position.set(0.8, -0.55, 0);
    mouthMesh.castShadow = true;
    mouthMesh.receiveShadow = true;
    head.add(mouthMesh);

    // Eyes - simple blocky eyes on sides
    // Left eye
    const eyeGeometry = new THREE.BoxGeometry(0.35, 0.25, 0.1);
    const eyeWhiteGeometry = new THREE.BoxGeometry(0.5, 0.35, 0.08);
    
    // Right eye
    const rightEyeWhite = new THREE.Mesh(eyeWhiteGeometry, materials.eyeWhite);
    rightEyeWhite.position.set(0.6, 0.2, 0.82);
    rightEyeWhite.castShadow = true;
    head.add(rightEyeWhite);

    const rightEye = new THREE.Mesh(eyeGeometry, materials.eye);
    rightEye.position.set(0.5, 0.18, 0.86);
    rightEye.castShadow = true;
    head.add(rightEye);

    // Left eye
    const leftEyeWhite = new THREE.Mesh(eyeWhiteGeometry, materials.eyeWhite);
    leftEyeWhite.position.set(0.6, 0.2, -0.82);
    leftEyeWhite.castShadow = true;
    head.add(leftEyeWhite);

    const leftEye = new THREE.Mesh(eyeGeometry, materials.eye);
    leftEye.position.set(0.5, 0.18, -0.86);
    leftEye.castShadow = true;
    head.add(leftEye);

    // Gills - simple rectangular stripes on sides
    const gillGeometry = new THREE.BoxGeometry(0.08, 0.5, 0.12);
    
    // Right side gills
    for (let i = 0; i < 3; i++) {
        const gill = new THREE.Mesh(gillGeometry, materials.dark);
        gill.position.set(-0.6 - i * 0.25, -0.2, 0.82);
        gill.castShadow = true;
        head.add(gill);
    }

    // Left side gills
    for (let i = 0; i < 3; i++) {
        const gill = new THREE.Mesh(gillGeometry, materials.dark);
        gill.position.set(-0.6 - i * 0.25, -0.2, -0.82);
        gill.castShadow = true;
        head.add(gill);
    }

    return head;
}

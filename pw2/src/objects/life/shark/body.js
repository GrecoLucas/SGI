import * as THREE from 'three';


export function createBody(materials) {
    const body = new THREE.Group();

    // Main body 
    const frontBodyGeometry = new THREE.BoxGeometry(3.0, 1.5, 1.8);
    const frontBodyMesh = new THREE.Mesh(frontBodyGeometry, materials.body);
    frontBodyMesh.position.set(0, 0, 0);
    frontBodyMesh.castShadow = true;
    frontBodyMesh.receiveShadow = true;
    body.add(frontBodyMesh);

    // Main body 
    const midBodyGeometry = new THREE.BoxGeometry(2.5, 1.3, 1.5);
    const midBodyMesh = new THREE.Mesh(midBodyGeometry, materials.body);
    midBodyMesh.position.set(-2.5, 0, 0);
    midBodyMesh.castShadow = true;
    midBodyMesh.receiveShadow = true;
    body.add(midBodyMesh);

    // Main body 
    const rearBodyGeometry = new THREE.BoxGeometry(2.0, 1.0, 1.2);
    const rearBodyMesh = new THREE.Mesh(rearBodyGeometry, materials.body);
    rearBodyMesh.position.set(-4.7, 0, 0);
    rearBodyMesh.castShadow = true;
    rearBodyMesh.receiveShadow = true;
    body.add(rearBodyMesh);

    // Tail connector 
    const tailConnectorGeometry = new THREE.BoxGeometry(1.5, 0.7, 0.8);
    const tailConnectorMesh = new THREE.Mesh(tailConnectorGeometry, materials.body);
    tailConnectorMesh.position.set(-6.3, 0, 0);
    tailConnectorMesh.castShadow = true;
    tailConnectorMesh.receiveShadow = true;
    body.add(tailConnectorMesh);

    // Belly
    const frontBellyGeometry = new THREE.BoxGeometry(2.8, 0.4, 1.5);
    const frontBellyMesh = new THREE.Mesh(frontBellyGeometry, materials.belly);
    frontBellyMesh.position.set(0, -0.85, 0);
    frontBellyMesh.castShadow = true;
    frontBellyMesh.receiveShadow = true;
    body.add(frontBellyMesh);

    const midBellyGeometry = new THREE.BoxGeometry(2.3, 0.3, 1.2);
    const midBellyMesh = new THREE.Mesh(midBellyGeometry, materials.belly);
    midBellyMesh.position.set(-2.5, -0.7, 0);
    midBellyMesh.castShadow = true;
    midBellyMesh.receiveShadow = true;
    body.add(midBellyMesh);

    // Darker top stripe along the back
    const topStripeGeometry = new THREE.BoxGeometry(5.0, 0.2, 0.6);
    const topStripeMesh = new THREE.Mesh(topStripeGeometry, materials.bodyDark);
    topStripeMesh.position.set(-1.5, 0.75, 0);
    topStripeMesh.castShadow = true;
    topStripeMesh.receiveShadow = true;
    body.add(topStripeMesh);

    return body;
}

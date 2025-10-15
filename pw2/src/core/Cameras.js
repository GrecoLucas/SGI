import * as THREE from 'three';

function createFreeFlyCamera(aspect) {
	const cam = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
	cam.name = 'FreeFly';
	cam.position.set(10, 6, 10);
	cam.userData.type = 'freefly';
	return cam;
}

function createUnderwaterCamera(aspect) {
	// Lower FOV and position to feel submerged
	const cam = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
	cam.name = 'Underwater';
	cam.position.set(0, 1.5, 5);
	cam.userData.type = 'underwater';
	return cam;
}

function createAquariumCamera(aspect) {
	// Fixed view that looks into the aquarium from outside
	const cam = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
	cam.name = 'Aquarium';
	cam.position.set(0, 8, 22);
	cam.userData.type = 'aquarium';
	// we can mark aquarium as fixed
	cam.userData.fixed = true;
	return cam;
}

export { createFreeFlyCamera, createUnderwaterCamera, createAquariumCamera };

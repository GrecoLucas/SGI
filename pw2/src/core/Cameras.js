import * as THREE from 'three';

function createFreeFlyCamera(aspect) {
	const cam = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
	cam.name = 'FreeFly';
	// cam.position.set(10, 6, 10);
	cam.position.set(-1.7498865463874678, 72.2135081776242, 75.33399663149495);
	// cam.rotation.set(-0.5607783514345808, 0.6169819378323237, 0.3485319489180495);
	// cam.quaternion.set(-0.26888610462175244, 0.41282370541852603, 0.12898204666491342, 0.8606047191504286);
	cam.userData.type = 'freefly';
	return cam;
}

function createUnderwaterCamera(aspect) {
	// Lower FOV and position to feel submerged
	const cam = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
	cam.name = 'Underwater';
	cam.position.set(0, 5, -10);
	cam.userData.type = 'underwater';
	cam.userData.target = new THREE.Vector3(5, 4, 5);
	cam.lookAt(cam.userData.target);
	return cam;
}

function createAquariumCamera(aspect) {
	// Fixed view that looks into the aquarium from outside
	const cam = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
	cam.name = 'Aquarium';
	cam.position.set(0, 30, 100);
	cam.userData.type = 'aquarium';
	// we can mark aquarium as fixed
	cam.userData.fixed = true;
	return cam;
}

export { createAquariumCamera, createFreeFlyCamera, createUnderwaterCamera };


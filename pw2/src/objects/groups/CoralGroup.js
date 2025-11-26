import * as THREE from 'three';
import {Coral1} from '../coral/Coral1.js';
import {Coral2} from '../coral/Coral2.js';

class Corals extends THREE.Object3D {

    /**
     * @param {number} numCorals
     * @param {number} areaWidth - interior available width where corals can be placed
     * @param {number} areaDepth - interior available depth where corals can be placed
     * @param {number} margin - safety margin from aquarium walls
     */
    constructor(numCorals, areaWidth, areaDepth, margin, textureHelper = null) {
        super();
        this.types = [Coral1, Coral2];
        this.positions = [];  // save positions to avoid overlaps

        this.textureHelper = textureHelper;
        this.areaWidth = Math.max(0, areaWidth);
        this.areaDepth = Math.max(0, areaDepth);
        this.margin = Math.max(0, margin);

        this.minDistance = 0.4; // minimum distance between corals
        this.minDistSq = this.minDistance * this.minDistance;
        this.maxAttempts = 10; 

        this.populate(numCorals);
    }

    // creates and positions N corals
    populate(count) {
        for (let i = 0; i < count; i++) {
            const CoralType = this.pickType();
            const coral = this.createCoralInstance(CoralType);

            const pos = this.generateNonOverlappingPosition();
            if (pos === undefined) {
                console.warn("Could not find non-overlapping position for coral");
                return;
            }

            this.positions.push(pos.clone());

            this.placeCoral(coral, pos);
            this.add(coral);
        }
    }

    // picks a coral type 
    pickType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
    }

    // creates a coral instance and applies initial scale/rotation
    createCoralInstance(CoralType) {
        // high detail instance (existing)
        const high = new CoralType(Math.random(), this.textureHelper);
        high.rotation.y = Math.random() * Math.PI * 2;
        const scale = 0.8 + Math.random() * 0.6;
        high.scale.set(scale, scale, scale);

        // read instance-specific parameters if available
        const params = (typeof high.getParameters === 'function') ? high.getParameters() : null;

        // choose a proxy color (prefer instance colors if provided)
        let proxyColor = 0x9bd7ff;
        if (params && params.colors && params.colors.base) {
            proxyColor = params.colors.base;
        } else if (high.children && high.children.length) {
            const m = high.children[0].material;
            if (m && m.color) proxyColor = m.color.getHex();
        }

        // fallback sizing if params missing
        const baseRadius = params && params.baseRadius ? params.baseRadius : 0.35;
        const height = params && params.height ? params.height : 1.0;

        // Decide medium proxy style:
        const mediumStyle = (CoralType === Coral1) ? 'cylinder-tubes' :
                            (CoralType === Coral2) ? 'cylinder-spikes' : 'cylinder';

        // build medium proxy (group) to allow simple extras
        const medium = new THREE.Group();

        // cylinder main body (taller than low LOD so silhouette differs)
        const cylHeight = Math.max(1.4 * scale, height * scale * 1.2);
        const cylTop = Math.max(0.06 * scale, 0.45 * baseRadius * scale);
        const cylBottom = Math.max(0.18 * scale, baseRadius * scale);
        const cylGeom = new THREE.CylinderGeometry(cylTop, cylBottom, cylHeight, 10);
        const cylMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1, metalness: 0 });
        const cylMesh = new THREE.Mesh(cylGeom, cylMat);
        cylMesh.castShadow = false;
        cylMesh.receiveShadow = false;
        // position cylinder so base sits at y = cylHeight/2 (then group origin at 0)
        cylMesh.position.y = cylHeight / 2;
        medium.add(cylMesh);

        // add simple extras depending on style (very cheap geometry)
        if (mediumStyle === 'cylinder-tubes') {
            // add 2-4 small thin cones (short tubes) attached around the cylinder
            const tubes = 2 + Math.floor(Math.random() * 3);
            const smallConeGeo = new THREE.ConeGeometry(0.06 * scale, 0.18 * scale, 6);
            const smallMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1 });
            for (let i = 0; i < tubes; i++) {
                const cone = new THREE.Mesh(smallConeGeo, smallMat);
                const ang = (i / tubes) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
                const r = cylBottom * 0.6;
                cone.position.set(Math.cos(ang) * r, cylHeight * (0.45 + Math.random() * 0.1), Math.sin(ang) * r);
                cone.rotateX(Math.PI * 0.5 * 0.6); // tilt outward
                cone.castShadow = false;
                medium.add(cone);
            }
        } else if (mediumStyle === 'cylinder-spikes') {
            // add 4-8 short spike cones around the top half
            const spikes = 4 + Math.floor(Math.random() * 5);
            const spikeGeo = new THREE.ConeGeometry(0.05 * scale, 0.22 * scale, 6);
            const spikeMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1 });
            for (let i = 0; i < spikes; i++) {
                const spike = new THREE.Mesh(spikeGeo, spikeMat);
                const ang = (i / spikes) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
                const r = cylBottom * 0.7;
                spike.position.set(Math.cos(ang) * r, cylHeight * (0.6 + Math.random() * 0.15), Math.sin(ang) * r);
                // orient outward
                const dir = new THREE.Vector3(spike.position.x, 0.1 * scale, spike.position.z).normalize();
                spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
                spike.castShadow = false;
                medium.add(spike);
            }
        } else {
            // small flattened decoration for default style
            const discGeo = new THREE.CylinderGeometry(cylBottom * 0.6, cylBottom * 0.6, 0.05 * scale, 10);
            const discMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1 });
            const disc = new THREE.Mesh(discGeo, discMat);
            disc.position.y = 0.06 * scale;
            disc.castShadow = false;
            medium.add(disc);
        }

        // low: very cheap sphere or flattened sphere using instance base radius (kept simple)
        let low;
        if (CoralType === Coral1) {
            const lowGeom = new THREE.SphereGeometry(Math.max(0.3 * scale, 0.8 * baseRadius * scale), 8, 6);
            const lowMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1, metalness: 0 });
            low = new THREE.Mesh(lowGeom, lowMat);
            low.position.y = Math.max(0.1 * scale, 0.3 * baseRadius * scale);
        } else if (CoralType === Coral2) {
            const lowGeom = new THREE.SphereGeometry(Math.max(0.3 * scale, 0.8 * baseRadius * scale), 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);
            const lowMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1, metalness: 0 });
            low = new THREE.Mesh(lowGeom, lowMat);
            low.position.y = Math.max(0.08 * scale, 0.28 * baseRadius * scale);
        } else {
            const lowGeom = new THREE.SphereGeometry(0.3 * scale, 6, 4);
            const lowMat = new THREE.MeshStandardMaterial({ color: proxyColor, roughness: 1, metalness: 0 });
            low = new THREE.Mesh(lowGeom, lowMat);
            low.position.y = 0.18 * scale;
        }

        low.castShadow = false;
        low.receiveShadow = false;

        // build LOD and add levels (tune distances if needed)
        const lod = new THREE.LOD();
        lod.addLevel(high, 0);      // full detail
        lod.addLevel(medium, 60);   // medium distance (closer - shows intermediate)
        lod.addLevel(low, 120);      // far away

        // Set radius for BVH optimization on the LOD object itself
        lod.userData.radius = 1.5;

        return lod;
    }

    // places the coral in the scene 
    placeCoral(coral, position) {
        coral.position.copy(position);
    }

    // generates a position that is not too close to existing ones
    generateNonOverlappingPosition() {
        let attempts = 0;
        let pos;
        do {
            const halfW = Math.max(0, this.areaWidth / 2 - this.margin);
            const halfD = Math.max(0, this.areaDepth / 2 - this.margin);
            if (halfW === 0 || halfD === 0) {
                pos = new THREE.Vector3(0, 0, 0);
            } else {
                pos = new THREE.Vector3((Math.random() * 2 - 1) * halfW, 0, (Math.random() * 2 - 1) * halfD);
            }
             } while (
            attempts < this.maxAttempts &&
            this.positions.some(p => p.distanceToSquared(pos) < this.minDistSq)
        );

        // if it fails after maxAttempts, return the last generated
        if(attempts < this.maxAttempts)
            return pos;
        return undefined;
    }
}

export { Corals };
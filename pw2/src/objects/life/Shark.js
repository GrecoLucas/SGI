import * as THREE from 'three';
import { createHead } from './shark/head.js';
import { createBody } from './shark/body.js';
import { createTail } from './shark/tail.js';
import { createDorsalFin, createVentralFin } from './shark/verticalFin.js';
import { createPectoralFin, createPelvicFin } from './shark/lateralFin.js';


export default class Shark extends THREE.Object3D {
    constructor(scale_factor = 1) {
        super();

        // Create materials for different parts of the shark
        this.materials = this.createMaterials();

        // Build all shark components
        this.buildShark();

        // Scale the entire shark
        this.scale.set(scale_factor, scale_factor, scale_factor);

        // Enable shadows
        this.castShadow = true;
        this.receiveShadow = true;

        // Set radius for BVH optimization
        this.userData.radius = 8 * scale_factor;

        // Store references for animation
        this.animationTime = 0;
    }

    createMaterials() {
        return {
            // Main body - medium gray with slight blue tint
            body: new THREE.MeshStandardMaterial({
                color: 0x6B7B8C,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Lighter body areas
            bodyLight: new THREE.MeshStandardMaterial({
                color: 0x8899A6,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Darker body areas 
            bodyDark: new THREE.MeshStandardMaterial({
                color: 0x4A5568,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Belly
            belly: new THREE.MeshStandardMaterial({
                color: 0x9CA3AF,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Fins 
            fin: new THREE.MeshStandardMaterial({
                color: 0x5C6B7A,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Fin tips
            finDark: new THREE.MeshStandardMaterial({
                color: 0x3D4852,
                roughness: 0.8,
                metalness: 0.1,
                flatShading: true
            }),
            // Eye
            eye: new THREE.MeshStandardMaterial({
                color: 0x1a1a1a,
                roughness: 0.5,
                metalness: 0.2,
                flatShading: true
            }),
            // Eye white/surround
            eyeWhite: new THREE.MeshStandardMaterial({
                color: 0xCCCCCC,
                roughness: 0.7,
                metalness: 0.1,
                flatShading: true
            }),
            // Dark accents (mouth, gills)
            dark: new THREE.MeshStandardMaterial({
                color: 0x2D3748,
                roughness: 0.9,
                metalness: 0.0,
                flatShading: true
            })
        };
    }
    buildShark() {
        // Create the main group for animation
        this.sharkGroup = new THREE.Group();

        // === HEAD ===
        this.head = createHead(this.materials);
        this.head.position.set(2.8, 0, 0);
        this.sharkGroup.add(this.head);

        // === BODY ===
        this.body = createBody(this.materials);
        this.body.position.set(0, 0, 0);
        this.sharkGroup.add(this.body);

        // === TAIL ===
        this.tail = createTail(this.materials);
        this.tail.position.set(-6.6, 0, 0);
        this.sharkGroup.add(this.tail);

        // === DORSAL FINS ===
        // Main dorsal fin (front)
        this.dorsalFinMain = createDorsalFin(this.materials, true);
        this.dorsalFinMain.position.set(-0.5, 0.65, 0);
        this.dorsalFinMain.rotation.z = Math.PI * 0.2;
        this.sharkGroup.add(this.dorsalFinMain);

        // Secondary dorsal fin (rear)
        this.dorsalFinSecondary = createDorsalFin(this.materials, false);
        this.dorsalFinSecondary.position.set(-4.2, 0.55, 0);
        this.dorsalFinSecondary.rotation.z = Math.PI * 0.2;
        this.sharkGroup.add(this.dorsalFinSecondary);

        // === PECTORAL FINS (side fins) ===
        // Right pectoral fin
        this.pectoralFinRight = createPectoralFin(this.materials, true);
        this.pectoralFinRight.position.set(0.5, -0.5, 0.9);
        this.pectoralFinRight.rotation.y = -Math.PI * 0.6;
        this.sharkGroup.add(this.pectoralFinRight);

        // Left pectoral fin
        this.pectoralFinLeft = createPectoralFin(this.materials, false);
        this.pectoralFinLeft.position.set(0.5, -0.5, -0.9);
        this.pectoralFinLeft.rotation.y = Math.PI * 0.6;
        this.sharkGroup.add(this.pectoralFinLeft);

        // === PELVIC FINS (smaller rear side fins) ===
        // Right pelvic fin
        this.pelvicFinRight = createPelvicFin(this.materials, true);
        this.pelvicFinRight.position.set(-3.2, -0.45, 0.6);
        this.pelvicFinRight.rotation.x = 0;
        this.pelvicFinRight.rotation.z = Math.PI * 0.05;
        this.sharkGroup.add(this.pelvicFinRight);

        // Left pelvic fin
        this.pelvicFinLeft = createPelvicFin(this.materials, false);
        this.pelvicFinLeft.position.set(-3.2, -0.45, -0.6);
        this.pelvicFinLeft.rotation.x = 0;
        this.pelvicFinLeft.rotation.z = Math.PI * 0.05;
        this.sharkGroup.add(this.pelvicFinLeft);

        // === VENTRAL FIN (bottom rear fin) ===
        this.ventralFin = createVentralFin(this.materials);
        this.ventralFin.position.set(-4.8, -0.4, 0);
        this.sharkGroup.add(this.ventralFin);

        // Add the complete shark to this object
        this.add(this.sharkGroup);
    }



    dispose() {
        // Dispose materials
        Object.values(this.materials).forEach(material => {
            material.dispose();
        });

        // Traverse and dispose geometries
        this.traverse((child) => {
            if (child instanceof THREE.Mesh && child.geometry) {
                child.geometry.dispose();
            }
        });
    }
}
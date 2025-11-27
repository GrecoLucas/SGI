import * as THREE from 'three';
import { Bubble } from '../Bubble.js';

class Coral1 extends THREE.Object3D {
    constructor(RandomColor, textureHelper = null) {
        super();
        this.segments = 16;
        this.branchCount = 6;
        this.baseRadius = 0.6;
        this.degreeSpan = 30;
        this.height = 1.5;

        // Simple bubble emitter options 
        this._emitBubbles = false; // controlled globally by Contents
        this._bubbleMax = 4; // number of bubble instances per coral
        this._bubbleSizeMin = 0.03;
        this._bubbleSizeMax = 0.08;
        this._bubbleMaxHeight = 8;

        // simple bubble storage 
        this.bubbles = [];
        this._bubblesGroup = new THREE.Group();
        this._bubblesGroup.name = 'Coral1_Bubbles';
        this.add(this._bubblesGroup);
        this.createBubbles(this._bubbleMax);  // create bubble instances

        // derive colors from RandomColor 
        const jitter = (RandomColor - 0.5) * 0.08; 
        const baseHue = THREE.MathUtils.lerp(330 / 360, 12 / 360, RandomColor);
        const outerHue = (baseHue + 0.14 + jitter) % 1.0; 
        const innerHue = (baseHue - 0.10 + jitter + 1.0) % 1.0; 

        const baseColor = new THREE.Color().setHSL(baseHue, 0.60, 0.56);
        const outerColor = new THREE.Color().setHSL(outerHue, 0.74, 0.62);
        const innerColor = new THREE.Color().setHSL(innerHue, 0.54, 0.42);

        // base material
        this.baseMaterial = new THREE.MeshStandardMaterial({
            color: baseColor,
            roughness: 0.82,
            metalness: 0.0,
            emissive: baseColor.clone().multiplyScalar(0.06),
            emissiveIntensity: 0.08,
            side: THREE.DoubleSide
        });
        if (textureHelper) {
            textureHelper.applyTextureToMaterial(this.baseMaterial, 'coralbase', {
                displacementMap: 'coralbase',
                displacementScale: 0.15,
                bumpMap: 'coralbase',
                bumpScale: 0.2
            });
        }
        // tube materials (outer/inner) kept separate so each coral has consistent but distinct tube colors
        this.outerTubeMaterial = new THREE.MeshStandardMaterial({
            color: outerColor,
            roughness: 0.72,
            metalness: 0.0,
            emissive: outerColor.clone().multiplyScalar(0.07),
            emissiveIntensity: 0.09,
            side: THREE.DoubleSide
        });
        if (textureHelper) textureHelper.applyTextureToMaterial(this.outerTubeMaterial, 'spongeloop');

        this.innerTubeMaterial = new THREE.MeshStandardMaterial({
            color: innerColor,
            roughness: 0.84,
            metalness: 0.0,
            emissive: innerColor.clone().multiplyScalar(0.04),
            emissiveIntensity: 0.06,
            side: THREE.DoubleSide
        });
        if (textureHelper) textureHelper.applyTextureToMaterial(this.innerTubeMaterial, 'seasponge');

        // Set radius for BVH optimization
        this.userData.radius = 1.5;

        this.buildBase();
        this.buildCylinders();
    }

    // Create a clustered set of hollow, flared tubes with subtle bumps
    buildCylinders() {
        const tubeCount = this.branchCount;
        
        // use the per-coral outer/inner tube materials
        const baseOuterMat = this.outerTubeMaterial.clone();
        baseOuterMat.side = THREE.DoubleSide;
        
        const baseInnerMat = this.innerTubeMaterial.clone();
        baseInnerMat.side = THREE.DoubleSide;
        // slightly dim the inner color for depth
        baseInnerMat.color = new THREE.Color().copy(baseOuterMat.color).multiplyScalar(0.85);
        
        // tubes distributed in a tight cluster on the base
        for (let i = 0; i < tubeCount; i++) {
            // Larger/taller in the middle, smaller/shorter around
            const ring = this.randRange(0.05, 0.48);
            const angle = this.randRange(0, Math.PI * 2);
            const height = this.randRange(0.6, 1.6) * this.height * (1.0 - ring * 0.25);
            const bottomRadius = this.randRange(0.10, 0.26) * (1.15 - ring * 0.5);
            const topRadius = bottomRadius * this.randRange(0.45, 0.62);
            const wallThickness = THREE.MathUtils.clamp(bottomRadius * this.randRange(0.18, 0.28), 0.012, 0.05);
            const radialSegments = 24;
            const heightSegments = 12;
            const outerMat = baseOuterMat.clone();
            const innerMat = baseInnerMat.clone();
            const tube = this.createSpongeTube({
                height,
                topRadius,
                bottomRadius,
                wallThickness,
                radialSegments,
                heightSegments,
                outerMat,
                innerMat
            });
        
            // position the tube so the bottom sits against the base surface
            const horiz = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
            const offset = horiz.clone().multiplyScalar(ring);
            const baseTopY = this.baseRadius * 0.4; // slightly lowered to ensure flush contact
            tube.position.set(offset.x, baseTopY, offset.z);
            const tiltDeg = this.randRange(2, 10) + THREE.MathUtils.mapLinear(ring, 0, 0.48, 0, 6);
            const tilt = THREE.MathUtils.degToRad(tiltDeg);
            const dir = new THREE.Vector3(
                horiz.x * Math.sin(tilt),
                Math.cos(tilt),
                horiz.z * Math.sin(tilt)
            ).normalize();
            const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            tube.applyQuaternion(quat);
            // small twist variation
            tube.rotateOnAxis(new THREE.Vector3(0, 1, 0), this.randRange(-0.4, 0.4));
            this.add(tube);
        }
    }

    createSpongeTube({ height, topRadius, bottomRadius, wallThickness,
        radialSegments, heightSegments, outerMat, innerMat }) {

        // prefer class-level tube materials when available, otherwise use the provided ones
        outerMat = (this.outerTubeMaterial ? this.outerTubeMaterial.clone() : (outerMat ? outerMat.clone() : new THREE.MeshStandardMaterial()));
        innerMat = (this.innerTubeMaterial ? this.innerTubeMaterial.clone() : (innerMat ? innerMat.clone() : new THREE.MeshStandardMaterial()));

        // ensure both sides are rendered for thin shell geometry
        outerMat.side = THREE.DoubleSide;
        innerMat.side = THREE.DoubleSide;

        const outerGeo = new THREE.CylinderGeometry(
            topRadius,
            bottomRadius,
            height,
            radialSegments,
            heightSegments,
            true
        );
        const innerTop = Math.max(0.002, topRadius - wallThickness);
        const innerBottom = Math.max(0.002, bottomRadius - wallThickness);
        const innerGeo = new THREE.CylinderGeometry(
            innerTop,
            innerBottom,
            height,
            radialSegments,
            heightSegments,
            true
        );

        // place base at y = 0
        outerGeo.translate(0, height / 2, 0);
        innerGeo.translate(0, height / 2, 0);
        innerGeo.scale(-1, 1, 1); // flip faces to look inward

        // add a subtle organic bump to outer geometry by displacing vertices along normal
        const pos = outerGeo.attributes.position;
        const tmpVec = new THREE.Vector3();
        const normal = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
            tmpVec.fromBufferAttribute(pos, i);
            // tiny noise scaled by radius and height to keep it subtle
            const noise = (Math.sin(tmpVec.x * 12.34 + tmpVec.y * 3.21 + tmpVec.z * 7.77) * 0.5 + (Math.random() - 0.5) * 0.2) * 0.01;
            // compute approximate normal by using position vector (cylinder-like)
            normal.set(tmpVec.x, 0, tmpVec.z).normalize();
            tmpVec.addScaledVector(normal, noise);
            pos.setXYZ(i, tmpVec.x, tmpVec.y, tmpVec.z);
        }
        outerGeo.attributes.position.needsUpdate = true;

        outerGeo.computeVertexNormals();
        innerGeo.computeVertexNormals();

        const outerMesh = new THREE.Mesh(outerGeo, outerMat);
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);
        outerMesh.castShadow = outerMesh.receiveShadow = true;
        innerMesh.castShadow = innerMesh.receiveShadow = true;

        const g = new THREE.Group();
        g.add(outerMesh, innerMesh);
        return g;
    }

    randRange(min, max) {
        return Math.random() * (max - min) + min;
    }

    buildBase() {
        // Create an irregular, organic base for the coral
        const baseGeometry = new THREE.SphereGeometry(this.baseRadius, 64, 48); 
        
        // Flatten the sphere to create a base shape
        const positions = baseGeometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
            const y = positions.getY(i);
            // Flatten bottom and top, make middle wider
            if (y < 0) {
                positions.setY(i, y * 0.3); // Flatten bottom
            } else {
                positions.setY(i, y * 0.4); // Flatten top
            }
            
            // Add irregular bumps
            const x = positions.getX(i);
            const z = positions.getZ(i);
            const noise = Math.sin(x * 5) * Math.cos(z * 5) * 0.1;
            positions.setX(i, x * (1 + noise));
            positions.setZ(i, z * (1 + noise));
        }
        
        baseGeometry.attributes.position.needsUpdate = true;
        baseGeometry.computeVertexNormals();

        const base = new THREE.Mesh(baseGeometry, this.baseMaterial);
        base.position.y = 0.08;
        
        this.add(base);
    }

    // Simple machine-style bubble creation
    createBubbles(num) {
        for (let i = 0; i < num; i++) {
            const size = this.randRange(this._bubbleSizeMin, this._bubbleSizeMax);
            const bubble = new Bubble(size, this._bubbleMaxHeight);
            // initial small offset so bubbles don't overlap exactly
            bubble.position.x = (Math.random() * 0.1) - 0.05;
            bubble.position.y = this.baseRadius * 0.4 + this.height * 0.9;
            bubble.position.z = (Math.random() * 0.1) - 0.05;
            // give each bubble a slightly different upward speed (reduced)
            bubble.speed = 0.008 + Math.random() * 0.02;
            bubble.maxHeight = this._bubbleMaxHeight;
            this.bubbles.push(bubble);
            this._bubblesGroup.add(bubble);
        }
    }

    // Update called by scene loop — simple: update each bubble instance
    update() {
        if (!this._emitBubbles) return;

        for (let i = 0; i < this.bubbles.length; i++) {
            const b = this.bubbles[i];
            if (typeof b.update === 'function') b.update();
            if (b.position.y <= 0.0001) {
                b.position.y = this.baseRadius * 0.4 + this.height * 0.9;
                b.position.x = (Math.random() * 0.12) - 0.06;
                b.position.z = (Math.random() * 0.12) - 0.06;
            }
        }
    }
}

// new: expose creation parameters so callers can build matching LOD proxies
Coral1.prototype.getParameters = function() {
    return {
        baseRadius: this.baseRadius,
        height: this.height,
        branchCount: this.branchCount,
        degreeSpan: this.degreeSpan,
        colors: {
            base: this.baseMaterial ? this.baseMaterial.color.getHex() : 0x9bd7ff,
            outer: this.outerTubeMaterial ? this.outerTubeMaterial.color.getHex() : 0x9bd7ff,
            inner: this.innerTubeMaterial ? this.innerTubeMaterial.color.getHex() : 0x9bd7ff
        }
    };
};

export { Coral1 };
import * as THREE from 'three';
export { MyHeadPhones };

class MyHeadPhones extends THREE.Object3D {

    constructor() {
        super();

        this.earRadius = 0.35;
        this.earThickness = 0.12;
        this.earSegments = 32;
        this.cushionThickness = 0.08;

        this.connectorRadius = 0.06;
        this.connectorLength = 0.5;
        this.connectorSegments = 32;
        this.earSpacing = 0.45;

        this.microphoneRadius = 0.02;
        this.microphoneLength = 0.5;
        this.microphoneSegments = 16;   

        this.leftEarMesh = null;
        this.rightEarMesh = null;
        this.connectorMesh = null;
        this.microphoneGroup = null;

        this.buildEar();
        this.buildConnector();
        this.buildMicrophone();
    }

    buildEar() {
        const leftX = - (this.connectorLength / 2 + this.earSpacing);
        const rightX = (this.connectorLength / 2 + this.earSpacing);
        
        // Left ear cup with cushion
        this.leftEarMesh = this.createEarCup();
        this.leftEarMesh.position.set(leftX, 1.5, 0);
        this.leftEarMesh.rotation.z = Math.PI / 2;
        this.leftEarMesh.rotation.y = Math.PI; 
        this.add(this.leftEarMesh);
        
        // Right ear cup with cushion
        this.rightEarMesh = this.createEarCup();
        this.rightEarMesh.position.set(rightX, 1.5, 0);
        this.rightEarMesh.rotation.z = Math.PI / 2;
        this.add(this.rightEarMesh);
    }

    createEarCup() {
        const earGroup = new THREE.Group();
        
        earGroup.add(this.createOuterShell());
        earGroup.add(this.createCushion());
        earGroup.add(this.createDecorativeRing());
        
        return earGroup;
    }
    
    createOuterShell() {
        const shellGeom = new THREE.CylinderGeometry(
            this.earRadius, 
            this.earRadius, 
            this.earThickness, 
            this.earSegments
        );
        const shellMaterial = new THREE.MeshPhongMaterial({
            color: "#1a1a2e",
            shininess: 80,
            specular: "#333333"
        });
        return new THREE.Mesh(shellGeom, shellMaterial);
    }
    
    createCushion() {
        const cushionGeom = new THREE.TorusGeometry(
            this.earRadius * 0.7, 
            this.cushionThickness, 
            16, 
            32
        );
        const cushionMaterial = new THREE.MeshPhongMaterial({
            color: "#0a0a14",
            shininess: 10
        });
        const cushion = new THREE.Mesh(cushionGeom, cushionMaterial);
        cushion.rotation.x = Math.PI / 2;
        cushion.position.y = this.earThickness / 2 + this.cushionThickness / 2;
        return cushion;
    }
    
    createDecorativeRing() {
        const ringGeom = new THREE.TorusGeometry(
            this.earRadius * 0.85, 
            0.015, 
            8, 
            32
        );
        const ringMaterial = new THREE.MeshPhongMaterial({
            color: "#4a5568",
            shininess: 100,
            specular: "#ffffff"
        });
        const ring = new THREE.Mesh(ringGeom, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = this.earThickness / 2 - 0.12;
        return ring;
    }

    buildConnector() {
        const halfDistance = this.connectorLength / 2 + this.earSpacing;
        const curve = this.createHeadbandCurve(halfDistance);
        
        this.addMainHeadband(curve);
    }
    
    createHeadbandCurve(halfDistance) {
        const centerY = 1.5;
        const radius = halfDistance;
        const points = [];
        const segments = this.connectorSegments;
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const theta = Math.PI * (1 - t);
            const x = radius * Math.cos(theta);
            const y = centerY + radius * Math.sin(theta);
            points.push(new THREE.Vector3(x, y, 0));
        }
        
        return new THREE.CatmullRomCurve3(points);
    }
    
    addMainHeadband(curve) {
        const tubeGeom = new THREE.TubeGeometry(
            curve, 
            this.connectorSegments, 
            this.connectorRadius, 
            12, 
            false
        );
        const headbandMaterial = new THREE.MeshPhongMaterial({
            color: "#2d3748",
            shininess: 90,
            specular: "#666666"
        });
        this.connectorMesh = new THREE.Mesh(tubeGeom, headbandMaterial);
        this.add(this.connectorMesh);
    }

    buildMicrophone() {
        if (!this.rightEarMesh) return;
        
        this.microphoneGroup = new THREE.Group();
        
        const armPoints = this.createMicrophoneArmPath();
        
        this.microphoneGroup.add(this.createMicrophoneArm(armPoints));
        this.microphoneGroup.add(this.createMicrophoneCapsule(armPoints));
        
        this.microphoneGroup.position.set(0, 0, 0);
        this.rightEarMesh.add(this.microphoneGroup);
    }
    
    createMicrophoneArmPath() {
        const armPoints = [];
        const armSegments = 12;
        
        for (let i = 0; i <= armSegments; i++) {
            const t = i / armSegments;
            const x = 0;
            const y = -t * 0.15 - 0.05; // downward
            const z = -t * this.microphoneLength; // forward
            armPoints.push(new THREE.Vector3(x, y, z));
        }
        
        return armPoints;
    }
    
    createMicrophoneArm(armPoints) {
        const armCurve = new THREE.CatmullRomCurve3(armPoints);
        const armGeom = new THREE.TubeGeometry(armCurve, 12, this.microphoneRadius, 8, false);
        const armMat = new THREE.MeshPhongMaterial({
            color: "#2d3748",
            shininess: 60
        });
        return new THREE.Mesh(armGeom, armMat);
    }
    
    createMicrophoneCapsule(armPoints) {
        const capsuleGeom = new THREE.SphereGeometry(
            this.microphoneRadius * 2.5, 
            12, 
            12
        );
        const capsuleMat = new THREE.MeshPhongMaterial({
            color: "#1a1a1a",
            shininess: 30
        });
        const capsule = new THREE.Mesh(capsuleGeom, capsuleMat);
        capsule.position.copy(armPoints[armPoints.length - 1]);
        return capsule;
    }
    

}

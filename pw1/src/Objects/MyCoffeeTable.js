import * as THREE from 'three';
import { MyCup } from './MyCup.js';
import { MyJug } from './MyJug.js';

export { MyCoffeeTable };

class MyCoffeeTable extends THREE.Object3D {

    constructor() {
        super();

        // table dimensions
        this.radius = 2.5;
        this.tableThickness = 0.2;

        // leg dimensions
        this.legRadius = 0.08;
        this.legHeight = 4;
        this.legSegments = 16;

        // Load wood texture for table parts
        const textureLoader = new THREE.TextureLoader();
        const woodUrl = new URL('../../textures/coffetable.png', import.meta.url).href;
        this.woodTexture = textureLoader.load(woodUrl);

        this.buildTableTop();
        this.buildTableLegs();
        this.buildCupAndJug();
    }

    buildTableLegs() {
        const numLegs = 4;
        const arcRadius = 0;
        const arcSegments = 32;

        for (let i = 0; i < numLegs; i++) {
            const angle = (i / numLegs) * Math.PI * 2;

            // Create a curve for the leg: from table center to floor, arched out
            const start = new THREE.Vector3(0, this.legHeight + this.tableThickness / 2, 0);
            const mid = new THREE.Vector3(
                Math.cos(angle) * arcRadius,
                this.legHeight * 0.5,
                Math.sin(angle) * arcRadius
            );
            const end = new THREE.Vector3(
                Math.cos(angle) * (this.radius - this.legRadius * 1.5),
                0,
                Math.sin(angle) * (this.radius - this.legRadius * 1.5)
            );

            const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

            // Tube geometry along the curve
            const tubeGeom = new THREE.TubeGeometry(curve, arcSegments, this.legRadius, this.legSegments, false);
            const tubeMat = new THREE.MeshPhongMaterial({ map: this.woodTexture });
            const legMesh = new THREE.Mesh(tubeGeom, tubeMat);

            this.add(legMesh);
        }
    }

    buildTableTop() {
        const topGeom = new THREE.CylinderGeometry(this.radius, this.radius, this.tableThickness, 32);
        const topMat = new THREE.MeshPhongMaterial({ map: this.woodTexture });
        this.topMesh = new THREE.Mesh(topGeom, topMat);
        this.topMesh.position.y = this.legHeight + this.tableThickness / 2;
        this.add(this.topMesh);
    }

    buildCupAndJug() {
        const numCups = 5;
        const minDistance = 0.28; // minimum distance between cups (meters)
        const minDistanceFromJug = 0.6; // avoid placing cups too close to jug at center
        const maxAttempts = 5;
        const placedPositions = [];

        // Jug at the center of the table
        const jug = new MyJug();
        jug.position.set(0, this.legHeight + this.tableThickness + 0.05, 0);
        jug.rotation.y = Math.random() * Math.PI * 2;
        jug.scale.set(4.5, 4.5, 4.5);
        this.add(jug);

        // Create cups with non-overlapping positions
        for (let i = 0; i < numCups; i++) {
            let placed = false;
            let attempts = 0;
            let x = 0, z = 0;

            while (!placed && attempts < maxAttempts) {
                const angle = Math.random() * Math.PI * 2;
                const distance = 0.8 + Math.random() * (this.radius - 1.2);
                x = Math.cos(angle) * distance;
                z = Math.sin(angle) * distance;

                // don't place too close to the jug
                const distToJug = Math.sqrt(x * x + z * z);
                if (distToJug < minDistanceFromJug) { attempts++; continue; }

                // check distance against already placed cups
                let ok = true;
                for (const pos of placedPositions) {
                    const dx = pos.x - x;
                    const dz = pos.z - z;
                    if (Math.sqrt(dx * dx + dz * dz) < minDistance) { ok = false; break; }
                }

                if (ok) placed = true;
                attempts++;
            }

            placedPositions.push({ x, z });

            const coffeeLevel = Math.random();
            const randomColor = Math.floor(Math.random() * 0xffffff);

            const cup = new MyCup(true, coffeeLevel, randomColor);
            cup.position.set(
                x,
                this.legHeight + this.tableThickness + 0.2,
                z
            );
            cup.rotation.y = Math.random() * Math.PI * 2;
            cup.scale.set(2.5, 2.5, 2.5);
            this.add(cup);
        }
    }
}
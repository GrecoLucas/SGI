import * as THREE from 'three';
import { Corals } from './CoralGroup.js';
// import { degToRad } from '../src/utils/utils.js';
import { degreesToRadians } from '../utils/utils.js';

// Loading module from “http://127.0.0.1:5500/pw2/src/src/utils/utils.js” was blocked because of a disallowed MIME type (“text/html”).
// import { degToRad } from 'three';
// import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/'
// Uncaught TypeError: The specifier “three/src/math/MathUtils.js” was a bare specifier, but was not remapped to anything. Relative module specifiers must start with “./”, “../” or “/”.

export default class ComplexFish extends THREE.Object3D {

    constructor(scale_factor = 1) {
        super();



        // // Load the texture
        // const leatherTexture = this.textureLoader.load('./textures/white_leather.jpg');

        // // Ensure wrapping is set to repeat
        // leatherTexture.wrapS = THREE.RepeatWrapping;
        // leatherTexture.wrapT = THREE.RepeatWrapping;

        // // Repeat the texture 4 times horizontally and 4 times vertically
        // leatherTexture.repeat.set(1, 1);

        // this.seatMaterial = new THREE.MeshStandardMaterial({
        //     map: leatherTexture,
        //     roughness: 0.8
        // });
        const geometry = new THREE.BufferGeometry();

        const headLength = 1;
        const headHeight = 1;
        const headWidth = 2;

        const bodyLength = 4;
        // const bodyHeight = 2;
        // const bodyWidth = 1;

        const finHeight = 1.5;
        const findLength = 1;

        const vertices = new Float32Array([
            0, 0, 0, // v0
            -headLength, headHeight / 2, 0, // v1
            -headLength, 0, headWidth / 2, // v2
            -headLength, 0, -headWidth / 2, // v3
            -headLength, -headHeight / 2, 0, // v4
            -bodyLength, 0, 0, // v5
            -headLength - bodyLength - findLength, finHeight, 0, // v6
            -headLength - bodyLength - findLength / 2, 0, 0, // v7 
            -headLength - bodyLength - findLength, -finHeight, 0, // v8 
        ]);

        const indices = [
            0, 1, 2,
            0, 1, 3,
            0, 2, 4,
            0, 4, 3,
            2, 4, 5,
            1, 2, 5,
            1, 3, 5,
            5, 4, 3,
            5, 6, 7,
            5, 7, 8,

        ];

        geometry.setIndex(indices);
        geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({
            color: 0x0099ff,
            side: THREE.DoubleSide,
            metalness: 0.1, // How metallic the surface is
            roughness: 0.5, // How rough the surface is
        });

        const mesh = new THREE.Mesh(geometry, material);
        this.add(mesh);

        // Build the components
        // this.buildHead();
        // this.buildBody();
        // this.buildFins();

        // Scale the entire object
        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;

    }

    buildHead() {
        const headGeometry = new THREE.SphereGeometry(1, 32, 32);
        const headMaterial = new THREE.MeshStandardMaterial({ color: 0xffa500, roughness: 0.7 });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.set(0, 1.5, 0);
        head.castShadow = true;
        head.receiveShadow = true;
        this.add(head);
    }

    buildBody() {
        const radiusTop = 0.60;
        const radiusBottom = 1;
        const height = 3;
        const segments = 32;

        const bodyGeometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xffa500, roughness: 0.7 });

        const frontBodyGeometry = new THREE.CylinderGeometry(radiusTop + 0.25, radiusBottom, height, segments);
        const frontBody = new THREE.Mesh(frontBodyGeometry, bodyMaterial);
        frontBody.position.set(0, 1, 0);
        frontBody.rotation.z = degreesToRadians(90)
        frontBody.castShadow = true;
        frontBody.receiveShadow = true;
        this.add(frontBody);


        const rearBody = new THREE.Mesh(bodyGeometry, bodyMaterial);
        rearBody.position.set(height, 1, 0);
        rearBody.rotation.z = degreesToRadians(90)
        rearBody.rotation.y = degreesToRadians(180)
        rearBody.castShadow = true;
        rearBody.receiveShadow = true;
        this.add(rearBody);

        // Tail
        const tailRadiusTop = 0.10;
        const tailRadiusBottom = radiusTop;
        const tailHeight = 2;
        const tailSegments = 32;

        const tailGeometry = new THREE.CylinderGeometry(tailRadiusTop, tailRadiusBottom, tailHeight, tailSegments);
        const tailBody = new THREE.Mesh(tailGeometry, bodyMaterial);
        tailBody.position.set(height * 2 - 0.5, 1, 0);
        tailBody.rotation.z = degreesToRadians(90)
        tailBody.rotation.y = degreesToRadians(180)
        tailBody.castShadow = true;
        tailBody.receiveShadow = true;
        this.add(tailBody);

        // front
        const frontGeometry = new THREE.CylinderGeometry(radiusTop + 0.25, 0.3, 1.3, segments);
        const front = new THREE.Mesh(frontGeometry, bodyMaterial);
        front.position.set(-2.15, 1, 0);
        front.rotation.z = degreesToRadians(90);
        front.rotation.y = degreesToRadians(180)
        front.castShadow = true;
        front.receiveShadow = true;
        this.add(front);

    }

    buildFins() {
        const finGeometry = new THREE.BoxGeometry(0.1, 1.5, 2);
        const finMaterial = new THREE.MeshStandardMaterial({ color: 0xff4500, roughness: 0.7 });

        const leftFin = new THREE.Mesh(finGeometry, finMaterial);
        leftFin.position.set(0.75, 0, -1);
        leftFin.rotation.z = degreesToRadians(45);
        leftFin.rotation.y = degreesToRadians(90);
        leftFin.castShadow = true;
        leftFin.receiveShadow = true;
        this.add(leftFin);

        const rightFin = new THREE.Mesh(finGeometry, finMaterial);
        rightFin.position.set(0.75, 0, 1);
        rightFin.rotation.z = degreesToRadians(-45);
        rightFin.rotation.y = degreesToRadians(90);
        rightFin.castShadow = true;
        rightFin.receiveShadow = true;
        this.add(rightFin);

        const topFin = new THREE.Mesh(finGeometry, finMaterial);
        topFin.position.set(1, 2, 0);
        // topFin.rotation.x = degreesToRadians(90);
        topFin.rotation.y = degreesToRadians(90);
        topFin.castShadow = true;
        topFin.receiveShadow = true;
        this.add(topFin);

    }

}

export { ComplexFish };

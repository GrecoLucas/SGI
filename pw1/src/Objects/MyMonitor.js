import * as THREE from 'three';
export { MyMonitor };

class MyMonitor extends THREE.Object3D {

    constructor() {
        super();

        // screen dimensions
        this.width = 5.0;
        this.height = 2.0;
        this.depth = 0.16;

        // stand dimensions
        this.standRadius = 0.08;
        this.standHeight = 0.8;
        this.standSegments = 16; // segmentos não são dimensão, não multiplicar

        // base dimensions
        this.baseWidth = 0.8;
        this.baseDepth = 0.6;
        this.baseThickness = 0.06;

        this.buildScreen();
        this.buildStand();
        this.buildBase();
        this.addGif();
    }

    buildScreen() {
        const monitorGeom = new THREE.BoxGeometry(this.width, this.height, this.depth);
        const monitorMesh = new THREE.Mesh(monitorGeom, new THREE.MeshPhongMaterial({ color: "#000000" }));
        monitorMesh.position.y = this.standHeight + (this.height / 2);
        this.add(monitorMesh);
    }

    buildStand() {
        const standGeom = new THREE.CylinderGeometry(this.standRadius, this.standRadius, this.standHeight, this.standSegments);
        const standMesh = new THREE.Mesh(standGeom, new THREE.MeshPhongMaterial({ color: "#606060" }));
        // stand center should be at y = standHeight/2 (above base top)
        standMesh.position.y = this.standHeight / 2;
        this.add(standMesh);
    }

    buildBase() {
        const baseGeom = new THREE.BoxGeometry(this.baseWidth, this.baseThickness, this.baseDepth);
        const baseMesh = new THREE.Mesh(baseGeom, new THREE.MeshPhongMaterial({ color: "#404040" }));
        // base center should be at y = baseThickness/2 (on the ground)
        baseMesh.position.y = this.baseThickness / 2;
        this.add(baseMesh);
    }

    addGif() {
        const video = document.createElement('video');
        video.src = './textures/video1.mp4';
        video.loop = true;      // repeat
        video.muted = true;     // autoplay
        video.autoplay = true;  
        video.playsInline = true;
        video.crossOrigin = 'anonymous';
        video.style.display = 'none';
        document.body.appendChild(video);

        video.addEventListener('canplay', () => {
            const texture = new THREE.VideoTexture(video);
            texture.minFilter = THREE.LinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.colorSpace = THREE.SRGBColorSpace;

            const videoMaterial = new THREE.MeshBasicMaterial({ map: texture });
            const videoGeom = new THREE.PlaneGeometry(this.width * 0.99, this.height * 0.99);
            const videoMesh = new THREE.Mesh(videoGeom, videoMaterial);

            videoMesh.position.z = (this.depth / 2) - 0.18;
            videoMesh.rotation.y = Math.PI;
            videoMesh.position.y = this.standHeight + (this.height / 2);

            this.add(videoMesh);
            video.play();
        });
    }
}

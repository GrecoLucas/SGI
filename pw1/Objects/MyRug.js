import * as THREE from 'three';
export { MyRug }
const RUG_DEFAULTS = {
    width: 2,         // Width of the rug (X-axis)
    length: 3,        // Length of the rug (Z-axis)
    thickness: 0.01,  // How thick the main body of the rug is
    fringeLength: 0.1, // The length of each tassel
    fringeCount: 40,  // Number of tassels on each end
    fringeThickness: 0.008 // The diameter of each tassel cylinder
};

class MyRug extends THREE.Object3D {

    constructor(scale_factor = 1) {
        super();

        this.textureLoader = new THREE.TextureLoader();

        const rugTexture = this.textureLoader.load('./textures/rug.jpg');

        // Ensure wrapping is set to repeat
        rugTexture.wrapS = THREE.RepeatWrapping;
        rugTexture.wrapT = THREE.RepeatWrapping;


        rugTexture.repeat.set(4, 4);

        this.rugMaterial = new THREE.MeshStandardMaterial({
            map: rugTexture,
            // normalMap: normalMap || null, // Adds bumps and fabric detail
            roughness: 0.9, // Rugs are not shiny
            metalness: 0.0  // Rugs are not metallic

        });


        this.buildBody();
        this.buildFringes();

        this.scale.set(scale_factor, scale_factor, scale_factor);
        this.castShadow = true;
        this.receiveShadow = true;
    }

    /**
     * Builds the main, flat body of the rug.
     */
    buildBody() {
        const geometry = new THREE.BoxGeometry(
            RUG_DEFAULTS.width,
            RUG_DEFAULTS.thickness,
            RUG_DEFAULTS.length
        );

        const bodyMesh = new THREE.Mesh(geometry, this.rugMaterial);
        bodyMesh.receiveShadow = true;
        bodyMesh.castShadow = true;

        // Position it flat on the ground
        bodyMesh.position.y = RUG_DEFAULTS.thickness / 2;

        this.add(bodyMesh);
    }

    /**
     * Builds the fringe tassels at both ends of the rug.
     */
    buildFringes() {
        const fringeGeometry = new THREE.CylinderGeometry(
            RUG_DEFAULTS.fringeThickness / 2,
            RUG_DEFAULTS.fringeThickness / 2,
            RUG_DEFAULTS.fringeLength,
            6 // Low segment count for performance
        );

        const fringeMaterial = new THREE.MeshStandardMaterial({
            color: 0xebe8de,
            roughness: 0.95,
            metalness: 0.0
        });

        // Create groups to hold the fringes for better organization
        const frontFringes = new THREE.Group();
        const backFringes = new THREE.Group();

        const rugEdgeX = RUG_DEFAULTS.width / 2;
        const spacing = RUG_DEFAULTS.width / (RUG_DEFAULTS.fringeCount - 1);

        for (let i = 0; i < RUG_DEFAULTS.fringeCount; i++) {
            const fringe = new THREE.Mesh(fringeGeometry, fringeMaterial);
            fringe.castShadow = true;

            // Calculate position along the edge of the rug
            const xPos = -rugEdgeX + i * spacing;

            // --- Front Fringes (+Z direction) ---
            const frontFringe = fringe.clone();
            const frontZPos = RUG_DEFAULTS.length / 2 + RUG_DEFAULTS.fringeLength / 2;
            frontFringe.position.set(xPos, RUG_DEFAULTS.thickness / 2, frontZPos);
            // Rotate the cylinder to hang down
            frontFringe.rotation.x = Math.PI / 2;
            frontFringes.add(frontFringe);

            // --- Back Fringes (-Z direction) ---
            const backFringe = fringe.clone();
            const backZPos = -RUG_DEFAULTS.length / 2 - RUG_DEFAULTS.fringeLength / 2;
            backFringe.position.set(xPos, RUG_DEFAULTS.thickness / 2, backZPos);
            backFringe.rotation.x = Math.PI / 2;
            backFringes.add(backFringe);
        }

        this.add(frontFringes, backFringes);
    }
}
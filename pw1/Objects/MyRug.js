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

        const frontFringes = new THREE.Group();
        const backFringes = new THREE.Group();

        const rugEdgeX = RUG_DEFAULTS.width / 2;
        const spacing = RUG_DEFAULTS.width / RUG_DEFAULTS.fringeCount; // Adjusted spacing slightly

        for (let i = 0; i < RUG_DEFAULTS.fringeCount; i++) {
            // Create two separate meshes instead of cloning one.
            // This allows each fringe to have unique random properties.
            const frontFringe = new THREE.Mesh(fringeGeometry, fringeMaterial);
            const backFringe = new THREE.Mesh(fringeGeometry, fringeMaterial);
            frontFringe.castShadow = true;
            backFringe.castShadow = true;

            // --- Randomize Front Fringe ---
            this.randomizeFringe(
                frontFringe,
                i,
                spacing,
                rugEdgeX,
                1 // Direction: 1 for front
            );
            frontFringes.add(frontFringe);

            // --- Randomize Back Fringe ---
            this.randomizeFringe(
                backFringe,
                i,
                spacing,
                rugEdgeX,
                -1 // Direction: -1 for back
            );
            backFringes.add(backFringe);
        }

        this.add(frontFringes, backFringes);
    }

    randomizeFringe(fringe, i, spacing, rugEdgeX, direction) {
        // 1. Randomize Length (by scaling the Y-axis) -> e.g., +/- 15% variation
        const lengthVariation = 1.0 + (Math.random() - 0.5) * 0.3;
        fringe.scale.y = lengthVariation;

        // 2. Randomize Position
        // Base position along the rug's width
        const baseX = -rugEdgeX + i * spacing;
        // Add a little jitter so they aren't perfectly spaced
        const xJitter = (Math.random() - 0.5) * spacing * 0.4;
        // The fringe's center is its half-length away from the rug edge
        const effectiveHalfLength = (RUG_DEFAULTS.fringeLength * lengthVariation) / 2;
        const baseZ = (RUG_DEFAULTS.length / 2 + effectiveHalfLength) * direction;

        fringe.position.set(
            baseX + xJitter,
            RUG_DEFAULTS.thickness / 2, // Keep it on the rug surface
            baseZ
        );

        // 3. Randomize Rotation
        // Start with the base rotation to hang down
        const baseRotX = Math.PI / 2;
        // Add random "droop" and "splay"
        const randomRotX = (Math.random() - 0.5) * 0.2; // Varies how far it "droops"
        const randomRotZ = (Math.random() - 0.5) * 0.4; // Varies the side-to-side "splay"

        fringe.rotation.set(baseRotX + randomRotX, 0, randomRotZ);
    }
}
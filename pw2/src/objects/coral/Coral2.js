import * as THREE from 'three';

class Coral2 extends THREE.Object3D {
    constructor(RandomColor, textureHelper = null) {
        super();

        // Defaults with small random variation to add variety
        const rnd = Math.random();
        this.lineCount = 3 + Math.floor(rnd * 4); // 3..6
        this.spikesPerLine = 18 + Math.floor(rnd * 20); // 18..37
        this.baseRadius = 0.35 + rnd * 0.35;
        this.spikeLength = 0.2 + rnd * 0.1;
        this.spikeRadius = 0.03 + rnd * 0.05;
        this.spikeAngle = -(Math.PI / 6);  // Spike angle (outward)

        // derive colors from RandomColor 
        const jitter = (RandomColor - 0.5) * 0.08; 
        const baseHue = THREE.MathUtils.lerp(330 / 360, 12 / 360, RandomColor);
        const outerHue = (baseHue + 0.14 + jitter) % 1.0; 

        // Create colors
        const baseColor = new THREE.Color().setHSL(baseHue, 0.60, 0.56);
        const spikeColor = new THREE.Color().setHSL(outerHue, 0.74, 0.62);

        // Base Material
        this.baseMaterial = new THREE.MeshStandardMaterial({
            color: baseColor, 
            roughness: 0.05,
            metalness: 0.1,
            side: THREE.DoubleSide
        });
        if (textureHelper) textureHelper.applyTextureToMaterial(this.baseMaterial, 'spikeloop');

        // Spike Material
        this.spikeMaterial = new THREE.MeshStandardMaterial({
            color: spikeColor,
            roughness: 0.85,
            metalness: 0.1,
            side: THREE.DoubleSide
        });
        if (textureHelper) textureHelper.applyTextureToMaterial(this.spikeMaterial, 'spike');

        // Set radius for BVH optimization
        this.userData.radius = 1.0;

        this.buildBase();
        this.buildSpikes();
    }

    // Semi spherical base
    buildBase() {
        const baseGeo = new THREE.SphereGeometry(this.baseRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        const baseMesh = new THREE.Mesh(baseGeo, this.baseMaterial);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        baseMesh.position.y = 0; 
        this.add(baseMesh);
    }

    // Spikes distributed on semi-spherical base
    buildSpikes() {
        const spikeGeo = new THREE.ConeGeometry(this.spikeRadius, this.spikeLength, 8);
        spikeGeo.translate(0, this.spikeLength / 2, 0);
        // radial distance between rings (starts at 1*radialStep up to lineCount*radialStep)
        const radialStep = this.baseRadius / this.lineCount;
        // Minimum Y threshold for spike creation (prevents spikes from being glued to the "ground")
        const minYThreshold = this.baseRadius * 0.01; // 1% of radius by default

        for (let i = 1; i <= this.lineCount; i++) {
            const radius = i * radialStep;
            // more spikes on larger rings; ensures at least 6
            const spikeCount = Math.max(6, Math.floor(this.spikesPerLine * (radius / this.baseRadius)));

            for (let j = 0; j < spikeCount; j++) {
                const angle = (j / spikeCount) * Math.PI * 2;
                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;

                // calculate y of the semi-sphere surface: x^2 + y^2 + z^2 = R^2 -> y = +sqrt(R^2 - r^2)
                const r = Math.sqrt(x * x + z * z);
                const y = Math.sqrt(Math.max(0, this.baseRadius * this.baseRadius - r * r));

                // skip very low spikes (close to the ground)
                if (y < minYThreshold) continue;

                const spike = new THREE.Mesh(spikeGeo, this.spikeMaterial);
                spike.castShadow = true;
                spike.receiveShadow = true;
                spike.position.set(x, y, z);

                // orient the spike radially: local +Y axis points along the vector (x,y,z)
                const dir = new THREE.Vector3(x, y, z).normalize();
                const up = new THREE.Vector3(0, 1, 0);
                const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
                spike.quaternion.copy(quaternion);

                this.add(spike);
            }
        }
    }
}

Coral2.prototype.getParameters = function() {
    return {
        lineCount: this.lineCount,
        spikesPerLine: this.spikesPerLine,
        baseRadius: this.baseRadius,
        spikeLength: this.spikeLength,
        spikeRadius: this.spikeRadius,
        colors: {
            base: this.baseMaterial ? this.baseMaterial.color.getHex() : 0x9bd7ff,
            spike: this.spikeMaterial ? this.spikeMaterial.color.getHex() : 0x9bd7ff
        }
    };
};

export { Coral2 };

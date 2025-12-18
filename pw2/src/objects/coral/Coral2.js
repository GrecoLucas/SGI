import * as THREE from 'three';

class Coral2 extends THREE.Object3D {
    constructor(RandomColor, textureHelper = null) {
        super();

        // If no arguments, this is likely a clone() call, so skip generation
        if (RandomColor === undefined) return;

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


        // Spike Material
        this.spikeMaterial = new THREE.MeshStandardMaterial({
            color: spikeColor,
            roughness: 0.85,
            metalness: 0.1,
            side: THREE.DoubleSide
        });
        if (textureHelper) textureHelper.applyTextureToMaterial(this.spikeMaterial, 'spike');

        // Store simple versions
        this.baseMaterialSimple = this.baseMaterial.clone();
        this.spikeMaterialSimple = this.spikeMaterial.clone();

        this.textureHelper = textureHelper;

        // Apply textures to main materials (only non-video ones immediately if needed, but here we lazy load video)
        if (textureHelper) {
            // textureHelper.applyTextureToMaterial(this.baseMaterial, 'spikeloop'); // Lazy load this
            // textureHelper.applyTextureToMaterial(this.spikeMaterial, 'spike'); // Already applied above
        }

        // Default to simple (will be updated by Contents)
        this.setTextureEnabled(false);

        // Set radius for BVH optimization
        this.userData.radius = 1.0;

        this.buildBase();
        this.buildSpikes();
    }

    // Semi spherical base
    buildBase() {
        const baseGeo = new THREE.SphereGeometry(this.baseRadius, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
        const baseMesh = new THREE.Mesh(baseGeo, this.baseMaterial);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        baseMesh.position.y = 0;
        this.add(baseMesh);
    }

    // Spikes distributed on semi-spherical base
    buildSpikes() {
        const spikeGeo = new THREE.ConeGeometry(this.spikeRadius, this.spikeLength, 4);
        spikeGeo.translate(0, this.spikeLength / 2, 0);

        // Calculate total spike count first to initialize InstancedMesh
        let totalSpikes = 0;
        const radialStep = this.baseRadius / this.lineCount;
        const minYThreshold = this.baseRadius * 0.01;

        // First pass: count spikes
        for (let i = 1; i <= this.lineCount; i++) {
            const radius = i * radialStep;
            totalSpikes += Math.max(6, Math.floor(this.spikesPerLine * (radius / this.baseRadius)));
        }

        const instancedSpikes = new THREE.InstancedMesh(spikeGeo, this.spikeMaterial, totalSpikes);
        instancedSpikes.castShadow = true;
        instancedSpikes.receiveShadow = true;

        const dummy = new THREE.Object3D();
        let index = 0;

        for (let i = 1; i <= this.lineCount; i++) {
            const radius = i * radialStep;
            const spikeCount = Math.max(6, Math.floor(this.spikesPerLine * (radius / this.baseRadius)));

            for (let j = 0; j < spikeCount; j++) {
                const angle = (j / spikeCount) * Math.PI * 2;
                const x = Math.cos(angle) * radius;
                const z = Math.sin(angle) * radius;

                const r = Math.sqrt(x * x + z * z);
                const y = Math.sqrt(Math.max(0, this.baseRadius * this.baseRadius - r * r));

                if (y < minYThreshold) continue;

                dummy.position.set(x, y, z);

                // orient the spike radially
                const dir = new THREE.Vector3(x, y, z).normalize();
                const up = new THREE.Vector3(0, 1, 0);
                const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
                dummy.quaternion.copy(quaternion);

                dummy.updateMatrix();
                instancedSpikes.setMatrixAt(index++, dummy.matrix);
            }
        }

        instancedSpikes.instanceMatrix.needsUpdate = true;
        this.add(instancedSpikes);

    }

    copy(source) {
        super.copy(source, true);
        this.lineCount = source.lineCount;
        this.spikesPerLine = source.spikesPerLine;
        this.baseRadius = source.baseRadius;
        this.spikeLength = source.spikeLength;
        this.spikeRadius = source.spikeRadius;
        this.spikeAngle = source.spikeAngle;

        this.baseMaterial = source.baseMaterial;
        this.spikeMaterial = source.spikeMaterial;
        this.baseMaterialSimple = source.baseMaterialSimple;
        this.spikeMaterialSimple = source.spikeMaterialSimple;
        this.textureHelper = source.textureHelper;

        return this;
    }

    setTextureEnabled(enabled) {
        if (enabled && this.textureHelper) {
            this.textureHelper.applyTextureToMaterial(this.baseMaterial, 'spikeloop');
        }
        this.traverse(child => {
            if (child.isMesh) {
                if (child.material === this.baseMaterial || child.material === this.baseMaterialSimple) {
                    child.material = enabled ? this.baseMaterial : this.baseMaterialSimple;
                } else if (child.material === this.spikeMaterial || child.material === this.spikeMaterialSimple) {
                    child.material = enabled ? this.spikeMaterial : this.spikeMaterialSimple;
                }
            }
        });
    }
}

Coral2.prototype.getParameters = function () {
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

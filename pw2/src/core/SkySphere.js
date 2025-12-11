import * as THREE from 'three';

export class SkySphere {
    // textureHelper: optional TextureHelper instance
    // options: { radius = 500, segments = 32, textureId = null }
    constructor(textureHelper = null, { radius = 500, segments = 32, textureId = null } = {}) {
        this.textureHelper = textureHelper;

        const geometry = new THREE.SphereGeometry(radius, segments, segments);
        const material = new THREE.MeshBasicMaterial({
            side: THREE.BackSide,
            depthWrite: true,   // enables proper depth sorting
        });

        // apply texture if available, otherwise use a sky-blue fallback color
        if (textureId && this.textureHelper) {
            const tex = this.textureHelper.getTexture(textureId);
            if (tex) material.map = tex;
            else this.textureHelper.applyTextureToMaterial(material, textureId);
            material.needsUpdate = true;
        } else {
            material.color = new THREE.Color(0x87ceeb);
        }

        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.frustumCulled = false;

        // keep API simple: object3D references the mesh so callers can do scene.add(skySphere.object3D)
        this.object3D = this.mesh;
    }

    setPosition(pos) {
        if (!pos) return;
        this.object3D.position.copy(pos);
    }

    setVisible(visible) {
        this.object3D.visible = !!visible;
    }
}
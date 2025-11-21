import * as THREE from "three";

const TEXTURE_MAP = {
    rock: './src/assets/textures/rock.jpeg',
    seaweed: './src/assets/textures/seaweed1.jpg',
    seaweed2: './src/assets/textures/seaweed2.jpg',
    seasponge: './src/assets/textures/seasponge.jpg',
    coralbase: './src/assets/textures/coralbase.jpg',
    spikecoral: './src/assets/textures/spikecoral.jpg',
    spike: './src/assets/textures/spike.jpg'
};

export class TextureHelper {
    constructor() {
        this.textures = {};
        this.loadingPromises = [];
        this.isLoaded = false;
        this.loader = new THREE.TextureLoader();
        for (const [id, path] of Object.entries(TEXTURE_MAP)) this.preloadTexture(id, path);
    }

    preloadTexture(id, path) {
        const p = new Promise((resolve, reject) => {
            this.loader.load(path, texture => {
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                if (typeof texture.anisotropy === 'number') texture.anisotropy = 4;
                this.textures[id] = texture;
                resolve(texture);
            }, undefined, reject);
        });
        this.loadingPromises.push(p);
        return p;
    }
    
    getTexture(id) { return this.textures[id] || null; }
    
    async waitForAllTextures() {
        await Promise.all(this.loadingPromises);
        this.isLoaded = true;
        return this.textures;
    }
    
    areAllTexturesLoaded() { return this.isLoaded; }

    applyTextureToMaterial(material, textureId) {
        const tex = this.getTexture(textureId);
        if (tex && material) { material.map = tex; material.needsUpdate = true; }
    }
    
}
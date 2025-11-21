import * as THREE from "three";

const TEXTURE_MAP = {
    rock: './src/assets/textures/rock.jpeg',
    seaweed: './src/assets/textures/seaweed1.jpg',
    seaweed2: './src/assets/textures/seaweed2.jpg',
    seasponge: './src/assets/textures/seasponge.jpg',
    coralbase: './src/assets/textures/coralbase.jpg',
    spikecoral: './src/assets/textures/spikecoral.jpg',
    spike: './src/assets/textures/spike.jpg',
    fish1: './src/assets/textures/fish1.jpg',
    fish2: './src/assets/textures/fish2.jpg',
    fish3: './src/assets/textures/fish3.jpg',
    Jellyfish: './src/assets/textures/jellyfish.jpg',
    Jellyfish2: './src/assets/textures/jellyfish2.jpg',
    SkySphere: './src/assets/textures/skysphere.jpg',
};

export class TextureHelper {
    constructor() {
        this.textures = {};
        this.loadingPromises = [];
        this.loadingPromisesMap = {};
        this._pendingApplications = {}; 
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
            }, undefined, (err) => { console.warn && console.warn('[TextureHelper] texture load error', id, err); reject(err); });
        });
        this.loadingPromises.push(p);
        this.loadingPromisesMap[id] = p;

        // when the texture finishes loading, apply it to queued materials
        p.then((texture) => {
            const pending = this._pendingApplications[id];
            if (Array.isArray(pending)) {
                for (const mat of pending) {
                    mat.map = texture; mat.needsUpdate = true;
                }
            }
            delete this._pendingApplications[id];
        }).catch((err) => { console.warn && console.warn('[TextureHelper] preload promise rejected', id, err); });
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
        if (!material) return;
        const tex = this.getTexture(textureId);
        if (tex) {
            try {
                material.map = tex;
                material.needsUpdate = true;
            } catch (e) { }
            return;
        }

        // queue the material to be applied once the texture loads
        if (!this._pendingApplications[textureId]) this._pendingApplications[textureId] = [];
        this._pendingApplications[textureId].push(material);

        const p = this.loadingPromisesMap[textureId] || Promise.all(this.loadingPromises);
        p.then(() => {
            const t = this.getTexture(textureId);
            if (!t) return;
            const pending = this._pendingApplications[textureId] || [];
            for (const mat of pending) {
                try { mat.map = t; mat.needsUpdate = true; } catch (e) { /* ignore */ }
            }
            delete this._pendingApplications[textureId];
        }).catch((err) => { console.warn && console.warn('[TextureHelper] texture load failed', textureId, err); });
    }
    
}
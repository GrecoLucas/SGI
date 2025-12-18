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
    spongeloop: './src/assets/textures/coralloop2.mp4',
    spikeloop: './src/assets/textures/coralloop1.mp4',
    sand: './src/assets/textures/sand.jpg',
    wall: './src/assets/textures/wall.jpg',
};

export class TextureHelper {
    constructor() {
        this.textures = {};
        this.loadingPromises = {}; // Changed to object to track by ID
        this._pendingApplications = {}; // { textureId: [ { material, textureId, options } ] }
        this.loader = new THREE.TextureLoader();
        this._anisotropy = 4;

        // preload all known textures (skip videos to save memory)
        for (const [id, path] of Object.entries(TEXTURE_MAP)) {
            if (!path.endsWith('.mp4')) {
                this._load(id, path);
            }
        }
    }

    setAnisotropy(value) {
        const v = Math.max(1, value | 0);
        this._anisotropy = v;
        for (const tex of Object.values(this.textures)) {
            if (tex && 'anisotropy' in tex) {
                tex.anisotropy = v;
            }
        }
    }

    // simple loader: sets sensible defaults and resolves when ready
    _load(id, path) {
        if (this.loadingPromises[id]) return this.loadingPromises[id];

        if (path.endsWith('.mp4')) {
            const video = document.createElement('video');
            video.src = path;
            video.loop = true;
            video.muted = true;
            video.play();

            const texture = new THREE.VideoTexture(video);
            texture.minFilter = THREE.LinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.format = THREE.RGBFormat;

            this.textures[id] = texture;
            const p = Promise.resolve(texture);
            this.loadingPromises[id] = p;
            return p;
        }
        const p = new Promise((resolve, reject) => {
            this.loader.load(path, (texture) => {
                if (id === 'SkySphere') {
                    texture.wrapS = THREE.ClampToEdgeWrapping;
                    texture.wrapT = THREE.ClampToEdgeWrapping;
                } else {
                    texture.wrapS = THREE.RepeatWrapping;
                    texture.wrapT = THREE.RepeatWrapping;
                }

                texture.generateMipmaps = true;
                texture.minFilter = THREE.LinearMipmapLinearFilter;
                texture.magFilter = THREE.LinearFilter;
                texture.anisotropy = this._anisotropy;

                this.textures[id] = texture;
                resolve(texture);
            }, undefined, (err) => { console.warn('[TextureHelper] load error', id, err); reject(err); });
        });

        // when ready, apply queued requests for this texture
        p.then(() => {
            const pending = this._pendingApplications[id];
            if (Array.isArray(pending)) {
                for (const entry of pending) this._applyEntry(entry);
                delete this._pendingApplications[id];
            }
        }).catch(() => { });

        this.loadingPromises[id] = p;
        return p;
    }

    getTexture(id) { return this.textures[id] || null; }

    async waitForAllTextures() { await Promise.all(Object.values(this.loadingPromises)); return this.textures; }

    // central application logic kept minimal
    _applyEntry({ material, textureId, options = {} }) {
        const { bumpMap, bumpScale, displacementMap, displacementScale, displacementBias, repeat, colorSpace } = /** @type {any} */ (options || {});
        const main = this.getTexture(textureId);
        if (main) {
            material.map = main;
            if (repeat) {
                main.wrapS = main.wrapT = THREE.RepeatWrapping;
                main.repeat.set(repeat.x, repeat.y);
            }
            if (colorSpace !== undefined) {
                main.colorSpace = colorSpace;
            }
        }

        if (bumpMap) {
            const b = this.getTexture(bumpMap);
            if (b) material.bumpMap = b; else this._pushPending(bumpMap, { material, textureId: bumpMap, options: {} });
            if (bumpScale !== undefined) material.bumpScale = bumpScale;
        }

        if (displacementMap) {
            const d = this.getTexture(displacementMap);
            if (d) material.displacementMap = d; else this._pushPending(displacementMap, { material, textureId: displacementMap, options: {} });
            if (displacementScale !== undefined) material.displacementScale = displacementScale;
            if (displacementBias !== undefined) material.displacementBias = displacementBias;
        }

        material.needsUpdate = true;
    }

    _pushPending(textureId, entry) {
        if (!this._pendingApplications[textureId]) this._pendingApplications[textureId] = [];
        this._pendingApplications[textureId].push(entry);
    }

    // public API: request texture application; will apply immediately if loaded or enqueue
    applyTextureToMaterial(material, textureId, options = {}) {
        if (!material || !textureId) return;

        // If not loaded and not loading, trigger load
        if (!this.textures[textureId] && !this.loadingPromises[textureId]) {
            const path = TEXTURE_MAP[textureId];
            if (path) {
                this._load(textureId, path);
            }
        }

        const tex = this.getTexture(textureId);
        const entry = { material, textureId, options };
        if (tex) {
            this._applyEntry(entry);
            // if bump/displacement textures are missing, _applyEntry will have enqueued them
            return;
        }
        this._pushPending(textureId, entry);
    }
}
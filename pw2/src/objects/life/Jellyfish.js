import * as THREE from 'three';

class Jellyfish extends THREE.Object3D {
    constructor(textureHelper = null) {
        super();

        // geometry params
        this.segments = 32;
        this.baseRadius = 0.6;
        this.height = 1.4;

        // outer tentacles
        this.outerTentacleCount = Math.max(6, Math.round(12 + (Math.random() - 0.5) * 6)); // ~9-15
        this.outerTentacleLength = 1.6 + Math.random() * 0.8; // ~1.6-2.4 
        this.outerTentacleSegments = Math.max(6, Math.round(12 + (Math.random() - 0.5) * 6)); // ~9-15

        // inner tentacles 
        this.innerTentacleCount = Math.max(1, Math.round(2 + (Math.random() - 0.5) * 2)); // ~1-3
        this.innerTentacleLength = 2 + Math.random() * 1.5; // ~2.5-4.0
        this.innerTentacleSegments = Math.max(6, Math.round(20 + (Math.random() - 0.5) * 8)); // ~16-24

        // texture
        this.textureHelper = textureHelper;
        // Choose from a fixed palette of colors 
        const palettes = [
            { name: 'blue', h: 210 / 360, s: 0.65, l: 0.45 },
            { name: 'purple', h: 270 / 360, s: 0.65, l: 0.30 },
            { name: 'pink', h: 330 / 360, s: 0.70, l: 0.48 },
            { name: 'orange', h: 25 / 360, s: 0.75, l: 0.45 },
            { name: 'red', h: 10 / 360, s: 0.70, l: 0.40 },
            { name: "pink", h: 330 / 360, s: 0.70, l: 0.48 }
        ];

        const pal = palettes[Math.floor(Math.random() * palettes.length)];

        // small hue jitter for variety
        const jitter = (Math.random() - 0.5) * 0.03;
        const baseHue = (pal.h + jitter + 1.0) % 1.0;
        const outerHue = (baseHue + 0.06) % 1.0;
        const innerHue = (baseHue - 0.06 + 1.0) % 1.0;

        // derive slightly different saturation/lightness for body/outer/inner parts
        const baseColor = new THREE.Color().setHSL(baseHue, Math.min(1, pal.s), pal.l);
        const bodyColor = new THREE.Color().setHSL(baseHue, Math.min(1, pal.s), Math.min(1, pal.l + 0.08));
        const outerColor = new THREE.Color().setHSL(outerHue, Math.min(1, pal.s + 0.08), Math.min(1, pal.l + 0.06));
        const innerColor = new THREE.Color().setHSL(innerHue, Math.max(0, pal.s - 0.12), Math.max(0, pal.l - 0.12));

        // materials created in constructor for reuse
        this.domeMaterial = new THREE.MeshPhongMaterial({ color: baseColor, side: THREE.DoubleSide });
        this.bodyMaterial = new THREE.MeshPhongMaterial({ color: bodyColor, side: THREE.DoubleSide });
        this.innerTentacleMaterial = new THREE.MeshPhongMaterial({ color: innerColor, side: THREE.DoubleSide });
        this.outerTentacleMaterial = new THREE.MeshPhongMaterial({ color: outerColor, side: THREE.DoubleSide });
        if (textureHelper) textureHelper.applyTextureToMaterial(this.domeMaterial, 'Jellyfish');
        if (textureHelper) textureHelper.applyTextureToMaterial(this.bodyMaterial, 'Jellyfish');
        if (textureHelper) textureHelper.applyTextureToMaterial(this.innerTentacleMaterial, 'Jellyfish2');
        if (textureHelper) textureHelper.applyTextureToMaterial(this.outerTentacleMaterial, 'Jellyfish2');
        // Avoidance properties
        this.avoidanceRadius = 1.5;
        this.avoidanceHelper = null;

        // Set radius for BVH optimization
        this.userData.radius = 2.5;

        // build the parts
        this.buildBody();
        this.buildOutterTentacles();
        this.buildInnerTentacles();
        this.addAvoidanceHelper();
    }

    addAvoidanceHelper() {
        const geometry = new THREE.SphereGeometry(this.avoidanceRadius, 32, 32);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0.15,
            wireframe: false
        });
        const helper = new THREE.Mesh(geometry, material);

        helper.visible = false;
        this.avoidanceHelper = helper;
        this.add(helper);
    }

    updateAvoidanceHelper() {
        if (this.avoidanceHelper) {
            this.avoidanceHelper.geometry.dispose();
            this.avoidanceHelper.geometry = new THREE.SphereGeometry(this.avoidanceRadius, 32, 32);
        }
    }

    // Build the dome
    buildBody() {
        const radialSegments = this.segments;
        
        // Dome
        const domeGeo = new THREE.SphereGeometry(this.baseRadius * 0.95, radialSegments, Math.max(6, radialSegments / 2), 0, Math.PI * 2, 0, Math.PI / 2);
        const dome = new THREE.Mesh(domeGeo, this.domeMaterial);

        // Bottom dome part (ondulado / wavy skirt)
        const skirtHeight = this.height * 0.28; // height of the wavy skirt
        const skirtRadialSegs = Math.max(16, radialSegments * 2);
        const skirtHeightSegs = 6;
        
        // openEnded = true to avoid caps
        const skirtGeo = new THREE.CylinderGeometry(
            this.baseRadius * 0.95 * 0.98, // top radius (attach to rim)
            this.baseRadius * 0.95 * 1.05, // bottom radius (slightly flared)
            skirtHeight,
            skirtRadialSegs,
            skirtHeightSegs,
            true
        );

        // Displace vertices to create a wavy/undulating skirt
        const pos = skirtGeo.attributes.position;
        const count = pos.count;
        const waveCount = Math.max(6, Math.floor(this.segments * 0.8)); // number of waves around
        const radialAmp = this.baseRadius * 0.1; // radial amplitude
        const verticalAmp = skirtHeight * 0.20; // vertical amplitude 

        for (let i = 0; i < count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);

            // angle around the skirt
            const angle = Math.atan2(z, x);
            const v = (y + skirtHeight / 2) / skirtHeight;
            const w = Math.sin(angle * waveCount + v * Math.PI * 2);

            // radial displacement (move vertices in/out along radius)
            const r = Math.sqrt(x * x + z * z) || 1;
            const radialOffset = radialAmp * w * (0.5 + 0.5 * (1 - v)); 
            const nx = x + (x / r) * radialOffset;
            const nz = z + (z / r) * radialOffset;

            // vertical displacement (bend the skirt up/down)
            const ny = y - verticalAmp * w * Math.pow(v, 0.8);

            pos.setXYZ(i, nx, ny, nz);
        }

        skirtGeo.computeVertexNormals();

        const skirtMesh = new THREE.Mesh(skirtGeo, this.bodyMaterial);
        // position so the top of skirt aligns with dome rim 
        skirtMesh.position.y = -skirtHeight / 2 + 0.02;
        skirtMesh.castShadow = true;
        skirtMesh.receiveShadow = true;

        // group the body parts
        const group = new THREE.Group();
        group.add(dome);
        group.add(skirtMesh);

        this.add(group);
        this.body = group;
    }

    // Build a set of tentacles as simple tube geometries emanating from the bottom rim
    buildInnerTentacles() {
        const g = new THREE.Group();
        const count = Math.max(1, this.innerTentacleCount);
        const step = (Math.PI * 2) / count;
        for (let i = 0; i < count; i++) {
            const angle = i * step + (Math.random() - 0.5) * 0.35;
            const segs = Math.max(4, this.innerTentacleSegments);
            const pts = this.makeTentaclePoints({ angle, segs, startR: this.baseRadius * (0.06 + Math.random() * 0.06), endR: this.baseRadius * (0.35 + Math.random() * 0.5), length: this.innerTentacleLength * (0.9 + Math.random() * 0.3), phaseMult: 0.6, wobbleBase: 0.06, lateralBias: (Math.random() - 0.5) * 0.12 });
            const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, segs * 2), 0.012 + Math.random() * 0.02, 8, false), this.innerTentacleMaterial);
            mesh.castShadow = mesh.receiveShadow = false;
            g.add(mesh);
        }
        g.position.y = -this.height * 0.12; this.add(g); this.innerTentacles = g;
    }
    
    // Build a set of tentacles as simple tube geometries emanating from the bottom rim
    buildOutterTentacles() {
        const g = new THREE.Group();
        const count = this.outerTentacleCount; const step = (Math.PI * 2) / count;
        for (let i = 0; i < count; i++) {
            const angle = i * step + (Math.random() - 0.5) * 0.4;
            const segs = Math.max(6, this.outerTentacleSegments);
            const pts = this.makeTentaclePoints({ angle, segs, startR: this.baseRadius * (0.33 + Math.random() * 0.2), endR: this.baseRadius * (0.6 + Math.random() * 0.5), length: this.outerTentacleLength * (0.85 + Math.random() * 0.35), phaseMult: 0.8, wobbleBase: 0.12, lateralBias: (Math.random() - 0.5) * 0.18 });
            const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, segs * 2), 0.015 + Math.random() * 0.025, 8, false), this.outerTentacleMaterial);
            mesh.position.y = 0; g.add(mesh);
        }
        g.position.y = -this.height * 0.2; this.add(g); this.tentacles = g;
    }

    // helper to generate tentacle control points; options control randomness
    makeTentaclePoints({ angle = 0, segs = 12, startR = 0.2, endR = 0.6, length = 1.0, phaseMult = 0.7, wobbleBase = 0.08, lateralBias = 0.0 } = {}) {
        const pts = [];
        const basePhase = Math.random() * Math.PI * 2;
        for (let s = 0; s <= segs; s++) {
            const t = s / segs;
            const r = (startR + (endR - startR) * t) * (1 + (Math.random() - 0.5) * 0.05 * (1 - t));
            const wob = wobbleBase * (0.2 + t * 0.8);
            const ph = basePhase + t * Math.PI * (1 + Math.random() * phaseMult);
            const x = Math.cos(angle + lateralBias * t) * r * (1 + wob * Math.sin(ph));
            const z = Math.sin(angle + lateralBias * t) * r * (1 + wob * Math.cos(ph));
            const y = -t * length - 0.12 * Math.sin(t * Math.PI * 4 + basePhase) + (Math.random() - 0.5) * 0.03 * (1 - t);
            pts.push(new THREE.Vector3(x, y, z));
        }
        return pts;
    }


    // generic group updater: children wobble, rotation and radial offset
    updateTentacleGroup(group, opts = {}) {
        if (!group) return;
        const children = group.children;
        const count = Math.max(1, children.length);
        const step = (Math.PI * 2) / count;
        const amp = opts.amp;
        const freq = opts.freq;
        const phaseOffset = opts.phaseOffset || 0.0;
        const rotXmul = opts.rotXmul || 0.12;
        const rotZphase = opts.rotZphase || 0.5;
        const offsetScale = opts.offsetScale === undefined ? 1.0 : opts.offsetScale;

        for (let i = 0; i < count; i++) {
            const m = children[i];
            const angle = i * step;
            const phase = this._time * freq + i * phaseOffset;
            const w = Math.sin(phase);

            const radialDirX = Math.cos(angle);
            const radialDirZ = Math.sin(angle);
            const offset = -w * amp * offsetScale;
            m.position.x = radialDirX * offset;
            m.position.z = radialDirZ * offset;

            m.rotation.x = w * rotXmul;
            m.rotation.z = Math.cos(this._time * freq + angle * rotZphase) * 0.06;
        }
    }

    // tentacle animation update;
    update(delta = 0.016, options = {}) {
        const enabled = options.spinEnabled !== undefined ? options.spinEnabled : true;
        if (!enabled) return;

        // compact defaults
        const speed = options.spinSpeed !== undefined ? options.spinSpeed : 0.06;
        this._time = (this._time || 0) + delta;

        // outer tentacles
        this.updateTentacleGroup(this.tentacles, {
            amp: options.outerWobbleAmp !== undefined ? options.outerWobbleAmp : this.outerTentacleLength * 0.06,
            freq: options.outerWobbleFreq !== undefined ? options.outerWobbleFreq : speed * 0.4,
            phaseOffset: 0.1,
            rotXmul: 0.12,
            rotZphase: 0.5,
            offsetScale: 1.0
        });

        // inner tentacles (weaker motion)
        this.updateTentacleGroup(this.innerTentacles, {
            amp: options.innerWobbleAmp !== undefined ? options.innerWobbleAmp : this.innerTentacleLength * 0.01,
            freq: options.innerWobbleFreq !== undefined ? options.innerWobbleFreq : speed * 0.2,
            phaseOffset: 0.12,
            rotXmul: 0.2,
            rotZphase: 0.7,
            offsetScale: 0.5
        });

        this.movimentUpdate(delta);
    }

    movimentUpdate(delta = 0.016) {
        const enabled = true;
        if (!enabled) return;

        // parameters
        const driftRange = 0.4;    // range of vertical drift 
        const period = 80.0;         // seconds per full up/down cycle

        this._moveTime = (this._moveTime || 0) + delta;

        if (!this._moveDir) this._moveDir = new THREE.Vector3();
        // respects current orientation
        this._moveDir.set(0, 1, 0).applyQuaternion(this.quaternion).normalize();

        if (!this._baseMovePos) this._baseMovePos = this.position.clone();

        // desacelearation 
        const phase = (this._moveTime / Math.max(0.0001, period)) * Math.PI * 2;
        const desiredDrift = Math.sin(phase) * driftRange;

        if (this._moveOffset === undefined) this._moveOffset = 0;
        const lerpFactor = 1 - delta;
        this._moveOffset = THREE.MathUtils.lerp(this._moveOffset, desiredDrift, lerpFactor);

        const totalOffset = this._moveOffset;

        this.position.copy(this._baseMovePos).addScaledVector(this._moveDir, totalOffset);
    }
}

export { Jellyfish };
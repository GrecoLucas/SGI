import * as THREE from 'three';
import { MyVase } from './MyVase.js';
import { MyLamp } from './MyLamp.js';

class MyCabinet extends THREE.Object3D {

    constructor() {
        super();

        // overall cabinet size 
        this.width = 1.2;    // total width
        this.depth = 0.45;   // cabinet depth
        this.height = 0.9;   // total cabinet height

        // column widths 
        this.leftCol = 0.45;
        this.rightCol = this.width - this.leftCol - 0.02;

        // thickness of panels
        this.panelThickness = 0.02;

        // small params
        this.baseHeight = 0.05;

        // textures
        this.textureLoader = new THREE.TextureLoader();
        this.woodTex = this.textureLoader.load('./textures/cabinet.png');
        if (this.woodTex) {
            this.woodTex.wrapS = this.woodTex.wrapT = THREE.RepeatWrapping;
            this.woodTex.repeat.set(1, 1);
        }

        this.buildStructure();
        this.buildLeftDrawer();
        this.buildRightDrawer();
        this.buildShelves();
        this.buildVase();
        this.buildLamp();
    }

    makePanel(w, h, d, material) {
        const geom = new THREE.BoxGeometry(w, h, d);
        return new THREE.Mesh(geom, material);
    }

    buildStructure() {
        const mat = new THREE.MeshPhongMaterial({ map: this.woodTex, color: 0xE0CDAA, shininess: 10 });

        // outer box: left and right side panels
        const sideHeight = this.height;
        const sideDepth = this.panelThickness;

        const leftSide = this.makePanel(this.panelThickness, sideHeight, this.depth, mat);
        leftSide.position.set(-this.width / 2 + this.panelThickness / 2, sideHeight / 2, 0);
        this.add(leftSide);

        const rightSide = this.makePanel(this.panelThickness, sideHeight, this.depth, mat);
        rightSide.position.set(this.width / 2 - this.panelThickness / 2, sideHeight / 2, 0);
        this.add(rightSide);

        // top panel (with slight rounded look simulated by thin front/back top pieces)
        const top = this.makePanel(this.width, this.panelThickness, this.depth, mat);
        top.position.set(0, this.height - this.panelThickness / 2, 0);
        this.add(top);

        // bottom panel / plinth
        const bottom = this.makePanel(this.width, this.baseHeight, this.depth, mat);
        bottom.position.set(0, this.baseHeight / 2, 0);
        this.add(bottom);

        // back panel: make it slightly inset so interior faces align and avoid z-fighting with side panels
        const backWidth = this.width - 2 * this.panelThickness;
        const backHeight = this.height - this.baseHeight - this.panelThickness;
        const backDepth = this.panelThickness;
        const back = this.makePanel(backWidth, backHeight, backDepth, mat);
        // place back slightly in front of the very back to avoid intersection with side panels
        back.position.set(0, backHeight / 2 + this.baseHeight, -this.depth / 2 + backDepth / 2 + 0.01);
        this.add(back);
    }

    buildLeftDrawer() {
        const mat = new THREE.MeshPhongMaterial({ map: this.woodTex, color: 0xE0CDAA, shininess: 10 });

        // drawer (top of left column) - half width, meets right drawer at center
        const drawerH = 0.18;
        const drawerW = this.width / 2 - 0.05;
        const drawerD = this.depth - 0.06;

        const drawer = this.makePanel(drawerW, drawerH, drawerD, mat);
        drawer.position.set(-drawerW / 2, this.height - this.panelThickness - drawerH / 2, 0.03);
        this.add(drawer);

        // small handle on drawer
        const handleGeom = new THREE.BoxGeometry(0.18, 0.02, 0.02);
        const handleMat = new THREE.MeshPhongMaterial({ color: 0xCCCCCC });
        const handle = new THREE.Mesh(handleGeom, handleMat);
        handle.position.set(drawer.position.x, drawer.position.y, drawer.position.z + drawerD / 2 + 0.01);
        this.add(handle);
    }

    buildRightDrawer() {
        const mat = new THREE.MeshPhongMaterial({ map: this.woodTex, color: 0xE0CDAA, shininess: 10 });

        // drawer (top of right column) - half width, meets left drawer at center
        const drawerH = 0.18;
        const drawerW = this.width / 2 - 0.05;
        const drawerD = this.depth - 0.06;

        const drawer = this.makePanel(drawerW, drawerH, drawerD, mat);
        drawer.position.set(drawerW / 2, this.height - this.panelThickness - drawerH / 2, 0.03);
        this.add(drawer);

        // small handle on drawer
        const handleGeom = new THREE.BoxGeometry(0.18, 0.02, 0.02);
        const handleMat = new THREE.MeshPhongMaterial({ color: 0xCCCCCC });
        const handle = new THREE.Mesh(handleGeom, handleMat);
        handle.position.set(drawer.position.x, drawer.position.y, drawer.position.z + drawerD / 2 + 0.01);
        this.add(handle);
    }

    buildShelves() {
        const mat = new THREE.MeshPhongMaterial({ map: this.woodTex, color: 0xE0CDAA, shininess: 10 });
        // shelf sizes (leave small inset from sides and back)
        const shelfW = this.rightCol - 0.04;
        const shelfD = this.depth - 0.06;

        // X center of the shelf: left edge of right column + half shelf width
        const shelfX = -this.width / 2 + this.leftCol + shelfW / 2 + 0.02;

        const usableHeight = this.height - this.baseHeight - this.panelThickness - 0.06;

        // place two shelves: one upper, one lower
        const upperY = this.baseHeight + usableHeight * 0.66;
        const lowerY = this.baseHeight + usableHeight * 0.33;

        const upperShelf = this.makePanel(shelfW, this.panelThickness, shelfD, mat);
        upperShelf.position.set(shelfX, upperY, 0.02);
        this.add(upperShelf);

        const lowerShelf = this.makePanel(shelfW, this.panelThickness, shelfD, mat);
        lowerShelf.position.set(shelfX, lowerY, 0.02);
        this.add(lowerShelf);

        // small vertical divider to visually separate columns and align shelves
        const divider = this.makePanel(0.02, usableHeight, shelfD, mat);
        divider.position.set(-this.width / 2 + this.leftCol + 0.01, this.baseHeight + usableHeight / 2, 0.02);
        this.add(divider);
    }


    buildVase() {
        this.vase = new MyVase();

        const leftCenterX = -this.width / 2 + this.leftCol / 2 + 0.5;
        const vaseY = this.baseHeight + 0.76;
        const vaseZ = 0.05;

        this.vase.position.set(leftCenterX, vaseY, vaseZ);
        this.vase.scale.set(0.3, 0.3, 0.3);
        this.add(this.vase);
    }

    buildLamp() {
        this.lamp = new MyLamp();
        const rightCenterX = (this.width / 2 - this.rightCol / 2) -0.6;
        const lampY = this.baseHeight + 0.85;
        const lampZ = 0.04;
        this.lamp.position.set(rightCenterX, lampY, lampZ);
        this.lamp.scale.set(0.3, 0.3, 0.3);
        this.add(this.lamp);
    }
}

export { MyCabinet };

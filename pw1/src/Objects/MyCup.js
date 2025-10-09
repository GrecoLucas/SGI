import * as THREE from 'three';

class MyCup extends THREE.Object3D {
    constructor(hasCoffee = true, coffeePer = 1, cupColour = 0xff0000) {
        super();

        // Cup body (open top)
        const cupOuter = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.05, 0.15, 24, 1, true),
            new THREE.MeshPhongMaterial({ color: cupColour, side: THREE.DoubleSide })
        );
        cupOuter.position.set(0, 0, 0);

        // Cup bottom
        const cupBottom = new THREE.Mesh(
            new THREE.CircleGeometry(0.05, 24),
            new THREE.MeshPhongMaterial({ color: cupColour, side: THREE.DoubleSide })
        );
        cupBottom.rotation.x = -Math.PI / 2;
        cupBottom.position.y = -0.075; // bottom of the cup

        cupOuter.add(cupBottom);
        this.add(cupOuter);

        // Add coffee if needed
        if (hasCoffee && coffeePer > 0) {
            coffeePer = Math.max(0, Math.min(1, coffeePer));
            const coffeeHeight = -0.075 + 0.15 * coffeePer;

            const coffeeTextureUrl = new URL('../../textures/coffee_texture.png', import.meta.url).href;
            const coffeeTexture = new THREE.TextureLoader().load(coffeeTextureUrl);

            const coffee = new THREE.Mesh(
                new THREE.CircleGeometry(0.049, 24),
                new THREE.MeshPhongMaterial({
                    map: coffeeTexture,
                    side: THREE.DoubleSide
                })
            );
            coffee.rotation.x = -Math.PI / 2;
            coffee.position.y = coffeeHeight;

            cupOuter.add(coffee);
        }
    }
}

export { MyCup };
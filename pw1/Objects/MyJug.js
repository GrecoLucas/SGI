import * as THREE from 'three';

class MyJug extends THREE.Object3D {
    constructor() {
        super();

        // Body (open top)
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07, 0.11, 0.22, 32, 1, true),
            new THREE.MeshPhongMaterial({ color: 0xeeeeee, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
        );
        body.position.y = 0.11;
        this.add(body);

        // Bottom disk
        const bottom = new THREE.Mesh(
            new THREE.CircleGeometry(0.11, 32),
            new THREE.MeshPhongMaterial({ color: 0xeeeeee, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
        );
        bottom.position.y = 0;
        bottom.rotation.x = -Math.PI / 2;
        this.add(bottom);

        // Rim
        const rim = new THREE.Mesh(
            new THREE.TorusGeometry(0.07, 0.005, 16, 32),
            new THREE.MeshPhongMaterial({ color: 0xcccccc })
        );
        rim.position.y = 0.22;
        rim.rotation.x = Math.PI / 2;
        this.add(rim);

        // Handle
        const handle = new THREE.Mesh(
            new THREE.TorusGeometry(0.06, 0.012, 16, 100, Math.PI + Math.PI / 8),
            new THREE.MeshPhongMaterial({ color: 0xcccccc })
        );
        handle.position.set(-0.09, 0.13, 0);
        handle.rotation.z = Math.PI / 2 - Math.PI / 10;
        this.add(handle);

        // Coffee (cylinder to fill the jug)
        const coffeeHeight = 0.15;
        const coffee = new THREE.Mesh(
            new THREE.CylinderGeometry(0.069, 0.108, coffeeHeight, 32),
            new THREE.MeshPhongMaterial({ color: 0x6f4e37, side: THREE.DoubleSide })
        );
        coffee.position.y = coffeeHeight / 2;
        this.add(coffee);

        // Coffee top surface
        const coffeeTop = new THREE.Mesh(
            new THREE.CircleGeometry(0.069, 32),
            new THREE.MeshPhongMaterial({ color: 0x6f4e37, side: THREE.DoubleSide })
        );
        coffeeTop.position.y = coffeeHeight;
        coffeeTop.rotation.x = -Math.PI / 2;
        this.add(coffeeTop);
    }
}

export { MyJug };
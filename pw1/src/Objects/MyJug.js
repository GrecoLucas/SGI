import * as THREE from 'three';

class MyJug extends THREE.Object3D {
  constructor() {
    super();
    // dimensions
    this.bodyTopRadius = 0.07;
    this.bodyBottomRadius = 0.11;
    this.bodyHeight = 0.22;
    this.bodyRadialSegments = 32;
    this.bodyOpen = true;

    this.bottomRadius = this.bodyBottomRadius;
    this.bottomSegments = 32;

    this.rimRadius = 0.07;
    this.rimTube = 0.005;

    this.handleRadius = 0.06;
    this.handleTube = 0.012;
    this.handleAngle = Math.PI + Math.PI / 8;

    this.coffeeTopRadius = 0.079;
    this.coffeeBottomRadius = 0.108;
    this.coffeeHeight = 0.16;

    // materials
    this.glassMaterial = new THREE.MeshPhongMaterial({
      color: 0xeeeeee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5
    });

    this.metalMaterial = new THREE.MeshPhongMaterial({ color: 0xcccccc });
    this.coffeeMaterial = new THREE.MeshPhongMaterial({ color: 0x6f4e37, side: THREE.DoubleSide });

    // assemble: add returned meshes to this
    this.add(this.createBody());
    this.add(this.createBottom());
    this.add(this.createRim());
    this.add(this.createHandle());
    this.add(this.createCoffee());
    this.add(this.createCoffeeTop());
    this.add(this.createPoint());
  }

  createBody() {
    const geom = new THREE.CylinderGeometry(
      this.bodyTopRadius,
      this.bodyBottomRadius,
      this.bodyHeight,
      this.bodyRadialSegments,
      1,
      this.bodyOpen
    );
    const mesh = new THREE.Mesh(geom, this.glassMaterial);
    mesh.position.y = this.bodyHeight / 2;
    return mesh;
  }

  createBottom() {
    const geom = new THREE.CircleGeometry(this.bottomRadius, this.bottomSegments);
    const mesh = new THREE.Mesh(geom, this.glassMaterial);
    mesh.position.y = 0;
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  createRim() {
    const geom = new THREE.TorusGeometry(this.rimRadius, this.rimTube, 16, 32);
    const mesh = new THREE.Mesh(geom, this.metalMaterial);
    mesh.position.y = this.bodyHeight;
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  createHandle() {
    const geom = new THREE.TorusGeometry(this.handleRadius, this.handleTube, 16, 100, this.handleAngle);
    const mesh = new THREE.Mesh(geom, this.metalMaterial);
    mesh.position.set(-0.09, 0.13, 0);
    mesh.rotation.z = Math.PI / 2 - Math.PI / 10;
    return mesh;
  }

  createCoffee() {
    const geom = new THREE.CylinderGeometry(this.coffeeTopRadius, this.coffeeBottomRadius, this.coffeeHeight, 32);
    const mesh = new THREE.Mesh(geom, this.coffeeMaterial);
    mesh.position.y = this.coffeeHeight / 2;
    return mesh;
  }

  createCoffeeTop() {

    const coffeeTextureUrl = new URL('../../textures/coffee_texture.png', import.meta.url).href;
    const coffeeTexture = new THREE.TextureLoader().load(coffeeTextureUrl);

    const geom = new THREE.CircleGeometry(this.coffeeTopRadius, 32);
    const mat = new THREE.MeshPhongMaterial({ map: coffeeTexture });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.y = this.coffeeHeight + 0.001; // evitar z-fighting
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  createPoint() {
    const geom = new THREE.SphereGeometry(0.005, 16, 16);
    const mesh = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    mesh.position.set(0, 0, 0);
    return mesh;
  }
}

export { MyJug };

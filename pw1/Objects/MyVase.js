import * as THREE from 'three';

class MyVase extends THREE.Object3D {

    constructor() {
        super();

        // vase dimensions
        this.smallRadius = 0.2;
        this.largeRadius = 0.5;
        this.vaseHeight = 0.5;

        this.plantHeight = 1;
        this.vaseSegments = 32;
        this.plantSegments = 16;
        this.plantRadius = 0.3;

        // Textures (will be loaded once and reused)
        this.textureLoader = new THREE.TextureLoader();
        this.textures = {
            vase: this.textureLoader.load('./textures/vase.png'),
            soil: this.textureLoader.load('./textures/soil.png'),
            leaves: this.textureLoader.load('./textures/leaves.png'),
            wood: this.textureLoader.load('./textures/wood.png')
        };

        // Configure common texture params
        Object.values(this.textures).forEach(tex => {
            if (!tex) return;
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(1, 1);
        });

        this.buildVaseBody();
        this.buildSmallPlantTrunk();
        this.buildSmallPlantLeaves();
    }

    buildVaseBody() {
        // Corpo principal do vaso
        const bodyGeom = new THREE.CylinderGeometry(this.largeRadius, this.smallRadius, this.vaseHeight, this.vaseSegments);
        const bodyMat = new THREE.MeshPhongMaterial({
            map: this.textures.vase,
            shininess: 30
        });
        const bodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
        bodyMesh.position.y = this.vaseHeight / 2;
        this.add(bodyMesh);

        const soilGeom = new THREE.CylinderGeometry(this.largeRadius, this.smallRadius * 0.9, 0.1, this.vaseSegments);
        const soilMat = new THREE.MeshPhongMaterial({
            map: this.textures.soil,
            color: 0x654321
        });
        const soilMesh = new THREE.Mesh(soilGeom, soilMat);
        this.add(soilMesh);
        soilMesh.position.y = this.vaseHeight - 0.04;

        // Adicionar borda/rim no topo do vaso para melhor acabamento
        const rimGeom = new THREE.TorusGeometry(this.largeRadius, 0.03, 16, this.vaseSegments);
        const rimMat = new THREE.MeshPhongMaterial({
            map: this.textures.vase,
            shininess: 50
        });
        const rimMesh = new THREE.Mesh(rimGeom, rimMat);
        rimMesh.position.y = this.vaseHeight;
        rimMesh.rotation.x = Math.PI / 2;
        this.add(rimMesh);
    }

    buildSmallPlantTrunk() {
        const plantGeom = new THREE.CylinderGeometry(this.plantRadius / 4, this.plantRadius / 4, this.plantHeight, this.plantSegments);
        const plantMat = new THREE.MeshPhongMaterial({map: this.textures.wood,color: 0x8B4513});
        const plantMesh = new THREE.Mesh(plantGeom, plantMat);
        plantMesh.position.y = this.vaseHeight + this.plantHeight / 2;
        this.add(plantMesh);
    }

    buildSmallPlantLeaves() {
    const cubeSize = 0.2; 
    const leafTexture = this.textures.leaves;

        // Cores de verde estilo Minecraft
        const colors = [0x32CD32, 0x228B22, 0x2E8B57, 0x00AA00];

        // Criar copa esférica/arredondada de bonsai com grid de cubos
        const centerY = this.vaseHeight + this.plantHeight;

        for (let x = -2; x <= 2; x++) {
            for (let y = -1; y <= 2; y++) {
                for (let z = -2; z <= 2; z++) {
                    // Calcular distância do centro para criar forma esférica
                    const distance = Math.sqrt(x*x + y*y + z*z);
                    
                    if (distance <= 2.5 && Math.random() > 0.4 ) {
                        const color = colors[Math.floor(Math.random() * colors.length)];
                        
                        const leafGeom = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize);
                        const leafMaterial = new THREE.MeshPhongMaterial({
                            map: leafTexture,
                            color: color,
                        });
                        const leafMesh = new THREE.Mesh(leafGeom, leafMaterial);
                        
                        leafMesh.position.set(
                            x * cubeSize,
                            centerY + y * cubeSize,
                            z * cubeSize
                        );
                        
                        this.add(leafMesh);
                    }
                }
            }
        }
    }
}

export { MyVase };

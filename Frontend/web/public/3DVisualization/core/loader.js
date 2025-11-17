import { GLTFLoader } from 'GLTFLoader';
import * as THREE from 'three';

export class Loader {
    constructor() {
        this.gltfLoader = new GLTFLoader();
        this.textureLoader = new THREE.TextureLoader();
    }

    loadGLB(path) {
        return new Promise((resolve, reject) => {
            this.gltfLoader.load(
                path,
                (gltf) => resolve(gltf.scene),
                undefined,
                reject
            );
        });
    }
}

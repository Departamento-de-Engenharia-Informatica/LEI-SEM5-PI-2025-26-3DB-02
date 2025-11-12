// world/portScene.js
import * as THREE from 'three';
import { DockManager } from './dockManager.js';
import { VesselManager } from './vesselManager.js';
import { ContainerManager } from './containerManager.js';
import { WarehouseManager } from './warehouseManager.js';

export class PortScene {
    constructor(app) {
        this.app = app;
        const scene = app.scene;

        // Lighting
        scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        const sun = new THREE.DirectionalLight(0xffffff, 1.2);
        sun.position.set(200, 400, -200);
        sun.castShadow = true;
        scene.add(sun);

        // Managers
        this.dockManager = new DockManager(scene);
        // this.vesselManager = new VesselManager(scene);
        this.containerManager = new ContainerManager(scene);
        this.warehouseManager = new WarehouseManager(scene);

        this.init();
    }

    async init() {
        // Load vessels (optional)
        // await this.vesselManager.load('./assets/glb/vessels/cosco.glb', { x: 50, y: 0, z: -100 });

        // ---- Warehouses from layout ----
        /*
        const layout = [
            [2, 2, 2, 1, 1, 1],
            [2, 2, 2, 1, 1, 1],
            [2, 2, 2, 1, 1, 1],
            [2, 2, 2, 1, 1, 1],
            [2, 2, 2, 1, 1, 1],
            [1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1],
            [1, 3, 3, 1, 3, 3],
            [1, 1, 1, 1, 2, 2],
            [1, 1, 1, 1, 2, 2],
            [2, 2, 2, 2, 2, 1],
            [2, 2, 2, 2, 2, 1],
            [2, 2, 2, 2, 2, 1]
        ];
        */
        /*
        const layout = [
            [4, 4],
            [4,4]
        ];
        */
        
        const layout = [
            [4,4],
            [4,4],
            [4,4]
        ];
            

        await this.dockManager.loadFromLayout(layout, {
            cellSize: 80,
            height: 5,
            // You can narrow placement if needed, e.g. only place tiles where value === 1:
            // predicate: (v) => v === 1
            // default (v > 0) will place under both containers (1) and warehouses (2)
        });

        // Load warehouse
        await this.warehouseManager.loadFromLayout(layout, {
            cellSize: 80,
            rotatedCenterOffset: 0,
            paths: {
                wh5x3: './assets/warehouse/5x3Warehouse.glb',
                wh4x4: './assets/warehouse/4x4Warehouse.glb',
            },
        });

        // Load containers
        await this.containerManager.loadFromLayout(layout, {
            cellSize: 40,
            zFlip: true,
            baseFacing: Math.PI, // face +Z
            stackMax: 4,
            files: [
                './assets/containers/cosco.glb',
                './assets/containers/evergreen.glb',
                './assets/containers/hapag-lloyd.glb',
                './assets/containers/maersk.glb',
                './assets/containers/yang_ming.glb'
            ]
        });

    }
}

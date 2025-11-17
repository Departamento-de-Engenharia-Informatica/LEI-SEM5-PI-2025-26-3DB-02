// world/portScene.js
import * as THREE from 'three';
import { DockManager } from './dockManager.js';
import { ContainerManager } from './containerManager.js';
import { WarehouseManager } from './warehouseManager.js';
import { CraneManager } from './craneManager.js';
import { VesselManager } from './vesselManager.js';

export class PortScene

// world/portScene.js
export class PortScene {
    constructor(app, layout) {
        this.app = app;
        this.layout = layout;
        const scene = app.scene;
        
        // Lighting
        scene.add(new THREE.AmbientLight(0xffffff, 0.7));
        const sun = new THREE.DirectionalLight(0xffffff, 1.2);
        sun.position.set(200, 400, -200);
        sun.castShadow = true;
        scene.add(sun);
        
        // Managers
        this.craneManager = new CraneManager(scene);
        this.dockManager = new DockManager(scene);
        this.vesselManager = new VesselManager(scene);
        this.containerManager = new ContainerManager(scene);
        this.warehouseManager = new WarehouseManager(scene);

        this.init();
    }

    async init() {
        // ---- Warehouses from layout ----
        // Full test layout for ground, triangles, containers, warehouses, cranes, vessels
        const layout = [
            [ 'v','v',  0,   0,   0,   0,   0,   0,   'v', 'v',  0,   0 ],
            [ 'v','v',  0,   0,   0,   0,   0,   0,   'v', 'v',  0,   0 ],
            [ 'v','v','TDR','S', 'S',  3,  'S', 'S','TDL',   0, 'v', 'v' ],
            [ 'v','v',  2,   2, '4R','4R','4R',  2,   'S',   0, 'v', 'v' ],
            [ 'v','v',  2,   2, '4R','4R','4R',  2,   'S',   0, 'v', 'v' ],
            [ 'v','v',  2,   2,  2,    2,   2,  'S',  'S',   0, 'v', 'v' ],
            [ 'v','v',  2,   2,  2,    2,   2,   3,     3,   0, 'v', 'v' ],
            [ 'v','v',  2,   2,  2,    2,   2,  'S',  'S',   0, 'v', 'v' ],
            [ 'v','v','TUR', 3, 'S',  'S', 'S', 'S','TUL',   0, 'v', 'v' ],
            [ 'v','v',  0,   0,   0,   0,   0,   0,     0,   0, 'v', 'v' ],
            [ 'v','v',  0,   0,   0,   0,   0,   0,     0,   0, 'v', 'v' ],
            [ 'v','v',  0,   0,   0,   0,   0,   0,     0,   0, 'v', 'v' ],
            [  0,   0,  0,   0,   0,   0,   0,   0,     0,   0, 'v', 'v' ],
            [  0,   0,  0,   0,   0,   0,   0,   0,     0,   0, 'v', 'v' ],
            [ 'v','v','v', 'v', 'v', 'v', 'v', 'v',   'v', 'v', 'v', 'v' ],
            [ 'v','v','v', 'v', 'v', 'v', 'v', 'v',   'v', 'v', 'v', 'v' ]
        ];



        /*
         const layout = [
             [2, 2, 2, 'S', 3, 'TDL', 'v', 'v'],
             [2, 2, 2, 'S', 'S', 3, 'v', 'v'],
             [2, 2, 2, 'S', 'S', 3, 'v', 'v'],
             [2, 2, 2, 'S', 'S', 3, 'v', 'v'],
             [2, 2, 2, 'S', 'S', 'S', 'v', 'v'],
             [4, 4, 4, 'S', 'S', 'S', 'v', 'v'],
             ['S', 4, 4, 'S', 'S', 'S', 'v', 'v'],
             ['S', 4, 4, 'S', 3, 3, 'v', 'v'],
             [3, 4, 4, 'S', 2, 2, 'v', 'v'],
             ['S', 'S', 'S', 'S', 2, 2, 'v', 'v'],
             [2, 2, 2, 2, 2, 'S', 'v', 'v'],
             [2, 2, 2, 2, 2, 'S', 'v', 'v'],
             [2, 2, 2, 2, 2, 'TUL', 0, 0]
         ];*/
        
        /*
        const layout = [
            [4,4],
            [4,4]
        ];
        */
        /*
        
        const layout = [
            [1, 1, 1, 1, 4, 4],
            [1, 4, 4, 1, 4, 4],
            [1, 4, 4, 1, 4, 4],
            [1, 4, 4, 1, 1, 1]
        ];
        */
        /*
        const layout = [
            ['S','TDL'],
            ['S','S']
        ];*/

        // Load dock ground
        await this.dockManager.loadFromLayout(layout, {
            cellSize: 80,
            height: 5,
            // You can narrow placement if needed, e.g. only place tiles where value === 1:
            // predicate: (v) => v === 1
            // default (v > 0) will place under both containers (1) and warehouses (2)
        });

        // Load crane
        await this.craneManager.loadFromLayout(layout, {
            cellSize: 80,
            yOffset: 0,
            baseFacing: 0,
            rotationY: 1.56,
            scale: 1.0,
            // predicate: v => v === 3, // default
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

        await this.containerManager.loadFromLayout(layout, {
            cellSize: 80,
            innerXGap: 22,
            innerZGap: 12,
            baseFacing: Math.PI/2
        });
        
        // Load vessel
        await this.vesselManager.loadFromLayout(layout, {
            cellSize: 80,
            yOffset: -80,
            rotationOffset: Math.PI,
            scale: 10
        });

    }
}

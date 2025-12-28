// world/portScene.js
import * as THREE from 'three';
import { DockManager } from './dockManager.js';
import { ContainerManager } from './containerManager.js';
import { WarehouseManager } from './warehouseManager.js';
import { CraneManager } from './craneManager.js';
import { VesselManager } from './vesselManager.js';

export class PortScene {
  constructor(app, layout, user, storageAreas, vesselVisits, resources, dock, texturesConfig, color, vessels) {
    this.app = app;

    this.layout = layout;
    this.user = user;
    this.texturesConfig = texturesConfig;
    this.color = color;
    this.storageAreas = storageAreas;
    this.vesselVisits = vesselVisits;
    this.resources = resources;
    this.dock = dock;
    this.vessels = vessels;

    const scene = app.scene;

    // Managers
    this.craneManager = new CraneManager(scene);
    this.dockManager = new DockManager(scene);
    this.vesselManager = new VesselManager(scene);
    this.containerManager = new ContainerManager(scene);
    this.warehouseManager = new WarehouseManager(scene);

    this.init(layout, texturesConfig, color, storageAreas, resources, vesselVisits, dock, vessels);
  }

  async init(layout, texturesConfig, color, storageAreas, resources, vesselVisits, dock) {
    /*
    const texturesConfig = {
      dock: {
        colorMap: 'textures/color/StoneBricks.jpg',
        roughnessMap: 'textures/roughness/StoneBricks.jpg',
        normalMap: 'textures/normal/StoneBricks.png',
        material: { roughness: 0.9, metalness: 0.1 }
      }
    };
    */

    // Example layouts kept for reference
    /*
    const positions = [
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
    */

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
    ];
    */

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
    ];
    */

    console.log('Color Tint before loadFromLayout:', color);

    // Dock ground
    await this.dockManager.loadFromLayout(
      layout,
      {
        cellSize: 80,
        height: 5,
        textures: texturesConfig,
        colorTint: color
      },
      dock
    );

    console.log(layout);

    // Cranes
    await this.craneManager.loadFromLayout(
      layout,
      {
        cellSize: 80,
        yOffset: 0,
        scale: 1,
        qcScale: 1,
        ycScale: 0.003,
        qcRotationY: Math.PI / 2,
        qcOffset: 0
      },
      resources
    );

    // Warehouses
    await this.warehouseManager.loadFromLayout(
      layout,
      {
        cellSize: 80,
        rotatedCenterOffset: 0,
        paths: {
          wh5x3: './assets/warehouse/5x3Warehouse.glb',
          wh4x4: './assets/warehouse/4x4Warehouse.glb'
        }
      },
      storageAreas
    );

    // Containers
    await this.containerManager.loadFromLayout(
      layout,
      {
        cellSize: 80,
        innerXGap: 22,
        innerZGap: 12,
        baseFacing: Math.PI / 2
      },
      resources
    );

    // Vessels
    await this.vesselManager.loadFromLayout(
      layout,
      {
        cellSize: 80,
        yOffset: -80,
        rotationOffset: Math.PI,
        scale: 10,
        vesselVisits: this.vesselVisits,
        vessels: this.vessels
      },
      vesselVisits
    );

    // Enable shadows on all meshes after everything is loaded
    this.enableShadows();
  }

  enableShadows() {
    const scene = this.app.scene;

    scene.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    console.log('Shadows enabled on meshes');
  }
}

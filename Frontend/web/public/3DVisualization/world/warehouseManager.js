// world/warehouseManager.js
import * as THREE from 'three';
import {Loader} from '../core/loader.js';

export class WarehouseManager {
  constructor(scene) {
    this.scene = scene;
    this.loader = new Loader();
    this.warehouses = [];
    this.models = {}; // cache
  }

  async loadFromLayout(layout, options = {}, storageAreas) {
    const cellSize = options.cellSize ?? 40;
    const baseFacing = options.baseFacing ?? 0;      // yaw for the 5x3 orientation
    // Default TRUE so row 0 maps toward -Z (in front of a camera at +Z looking at origin)
    const zFlip = options.zFlip ?? true;

    const paths = {
      wh5x3: options.paths?.wh5x3 ?? './assets/warehouse/5x3Warehouse.glb',
      wh2x2: options.paths?.wh2x2 ?? './assets/warehouse/2x2Warehouse.glb',
    };

    // Preload once
    this.models.wh5x3 = this.models.wh5x3 || await this.loader.loadGLB(paths.wh5x3);
    this.models.wh2x2 = this.models.wh2x2 || await this.loader.loadGLB(paths.wh2x2);
    Object.values(this.models).forEach(m =>
      m.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true))
    );

    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;
    if (!rows || !cols) {
      console.warn('⚠️ Empty layout for warehouses.');
      return {center: new THREE.Vector3()};
    }

    // Try 5x3 (no rot), 3x5 (same model rotated 90° but still facing forward), then 2x2
    const shapes = [
      {w: 5, h: 3, model: 'wh5x3', rotY: baseFacing + Math.PI / 2},
      {w: 3, h: 5, model: 'wh5x3', rotY: baseFacing},
      {w: 2, h: 2, model: 'wh2x2', rotY: baseFacing},
    ];

    const used = Array.from({length: rows}, () => Array(cols).fill(false));
    const halfCols = (cols - 1) / 2;
    const halfRows = (rows - 1) / 2;

    const canFit = (r, c, w, h) => {
      if (r + h > rows || c + w > cols) return false;
      for (let rr = r; rr < r + h; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          if (used[rr][cc]) return false;
          if (layout[rr][cc] !== 2) return false;
        }
      }
      return true;
    };

    const markUsed = (r, c, w, h) => {
      for (let rr = r; rr < r + h; rr++)
        for (let cc = c; cc < c + w; cc++)
          used[rr][cc] = true;
    };

    const placed = [];
    const place = (model, r, c, w, h, rotY) => {
      const clone = model.clone(true);

      clone.traverse(child => {
        if (child.isMesh) {
          if (Array.isArray(child.material)) {
            child.material = child.material.map(m => m.clone());
          }
          else if (child.material) {
            child.material = child.material.clone();
          }
        }
      });

      // center of matched rectangle in grid space
      const centerCol = c + (w - 1) / 2;
      const centerRow = r + (h - 1) / 2;

      // grid -> world
      const x = (centerCol - halfCols) * cellSize;
      // If zFlip=true, row 0 -> -Z (front); else row 0 -> +Z
      const z = (zFlip ? (centerRow - halfRows) : (halfRows - centerRow)) * cellSize;

      clone.position.set(x, 0, z);
      clone.rotation.y = rotY || 0;

      clone.userData.selectable = true;
      clone.userData.type = 'Warehouse';
      clone.name = `Warehouse ${w}x${h} @ (${r}, ${c})`;
      const whData = storageAreas[placed.length];
      if (whData && whData.type?.toLowerCase() === 'warehouse') {
        clone.userData.id = whData.id;
        clone.userData.info = whData;
        clone.name = whData.complementaryInformation ?? clone.name;
      } else {
        clone.userData.info = {};
      }

      this.scene.add(clone);
      this.warehouses.push(clone);
      placed.push(new THREE.Vector3(x, 0, z));
      console.log(`🏭 Placed ${w}x${h} at (${x.toFixed(1)}, 0, ${z.toFixed(1)}) rotY=${(rotY || 0).toFixed(2)}`);
    };

    // sliding-window scan; place centered on matched rectangle
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (const s of shapes) {
          if (canFit(r, c, s.w, s.h)) {
            place(this.models[s.model], r, c, s.w, s.h, s.rotY);
            markUsed(r, c, s.w, s.h);
            break;
          }
        }
      }
    }

    // average center of placed warehouses (useful to retarget camera)
    const center = new THREE.Vector3();
    if (placed.length) {
      for (const p of placed) center.add(p);
      center.multiplyScalar(1 / placed.length);
    }

    console.log(`✅ Warehouses placed: ${this.warehouses.length}`);
    return {center};
  }
}

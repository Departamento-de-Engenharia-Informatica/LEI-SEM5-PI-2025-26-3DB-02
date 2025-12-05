// world/vesselManager.js
import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class VesselManager {
  constructor(scene, path = './assets/ships/container_ship_2.glb') {
    this.scene = scene;
    this.loader = new Loader();
    this.path = path;
    this.template = null;   // loaded vessel GLB
    this.placed = [];
  }

  // Old direct-load helper (you can still use it manually if you want)
  async load(path, position = { x: 0, y: 0, z: 0 }, rotationY = 0, scale = 1) {
    try {
      const ship = await this.loader.loadGLB(path ?? this.path);
      ship.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
      ship.position.set(position.x, position.y, position.z);
      ship.rotation.y = rotationY;
      ship.scale.set(scale, scale, scale);
      this.scene.add(ship);
      console.log('✅ Vessel loaded (manual):', path ?? this.path);
    } catch (err) {
      console.error('❌ Failed to load vessel (manual):', err);
    }
  }

  /**
   * Places vessels based on continuous 12×2 or 2×12 blocks of 'v'/'V'
   * in the layout. The side (top/bottom/left/right) is inferred from
   * where the block is located (left/right half, top/bottom half).
   *
   * @param {any[][]} layout
   * @param {object} options
   * @param {number}  [options.cellSize=80]
   * @param {number}  [options.yOffset=0]
   * @param {number}  [options.rotationOffset=0] - extra rotation applied to all vessels
   * @param {number}  [options.scale=1]
   */
  async loadFromLayout(layout, options = {}, vesselVisits) {
    const cellSize    = options.cellSize ?? 80;
    const yOffset     = options.yOffset ?? 0;
    const rotOffset   = options.rotationOffset ?? 0;
    const scale       = options.scale ?? 1;

    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;
    if (!rows || !cols) {
      console.warn('⚠️ VesselManager: empty layout.');
      return;
    }

    const isV = (v) => typeof v === 'string' && v.toLowerCase() === 'v';

    // Will hold: { side:'top'|'bottom'|'left'|'right', r0, c0, rows, cols }
    const berths = [];

    // Precompute for side inference
    const halfCols = (cols - 1) / 2;
    const halfRows = (rows - 1) / 2;

    // ---------- Find ALL vertical 12×2 blocks of 'v' anywhere ----------
    if (rows >= 12 && cols >= 2) {
      for (let r0 = 0; r0 <= rows - 12; r0++) {
        for (let c0 = 0; c0 <= cols - 2; c0++) {
          let ok = true;
          for (let k = 0; k < 12; k++) {
            if (!isV(layout[r0 + k][c0]) || !isV(layout[r0 + k][c0 + 1])) {
              ok = false;
              break;
            }
          }
          if (ok) {
            // center column of the 2-column strip
            const centerCol = c0 + 0.5;
            const side = centerCol >= halfCols ? 'right' : 'left';

            berths.push({ side, r0, c0, rows: 12, cols: 2 });
          }
        }
      }
    }

    // ---------- Find ALL horizontal 2×12 blocks of 'v' anywhere ----------
    if (rows >= 2 && cols >= 12) {
      for (let r0 = 0; r0 <= rows - 2; r0++) {
        for (let c0 = 0; c0 <= cols - 12; c0++) {
          let ok = true;
          for (let k = 0; k < 12; k++) {
            if (!isV(layout[r0][c0 + k]) || !isV(layout[r0 + 1][c0 + k])) {
              ok = false;
              break;
            }
          }
          if (ok) {
            // center row of the 2-row strip
            const centerRow = r0 + 0.5;
            const side = centerRow <= halfRows ? 'top' : 'bottom';

            berths.push({ side, r0, c0, rows: 2, cols: 12 });
          }
        }
      }
    }

    if (!berths.length) {
      console.warn('⚠️ VesselManager: no 12×2 or 2×12 "v" block found in layout.');
      return;
    }

    console.log('🔍 VesselManager: candidate berths found:', berths);

    // ---------- Load vessel GLB once ----------
    if (!this.template) {
      try {
        const glb = await this.loader.loadGLB(this.path);
        glb.traverse(obj => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        this.template = glb;
      } catch (err) {
        console.error('❌ VesselManager: failed to load vessel GLB:', this.path, err);
        return;
      }
    }

    // Center grid around origin like DockManager
    // (row 0 at top → negative Z)
    // NOTE: halfCols/halfRows already computed above.
    const baseYawBySide = {
      top:    Math.PI,       // +X
      right:  Math.PI / 2,   // +Z
      bottom: 0,             // -X
      left:  -Math.PI / 2    // -Z
    };

    let placedCount = 0;

    for (const berth of berths) {
      const { side, r0, c0, rows: bh, cols: bw } = berth;

      // center index in grid coordinates (row/col)
      let centerRow = r0 + bh / 2 - 0.5;
      let centerCol = c0 + bw / 2 - 0.5;

      const pull = 0; // how many cells "out" towards the water

      if (side === 'top')    centerRow -= pull;
      if (side === 'bottom') centerRow += pull;
      if (side === 'left')   centerCol -= pull;
      if (side === 'right')  centerCol += pull;


      const placed = [];

      // world position
      const x = (centerCol - halfCols) * cellSize;
      const z = (centerRow - halfRows) * cellSize;
      const y = yOffset;

      const yawBase = baseYawBySide[side] ?? 0;
      const yaw = yawBase + rotOffset;

      const ship = this.template.clone(true);
      ship.traverse(child => {
        if (child.isMesh) {
          if (Array.isArray(child.material)) {
            child.material = child.material.map(m => m.clone());
          }
          else if (child.material) {
            child.material = child.material.clone();
          }
        }
      });
      ship.position.set(x, y, z);
      ship.rotation.y = yaw;
      ship.scale.set(scale, scale, scale);

      ship.userData.selectable = true;
      ship.userData.type = 'Vessel';
      ship.name = `Vessel (${side}) @ (${r0}, ${c0})`;
      const whData = vesselVisits[placed.length];
      if (whData) {
        ship.userData.id = whData.vesselId;
        ship.userData.info = whData;
        ship.name = whData.complementaryInformation ?? ship.name;
      } else {
        console.warn(
          `⚠️ VesselManager: missing vesselVisits data for berth #${placed.length}`,
          berth
        );
        // optionally skip adding this ship or keep default name/id
        ship.userData.id = null;
        ship.userData.info = null;
      }


      this.scene.add(ship);
      this.placed.push(ship);
      placedCount++;

      console.log(
        `🚢 Vessel placed on ${side} side at (row~${centerRow.toFixed(2)}, col~${centerCol.toFixed(2)}) ` +
        `→ world (x=${x.toFixed(1)}, z=${z.toFixed(1)}), yaw=${yaw.toFixed(2)}`
      );
    }

    console.log(`✅ Vessels placed from layout: ${placedCount} berth(s) found.`);
  }
}

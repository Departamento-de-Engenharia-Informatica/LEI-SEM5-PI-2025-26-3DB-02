// world/craneManager.js
import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class CraneManager {
  constructor(
    scene,
    qcPath = './assets/crane/crane.glb',
    ycPath = './assets/crane/yardcrane.glb'
  ) {
    this.scene = scene;
    this.loader = new Loader();
    this.qcPath = qcPath;     // Quay crane model path
    this.ycPath = ycPath;     // Yard crane model path

    this.qcTemplate = null;
    this.ycTemplate = null;

    this.placed = [];
  }

  /**
   * Layout rules:
   *  - "QC" = Quay Crane
   *      • Can be anywhere.
   *      • We choose a side where the 6-cell front band (3+3) is all water/empty/vessel.
   *  - "YC" = Yard Crane
   *      • Must NOT be on the outer border of the grid (so it's “inside” the dock/yard).
   *
   * Config options:
   *  - cellSize      (default 80)
   *  - yOffset       (default 0)
   *  - scale         (default 1, base scale for both types)
   *  - qcScale       (default = scale)
   *  - ycScale       (default = scale)
   *  - qcOffset      (default 0, measured in *cells*, pushes QC outward from dock edge)
   *  - rotationY     (default 0, global rotation offset in radians)
   *  - qcRotationY   (default = rotationY, extra offset for QC)
   *  - ycRotationY   (default = rotationY, extra offset for YC)
   */
  async loadFromLayout(layout, options = {}, resources) {
    const {
      cellSize = 80,
      yOffset = 0,
      scale = 1,
      qcScale = scale,
      ycScale = scale,
      qcOffset = 0,       // in cells: 0 = center of QC cell, >0 = pushed "over the water"
      rotationY = 0,      // global rotation offset
      qcRotationY = rotationY, // extra rotation for quay cranes
      ycRotationY = rotationY  // extra rotation for yard cranes
    } = options;

    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;
    if (!rows || !cols) {
      console.warn('⚠️ CraneManager: empty layout.');
      return;
    }

    // WATER / FREE AREA / VESSEL → valid in QC front zone
    const isWaterOrVessel = v =>
      v === 0 || v === null || v === 'v' || v === 'V';

    // Simple grid-border check (for YC rule)
    const isBorder = (r, c) =>
      r === 0 || r === rows - 1 || c === 0 || c === cols - 1;

    /**
     * Check 6-cell band in front of (r, c) for a given side.
     * All 6 must be water/vessel/empty (or out-of-bounds).
     */
    const checkQCFront = (r, c, side) => {
      let coords = [];

      if (side === 'top') {
        coords = [
          [r - 1, c - 1], [r - 1, c], [r - 1, c + 1],
          [r - 2, c - 1], [r - 2, c], [r - 2, c + 1]
        ];
      } else if (side === 'bottom') {
        coords = [
          [r + 1, c - 1], [r + 1, c], [r + 1, c + 1],
          [r + 2, c - 1], [r + 2, c], [r + 2, c + 1]
        ];
      } else if (side === 'left') {
        coords = [
          [r - 1, c - 1], [r, c - 1], [r + 1, c - 1],
          [r - 1, c - 2], [r, c - 2], [r + 1, c - 2]
        ];
      } else if (side === 'right') {
        coords = [
          [r - 1, c + 1], [r, c + 1], [r + 1, c + 1],
          [r - 1, c + 2], [r, c + 2], [r + 1, c + 2]
        ];
      }

      for (const [rr, cc] of coords) {
        if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) {
          // Out of bounds = treated as water
          continue;
        }
        if (!isWaterOrVessel(layout[rr][cc])) {
          return false;
        }
      }
      return true;
    };

    /**
     * Try all 4 sides and return the first side that has
     * a valid 6-cell water/vessel front band.
     */
    const findQCOrientation = (r, c) => {
      const sides = ['top', 'bottom', 'left', 'right'];
      for (const side of sides) {
        if (checkQCFront(r, c, side)) {
          return side;
        }
      }
      return null;
    };

    // ---------------------------------------
    // Load models (once per manager)
    // ---------------------------------------
    if (!this.qcTemplate) {
      try {
        const glb = await this.loader.loadGLB(this.qcPath);
        glb.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
        this.qcTemplate = glb;
      } catch (e) {
        console.error('❌ Failed to load QC model:', this.qcPath, e);
      }
    }

    if (!this.ycTemplate) {
      try {
        const glb = await this.loader.loadGLB(this.ycPath);
        glb.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
        this.ycTemplate = glb;
      } catch (e) {
        console.error('❌ Failed to load YC model:', this.ycPath, e);
      }
    }

    const halfCols = (cols - 1) / 2;
    const halfRows = (rows - 1) / 2;

    let qcCount = 0;
    let ycCount = 0;

    // ---------------------------------------------------
    // MAIN LOOP
    // ---------------------------------------------------
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = layout[r][c];
        if (v !== 'QC' && v !== 'YC') continue;

        // Base position at the center of the cell
        let x = (c - halfCols) * cellSize;
        let z = (r - halfRows) * cellSize;

        // ===========================
        // QUAY CRANE (QC)
        // ===========================
        if (v === 'QC') {
          if (!this.qcTemplate) continue;

          const side = findQCOrientation(r, c);
          if (!side) {
            console.log(
              `⚠️ QC at (row=${r}, col=${c}) skipped: no side has 6 water/vessel cells in front.`
            );
            continue;
          }

          // Yaw depending on chosen side
          let yaw = 0;
          if (side === 'top')    yaw = Math.PI;
          if (side === 'bottom') yaw = 0;
          if (side === 'left')   yaw = -Math.PI / 2;
          if (side === 'right')  yaw =  Math.PI / 2;

          // Apply configuration-based rotation offset
          yaw += qcRotationY;

          // Optional OUTWARD offset in front of the dock (in cells)
          if (qcOffset !== 0) {
            const delta = qcOffset * cellSize;
            if (side === 'top')    z -= delta; // move further "up" (more negative Z)
            if (side === 'bottom') z += delta; // move further "down"
            if (side === 'left')   x -= delta; // move further "left"
            if (side === 'right')  x += delta; // move further "right"
          }
          const placed = [];

          const crane = this.qcTemplate.clone(true);
          crane.traverse(child => {
            if (child.isMesh) {
              if (Array.isArray(child.material)) {
                child.material = child.material.map(m => m.clone());
              } else if (child.material) {
                child.material = child.material.clone();
              }
            }
          });
          crane.position.set(x, yOffset, z);
          crane.rotation.y = yaw;
          crane.scale.set(qcScale, qcScale, qcScale);

          crane.userData.selectable = true;
          crane.userData.type = 'Quay Crane';
          crane.name = `QC @ (${r}, ${c}) - ${side}`;
          const whData = resources[placed.length];

          if (whData && whData.resourceType?.toLowerCase().includes("crane")) {
            crane.userData.id = whData.id;
            crane.userData.info = whData;
            crane.name = whData.complementaryInformation ?? crane.name;
          } else {
            crane.userData.info = {};
          }


          this.scene.add(crane);

          this.placed.push(crane);
          qcCount++;
          continue;
        }

        // ===========================
        // YARD CRANE (YC)
        // ===========================
        if (v === 'YC') {
          if (!this.ycTemplate) continue;

          // Must NOT be on the outer border
          if (isBorder(r, c)) {
            console.log(
              `⚠️ YC at (row=${r}, col=${c}) skipped: on border (only inside cells allowed).`
            );
            continue;
          }
          const placed = [];

          const crane = this.ycTemplate.clone(true);
          crane.traverse(child => {
            if (child.isMesh) {
              if (Array.isArray(child.material)) {
                child.material = child.material.map(m => m.clone());
              } else if (child.material) {
                child.material = child.material.clone();
              }
            }
          });
          crane.position.set(x, yOffset, z);

          // Apply YC rotation from config
          crane.rotation.y = ycRotationY;

          crane.scale.set(ycScale, ycScale, ycScale);

          crane.userData.selectable = true;
          crane.userData.type = 'Yard Crane';
          crane.name = `YC @ (${r}, ${c})`;
          const whData = resources[placed.length];

          if (whData && whData.resourceType?.toLowerCase().includes("crane")) {
            crane.userData.id = whData.id;
            crane.userData.info = whData;
            crane.name = whData.complementaryInformation ?? crane.name;
          } else {
            crane.userData.info = {};
          }



          this.scene.add(crane);
          this.placed.push(crane);
          ycCount++;
        }
      }
    }

    console.log(
      `✅ QC placed: ${qcCount} (qcScale=${qcScale}, qcOffset=${qcOffset} cells, qcRotationY=${qcRotationY})`
    );
    console.log(
      `✅ YC placed: ${ycCount} (ycScale=${ycScale}, ycRotationY=${ycRotationY})`
    );
  }
}

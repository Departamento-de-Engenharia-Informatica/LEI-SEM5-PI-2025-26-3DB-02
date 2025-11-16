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
     * Places vessels on the OUTER edges of a layout,
     * but only if there is a continuous 12×2 (or 2×12) block of 'v'/'V'.
     *
     * Example layout (12 rows × 8 cols, right side 12×2 vertical strip of 'v'):
     *
     *   [ ..., 'v','v' ]
     *   [ ..., 'v','v' ]
     *   ...
     *   [ ..., 'v','v' ]
     *
     * One vessel will be placed centered on that strip, on the water side.
     *
     * @param {any[][]} layout
     * @param {object} options
     * @param {number}  [options.cellSize=80]
     * @param {number}  [options.yOffset=0]
     * @param {number}  [options.rotationOffset=0] - extra rotation applied to all vessels
     * @param {number}  [options.scale=1]
     */
    async loadFromLayout(layout, options = {}) {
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

        const berths = []; // { side:'top'|'bottom'|'left'|'right', r0, c0, rows, cols }

        // ---------- Find 12×2 or 2×12 blocks of 'v' on each edge ----------

        // RIGHT side: vertical 12×2, last two columns
        if (cols >= 2 && rows >= 12) {
            let found = false;
            const c0 = cols - 2;
            for (let r0 = 0; r0 <= rows - 12 && !found; r0++) {
                let ok = true;
                for (let k = 0; k < 12; k++) {
                    if (!isV(layout[r0 + k][c0]) || !isV(layout[r0 + k][c0 + 1])) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    berths.push({ side: 'right', r0, c0, rows: 12, cols: 2 });
                    found = true;
                }
            }
        }

        // LEFT side: vertical 12×2, first two columns
        if (cols >= 2 && rows >= 12) {
            let found = false;
            const c0 = 0;
            for (let r0 = 0; r0 <= rows - 12 && !found; r0++) {
                let ok = true;
                for (let k = 0; k < 12; k++) {
                    if (!isV(layout[r0 + k][c0]) || !isV(layout[r0 + k][c0 + 1])) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    berths.push({ side: 'left', r0, c0, rows: 12, cols: 2 });
                    found = true;
                }
            }
        }

        // TOP side: horizontal 2×12, first two rows
        if (rows >= 2 && cols >= 12) {
            let found = false;
            const r0 = 0;
            for (let c0 = 0; c0 <= cols - 12 && !found; c0++) {
                let ok = true;
                for (let k = 0; k < 12; k++) {
                    if (!isV(layout[r0][c0 + k]) || !isV(layout[r0 + 1][c0 + k])) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    berths.push({ side: 'top', r0, c0, rows: 2, cols: 12 });
                    found = true;
                }
            }
        }

        // BOTTOM side: horizontal 2×12, last two rows
        if (rows >= 2 && cols >= 12) {
            let found = false;
            const r0 = rows - 2;
            for (let c0 = 0; c0 <= cols - 12 && !found; c0++) {
                let ok = true;
                for (let k = 0; k < 12; k++) {
                    if (!isV(layout[r0][c0 + k]) || !isV(layout[r0 + 1][c0 + k])) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    berths.push({ side: 'bottom', r0, c0, rows: 2, cols: 12 });
                    found = true;
                }
            }
        }

        if (!berths.length) {
            console.warn('⚠️ VesselManager: no 12×2 or 2×12 "v" block found on edges.');
            return;
        }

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
        const halfCols = (cols - 1) / 2;
        const halfRows = (rows - 1) / 2;

        // Clock-hand direction mapping:
        //  - RIGHT side  → ship faces "down"   ( +Z )
        //  - BOTTOM side → ship faces "left"   ( -X )
        //  - LEFT side   → ship faces "up"     ( -Z )
        //  - TOP side    → ship faces "right"  ( +X )
        //
        // We assume the ship model faces +X when rotationY = 0
        const baseYawBySide = {
            top:    Math.PI,                 // +X
            right:  Math.PI / 2,       // +Z
            bottom: 0,           // -X
            left:  -Math.PI / 2        // -Z
        };

        let placedCount = 0;

        for (const berth of berths) {
            const { side, r0, c0, rows: bh, cols: bw } = berth;

            // center index in grid coordinates (row/col)
            // for 12 cells: r0..r0+11 → center at r0 + 5.5
            let centerRow = r0 + bh / 2 - 0.5;
            let centerCol = c0 + bw / 2 - 0.5;

            const pull = 1.5; // 2 cells outward, adjust as needed

            if (side === "top")    centerCol -= pull;
            if (side === "bottom") centerCol += pull;
            if (side === "left")   centerRow += pull;
            if (side === "right")  centerRow -= pull;

            // world position (matching DockManager convention: row 0 at top → negative Z)
            const x = (centerCol - halfCols) * cellSize;
            const z = (centerRow - halfRows) * cellSize;
            const y = yOffset;

            const yawBase = baseYawBySide[side] ?? 0;
            const yaw = yawBase + rotOffset;

            const ship = this.template.clone(true);
            ship.position.set(x, y, z);
            ship.rotation.y = yaw;
            ship.scale.set(scale, scale, scale);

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

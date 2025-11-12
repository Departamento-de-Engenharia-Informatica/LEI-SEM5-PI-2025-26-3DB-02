// world/containerManager.js
import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class ContainerManager {
    constructor(scene) {
        this.scene = scene;
        this.loader = new Loader();
        this.models = [];
        this.placed = [];
    }

    /**
     * Compact container placement (4-high).
     * - Groups contiguous '4' cells into regions.
     * - Rotates 90° if region is taller-than-wide.
     * - Uses fixed gaps (X/Z) per rotation mode.
     * - Centers the entire region footprint when rotated 90°,
     *   with adjustable centering offset via `rotatedCenterOffset`.
     */
    async loadFromLayout(layout, options = {}) {
        const files = options.files ?? [
            './assets/containers/cosco.glb',
            './assets/containers/evergreen.glb',
            './assets/containers/hapag-lloyd.glb',
            './assets/containers/maersk.glb',
            './assets/containers/yang_ming.glb',
        ];

        const cellSize   = options.cellSize   ?? 80;
        const zFlip      = options.zFlip      ?? true;
        const baseFacing = options.baseFacing ?? Math.PI;

        const C_HEI = 21;   // container height per level
        const LEVELS = 4;   // stack height

        // ---- Gaps ----
        const X_GAP         = options.xGap         ?? 21.5;
        const ROTATED_X_GAP = options.rotatedXGap  ?? 60;
        const Z_GAP         = options.zGap         ?? 20;
        const ROTATED_Z_GAP = options.rotatedZGap  ?? -21.5;

        // 🔧 Adjustable rotation centering offset
        const ROTATED_CENTER_OFFSET = options.rotatedCenterOffset ?? 21.5;

        const rows = layout.length;
        const cols = layout[0]?.length ?? 0;
        if (!rows || !cols) {
            console.warn('⚠️ ContainerManager: empty layout.');
            return;
        }

        // Load container models
        this.models = [];
        for (const p of files) {
            try {
                const glb = await this.loader.loadGLB(p);
                glb.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
                this.models.push(glb);
            } catch (e) {
                console.error('❌ Failed to load container GLB:', p, e);
            }
        }
        if (!this.models.length) return;

        // ---- Helpers ----
        const isFour = (r, c) =>
            r >= 0 && r < rows && c >= 0 && c < cols && layout[r][c] === 4;

        const halfCols = (cols - 1) / 2;
        const halfRows = (rows - 1) / 2;
        const cellCenterWorld = (r, c) => {
            const x = (c - halfCols) * cellSize;
            const z = zFlip ? (r - halfRows) * cellSize : (halfRows - r) * cellSize;
            return { x, z };
        };

        // 3D matrix
        const matrix3D = Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols }, (_, c) => layout[r][c] === 4 ? Array(LEVELS).fill(1) : Array(LEVELS).fill(0))
        );

        // ---- Region detection ----
        const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
        const regionList = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (visited[r][c] || !isFour(r, c)) continue;

                const comp = [];
                const q = [[r, c]];
                visited[r][c] = true;

                while (q.length) {
                    const [rr, cc] = q.shift();
                    comp.push([rr, cc]);
                    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                        const nr = rr + dr, nc = cc + dc;
                        if (!isFour(nr, nc) || visited[nr][nc]) continue;
                        visited[nr][nc] = true;
                        q.push([nr, nc]);
                    }
                }

                let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
                for (const [rr, cc] of comp) {
                    if (rr < minR) minR = rr;
                    if (rr > maxR) maxR = rr;
                    if (cc < minC) minC = cc;
                    if (cc > maxC) maxC = cc;
                }

                const regionRows = maxR - minR + 1;
                const regionCols = maxC - minC + 1;

                const regionRot = (regionRows > regionCols)
                    ? (baseFacing + Math.PI / 2)
                    : baseFacing;

                const { x: cx, z: cz } = cellCenterWorld((minR + maxR) / 2, (minC + maxC) / 2);

                regionList.push({ comp, rot: regionRot, center: { x: cx, z: cz } });
            }
        }

        // ---- Placement ----
        let count = 0;
        let modelIndex = 0;

        for (const region of regionList) {
            const { comp, rot, center } = region;
            const isRot90 = Math.abs(rot - (baseFacing + Math.PI / 2)) < 0.01;

            const gapX = isRot90 ? ROTATED_X_GAP : X_GAP;
            const gapZ = isRot90 ? ROTATED_Z_GAP : Z_GAP;

            let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
            for (const [r, c] of comp) {
                if (r < minR) minR = r;
                if (r > maxR) maxR = r;
                if (c < minC) minC = c;
                if (c > maxC) maxC = c;
            }

            const regionRows = maxR - minR + 1;
            const regionCols = maxC - minC + 1;

            // 🔧 Adjustable offset to fix rotation centering
            const offsetZ = isRot90 ? ((regionRows - 1) * gapZ) / 2 + ROTATED_CENTER_OFFSET : 0;
            const offsetX = isRot90 ? 0 : 0;

            for (const [r, c] of comp) {
                const column = matrix3D[r][c];
                if (!column) continue;

                const localX = (c - (minC + maxC) / 2) * gapX;
                const localZ = (r - (minR + maxR) / 2) * gapZ;

                const x = center.x + localX + offsetX;
                const z = center.z + localZ - offsetZ;

                for (let h = 0; h < LEVELS; h++) {
                    if (!column[h]) continue;

                    const base = this.models[modelIndex % this.models.length];
                    modelIndex++;

                    const inst = base.clone(true);
                    inst.position.set(x, h * C_HEI, z);
                    inst.rotation.y = rot;
                    this.scene.add(inst);
                    this.placed.push(inst);
                    count++;
                }
            }
        }

        console.log(`✅ Placed ${count} containers (rotatedCenterOffset=${ROTATED_CENTER_OFFSET}).`);
    }
}

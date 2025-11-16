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

    async loadFromLayout(layout, options = {}) {
        const files = options.files ?? [
            './assets/containers/cosco.glb',
            './assets/containers/evergreen.glb',
            './assets/containers/hapag-lloyd.glb',
            './assets/containers/maersk.glb',
            './assets/containers/yang_ming.glb',
        ];

        const cellSize   = options.cellSize   ?? 80;      // must match dock tile size
        const baseFacing = options.baseFacing ?? Math.PI; // model facing +Z when Math.PI in your scene
        const C_HEI      = options.containerHeight ?? 21; // container height per level
        const LEVELS     = options.levels ?? 4;           // vertical stack (4 tall)

        // distance between containers in the 3-wide line
        const innerXGap  = options.innerXGap ?? 12;

        const rows = layout.length;
        const cols = layout[0]?.length ?? 0;
        if (!rows || !cols) {
            console.warn('⚠️ ContainerManager: empty layout.');
            return;
        }

        // ---- Load container models ----
        this.models = [];
        for (const p of files) {
            try {
                const glb = await this.loader.loadGLB(p);
                glb.traverse(o => {
                    if (o.isMesh) {
                        o.castShadow = true;
                        o.receiveShadow = true;
                    }
                });
                this.models.push(glb);
            } catch (e) {
                console.error('❌ Failed to load container GLB:', p, e);
            }
        }
        if (!this.models.length) return;

        // ---- Helpers ----
        const isContainerCell = (v) => {
            if (v === 4) return true;
            if (typeof v === 'string' && v.startsWith('4')) return true;
            return false;
        };

        const getDir = (v) => {
            if (typeof v === 'string' && v.startsWith('4') && v.length > 1) {
                const d = v[1].toUpperCase();
                if (d === 'R') return 'R'; // facing right
                if (d === 'D') return 'D'; // facing down
            }
            // default: down
            return 'D';
        };

        // center of layout
        const halfCols = (cols - 1) / 2;
        const halfRows = (rows - 1) / 2;

        let modelIndex = 0;
        let total = 0;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = layout[r][c];
                if (!isContainerCell(cell)) continue;

                const dir = getDir(cell);  // 'R' or 'D'
                // center of this ground tile
                const centerX = (c - halfCols) * cellSize;
                const centerZ = (r - halfRows) * cellSize;

                // --- Offsets: depend on direction ---
                let offsets;
                if (dir === 'R') {
                    // Facing right → line should go along Z (side-by-side in Z)
                    offsets = [
                        { ox: 0, oz: -innerXGap },
                        { ox: 0, oz: 0 },
                        { ox: 0, oz:  innerXGap },
                    ];
                } else {
                    // Facing down (default) → line along X
                    offsets = [
                        { ox: -innerXGap, oz: 0 },
                        { ox: 0,          oz: 0 },
                        { ox:  innerXGap, oz: 0 },
                    ];
                }

                // orientation (keep your existing logic)
                let yaw = baseFacing;          // comment says 'D' → down (+Z)
                if (dir === 'D') {
                    // your current code: D uses extra 90° rotation
                    yaw = baseFacing + Math.PI / 2; // rotate 90° to face right (+X) (as you had)
                }

                for (const { ox, oz } of offsets) {
                    const worldX = centerX + ox;
                    const worldZ = centerZ + oz;

                    // stack 4 containers vertically at this ground position
                    for (let h = 0; h < LEVELS; h++) {
                        const base = this.models[modelIndex % this.models.length];
                        modelIndex++;

                        const inst = base.clone(true);
                        inst.position.set(worldX, h * C_HEI, worldZ);
                        inst.rotation.y = yaw;

                        this.scene.add(inst);
                        this.placed.push(inst);
                        total++;
                    }
                }
            }
        }

        console.log(`✅ Placed ${total} containers (3-wide line per '4' tile, 4 high each).`);
    }
}

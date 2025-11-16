// world/craneManager.js 
import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class CraneManager {
    constructor(scene, path = './assets/crane/crane.glb') {
        this.scene = scene;
        this.loader = new Loader();
        this.path = path;
        this.template = null;
        this.placed = [];
    }

    async loadFromLayout(layout, options = {}) {
        const cellSize   = options.cellSize ?? 80;
        const yOffset    = options.yOffset ?? 0;
        const baseFacing = options.baseFacing ?? 0;   // model assumed facing -Z
        const rotOffset  = options.rotationY ?? 0;
        const scale      = options.scale ?? 1;

        // cranes on 3 or "3"
        const predicate = options.predicate ?? (v =>
                v === 3 || v === "3"
        );

        const rows = layout.length;
        const cols = layout[0]?.length ?? 0;
        if (!rows || !cols) {
            console.warn('⚠️ CraneManager: empty layout.');
            return;
        }

        // water/empty definition
        const isEmptyOrWater = (v) =>
            v === 0 || v === null || v === 'v' || v === 'V';

        // count how many water/empty cells are in the 3-cell band
        // around (r, c) for a given side
        const countBand = (r, c, side) => {
            let coords = [];

            if (side === 'top') {
                // (r-1, c-1..c+1)
                coords = [
                    [r - 1, c - 1],
                    [r - 1, c    ],
                    [r - 1, c + 1]
                ];
            } else if (side === 'bottom') {
                // (r+1, c-1..c+1)
                coords = [
                    [r + 1, c - 1],
                    [r + 1, c    ],
                    [r + 1, c + 1]
                ];
            } else if (side === 'left') {
                // (r-1..r+1, c-1)
                coords = [
                    [r - 1, c - 1],
                    [r,     c - 1],
                    [r + 1, c - 1]
                ];
            } else if (side === 'right') {
                // (r-1..r+1, c+1)
                coords = [
                    [r - 1, c + 1],
                    [r,     c + 1],
                    [r + 1, c + 1]
                ];
            }

            let count = 0;
            for (const [rr, cc] of coords) {
                if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) {
                    // out of bounds = water
                    count++;
                } else if (isEmptyOrWater(layout[rr][cc])) {
                    count++;
                }
            }
            return count;
        };

        /**
         * Returns the best side to face for a crane at (r, c), or null if
         * no side has at least 3 water/empty cells in its band.
         */
        const getBestSide = (r, c) => {
            const sides = ['top', 'bottom', 'left', 'right'];
            let bestSide = null;
            let bestScore = 0;

            for (const side of sides) {
                const score = countBand(r, c, side);
                if (score > bestScore) {
                    bestScore = score;
                    bestSide = side;
                }
            }

            // require at least 3 blocks of water/empty
            if (bestScore >= 3) return bestSide;
            return null;
        };

        // Count cranes that pass the new rule
        let count = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const v = layout[r][c];
                if (!predicate(v)) continue;
                const side = getBestSide(r, c);
                if (side) count++;
            }
        }

        if (count === 0) {
            console.warn("⚠️ CraneManager: no valid crane positions (need ≥3 water/empty cells in a band).");
            return;
        }

        // Load crane model once
        if (!this.template) {
            try {
                const glb = await this.loader.loadGLB(this.path);
                glb.traverse(o => {
                    if (o.isMesh) {
                        o.castShadow = true;
                        o.receiveShadow = true;
                    }
                });
                this.template = glb;
            } catch (err) {
                console.error("❌ Failed to load crane GLB:", this.path, err);
                return;
            }
        }

        // Center grid around origin (same convention as DockManager)
        const halfCols = (cols - 1) / 2;
        const halfRows = (rows - 1) / 2;

        let placedCount = 0;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = layout[r][c];
                if (!predicate(cell)) continue;

                const side = getBestSide(r, c);
                if (!side) continue; // doesn't have ≥3 empty/water cells in any band

                const x = (c - halfCols) * cellSize;
                const z = (r - halfRows) * cellSize;

                // Choose rotation based on best side
                let yaw = baseFacing;

                // model assumed facing -Z when baseFacing=0
                if (side === 'top') {
                    // outside above → face up (negative Z)
                    yaw = baseFacing + Math.PI;
                } else if (side === 'bottom') {
                    // outside below → face down (positive Z)
                    yaw = baseFacing;
                } else if (side === 'left') {
                    // outside left → face left (negative X)
                    yaw = baseFacing - Math.PI / 2;
                } else if (side === 'right') {
                    // outside right → face right (positive X)
                    yaw = baseFacing + Math.PI / 2;
                }

                yaw += rotOffset;

                const crane = this.template.clone(true);
                crane.position.set(x, yOffset, z);
                crane.rotation.y = yaw;
                crane.scale.set(scale, scale, scale);

                this.scene.add(crane);
                this.placed.push(crane);
                placedCount++;
            }
        }

        console.log(`✅ Cranes placed with band rule (≥3 water/empty on one side): ${placedCount}`);
    }
}

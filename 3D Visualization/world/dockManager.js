import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class DockManager {
    constructor(scene, path = './assets/dock.glb') {
        this.scene = scene;
        this.loader = new Loader();
        this.path = path;
    }

    /**
     * Build dock tiles (cubes) from a matrix.
     * @param {number[][]} layout - grid of numbers
     * @param {object} options
     * @param {number} [options.cellSize=80] - X/Z size of each tile
     * @param {number} [options.height=5]    - fixed Y height of each tile
     * @param {(v:number)=>boolean} [options.predicate] - which cells to place (default: v > 0)
     */
    async loadFromLayout(layout, options = {}) {
        const cellSize = options.cellSize ?? 80;
        const height   = options.height   ?? 5;
        const predicate = options.predicate ?? ((v) => v > 0); // only place where value > 0 by default

        const rows = layout.length;
        const cols = layout[0]?.length ?? 0;
        if (!rows || !cols) {
            console.warn('⚠️ DockManager: empty layout.');
            return;
        }

        // Count tiles to allocate instanced mesh
        let count = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) if (predicate(layout[r][c])) count++;
        }
        if (count === 0) {
            console.warn('⚠️ DockManager: no cells matched predicate.');
            return;
        }

        // Shared cube geometry and material (top sits at y=0)
        const geom = new THREE.BoxGeometry(cellSize, height, cellSize);
        const mat  = new THREE.MeshStandardMaterial({
            color: 0x777777,
            roughness: 0.85,
            metalness: 0.05,
        });

        const inst = new THREE.InstancedMesh(geom, mat, count);
        inst.castShadow = true;
        inst.receiveShadow = true;

        // Center grid at origin
        const halfCols = (cols - 1) / 2;
        const halfRows = (rows - 1) / 2;

        const tmp = new THREE.Matrix4();
        let i = 0;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const v = layout[r][c];
                if (!predicate(v)) continue;

                const x = (c - halfCols) * cellSize;
                const z = (halfRows - r) * cellSize; // row 0 towards +Z
                const y = -height / 2;               // so top surface is at y=0

                tmp.identity();
                tmp.setPosition(x, y, z);
                inst.setMatrixAt(i++, tmp);
            }
        }

        inst.instanceMatrix.needsUpdate = true;
        this.scene.add(inst);
        console.log(`✅ Dock tiles created: ${count} (cellSize=${cellSize}, height=${height}).`);
    }

    // (Optional) keep the original loader if you still need a GLB dock:
    async load() {
        try {
            const dock = await this.loader.loadGLB(this.path);
            dock.traverse(obj => obj.isMesh && (obj.castShadow = obj.receiveShadow = true));
            this.scene.add(dock);
            console.log('✅ Dock GLB loaded:', this.path);
        } catch (err) {
            console.error('❌ Failed to load dock GLB:', err);
        }
    }
}

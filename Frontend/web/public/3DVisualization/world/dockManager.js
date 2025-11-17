// world/dockManager.js
import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class DockManager {
    constructor(scene, path = './assets/dock.glb') {
        this.scene = scene;
        this.loader = new Loader();
        this.path = path;

        this.squareGeom = null;
        this.triGeoms = {}; // cache triangle geometries by dir
    }

    /**
     * Build ground from layout.
     * Height is now 10 units.
     */
    async loadFromLayout(layout, options = {}) {
        const cellSize = options.cellSize ?? 80;
        const height   = 80;

        const rows = layout.length;
        const cols = layout[0]?.length ?? 0;
        if (!rows || !cols) {
            console.warn('⚠️ DockManager: empty layout.');
            return;
        }

        const mat = new THREE.MeshStandardMaterial({
            color: 0x777777,
            roughness: 0.85,
            metalness: 0.05,
        });

        // ----- Square geometry (updated height) -----
        if (!this.squareGeom) {
            this.squareGeom = new THREE.BoxGeometry(cellSize, height, cellSize);

            // Keep top at y=0 → center at y = -height/2 = -5
            this.squareGeom.translate(0, -height / 2, 0);
        }

        // Helper: triangle geometry
        const getTriGeom = (dir) => {
            if (this.triGeoms[dir]) return this.triGeoms[dir];

            const hs = cellSize / 2;
            const h  = height;

            const shape = new THREE.Shape();

            if (dir === 'DL') { shape.moveTo(-hs,-hs); shape.lineTo(hs,-hs); shape.lineTo(-hs,hs); }
            else if (dir === 'DR') { shape.moveTo(hs,-hs); shape.lineTo(hs,hs); shape.lineTo(-hs,-hs); }
            else if (dir === 'UL') { shape.moveTo(-hs,hs); shape.lineTo(-hs,-hs); shape.lineTo(hs,hs); }
            else if (dir === 'UR') { shape.moveTo(hs,hs); shape.lineTo(hs,-hs); shape.lineTo(-hs,hs); }
            else return this.squareGeom;

            const extrudeSettings = {
                depth: h,
                bevelEnabled: false
            };

            const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);

            // Rotate flat, keep top at y=0
            geom.rotateX(-Math.PI / 2);
            geom.translate(0, -h / 2, 0);  // -5

            this.triGeoms[dir] = geom;
            return geom;
        };

        // Center the grid
        const halfCols = (cols - 1) / 2;
        const halfRows = (rows - 1) / 2;

        // ----- Build tiles -----
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = layout[r][c];

                if (cell === 0 || cell === null || cell === 'v') continue;

                const x = (c - halfCols) * cellSize;
                const z = (r - halfRows) * cellSize;
                let y = 0;

                let geom;

                if (typeof cell === 'string' && cell.startsWith('T')) {
                    const dir = cell.substring(1).toUpperCase();
                    y=-height/2;
                    geom = getTriGeom(dir);
                } else {
                    geom = this.squareGeom;
                }

                const mesh = new THREE.Mesh(geom, mat);
                mesh.castShadow = true;
                mesh.receiveShadow = true;

                mesh.position.set(x, y, z);

                this.scene.add(mesh);
            }
        }

        console.log('✅ Ground tiles placed with height 10.');
    }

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

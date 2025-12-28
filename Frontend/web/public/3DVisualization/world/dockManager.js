import * as THREE from 'three';
import {Loader} from '../core/loader.js';

export class DockManager {
  constructor(scene, path = './assets/dock.glb') {
    this.scene = scene;
    this.loader = new Loader();
    this.path = path;

    this.squareGeom = null;
    this.triGeoms = {}; // Cache triangle geometries by direction
  }

  /**
   * Build ground from layout.
   */
  async loadFromLayout(layout, options = {}, dock) {
    const cellSize = options.cellSize ?? 80;
    const height = 80;

    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;
    if (!rows || !cols) {
      console.warn('⚠️ DockManager: empty layout.');
      return;
    }

    const dockTexCfg = options.textures?.textures?.dock || {};  // Adjusted for correct structure
    if (!dockTexCfg) {
      console.warn('⚠️ DockManager: no dock texture config provided in options.textures.dock');
    }

    const textureLoader = new THREE.TextureLoader();

    // Helper to load a texture with logging
    const loadTex = (label, url) => {
      if (!url) {
        console.warn(`ℹ️ DockManager: no URL for ${label}, skipping`);
        return null;
      }

      return textureLoader.load(
        url,
        (tex) => {
          console.log(`✅ ${label} loaded:`, url, tex.image?.width, 'x', tex.image?.height);
        },
        undefined,
        (err) => {
          console.error(`❌ Failed to load ${label}:`, url, err);
        }
      );
    };

    // ---- Load maps from config (or default) ----
    const colorMapSquare = loadTex(
      'dock colorMap (square)',
      dockTexCfg?.colorMap || './textures/color/asphalt-texture-close-up.jpg'
    );
    const roughnessMapSquare = loadTex(
      'dock roughnessMap (square)',
      dockTexCfg?.roughnessMap
    );
    const normalMapSquare = loadTex(
      'dock normalMap (square)',
      dockTexCfg?.normalMap
    );

    if (colorMapSquare) {
      colorMapSquare.repeat.set(1, 1);
      colorMapSquare.wrapS = THREE.RepeatWrapping;
      colorMapSquare.wrapT = THREE.RepeatWrapping;
    }

    const matSquare = new THREE.MeshStandardMaterial({
      map: colorMapSquare || null,
      roughnessMap: roughnessMapSquare || null,
      normalMap: normalMapSquare || null,
      roughness: dockTexCfg?.material?.roughness ?? 0.85,
      metalness: dockTexCfg?.material?.metalness ?? 0.05,
    });

    //matSquare.normalScale.set(0.5, 0.5); // softer normals

    // For now triangles reuse same maps/material (you can change tiling if you want)
    const colorMapTri = loadTex(
      'dock colorMap (triangle)',
      dockTexCfg?.colorMap || './textures/color/asphalt-texture-close-up.jpg'
    );
    const roughnessMapTri = loadTex(
      'dock roughnessMap (triangle)',
      dockTexCfg?.roughnessMap
    );
    const normalMapTri = loadTex(
      'dock normalMap (triangle)',
      dockTexCfg?.normalMap
    );

    if (colorMapTri) {
      colorMapTri.repeat.set(0.0025, 0.0025);
      colorMapTri.wrapS = THREE.RepeatWrapping;
      colorMapTri.wrapT = THREE.RepeatWrapping;
    }

    const matTriangle = new THREE.MeshStandardMaterial({
      map: colorMapTri || null,
      roughnessMap: roughnessMapTri || null,
      normalMap: normalMapTri || null,
      roughness: dockTexCfg?.material?.roughness ?? 0.85,
      metalness: dockTexCfg?.material?.metalness ?? 0.05,
    });
    // After creating matSquare and matTriangle
    if (options.textures.colorTint) {
      const color = options.textures.colorTint;

      // Log the received colorTint value

      // Check if colorTint is a hex string (e.g., "0xff0000") or a number (e.g., 16711680)
      const colorValue = typeof color === 'string' ? parseInt(color.replace('#', ''), 16) : color;

      try {
        // Set color on both materials
        matSquare.color.setHex(colorValue);
        matTriangle.color.setHex(colorValue);

        // If we reached this point, color was applied successfully
        console.log(`✅ Color applied: 0x${colorValue.toString(16)}`);

      } catch (err) {
        // Catch any potential errors and log them
        console.error(`❌ Failed to apply color: ${color}`, err);
      }
    } else {
      console.log("❌ No colorTint provided.");
    }

    console.log('🎨 Dock material (square):', matSquare);
    console.log('🎨 Dock material (triangle):', matTriangle);

    // ----- Square geometry (updated height) -----
    if (!this.squareGeom) {
      this.squareGeom = new THREE.BoxGeometry(cellSize, height, cellSize);
      this.squareGeom.translate(0, -height / 2, 0); // Center the geometry vertically
    }

    // Helper: triangle geometry
    const getTriGeom = (dir) => {
      if (this.triGeoms[dir]) return this.triGeoms[dir];

      const hs = cellSize / 2;
      const h = height;
      const shape = new THREE.Shape();

      if (dir === 'DL') {
        shape.moveTo(-hs, -hs);
        shape.lineTo(hs, -hs);
        shape.lineTo(-hs, hs);
      } else if (dir === 'DR') {
        shape.moveTo(hs, -hs);
        shape.lineTo(hs, hs);
        shape.lineTo(-hs, -hs);
      } else if (dir === 'UL') {
        shape.moveTo(-hs, hs);
        shape.lineTo(-hs, -hs);
        shape.lineTo(hs, hs);
      } else if (dir === 'UR') {
        shape.moveTo(hs, hs);
        shape.lineTo(hs, -hs);
        shape.lineTo(-hs, hs);
      } else {
        return this.squareGeom; // Default to square geometry
      }

      const extrudeSettings = {
        depth: h,
        bevelEnabled: false,
      };

      const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geom.rotateX(-Math.PI / 2);
      geom.translate(0, -h / 2, 0);

      this.triGeoms[dir] = geom;
      return geom;
    };

    // Center the grid
    const halfCols = (cols - 1) / 2;
    const halfRows = (rows - 1) / 2;
    const visited = Array.from({length: rows}, () => Array(cols).fill(false));
    let dockAreaCount = 0;

    const findConnectedGroup = (startR, startC) => {
      if (visited[startR][startC]) return null;
      if (layout[startR][startC] === 0 || layout[startR][startC] === null || layout[startR][startC] === 'v') return null;

      dockAreaCount++;
      const groupKey = `Area_${dockAreaCount}`;
      const dockGroup = new THREE.Group();

      dockGroup.userData.selectable = true;
      dockGroup.userData.type = 'Dock Area';
      dockGroup.name = `Dock Area ${groupKey}`;
      this.scene.add(dockGroup);

      const queue = [{r: startR, c: startC}];
      visited[startR][startC] = true;

      while (queue.length > 0) {
        const {r, c} = queue.shift();
        const cell = layout[r][c];

        const x = (c - halfCols) * cellSize;
        const z = (r - halfRows) * cellSize;
        let y = 0;

        let geom;
        let material;

        if (typeof cell === 'string' && cell.startsWith('T')) {
          const dir = cell.substring(1).toUpperCase();
          y = -height / 2;
          geom = getTriGeom(dir);
          material = matTriangle.clone();
        } else {
          geom = this.squareGeom;
          material = matSquare.clone();
        }

        const mesh = new THREE.Mesh(geom, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.type = 'Dock Tile Child';
        mesh.userData.selectable = false;
        mesh.position.set(x, y, z);

        dockGroup.add(mesh);


        const neighbors = [
          {dr: -1, dc: 0},
          {dr: 1, dc: 0},
          {dr: 0, dc: -1},
          {dr: 0, dc: 1}
        ];

        for (const {dr, dc} of neighbors) {
          const nr = r + dr;
          const nc = c + dc;

          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const neighborCell = layout[nr][nc];

            if (!visited[nr][nc] && neighborCell !== 0 && neighborCell !== null && neighborCell !== 'v') {
              visited[nr][nc] = true;
              queue.push({r: nr, c: nc});
            }
          }
        }
      }

      return dockGroup;
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!visited[r][c] && layout[r][c] !== 0 && layout[r][c] !== null && layout[r][c] !== 'v') {
          const dockGroup = findConnectedGroup(r, c);
          if (dockGroup) {
            if (dock && typeof dock === 'object') {
              dockGroup.userData.info = dock;
              dockGroup.userData.id = dock.id;
              dockGroup.name = dock.complementaryInformation ?? dockGroup.name;
            } else {
              dockGroup.userData.info = {};
            }
          }
        }
      }
    }

    console.log(`✅ Ground tiles placed and grouped into ${dockAreaCount} dynamic areas.`);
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

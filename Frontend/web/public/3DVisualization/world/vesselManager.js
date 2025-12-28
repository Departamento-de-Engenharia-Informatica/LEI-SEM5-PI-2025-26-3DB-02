// world/vesselManager.js
import * as THREE from 'three';
import { Loader } from '../core/loader.js';

export class VesselManager {
  constructor(scene, path = './assets/ships/vessel.glb') {
    // Core state
    this.scene = scene;
    this.loader = new Loader();
    this.path = path;

    this.template = null;
    this.placed = [];
    this.vesselVisits = [];

    // Arrival and departure animation windows in simulated hours
    this.ARRIVAL_WINDOW_HOURS = 10;
    this.DEPARTURE_WINDOW_HOURS = 10;
  }

  // ============================================================
  // PUBLIC API
  // ============================================================

  async load(path, position = { x: 0, y: 0, z: 0 }, rotationY = 0, scale = 1) {
    try {
      const ship = await this.loader.loadGLB(path ?? this.path);
      ship.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
      ship.position.set(position.x, position.y, position.z);
      ship.rotation.y = rotationY;
      ship.scale.set(scale, scale, scale);

      this.scene.add(ship);
      console.log('Vessel loaded manually:', path ?? this.path);
    } catch (err) {
      console.error('Failed to load vessel manually:', err);
    }
  }

  async loadFromLayout(layout, options = {}) {
    const {
      cellSize = 80,
      yOffset = 0,
      rotationOffset = 0,
      scale = 1,
      vesselVisits = [],
      vessels = []
    } = options;

    this.vesselVisits = vesselVisits;
    console.log('VesselManager received vesselVisits:', this.vesselVisits);

    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;
    if (!rows || !cols) {
      console.warn('VesselManager, empty layout.');
      return;
    }

    const halfCols = (cols - 1) / 2;
    const halfRows = (rows - 1) / 2;
    const isV = v => typeof v === 'string' && v.toLowerCase() === 'v';

    const berths = this._findBerths(layout, rows, cols, halfRows, halfCols, isV);

    if (!berths.length) {
      console.warn('VesselManager, no 12x2 or 2x12 v block found in layout.');
      return;
    }

    console.log('VesselManager, candidate berths found:', berths);

    const templateOk = await this._ensureTemplateLoaded();
    if (!templateOk) return;

    let placedCount = 0;

    for (const berth of berths) {
      const ship = this._placeShipAtBerth(
        berth,
        {
          cellSize,
          yOffset,
          rotationOffset,
          scale,
          halfCols,
          halfRows,
          vessels
        },
        placedCount
      );

      if (ship) {
        this.placed.push(ship);
        placedCount++;
      }
    }

    console.log(`Vessels placed from layout, ${placedCount} berth(s) found.`);
  }

  updateStatuses(simDateTime) {
    if (!simDateTime) return;

    for (const ship of this.placed) {
      const eta = ship.userData.eta;
      const etd = ship.userData.etd;
      const visit = ship.userData.vesselVisit;

      if (!eta || !etd) continue;

      // Allow real rewinds, but clamp tiny backward jitter
      const rawNowMs = simDateTime.getTime();
      const lastMs = ship.userData.lastStableSimMs;

      let stableNowMs = rawNowMs;

      if (typeof lastMs === 'number') {
        const delta = rawNowMs - lastMs;

        // Only clamp very small jitter, do not block real time jumps
        const JITTER_MS = 2000;
        if (delta < 0 && Math.abs(delta) <= JITTER_MS) {
          stableNowMs = lastMs;
        }
      }

      ship.userData.lastStableSimMs = stableNowMs;

      const stableNow = new Date(stableNowMs);

      const newStatus = this.computeStatus(stableNow, eta, etd, visit);

      const { remainingUnloading, remainingLoading } =
        this.computeRemainingTimes(stableNow, eta, etd, visit);

      if (newStatus !== ship.userData.status) {
        ship.userData.status = newStatus;
        this.applyStatusVisual(ship, newStatus);
        ship.userData.tooltip = this.buildTooltip(visit, newStatus);

        console.log('Vessel status updated:', {
          vesselVisitId: visit?.id,
          status: newStatus,
          remainingUnloadingMinutes: remainingUnloading,
          remainingLoadingMinutes: remainingLoading,
          simTime: stableNow.toISOString()
        });
      }

      // Containers animation, only visibility changes
      this._updateContainersSimple(
        ship,
        newStatus,
        remainingLoading,
        remainingUnloading
      );

      // Motion uses the same stable time
      this._updateMotionForShip(ship, stableNow);
    }
  }

  // ============================================================
  // LAYOUT AND PLACEMENT
  // ============================================================

  _findBerths(layout, rows, cols, halfRows, halfCols, isV) {
    const berths = [];

    if (rows >= 12 && cols >= 2) {
      this._findVerticalBerths(layout, rows, cols, halfCols, isV, berths);
    }

    if (rows >= 2 && cols >= 12) {
      this._findHorizontalBerths(layout, rows, cols, halfRows, isV, berths);
    }

    return berths;
  }

  _findVerticalBerths(layout, rows, cols, halfCols, isV, outBerths) {
    for (let r0 = 0; r0 <= rows - 12; r0++) {
      for (let c0 = 0; c0 <= cols - 2; c0++) {
        let ok = true;

        for (let k = 0; k < 12; k++) {
          if (!isV(layout[r0 + k][c0]) || !isV(layout[r0 + k][c0 + 1])) {
            ok = false;
            break;
          }
        }

        if (!ok) continue;

        const centerCol = c0 + 0.5;
        const side = centerCol >= halfCols ? 'right' : 'left';

        outBerths.push({ side, r0, c0, rows: 12, cols: 2 });
      }
    }
  }

  _findHorizontalBerths(layout, rows, cols, halfRows, isV, outBerths) {
    for (let r0 = 0; r0 <= rows - 2; r0++) {
      for (let c0 = 0; c0 <= cols - 12; c0++) {
        let ok = true;

        for (let k = 0; k < 12; k++) {
          if (!isV(layout[r0][c0 + k]) || !isV(layout[r0 + 1][c0 + k])) {
            ok = false;
            break;
          }
        }

        if (!ok) continue;

        const centerRow = r0 + 0.5;
        const side = centerRow <= halfRows ? 'top' : 'bottom';

        outBerths.push({ side, r0, c0, rows: 2, cols: 12 });
      }
    }
  }

  async _ensureTemplateLoaded() {
    if (this.template) return true;

    try {
      const glb = await this.loader.loadGLB(this.path);

      glb.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      this.template = glb;
      return true;
    } catch (err) {
      console.error('VesselManager, failed to load vessel GLB:', this.path, err);
      return false;
    }
  }

  _placeShipAtBerth(berth, opts, index) {
    const { side, r0, c0, rows: bh, cols: bw } = berth;
    const { cellSize, yOffset, rotationOffset, scale, halfCols, halfRows, vessels } = opts;

    const centerRow = r0 + bh / 2 - 0.5;
    const centerCol = c0 + bw / 2 - 0.5;

    const x = (centerCol - halfCols) * cellSize;
    const z = (centerRow - halfRows) * cellSize;
    const y = yOffset;

    const baseYawBySide = {
      top: Math.PI,
      right: Math.PI / 2,
      bottom: 0,
      left: -Math.PI / 2
    };

    const yawBase = baseYawBySide[side] ?? 0;
    const yaw = yawBase + rotationOffset;

    const ship = this.template.clone(true);

    ship.traverse(child => {
      if (child.isMesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map(m => m?.clone());
        } else if (child.material) {
          child.material = child.material.clone();
        }
      }
    });

    this._setupContainersForShip(ship);

    const dockPos = new THREE.Vector3(x, y, z);

    const offset = cellSize * 200;

    let approachPos;
    switch (side) {
      case 'top':
        approachPos = new THREE.Vector3(x - offset, y, z);
        break;
      case 'bottom':
        approachPos = new THREE.Vector3(x + offset, y, z);
        break;
      case 'left':
        approachPos = new THREE.Vector3(x, y, z - offset);
        break;
      case 'right':
      default:
        approachPos = new THREE.Vector3(x, y, z + offset);
        break;
    }

    const travelVec = new THREE.Vector3().subVectors(dockPos, approachPos);
    const departPos = new THREE.Vector3().addVectors(dockPos, travelVec);

    ship.position.copy(approachPos);
    ship.rotation.y = yaw;
    ship.scale.set(scale, scale, scale);

    ship.userData.selectable = true;
    ship.userData.type = 'Vessel';
    ship.name = `Vessel (${side}) @ (${r0}, ${c0})`;

    ship.userData.dockPosition = dockPos;
    ship.userData.approachPosition = approachPos;
    ship.userData.departPosition = departPos;

    this._bindVisitToShip(ship, index, vessels);

    this.scene.add(ship);

    console.log(
      'Vessel placed on side',
      side,
      'at row',
      centerRow.toFixed(2),
      'col',
      centerCol.toFixed(2),
      'dock x',
      x.toFixed(1),
      'z',
      z.toFixed(1),
      'yaw',
      yaw.toFixed(2)
    );

    return ship;
  }

  _bindVisitToShip(ship, index, allVessels = []) {
    const visit = this.vesselVisits[index];
    if (!visit) return;

    const vesselData = allVessels.find(v => v.id.entityID === visit.vesselId);
    const eta = visit.eta ? new Date(visit.eta) : null;
    const etd = visit.etd ? new Date(visit.etd) : null;

    ship.userData.vesselVisit = visit;
    ship.userData.eta = eta;
    ship.userData.etd = etd;

    ship.userData.unloadingMinutes =
      typeof visit.unloadingMinutes === 'number' ? visit.unloadingMinutes : null;
    ship.userData.loadingMinutes =
      typeof visit.loadingMinutes === 'number' ? visit.loadingMinutes : null;

    ship.userData.id = visit.vesselId;
    ship.userData.info = {
      ...visit,
      vessel: vesselData
    };
    ship.name = visit.vessel?.name ?? visit.complementaryInformation ?? ship.name;

    ship.userData.status = null;
    ship.userData.tooltip = '';
  }

  _setupContainersForShip(ship) {
    const containersRoot = ship.getObjectByName('Containers');

    if (!containersRoot) {
      console.warn('VesselManager, ship without "Containers" group', ship.name);
      return;
    }

    const containerMeshes = [];

    containersRoot.traverse(obj => {
      if (obj.isMesh && obj.name.startsWith('Containers_Containers_')) {
        containerMeshes.push(obj);
      }
    });

    if (!containerMeshes.length) {
      console.warn('VesselManager, "Containers" group without individual meshes', ship.name);
      return;
    }

    containerMeshes.sort((a, b) => a.name.localeCompare(b.name));

    ship.userData.containerMeshes = containerMeshes;

    console.log(
      `VesselManager, ship ${ship.name} has ${containerMeshes.length} simple containers configured`
    );
  }

  // ============================================================
  // STATUS AND SIMPLE CONTAINER ANIMATION
  // ============================================================

  computeStatus(now, eta, etd, visit) {
    if (!eta || !etd) return 'Waiting';

    const nowMs = now.getTime();
    const etaMs = eta.getTime();
    const etdMs = etd.getTime();

    if (nowMs < etaMs) return 'Waiting';
    if (nowMs >= etdMs) return 'Completed';

    const unloadingMin =
      typeof visit?.unloadingMinutes === 'number' ? visit.unloadingMinutes : null;
    const loadingMin =
      typeof visit?.loadingMinutes === 'number' ? visit.loadingMinutes : null;

    if (unloadingMin !== null && unloadingMin > 0) {
      const unloadingEndMs = etaMs + unloadingMin * 60 * 1000;
      const safeUnloadEndMs = Math.min(unloadingEndMs, etdMs);

      if (nowMs < safeUnloadEndMs) return 'Unloading';

      if (loadingMin !== null && loadingMin > 0) {
        const loadingEndMs = unloadingEndMs + loadingMin * 60 * 1000;
        const safeLoadEndMs = Math.min(loadingEndMs, etdMs);

        if (nowMs < safeLoadEndMs) return 'Loading';
        if (nowMs < etdMs) return 'Loading';
      } else {
        if (nowMs < etdMs) return 'Loading';
      }
    }

    const midMs = etaMs + (etdMs - etaMs) / 2;
    return nowMs < midMs ? 'Loading' : 'Unloading';
  }

  computeRemainingTimes(now, eta, etd, visit) {
    if (!eta || !etd) return { remainingUnloading: null, remainingLoading: null };

    const nowMs = now.getTime();
    const etaMs = eta.getTime();
    const etdMs = etd.getTime();

    const unloadingMin =
      typeof visit?.unloadingMinutes === 'number' ? visit.unloadingMinutes : null;
    const loadingMin =
      typeof visit?.loadingMinutes === 'number' ? visit.loadingMinutes : null;

    let remainingUnloading = 0;
    let remainingLoading = 0;

    if (unloadingMin !== null && unloadingMin > 0) {
      const unloadingEndMs = etaMs + unloadingMin * 60 * 1000;
      const safeUnloadEndMs = Math.min(unloadingEndMs, etdMs);

      if (nowMs < safeUnloadEndMs) {
        const diffMs = safeUnloadEndMs - nowMs;
        remainingUnloading = Math.max(0, Math.ceil(diffMs / (60 * 1000)));
      }
    }

    if (loadingMin !== null && loadingMin > 0) {
      const loadingStartMs =
        unloadingMin !== null && unloadingMin > 0
          ? etaMs + unloadingMin * 60 * 1000
          : etaMs;

      const loadingEndMs = loadingStartMs + loadingMin * 60 * 1000;
      const safeLoadEndMs = Math.min(loadingEndMs, etdMs);

      if (nowMs >= loadingStartMs && nowMs < safeLoadEndMs) {
        const diffMs = safeLoadEndMs - nowMs;
        remainingLoading = Math.max(0, Math.ceil(diffMs / (60 * 1000)));
      }
    }

    return { remainingUnloading, remainingLoading };
  }

  _updateContainersSimple(ship, status, remainingLoadingMinutes, remainingUnloadingMinutes) {
    const visit = ship.userData.vesselVisit;
    const containers = ship.userData.containerMeshes;

    if (!visit || !containers || !containers.length) return;

    const total = containers.length;
    const unloadingTotal = visit.unloadingMinutes ?? 0;
    const loadingTotal = visit.loadingMinutes ?? 0;

    const showAll = () => {
      for (const mesh of containers) mesh.visible = true;
    };

    if (status === 'Waiting' || status === 'Completed') {
      showAll();
      return;
    }

    if (status === 'Unloading' && unloadingTotal > 0) {
      const remaining = Math.max(remainingUnloadingMinutes ?? unloadingTotal, 0);
      const progress = 1 - Math.min(remaining / unloadingTotal, 1);
      const visibleCount = Math.round(total * (1 - progress));

      for (let i = 0; i < total; i++) containers[i].visible = i < visibleCount;
      return;
    }

    if (status === 'Loading' && loadingTotal > 0) {
      const remaining = Math.max(remainingLoadingMinutes ?? loadingTotal, 0);
      const progress = 1 - Math.min(remaining / loadingTotal, 1);
      const visibleCount = Math.round(total * progress);

      for (let i = 0; i < total; i++) containers[i].visible = i < visibleCount;
      return;
    }

    showAll();
  }

  applyStatusVisual(ship, status) {
    void ship;
    void status;
  }

  buildTooltip(visit, status) {
    if (!visit) return `Status: ${status}`;

    const dockId = visit.dockId?.entityID ?? visit.dockId ?? 'N/A';
    const etaStr = visit.eta ?? 'N/A';
    const etdStr = visit.etd ?? 'N/A';
    const vesselId = visit.vesselId ?? 'N/A';
    const unloading = visit.unloadingMinutes ?? 'N/A';
    const loading = visit.loadingMinutes ?? 'N/A';

    return [
      `Vessel ID: ${vesselId}`,
      `Dock: ${dockId}`,
      `Status: ${status}`,
      `ETA: ${etaStr}`,
      `ETD: ${etdStr}`,
      `Unloading: ${unloading} min`,
      `Loading: ${loading} min`
    ].join('\n');
  }

  // ============================================================
  // MOTION LOGIC, PURE TIME BASED, SUPPORTS TIME JUMPS
  // ============================================================

  _updateMotionForShip(ship, simDateTime) {
    const eta = ship.userData.eta;
    const etd = ship.userData.etd;
    const dockPos = ship.userData.dockPosition;
    const approachPos = ship.userData.approachPosition || dockPos;
    const departPos = ship.userData.departPosition || approachPos;

    if (!eta || !etd || !dockPos) return;

    const nowMs = simDateTime.getTime();
    const etaMs = eta.getTime();
    const etdMs = etd.getTime();

    const ARRIVAL_WINDOW_MS = this.ARRIVAL_WINDOW_HOURS * 60 * 60 * 1000;
    const DEPARTURE_WINDOW_MS = this.DEPARTURE_WINDOW_HOURS * 60 * 60 * 1000;

    const arrivalStart = etaMs - ARRIVAL_WINDOW_MS;
    const departureEnd = etdMs + DEPARTURE_WINDOW_MS;

    if (nowMs <= arrivalStart) {
      ship.position.copy(approachPos);
      return;
    }

    if (nowMs > arrivalStart && nowMs < etaMs) {
      const denom = (etaMs - arrivalStart) || 1;
      const t = (nowMs - arrivalStart) / denom;
      const tc = Math.min(Math.max(t, 0), 1);
      ship.position.lerpVectors(approachPos, dockPos, tc);
      return;
    }

    if (nowMs >= etaMs && nowMs <= etdMs) {
      ship.position.copy(dockPos);
      return;
    }

    if (nowMs > etdMs && nowMs < departureEnd) {
      const denom = (departureEnd - etdMs) || 1;
      const t = (nowMs - etdMs) / denom;
      const tc = Math.min(Math.max(t, 0), 1);
      ship.position.lerpVectors(dockPos, departPos, tc);
      return;
    }

    ship.position.copy(departPos);
  }
}

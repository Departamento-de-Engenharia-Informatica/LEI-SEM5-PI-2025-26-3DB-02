// core/app.js
import * as THREE from 'three';
import {OrbitControls} from 'controls';
import * as TWEEN from 'TWEEN';
import {DayNightCycle} from '../world/dayNightCycle.js';

export class App {
  constructor(user, storageAreas, vesselVisits, resources) {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({antialias: true, logarithmicDepthBuffer: true});
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x87ceeb);
    document.body.appendChild(this.renderer.domElement);
    this.user = user;
    window.currentUser = user;

    console.log("🚀 User loaded into 3D app:", this.user);

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.002);
    this.scene.scale.set(0.1, 0.1, 0.1);

    // Camera
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 5, 8000);
    this.camera.position.set(100, 60, 150);
    this.INITIAL_CAMERA_POSITION = this.camera.position.clone();

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI;
    this.controls.enableZoom = true;
    const center = new THREE.Vector3(0, 0, 0);
    this.controls.target.copy(center);
    this.camera.lookAt(center);
    this.INITIAL_CONTROLS_TARGET = center.clone();

    console.log("Initial camera position:", this.camera.position.toArray());

    // Clock
    this.clock = new THREE.Clock();

    // Day/night
    this.dayNight = null;
    this.addLighting();

    // Water
    this.addWater();

    // Object picking
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = new THREE.Vector2(); // save the position where the button was pressed
    this.dragThresholdPx = 4; // pixels tolerance to see if it is considered an actual "click"
    this.SELECTED = null;
    this.INTERSECTED = null;

    // Spotlight state (for the user story)
    this.focusLight = null;
    this.focusLightTarget = null;
    this.focusLightHelper = null;

    // Animation config - Transition duration - For Testing
    this.cameraFocusDuration = 800;
    this.spotlightTransitionDuration = 800;

    // Events
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('keydown', (e) => this.onKeyPress(e));

    // Error logging
    window.addEventListener('error', (e) =>
      console.error('Global error:', e.error || e.message)
    );
    window.addEventListener('unhandledrejection', (e) =>
      console.error('Unhandled promise rejection:', e.reason)
    );
  }

  // ---------------- Scene helpers ----------------

  addLighting() {
    this.dayNight = new DayNightCycle(this.scene);
    this.dayNight.setTime(12);
    this.dayNight.setSpeed(1);
    this.dayNight.setPlaying(false);
  }

  addWater() {
    const geometry = new THREE.PlaneGeometry(80000, 80000);
    const material = new THREE.MeshPhongMaterial({
      color: 0x1e90ff,
      shininess: 80,
      transparent: true,
      opacity: 0.9,
    });
    const water = new THREE.Mesh(geometry, material);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -50;
    water.receiveShadow = true;
    this.scene.add(water);
    this.water = water;
    console.log('Water plane added');
  }

  // ---------------- Pointer & selection ----------------
  onPointerDown(event) {
    this.pointerDownPos.set(event.clientX, event.clientY);
  }

  onPointerUp(event) {
    if (this.isPointerOverUI(event)) {
      return;
    }

    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    const distSq = dx * dx + dy * dy;

    if (distSq < this.dragThresholdPx * this.dragThresholdPx) {
      this.onPointerClick(event);
    }
  }

  onPointerClick(event) {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Only selectable objects
    const pickables = [];
    this.scene.traverse(obj => {
      if (obj?.userData?.selectable) pickables.push(obj);
    });

    const intersects = this.raycaster.intersectObjects(pickables, true);

    if (intersects.length > 0) {
      let selectableObject = intersects[0].object;

      // climb until selectable, but stop if it becomes ignored
      while (selectableObject && !selectableObject.userData.selectable) {
        selectableObject = selectableObject.parent;
      }

      // if ignored, try next intersections
      if (selectableObject && this.isIgnoredPickObject(selectableObject)) {
        let found = null;
        for (const hit of intersects) {
          let o = hit.object;
          while (o && !o.userData.selectable) o = o.parent;
          if (o && !this.isIgnoredPickObject(o)) {
            found = o;
            break;
          }
        }
        selectableObject = found;
      }

      this.setSelectedObject(selectableObject && selectableObject.userData.selectable ? selectableObject : null);
    } else {
      this.setSelectedObject(null);
    }
  }

  onPointerMove(event) {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  }

  setSelectedObject(newObject) {
    const defaultHighlightColor = 0x228B22;

    const isSameObject = this.SELECTED === newObject;

    if (this.SELECTED) {
      this.SELECTED.traverse(child => {
        if (child.isMesh) {
          if (child.userData.originalMaterial) {
            child.material = child.userData.originalMaterial;
            delete child.userData.originalMaterial;
          } else if (child.material) {
            child.material.emissive.setHex(0x000000);
          }
        }
      });
    }

    this.SELECTED = isSameObject ? null : newObject;

    if (this.SELECTED) {
      if (this.SELECTED.userData.type === 'Vessel') {
        const highlightMaterial = new THREE.MeshStandardMaterial({
          emissive: new THREE.Color(defaultHighlightColor),
          emissiveIntensity: 2,
          roughness: 0.4,
          metalness: 0.55,
          transparent: true,
          opacity: 0.9
        });
        this.SELECTED.traverse(child => {
          if (child.isMesh && child.material) {
            if (!child.userData.originalMaterial) child.userData.originalMaterial = child.material;
            child.material = highlightMaterial;
          }
        });
      } else {
        this.SELECTED.traverse(child => {
          if (child.isMesh && child.material) child.material.emissive.setHex(defaultHighlightColor);
        });
      }
      const panel = document.getElementById("info-panel");
      if (panel && panel.style.display === "block") {
        this.showObjectInfo(this.SELECTED);
      }
      this.focusCameraOn(this.SELECTED);
      this.focusLightOn(this.SELECTED);
    } else {
      const panel = document.getElementById("info-panel");
      if (panel) panel.style.display = "none";
      this.focusLightOn(null);
      this.resetCamera();
    }
  }

  isPointerOverUI(event) {
    const panel = document.getElementById("info-panel");
    if (panel && (event.target === panel || panel.contains(event.target))) {
      return true;
    }

    if (event.target.tagName === 'BUTTON' || event.target.tagName === 'INPUT' || event.target.classList.contains('close-x')) {
      return true;
    }
    return false;
  }

  onKeyPress(event) {
    if (event.key.toLowerCase() === 'i') {
      if (this.SELECTED) {
        const panel = document.getElementById("info-panel");

        if (panel && panel.style.display === "block") {
          panel.style.display = "none";
        } else {
          this.showObjectInfo(this.SELECTED);
        }
      } else {
        console.log("No object selected to show/hide info.");
      }
    }
    if (event.key.toLowerCase() === 'r') {
      this.setSelectedObject(null);
      this.resetCameraToOverview(true);
    }
  }

  // ---------------- Info panel with role-based capacity ----------------
  showObjectInfo(object) {
    const getRandom = (min, max, decimals = 3) =>
      (Math.random() * (max - min) + min).toFixed(decimals);

    const roles = this.user?.roles ?? [];
    const rolesToCheck = ["PortAuthorityOfficer", "LogisticsOperator"];
    const canView = roles.some(role => rolesToCheck.includes(role));

    const info = object.userData.info || {};
    const vesselData = info.vessel || {};
    const panel = document.getElementById("info-panel");
    if (!panel) return;

    panel.style.maxHeight = "70vh";
    panel.style.overflowY = "auto";
    panel.style.display = "block";
    panel.style.width = "260px";
    panel.style.padding = "10px";
    panel.style.fontSize = "0.75rem";

    const nameCoordsMatch = object.name?.match(/\(\d+,\s*\d+\)/);
    const coords = nameCoordsMatch ? nameCoordsMatch[0] : "";
    const sizeMatch = object.name?.match(/\d+x\d+/);
    const size = sizeMatch ? sizeMatch[0] : "Standard";

    const type = object.userData.type;
    const resourceType = (info.resourceType || "").toLowerCase();

    let contentHtml = "";
    const isWarehouse = type === "Warehouse";
    const isCrane = resourceType.includes("crane") || type?.toLowerCase().includes("crane");
    const isVessel = type === "Vessel" || !!info.vesselId || !!info.eta;
    const isDock = !!info?.allowedVesselTypes || type?.includes("Dock");

    const formatMinutes = (mins) => {
      if (!mins) return "0h";
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    };

    const formatDate = (d) => d ? new Date(d).toLocaleString('en-GB') : "N/A";

    const headerLabel = "Shipping Unit";
    const headerTitle = info.id ?? "CONT-N/A";
    const headerSub = `Standard Container`;

    const dataRow = (label, value, isHighlight = false) => `
    <div style="display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
      <span style="color: #94a3b8; font-size: 0.8rem;">${label}</span>
      <span style="color: ${isHighlight ? '#38bdf8' : '#f1f5f9'}; font-size: 0.8rem; font-weight: 500; text-align: right; margin-left: 10px;">${value}</span>
    </div>
  `;

    if (isVessel) {
      contentHtml += `
  <div style="margin-bottom: 12px; border-bottom: 1px solid #334155; padding-bottom: 8px;">
    <div style="font-size: 0.65rem; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Vessel Visit</div>
    <h3 style="margin: 0; font-size: 1.1rem; color: #f1f5f9;">${info.id ?? "N/A"}</h3>
    <div style="margin-top: 6px; font-size: 0.85rem; color: #38bdf8; font-weight: bold;">
       ${vesselData.name?.entityID ?? "Unknown Vessel"}
       <span style="color: #64748b; font-size: 0.75rem; font-weight: normal;">(IMO: ${vesselData.id?.entityID ?? "N/A"}) ${coords}</span>
    </div>
  </div>
`;
    } else if (isDock) {
      contentHtml += `
  <div style="margin-bottom: 12px; border-bottom: 1px solid #334155; padding-bottom: 8px;">
    <div style="font-size: 0.65rem; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Berth Facility</div>
    <h3 style="margin: 0; font-size: 1.1rem; color: #f1f5f9;">${info.id ?? "N/A"}</h3>
    <div style="margin-top: 6px; font-size: 0.85rem; color: #38bdf8; font-weight: bold;">
       ${info.name?.entityID ?? "Standard Dock"}
    </div>
       <span style="color: #64748b; font-size: 0.75rem; font-weight: normal;">(Terminal: ${info.location?.terminalName ?? "N/A"} • Code: ${info.location?.berthCode ?? "N/A"}) ${coords}</span>
    </div>
  </div>
`;
    } else if (isWarehouse) {
      contentHtml += `
  <div style="margin-bottom: 12px; border-bottom: 1px solid #334155; padding-bottom: 8px;">
    <div style="font-size: 0.65rem; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Storage Facility</div>
    <h3 style="margin: 0; font-size: 1.1rem; color: #f1f5f9;">${info.id ?? "N/A"}</h3>
    <div style="margin-top: 6px; font-size: 0.85rem; color: #38bdf8; font-weight: bold;">
       Warehouse ${size}
    </div>
    <div style="margin-top: 6px; font-size: 0.85rem; color: #38bdf8; font-weight: bold;">
       <span style="color: #64748b; font-size: 0.75rem; font-weight: normal;">(Terminal: ${info.location?.terminalName ?? "N/A"} - Code: ${info.location?.berthCode ?? "N/A"}) ${coords}</span>
    </div>
  </div>
`;
    } else if (isCrane) {
      contentHtml += `
  <div style="margin-bottom: 12px; border-bottom: 1px solid #334155; padding-bottom: 8px;">
    <div style="font-size: 0.65rem; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">Port Resource</div>
    <h3 style="margin: 0; font-size: 1.1rem; color: #f1f5f9;">${info.id ?? "N/A"}</h3>
    <div style="margin-top: 6px; font-size: 0.85rem; color: #38bdf8; font-weight: bold;">
       ${info.name ?? "Crane Unit"}
       <span style="color: #64748b; font-size: 0.75rem; font-weight: normal;">(${info.resourceType?.replace('_', ' ') ?? "General"}) ${coords}</span>
    </div>
  </div>
`;
    } else {
      contentHtml += `
    <div style="margin-bottom: 12px; border-bottom: 1px solid #334155; padding-bottom: 8px;">
      <div style="font-size: 0.65rem; color: #64748b; text-transform: uppercase; letter-spacing: 1px;">${headerLabel}</div>
      <h3 style="margin: 0; font-size: 1.1rem; color: #f1f5f9;">${headerTitle}</h3>
      <div style="margin-top: 6px; font-size: 0.85rem; color: #38bdf8; font-weight: bold;">${headerSub}</div>
      <span style="color: #64748b; font-size: 0.75rem; font-weight: normal;">(40ft High Cube) ${coords}</span>
    </div>
  `;
    }

    if (isWarehouse) {
      contentHtml += `
    ${dataRow("Type", info.type ?? "Yard")}
    ${dataRow("Berth Code", info.location?.berthCode ?? "N/A")}
    ${dataRow("Status", info.status ?? "Active", true)}
  `;

      if (canView) {
        const occupancy = info.currentOccupancy?.capacity ?? 0;
        const max = info.maximumCapacity?.capacity ?? 0;
        const occupancyPercent = max > 0 ? Math.round((occupancy / max) * 100) : 0;

        contentHtml += `
      <div style="margin: 12px 0; padding: 10px; background: rgba(0,0,0,0.2); border-radius: 4px; border: 1px solid rgba(255,255,255,0.05);">
        <b style="font-size: 0.7rem; color: #38bdf8; display: block; margin-bottom: 8px; text-transform: uppercase;">Capacity Usage</b>

        <div style="width: 100%; height: 6px; background: #1e293b; border-radius: 3px; margin-bottom: 8px; overflow: hidden;">
          <div style="width: ${occupancyPercent}%; height: 100%; background: ${occupancyPercent > 90 ? '#ef4444' : '#38bdf8'}; transition: width 0.3s;"></div>
        </div>

        ${dataRow("Current Load", occupancy.toLocaleString() + " TEU")}
        ${dataRow("Max Capacity", max.toLocaleString() + " TEU")}
        ${dataRow("Usage", occupancyPercent + "%")}
      </div>

      <div style="margin-top: 10px; border-top: 1px solid #334155; padding-top: 8px;">
        <b style="font-size: 0.75rem; color: #38bdf8; display: block; margin-bottom: 5px;">LINKED DOCKS</b>
        <div style="display: flex; flex-wrap: wrap; gap: 4px;">
          ${info.docks?.length ? info.docks.map(dock => `
            <span style="font-size: 0.65rem; background: rgba(255, 255, 255, 0.05); color: #cbd5e1; padding: 2px 6px; border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.1);">
              ${dock.id}
            </span>
          `).join('') : '<span style="color: #64748b; font-size: 0.7rem;">No direct dock links</span>'}
        </div>
      </div>

      <div style="margin-top: 12px; background: rgba(56, 189, 248, 0.05); padding: 8px; border-radius: 4px; border: 1px solid rgba(56, 189, 248, 0.1);">
        <div style="font-size: 0.7rem; color: #64748b; text-transform: uppercase; font-weight: bold;">Notes:</div>
        <div style="font-size: 0.75rem; color: #94a3b8; margin-top: 3px; line-height: 1.2;">
          ${info.complementaryInformation ?? "No additional operational notes listed."}
        </div>
      </div>
    `;
      }
    } else if (isCrane) {
      contentHtml += `
    <div style="background: rgba(56, 189, 248, 0.05); padding: 8px; border-radius: 4px; margin-bottom: 12px; border: 1px solid rgba(56, 189, 248, 0.1);">
      ${dataRow("Operational Status", info.availability ?? info.status ?? "N/A", true)}
      ${dataRow("System Active", info.active ? "🟢 Yes" : "🔴 No")}
      ${dataRow("Setup Duration", formatMinutes(info.setupMinutes ?? info.setupTime))}
    </div>
  `;

      if (canView) {
        contentHtml += `
      <div style="margin-top: 10px;">
        <b style="font-size: 0.7rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Performance Metrics</b>
        <div style="margin-top: 5px; background: rgba(0,0,0,0.2); padding: 8px; border-radius: 4px;">
          ${dataRow("Average Speed", (info.avgSpeedKmPerHour ?? "N/A") + " km/h")}
          ${dataRow("Work Cycle", info.setupDescription ?? "Standard Operation")}
        </div>
      </div>

      <div style="margin-top: 15px; border-top: 1px solid #334155; padding-top: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <b style="font-size: 0.75rem; color: #38bdf8; text-transform: uppercase;">Required Qualifications</b>
          <span style="font-size: 0.65rem; color: #64748b;">${info.qualifications?.length ?? 0} listed</span>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 6px;">
          ${info.qualifications?.length ? info.qualifications.map(q => `
            <div title="${q.description}" style="
              font-size: 0.65rem;
              background: rgba(56, 189, 248, 0.1);
              color: #38bdf8;
              padding: 4px 8px;
              border-radius: 4px;
              border: 1px solid rgba(56, 189, 248, 0.2);
              cursor: help;
            ">
              <b>${q.id}</b>
              <div style="font-size: 0.55rem; color: #94a3b8; margin-top: 1px;">${q.description}</div>
            </div>
          `).join('') : '<div style="font-size: 0.7rem; color: #64748b; font-style: italic;">No specific qualifications required</div>'}
        </div>
      </div>

      <div style="margin-top: 15px; padding: 8px; border-left: 2px solid #334155; background: rgba(255,255,255,0.02);">
        <div style="font-size: 0.65rem; color: #64748b; text-transform: uppercase;">Safety & Setup Notes:</div>
        <div style="font-size: 0.75rem; color: #cbd5e1; margin-top: 4px; line-height: 1.3;">
          ${info.setupDescription || "Equipment ready for standard port operations. Safety checks mandatory before shift start."}
        </div>
      </div>
    `;
      }
    } else if (isDock) {
      contentHtml += `
    ${dataRow("ID", info.id ?? "N/A")}
    ${dataRow("Length", (info.lengthM ?? "N/A") + " m")}
    ${dataRow("Depth", (info.depthM ?? "N/A") + " m")}
    ${dataRow("Status", info.availability ?? "N/A", true)}
  `;

      if (canView) {
        contentHtml += `
      ${dataRow("Max Draft", (info.maxDraftM ?? "N/A") + " m")}

      <div style="margin-top: 15px; border-top: 1px solid #334155; padding-top: 8px;">
        <b style="font-size: 0.75rem; color: #38bdf8; display: block; margin-bottom: 5px;">ASSIGNED RESOURCES (${info.resources?.length ?? 0})</b>
        <div style="max-height: 100px; overflow-y: auto; background: rgba(0,0,0,0.2); padding: 4px; border-radius: 4px;">
          ${info.resources?.length ? info.resources.map(res => `
            <div style="font-size: 0.7rem; padding: 3px 0; border-bottom: 1px solid rgba(255,255,255,0.05); color: #cbd5e1;">
              🏗️ <b>${res.name}</b> <small style="color: #64748b;">[${res.resourceType}]</small>
              <div style="color: #94a3b8; padding-left: 15px;">Setup: ${res.setupMinutes}m • ${res.availability}</div>
            </div>
          `).join('') : '<div style="font-size: 0.7rem; color: #64748b;">No resources assigned</div>'}
        </div>
      </div>

      <div style="margin-top: 10px; border-top: 1px solid #334155; padding-top: 8px;">
        <b style="font-size: 0.75rem; color: #38bdf8; display: block; margin-bottom: 5px;">ALLOWED VESSEL TYPES</b>
        <div style="display: flex; flex-wrap: wrap; gap: 4px;">
          ${info.allowedVesselTypes?.length ? info.allowedVesselTypes.map(v => `
            <span style="font-size: 0.65rem; background: rgba(56, 189, 248, 0.15); color: #38bdf8; padding: 2px 6px; border-radius: 10px; border: 1px solid rgba(56, 189, 248, 0.3);">
              ${v.id?.entityID ?? "N/A"}
            </span>
          `).join('') : '<span style="color: #64748b; font-size: 0.7rem;">None listed</span>'}
        </div>
      </div>
    `;
      }
    } else if (isVessel) {
      const manifests = info.manifests ?? [];
      const crew = info.crewInfo ?? null;
      const vessel = info.vessel;
      const priorityColor = vessel?.priority === 'High' ? '#ef4444' : (vessel?.priority === 'Normal' ? '#38bdf8' : '#10b981');

      contentHtml += `
      <div style="background: rgba(56, 189, 248, 0.05); padding: 8px; border-radius: 4px; margin-bottom: 10px; border: 1px solid rgba(56, 189, 248, 0.1);">
        ${dataRow("Vessel Name", vessel?.name?.entityID ?? "N/A", true)}
        ${dataRow("Type", vessel?.vesselType?.id?.entityID ?? "N/A")}
        ${dataRow("Dimensions", vessel?.vesselType ? `${vessel.vesselType.dimension.length}m x ${vessel.vesselType.dimension.width}m` : "N/A")}
        ${dataRow("Capacity", vessel?.vesselType?.maxCapacity ? `${vessel.vesselType.maxCapacity.capacity.toLocaleString()} TEU` : "N/A")}
        ${dataRow("Operator", vessel?.operator?.entityID ?? "N/A")}
        ${dataRow("Priority", `<span style="color: ${priorityColor}; font-weight: bold;">${vessel?.priority ?? "Normal"}</span>`)}
      </div>
    `;

      contentHtml += `
      ${dataRow("Vessel IMO", info.vesselId ?? "N/A")}
      ${dataRow("Status", info.status ?? "N/A", true)}
      ${canView ? `
        ${dataRow("Visit ID", info.id ?? "N/A")}
        ${dataRow("Shipping Agent ID", vessel.ownerId ?? "N/A")}
        ${dataRow("ETA", formatDate(info.eta))}
        ${dataRow("ETD", formatDate(info.etd))}
        ${dataRow("Dock", info.dockId?.entityID ?? "N/A")}

         <div style="display: flex; gap: 5px; margin-top: 8px;">
           <div style="flex: 1; background: rgba(0,0,0,0.3); padding: 6px; border-radius: 4px; font-size: 0.75rem; color: #cbd5e1; text-align: center;">
             Unload time: <b>${formatMinutes(info.unloadingMinutes)}</b>
           </div>
           <div style="flex: 1; background: rgba(0,0,0,0.3); padding: 6px; border-radius: 4px; font-size: 0.75rem; color: #cbd5e1; text-align: center;">
             Load time: <b>${formatMinutes(info.loadingMinutes)}</b>
           </div>
        </div>

        <div style="margin-top: 10px; border-top: 1px solid #334155; padding-top: 8px;">
          <b style="font-size: 0.75rem; color: #38bdf8; display: block; margin-bottom: 4px;">CREW INFORMATION</b>
          ${dataRow("Captain", crew?.captainName ?? "N/A")}
          ${dataRow("Total Number", crew?.crewMembersNumber ?? "N/A")}
          <div style="margin-top: 12px; margin-bottom: 4px; font-size: 0.85rem; color: #ffffff; font-weight: 600; border-bottom: 1px solid rgba(56, 189, 248, 0.3); padding-bottom: 4px;">
                Crew Members:
          </div>
            <div style="max-height: 120px; overflow-y: auto; background: rgba(0,0,0,0.2); padding: 6px; border-radius: 4px;">
                ${crew?.crewMembers?.length ? crew.crewMembers.map(member => `
                <div style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                <div style="font-size: 0.9rem; color: #ffffff; font-weight: 500;">${member.name?.entityID}</div>
                <div style="font-size: 0.75rem; color: #94a3b8;">
                ${member.nationality} • <span style="color: #64748b;">ID: ${member.citizenId}</span>
              </div>
            </div>
          `).join('') : '<div style="font-size: 0.8rem; color: #64748b; padding: 10px; text-align: center;">No individual records found</div>'}
            </div>
        </div>

        <div style="margin-top: 10px; border-top: 1px solid #334155; padding-top: 8px; max-height: 200px; overflow-y: auto;">
          <b style="font-size: 0.75rem; color: #38bdf8;">MANIFESTS (${manifests.length})</b>
          ${manifests.map((m, i) => {
        const isHazard = m.cargoType === "Hazmat" || m.cargoType === "Dangerous" || m.isDangerousOrHazardous;
        return `
              <div style="margin-top: 5px; padding: 5px; background: rgba(255,255,255,0.03); border-radius: 4px;">
                <div style="font-size: 0.75rem; font-weight: bold; color: #f1f5f9;">#${i + 1} - ${m.description ?? "No description"}</div>
                <div style="display: flex; justify-content: space-between; font-size: 0.7rem; margin-bottom: 4px;">
                  <span>Type: <b style="color: ${isHazard ? '#ef4444' : '#10b981'}">${m.cargoType}</b></span>
                  <span>ID: ${m.id}</span>
                </div>

                <div style="padding-left: 5px; border-left: 2px solid rgba(56, 189, 248, 0.3);">
                  ${m.containers?.map(c => `
                    <div style="font-size: 0.65rem; color: #94a3b8;">
                      📦 <b>Container ${c.id}</b>: ${c.description}
                    </div>
                  `).join('')}
                </div>
              </div>
            `;
      }).join('')}
        </div>
      ` : ''}
    `;
    } else {
      contentHtml += `
      <div style="margin-bottom: 12px; background: rgba(56, 189, 248, 0.05); padding: 8px; border-radius: 4px; border: 1px solid rgba(56, 189, 248, 0.1);">
        <b style="font-size: 0.75rem; color: #38bdf8; display: block; margin-bottom: 5px; text-transform: uppercase;">Technical Dimensions</b>
        ${dataRow("Length", (info.lengthM ?? getRandom(6, 12)) + " m")}
        ${dataRow("Width", (info.widthM ?? getRandom(2.3, 2.5)) + " m")}
        ${dataRow("Height", (info.heightM ?? getRandom(2.5, 2.9)) + " m")}
      </div>

      <div style="margin-top: 10px; border-top: 1px solid #334155; padding-top: 8px;">
        <b style="font-size: 0.75rem; color: #38bdf8; display: block; margin-bottom: 5px; text-transform: uppercase;">Weight & Capacity</b>
        <div style="background: rgba(0,0,0,0.2); padding: 8px; border-radius: 4px;">
          ${dataRow("Max Gross", (info.maxWeightKg ?? getRandom(25000, 32000, 0)) + " kg")}
          ${dataRow("Tare Weight", (info.tareWeightKg ?? getRandom(3000, 4500, 0)) + " kg")}
          ${dataRow("Net Payload", (info.payloadKg ?? getRandom(20000, 28000, 0)) + " kg", true)}
          ${dataRow("Internal Vol.", (info.volumeM3 ?? getRandom(33, 76, 1)) + " m³")}
        </div>
      </div>

      ${canView ? `
        <div style="margin-top: 12px; font-size: 0.7rem; color: #64748b; font-style: italic; text-align: center; border: 1px dashed rgba(255,255,255,0.1); padding: 5px;">
          CSC Safety Approval: Certified • Last Inspection: ${new Date().toLocaleDateString('en-GB')}
        </div>
      ` : ''}
    `;
    }

    // Inject content and show panel
    panel.innerHTML = `
    <div style="position: relative;">
      <span id="close-x" style="position: absolute; top: -10px; right: -5px; cursor: pointer; color: #94a3b8; font-size: 1.4rem;">&times;</span>
      ${contentHtml}
      <button id="close-btn-bottom" style="width: 100%; margin-top: 15px; padding: 8px; background: #334155; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.8rem;">Close</button>
    </div>
  `;

    panel.style.display = "block";

    const hidePanelOnly = (event) => {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      panel.style.display = "none";
    };

    document.getElementById("close-x").onclick = hidePanelOnly;
    document.getElementById("close-btn-bottom").onclick = hidePanelOnly;
  }

  // ---------------- Simulation helpers for vessels ----------------
  getSimulationDateTime() {
    const dateStr = this.simulationDate || new Date().toISOString().substring(0, 10);
    const [year, month, day] = dateStr.split('-').map(Number);
    const hours = this.getTimeOfDay();
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return new Date(year, month - 1, day, h, m);
  }

  // ---------------- Light Focus helpers ----------------
  focusLightOn(targetObject) {
    if (!targetObject) {
      if (this.focusLight) this.focusLight.visible = false;
      return;
    }

    const box = new THREE.Box3().setFromObject(targetObject);
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const objectRadius = sphere.radius;

    if (!this.focusLight) {
      this.focusLight = new THREE.SpotLight(0xffffff, 200);
      this.focusLight.castShadow = true;
      this.focusLight.penumbra = 0.4;
      this.focusLight.decay = 1;

      this.focusLightTarget = new THREE.Object3D();
      this.scene.add(this.focusLightTarget);
      this.focusLight.target = this.focusLightTarget;
      this.scene.add(this.focusLight);
    }

    const lightDistanceOffset = objectRadius * 2.5;
    const invScale = 1 / this.scene.scale.x;

    const targetAngle = Math.atan((objectRadius * 1.2) / lightDistanceOffset);
    this.focusLight.angle = Math.min(targetAngle, Math.PI / 3);

    this.focusLightTarget.position.set(
      center.x * invScale,
      center.y * invScale,
      center.z * invScale
    );

    this.focusLight.intensity = 150 + (objectRadius * 2);
    this.focusLight.distance = lightDistanceOffset * 4;
    this.focusLight.visible = true;
  }

  // ---------------- Spotlight config helpers ----------------

  getSelectableCategory(obj) {
    if (!obj) return 'Unknown';

    const udType = (obj.userData?.type ?? '').toString().toLowerCase();
    const infoType = (obj.userData?.info?.resourceType ?? '').toString().toLowerCase();

    // You can adjust these mappings to match your exact project naming
    if (udType.includes('warehouse')) return 'Warehouse';
    if (udType.includes('container')) return 'Container';
    if (udType.includes('vessel')) return 'Vessel';
    if (infoType.includes('crane') || udType.includes('crane')) return 'Crane';

    // If your objects store type in other fields, add here
    return 'Unknown';
  }

  getSpotlightProfile(category) {
    // These are good starting values, tune as needed
    // angle is in radians, smaller angle = tighter spot
    const profiles = {
      Warehouse: {intensity: 200, distance: 55000, angle: Math.PI / 12, penumbra: 0.55, decay: 1.0},
      Container: {intensity: 200, distance: 45000, angle: Math.PI / 24, penumbra: 0.45, decay: 1.0},
      Crane: {intensity: 200, distance: 65000, angle: Math.PI / 24, penumbra: 0.60, decay: 1.0},
      Vessel: {intensity: 200, distance: 90000, angle: Math.PI / 7, penumbra: 0.60, decay: 1.0},
      Unknown: {intensity: 200, distance: 30000, angle: Math.PI / 12, penumbra: 0.60, decay: 1.0},
    };

    return profiles[category] ?? profiles.Unknown;
  }

  applySpotlightProfile(light, profile) {
    if (!light || !profile) return;

    // Smoothly animate spotlight params if you want
    light.intensity = profile.intensity;
    light.distance = profile.distance;
    light.angle = profile.angle;
    light.penumbra = profile.penumbra;
    light.decay = profile.decay;

    // Shadow camera far should be >= distance for better shadows
    if (light.shadow && light.shadow.camera) {
      light.shadow.camera.far = Math.max(4000, Math.min(120000, profile.distance));
      light.shadow.camera.updateProjectionMatrix();
    }

    // if (this.focusLightHelper) this.focusLightHelper.update();
  }

  isIgnoredPickObject(obj) {
    // Ignore spotlight helper and its internals
    if (obj === this.focusLight) return true;
    // if (this.focusLightHelper && (obj === this.focusLightHelper || obj.parent === this.focusLightHelper)) return true;

    // Ignore dock ground tiles (from your DockManager)
    const t = obj?.userData?.type;
    if (t === 'Dock Tile Child') return true;

    // Optional: if you also want to prevent selecting the Dock Areas entirely, enable this
    const IGNORE_DOCK_AREAS = false;
    if (IGNORE_DOCK_AREAS && (obj?.userData?.type === 'Dock Area' || (obj?.name ?? '').toLowerCase().includes('dock area'))) {
      return true;
    }

    return false;
  }

  // ---------------- Camera helpers ----------------
  focusCameraOn(targetObject) {
    if (!targetObject) return;

    const box = new THREE.Box3().setFromObject(targetObject);
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const objectRadius = sphere.radius;
    const newTarget = new THREE.Vector3(center.x, center.y, center.z);

    let distanceFactor = 2.2;
    if (targetObject.userData.type === 'Vessel' || targetObject.userData.type?.includes('Dock')) {
      distanceFactor = 1.8;
    }

    const targetDistance = objectRadius * distanceFactor;
    const MIN_DIST = 25;
    const MAX_DIST = 1000;
    const finalDistance = THREE.MathUtils.clamp(targetDistance, MIN_DIST, MAX_DIST);

    const currentCameraPos = this.camera.position.clone();
    const currentTarget = this.controls.target.clone();

    const direction = new THREE.Vector3().subVectors(currentCameraPos, currentTarget).normalize();
    const finalCameraPos = newTarget.clone().add(direction.multiplyScalar(finalDistance));

    if (finalCameraPos.y < 15) finalCameraPos.y = 15;

    new TWEEN.Tween(currentTarget)
      .to(newTarget, 800)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.controls.target.copy(currentTarget))
      .start();

    new TWEEN.Tween(currentCameraPos)
      .to(finalCameraPos, 800)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.camera.position.copy(currentCameraPos))
      .onComplete(() => this.controls.update())
      .start();
  }

  resetCameraToOverview(animated = true, duration = 1000) {
    const targetCameraPos = this.INITIAL_CAMERA_POSITION.clone();
    const targetControlsTarget = this.INITIAL_CONTROLS_TARGET.clone();

    if (!animated) {
      this.camera.position.copy(targetCameraPos);
      this.controls.target.copy(targetControlsTarget);
      this.controls.update();
      return;
    }

    const currentCameraPos = this.camera.position.clone();
    const currentTarget = this.controls.target.clone();

    new TWEEN.Tween(currentTarget)
      .to(targetControlsTarget, duration)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.controls.target.copy(currentTarget))
      .start();

    new TWEEN.Tween(currentCameraPos)
      .to(targetCameraPos, duration)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.camera.position.copy(currentCameraPos))
      .onComplete(() => this.controls.update())
      .start();
  }

  resetCamera() {
    this.resetCameraToOverview(true);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  checkHover() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    let foundHoverable = null;

    for (const intersect of intersects) {
      let currentObject = intersect.object;
      while (currentObject) {
        if (currentObject.userData && currentObject.userData.selectable) {

          if (currentObject !== this.SELECTED) {
            foundHoverable = currentObject;
          }

          break;
        }
        currentObject = currentObject.parent;
      }
      if (foundHoverable) break;
    }

    if (foundHoverable !== this.INTERSECTED) {
      if (this.INTERSECTED && this.INTERSECTED !== this.SELECTED) {
        this.INTERSECTED.traverse(c => {
          if (c.isMesh && c.material) {
            c.material.emissive.setHex(0x000000);
          }
        });
      }

      if (foundHoverable && foundHoverable !== this.SELECTED) {
        foundHoverable.traverse(c => {
          if (c.isMesh && c.material) {
            c.material.emissive.setHex(0x181818);
          }
        });
      }

      this.INTERSECTED = foundHoverable;
    }
  }

  // ---------------- Day/night helpers ----------------
  setTimeOfDay(hours) {
    this.dayNight?.setTime(hours);
  }

  setDayNightSpeed(speed) {
    this.dayNight?.setSpeed(speed);
  }

  playDayNight() {
    this.dayNight?.setPlaying(true);
  }

  pauseDayNight() {
    this.dayNight?.setPlaying(false);
  }

  toggleDayNightPlay() {
    this.dayNight?.togglePlay();
  }

  getTimeOfDay() {
    return this.dayNight?.timeOfDay ?? 0;
  }

  // ---------------- Animation loop ----------------
  start() {
    const loop = (time) => {
      const delta = this.clock.getDelta();
      TWEEN.update(time);
      this.controls.update();
      this.checkHover();
      if (this.dayNight) this.dayNight.update(delta);

      if (this.port && this.port.vesselManager) {
        const simDateTime = this.getSimulationDateTime();
        this.port.vesselManager.updateStatuses(simDateTime);
      }

      if (this.focusLight && this.focusLight.visible) {
        // Keep light exactly at camera position every frame
        const invScale = 1 / this.scene.scale.x;
        this.focusLight.position.set(
          this.camera.position.x * invScale,
          this.camera.position.y * invScale,
          this.camera.position.z * invScale
        );

        // Remova estas linhas:
        /*
        this.focusLightHelper.position.set(
          this.camera.position.x * invScale,
          this.camera.position.y * invScale,
          this.camera.position.z * invScale
        );

        if (this.focusLightHelper) {
          this.focusLightHelper.update();
        }
        */
      }

      if (this.camera.position.y < 2) this.camera.position.y = 5;
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}

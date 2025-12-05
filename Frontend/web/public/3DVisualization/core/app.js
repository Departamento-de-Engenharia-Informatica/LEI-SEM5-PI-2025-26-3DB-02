// core/app.js
import * as THREE from 'three';
import { OrbitControls } from 'controls';
import * as TWEEN from 'TWEEN';
import { DayNightCycle } from '../world/dayNightCycle.js';

export class App {
  constructor(user, storageAreas, vesselVisits, resources) {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x87ceeb);
    document.body.appendChild(this.renderer.domElement);
    this.user = user;
    window.currentUser = user; // makes it globally accessible to UI / debug

    console.log("🚀 User loaded into 3D app:", this.user);
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    // Fog (same color as the sky for a smooth horizon)
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.002);

    // Global scale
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
    this.SELECTED = null;
    this.INTERSECTED = null;

    // Events
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('click', (event) => this.onPointerClick(event));
    window.addEventListener('mousemove', (event) => this.onPointerMove(event));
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

  // Simple water surface: large plane with a shiny blue material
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

  onPointerClick(event) {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const intersects = this.raycaster.intersectObjects(this.scene.children, true);

    if (intersects.length > 0) {
      let selectableObject = intersects[0].object;
      while (selectableObject && !selectableObject.userData.selectable) {
        selectableObject = selectableObject.parent;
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

    this.SELECTED = this.SELECTED === newObject ? null : newObject;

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

      this.focusCameraOn(this.SELECTED);
    } else {
      this.resetCamera();
    }
  }

  onKeyPress(event) {
    if (event.key.toLowerCase() === 'i') {
      if (this.SELECTED) this.showObjectInfo(this.SELECTED);
      else console.log("No object selected.");
    }
  }

  // ---------------- Info panel with role-based capacity ----------------
  showObjectInfo(object) {
    const roles = this.user?.roles ?? [];
    const roleToCheck = "PortAuthorityOfficer";
    const canViewCapacity = roles.includes(roleToCheck);

    const info = object.userData.info || {};
    const panel = document.getElementById("info-panel");

    if (!panel) return;

    // Type detection (string safe)
    const type = info.resourceType?.toLowerCase() ?? "";
    const isWarehouse = type === "warehouse";
    const isCrane = type.includes("crane");
    const isVessel = object.userData.type === "Vessel" || info?.eta || info?.crewInfo;

    let html = `
    <strong>${object.name || "Resource"}</strong><br><br>
    <b>Type:</b> ${info.resourceType || object.userData.type || "Unknown"}<br>
    <b>ID:</b> ${info.id ?? info.vesselId ?? "N/A"}<br>
    <b>Status:</b> ${info.status ?? "N/A"}<br>
    <ul>
  `;

    // ---------------------------
    // 🏭 Warehouse Section
    // ---------------------------
    if (isWarehouse) {
      html += `
      ${canViewCapacity ? `
        <li>Containers/hour: ${info.capacity?.containersPerHour ?? "N/A"}</li>
        <li>Containers/trip: ${info.capacity?.containersPerTrip ?? "N/A"}</li>
        <li>Current occupancy: ${info.currentOccupancy?.capacity ?? "N/A"}</li>
      ` : ''}
      <li>Details: ${info.setupDescription ?? "N/A"}</li>
    `;
    }

      // ---------------------------
      // 🏗 Crane Section
    // ---------------------------
    else if (isCrane) {
      html += `
      <li>Setup time: ${info.setupTime ?? "N/A"} min</li>
      <li>Description: ${info.setupDescription ?? "N/A"}</li>
      <li>Speed: ${info.capacity?.avgSpeedKmPerHour ?? "N/A"} km/h</li>
      <li>Qualified Operators: ${info.qualifications?.length ?? 0}</li>
    `;
    }

      // ---------------------------
      // 🚢 Vessel Section
    // ---------------------------
    else if (isVessel) {

      const manifests = info.manifests ?? [];
      const crew = info.crewInfo ?? null;

      // Format ETA/ETD
      const formatDate = (d) => d ? new Date(d).toLocaleString() : "N/A";

      html += `
      <li><b>Vessel IMO:</b> ${info.vesselId ?? "N/A"}</li>
      <li><b>ETA:</b> ${formatDate(info.eta)}</li>
      <li><b>ETD:</b> ${formatDate(info.etd)}</li>
      <li><b>Representative ID:</b> ${info.representativeId ?? "N/A"}</li>
      <li><b>Dock:</b> ${info.dockId?.entityID ?? "N/A"}</li>
      <hr>
      <li><b>Crew Info:</b></li>
      <ul>
        <li>Captain: ${crew?.captainName ?? "N/A"}</li>
        <li>Total Crew: ${crew?.crewMembersNumber ?? "N/A"}</li>
        <li>Security Officers: ${crew?.securityOfficers?.length ?? 0}</li>
      </ul>
      <hr>
      <li><b>Manifests:</b> ${manifests.length}</li>
    `;

      // Expand cargo manifest details
      manifests.forEach((m, i) => {
        const hasHazard = m.cargoType === "Hazmat" || m.cargoType === "Dangerous";
        html += `
        <ul style="margin-left:12px;">
          <li><b>Manifest #${i + 1}:</b> ${m.description ?? "No description"}</li>
          <li>Type: <span style="color:${hasHazard ? "red" : "inherit"};">
            ${m.cargoType}
          </span></li>
          <li>Containers: ${m.containers?.length ?? 0}</li>
        </ul>
      `;
      });
    }

      // ---------------------------
      // 🧩 Unknown type fallback
    // ---------------------------
    else {
      html += `<li>No specific details available</li>`;
    }

    html += `
    </ul>
    <button id="close-info-btn"
      style="width:100%;padding:6px 8px;border:none;background:#444;color:white;border-radius:6px;cursor:pointer;">
      Close
    </button>
  `;

    panel.innerHTML = html;
    panel.style.display = "block";

    document.getElementById("close-info-btn").onclick = () => panel.style.display = "none";
  }

  getSimulationDateTime() {
    // simulationDate is set from the HTML date picker in main.js
    const dateStr = this.simulationDate || new Date().toISOString().substring(0, 10);
    const [year, month, day] = dateStr.split('-').map(Number);

    const hours = this.getTimeOfDay();   // 0–24 from DayNightCycle
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);

    return new Date(year, month - 1, day, h, m);
  }


  // ---------------- Camera helpers ----------------
  focusCameraOn(targetObject) {
    const box = new THREE.Box3().setFromObject(targetObject);
    const center = box.getCenter(new THREE.Vector3());
    const newTarget = new THREE.Vector3(center.x, this.controls.target.y, center.z);

    const currentCameraPos = this.camera.position.clone();
    const currentTarget = this.controls.target.clone();
    const currentDistance = this.controls.getDistance();
    const MIN_DISTANCE = 100;
    const targetDistance = Math.max(MIN_DISTANCE, currentDistance * 0.5);
    const offset = currentCameraPos.clone().sub(currentTarget);

    offset.setLength(targetDistance);

    const finalCameraPos = newTarget.clone().add(offset);
    if (finalCameraPos.y < 50) finalCameraPos.y = 50;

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

  resetCamera() {
    const currentCameraPos = this.camera.position.clone();
    const currentTarget = this.controls.target.clone();

    const targetPos = this.INITIAL_CONTROLS_TARGET;
    const cameraPos = this.INITIAL_CAMERA_POSITION;

    new TWEEN.Tween(currentTarget)
      .to(this.INITIAL_CONTROLS_TARGET, 1000)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.controls.target.copy(currentTarget))
      .start();

    new TWEEN.Tween(currentCameraPos)
      .to(this.INITIAL_CAMERA_POSITION, 1000)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.camera.position.copy(currentCameraPos))
      .onComplete(() => this.controls.update())
      .start();
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  checkHover() {
    if (this.SELECTED) return;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    let foundHoverable = null;

    for (const intersect of intersects) {
      let currentObject = intersect.object;
      while (currentObject) {
        if (currentObject.userData.selectable) {
          foundHoverable = currentObject;
          break;
        }
        currentObject = currentObject.parent;
      }
      if (foundHoverable) break;
    }

    if (foundHoverable !== this.INTERSECTED) {
      if (this.INTERSECTED) this.INTERSECTED.traverse(c => { if (c.isMesh && c.material) c.material.emissive.setHex(0x000000); });
      if (foundHoverable) foundHoverable.traverse(c => { if (c.isMesh && c.material) c.material.emissive.setHex(0x181818); });
      this.INTERSECTED = foundHoverable;
    }
  }

  // Day/night helpers used by the UI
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

  // ---------------- Day/night helpers ----------------
  setTimeOfDay(hours) { this.dayNight?.setTime(hours); }
  setDayNightSpeed(speed) { this.dayNight?.setSpeed(speed); }
  playDayNight() { this.dayNight?.setPlaying(true); }
  pauseDayNight() { this.dayNight?.setPlaying(false); }
  toggleDayNightPlay() { this.dayNight?.togglePlay(); }
  getTimeOfDay() { return this.dayNight?.timeOfDay ?? 0; }

  start() {
    const loop = (time) => {
      const delta = this.clock.getDelta();

      TWEEN.update(time);
      this.controls.update();
      this.checkHover();

      if (this.dayNight) this.dayNight.update(delta);

      // 🔴 NEW: update vessels’ operational status based on sim time
      if (this.port && this.port.vesselManager) {
        const simDateTime = this.getSimulationDateTime();
        this.port.vesselManager.updateStatuses(simDateTime);
      }

      if (this.camera.position.y < 2) this.camera.position.y = 5;

      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}

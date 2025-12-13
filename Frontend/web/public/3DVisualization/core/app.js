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
    window.addEventListener('pointerup',   (event) => this.onPointerUp(event));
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
    // Ver se o rato se mexeu pouco entre down e up
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    const distSq = dx * dx + dy * dy;

    if (distSq < this.dragThresholdPx * this.dragThresholdPx) {
      // Consideramos isto um clique, fazemos picking
      this.onPointerClick(event);
    }

    // Se for drag, não fazemos picking nem mexemos na seleção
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
      this.focusLightOn(this.SELECTED);
    } else {
      this.focusLightOn(null);
      this.resetCamera();
    }
  }

  onKeyPress(event) {
    if (event.key.toLowerCase() === 'i') {
      if (this.SELECTED) this.showObjectInfo(this.SELECTED);
      else console.log("No object selected.");
    }

    if (event.key.toLowerCase() === 'r') {
      this.resetCameraToOverview(true);
    }
  }

  // ---------------- Info panel with role-based capacity ----------------
  showObjectInfo(object) {
    const roles = this.user?.roles ?? [];
    const rolesToCheck = ["PortAuthorityOfficer", "LogisticsOperator"];
    const canView = roles.some(role => rolesToCheck.includes(role));

    const info = object.userData.info || {};
    const panel = document.getElementById("info-panel");
    if (!panel) return;

    // Type detection (string safe)
    const type = info.resourceType?.toLowerCase() ?? "";
    const isWarehouse = object.userData.type === "Warehouse";
    const isCrane = type.includes("crane");
    const isVessel = object.userData.type === "Vessel" || info?.eta || info?.crewInfo;
    const isDock = !!object.userData.info?.allowedVesselTypes || object.userData.type?.includes("Dock");


    let html = "";

    // ---------------------------
    // 🏭 Warehouse Section
    // ---------------------------
    if (isWarehouse) {
      html += `
        <strong>${object.name || "Resource"}</strong><br><br>
        <b>Type:</b> ${info.resourceType || object.userData.type || "Unknown"}<br>
        <b>ID:</b> ${info.id ?? info.vesselId ?? "N/A"}<br>
        <b>Status:</b> ${info.status ?? "N/A"}<br>
        <ul>
            ${canView ? `
                <li>Containers/hour: ${info.capacity?.containersPerHour ?? "N/A"}</li>
                <li>Containers/trip: ${info.capacity?.containersPerTrip ?? "N/A"}</li>
                <li>Maximum Capacity: ${info.maximumCapacity?.capacity ?? "N/A"}</li>

                <li>Current occupancy: ${info.currentOccupancy?.capacity ?? "N/A"}</li>
            ` : ''}
            <li>Details: ${info.setupDescription ?? "N/A"}</li>
        </ul>
        `;
    }

      // ---------------------------
      // 🏗 Crane Section
    // ---------------------------
    else if (isCrane) {
      html += `
        <strong>${object.name || "Resource"}</strong><br><br>
        <b>Type:</b> ${info.resourceType || object.userData.type || "Unknown"}<br>
        <b>ID:</b> ${info.id ?? info.vesselId ?? "N/A"}<br>
        <b>Status:</b> ${info.status ?? "N/A"}<br>
        <ul>
            ${canView ? `
                <li>Setup time: ${info.setupTime ?? "N/A"} min</li>
                <li>Description: ${info.setupDescription ?? "N/A"}</li>
                <li>Speed: ${info.capacity?.avgSpeedKmPerHour ?? "N/A"} km/h</li>
                <li>Qualified Operators: ${info.qualifications?.length ?? 0}</li>
            ` : ''}
        </ul>
        `;
    }
    else if (isDock) {
      html += `
        <strong>${object.name || "Resource"}</strong><br><br>
        <b>Type:</b> ${info.resourceType || object.userData.type || "Unknown"}<br>
        <b>ID:</b> ${info.id ?? info.vesselId ?? "N/A"}<br>
        <ul>
            ${canView ? `
  <li>Length: ${info.lengthM ?? "N/A"} m</li>
  <li>Depth: ${info.depthM ?? "N/A"} m</li>
  <li>Max Draft: ${info.maxDraftM ?? "N/A"} m</li>
  <li>Location: ${info.location ? `Lat: ${info.location.lat}, Lon: ${info.location.lon}` : "N/A"}</li>
  <li>Availability: ${info.availability ?? "N/A"}</li>
  <li>Unavailability: ${info.unavailability ? JSON.stringify(info.unavailability) : "None"}</li>
  <li>Resources: ${info.resources?.length ?? 0}</li>
<li>Allowed Vessel Types: ${
        info.allowedVesselTypes?.length
          ? info.allowedVesselTypes
            .map(v => `${v.id?.firstName ?? ""} ${v.id?.lastName ?? ""}`.trim())
            .join(", ")
          : "N/A"
      }</li>

            ` : ''}
        </ul>
        `;
    }
      // ---------------------------
      // 🚢 Vessel Section
    // ---------------------------
    else if (isVessel) {
      const manifests = info.manifests ?? [];
      const crew = info.crewInfo ?? null;
      const formatDate = (d) => d ? new Date(d).toLocaleString() : "N/A";

      html += `
        <strong>${object.name || "Resource"}</strong><br><br>
        <b>Type:</b> ${info.resourceType || object.userData.type || "Unknown"}<br>
        <b>Vessel ID:</b> ${info.vesselId ?? "N/A"}<br>
        ${canView ? `
            <ul>
                <li><b>Visit ID:</b> ${info.id ?? "N/A"}</li>
                <li><b>ETA:</b> ${formatDate(info.eta)}</li>
                <li><b>ETD:</b> ${formatDate(info.etd)}</li>
                <li><b>Representative ID:</b> ${info.representativeId ?? "N/A"}</li>
                <li><b>Dock:</b> ${info.dockId?.entityID ?? "N/A"}</li>
                <li><b>Status:</b> ${info.status ?? "N/A"}</li>
                <hr>
                <li><b>Crew Info:</b></li>
                <ul>
                    <li>Captain: ${crew?.captainName ?? "N/A"}</li>
                    <li>Total Crew: ${crew?.crewMembersNumber ?? "N/A"}</li>
                    <li>Security Officers: ${crew?.securityOfficers?.length ?? 0}</li>
                </ul>
                <hr>
                <li><b>Manifests:</b> ${manifests.length}</li>
            </ul>
            ${manifests.map((m, i) => {
        const hasHazard = m.cargoType === "Hazmat" || m.cargoType === "Dangerous";
        return `
                    <ul style="margin-left:12px;">
                        <li><b>Manifest #${i + 1}:</b> ${m.description ?? "No description"}</li>
                        <li>Type: <span style="color:${hasHazard ? "red" : "inherit"};">${m.cargoType}</span></li>
                        <li>Containers: ${m.containers?.length ?? 0}</li>
                    </ul>
                `;
      }).join('')}
        ` : ''}
        `;
    }

      // ---------------------------
      // 🧩 Unknown type fallback
    // ---------------------------
    else {
      html += `
    <ul>
        <li>Length: ${info.lengthM ?? 12.192} m</li>
        <li>Width: ${info.widthM ?? 2.438} m</li>
        <li>Height: ${info.heightM ?? 2.591} m</li>
        <li>Max Gross Weight: ${info.maxWeightKg ?? 30480} kg</li>
        <li>Tare Weight: ${info.tareWeightKg ?? 3900} kg</li>
        <li>Payload Capacity: ${info.payloadKg ?? 26580} kg</li>
        <li>Volume: ${info.volumeM3 ?? 67.7} m³</li>
      </ul>
  `;
    }


    html += `
        <button id="close-info-btn"
            style="width:100%;padding:6px 8px;border:none;background:#444;color:white;border-radius:6px;cursor:pointer;">
            Close
        </button>
    `;

    panel.innerHTML = html;
    panel.style.display = "block";

    document.getElementById("close-info-btn").onclick = () => panel.style.display = "none";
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
    // If nothing selected, hide light
    if (!targetObject) {
      if (this.focusLight) this.focusLight.visible = false;
      return;
    }

    // Only apply spotlight for groups with four or more mesh children
    const groupMeshes = [];
    targetObject.traverse(child => {
      if (child.isMesh) groupMeshes.push(child);
    });

    if (groupMeshes.length < 4) {
      if (this.focusLight) this.focusLight.visible = false;
      return;
    }

    // Compute center of the selected object
    const box = new THREE.Box3().setFromObject(targetObject);
    const center = box.getCenter(new THREE.Vector3());

    // Smoothly move orbit controls target to the object
    const newTarget = new THREE.Vector3(center.x, this.controls.target.y, center.z);
    const currentTarget = this.controls.target.clone();

    new TWEEN.Tween(currentTarget)
      .to(newTarget, this.spotlightTransitionDuration)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => this.controls.target.copy(currentTarget))
      .start();

    // Lazily create a spotlight and its target
    if (!this.focusLight) {
      const light = new THREE.SpotLight(0xffffff, 100, 30000, Math.PI / 6, 0.6, 1.0);
      light.castShadow = true;
      light.shadow.mapSize.width = 2048;
      light.shadow.mapSize.height = 2048;
      light.shadow.camera.near = 5;
      light.shadow.camera.far = 4000;

      // Penumbra already set via constructor, but keep explicit for clarity
      light.penumbra = 0.6;

      const target = new THREE.Object3D();
      this.scene.add(target);
      light.target = target;

      // Light is independent in the scene; its position is synced with the camera each frame
      this.scene.add(light);

      this.focusLight = light;
      this.focusLightTarget = target;

      // Debug helper
      this.focusLightHelper = new THREE.SpotLightHelper(this.focusLight);
      this.scene.add(this.focusLightHelper);
    }

    // Apply spotlight profile based on selected object type
    const category = this.getSelectableCategory(targetObject);
    const profile = this.getSpotlightProfile(category);
    this.applySpotlightProfile(this.focusLight, profile);


    // Light follows camera position, target aims at object center
    const invScale = 1 / this.scene.scale.x; // 1 / 0.1 = 10
    const desiredLightTargetPos = new THREE.Vector3(
      center.x * invScale,
      center.y * invScale,
      center.z * invScale
    );

    // If it is the first time, puts the target on the right place straight away
    if (this.focusLightTarget.position.lengthSq() == 0) {
      this.focusLightTarget.position.copy(desiredLightTargetPos);
    }

    // From there, animate smoothly  between the current position and the new one
    const currentLightTargetPos = this.focusLightTarget.position.clone();

    new TWEEN.Tween(currentLightTargetPos)
      .to(desiredLightTargetPos, this.spotlightTransitionDuration)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => {
        this.focusLightTarget.position.copy(currentLightTargetPos);
      })
      .start();

    // The focus position always follows the camera on the loop, to follow the view
    this.focusLight.visible = true;

    if (this.focusLightHelper) {
      this.focusLightHelper.update();
    }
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
      Warehouse: { intensity: 200, distance: 55000, angle: Math.PI / 12, penumbra: 0.55, decay: 1.0 },
      Container: { intensity: 200, distance: 45000, angle: Math.PI / 24, penumbra: 0.45, decay: 1.0 },
      Crane:     { intensity: 200, distance: 65000, angle: Math.PI / 24, penumbra: 0.60, decay: 1.0 },
      Vessel:    { intensity: 200, distance: 90000, angle: Math.PI / 7, penumbra: 0.60, decay: 1.0 },
      Unknown:   { intensity: 200, distance: 30000, angle: Math.PI / 12, penumbra: 0.60, decay: 1.0 },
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

    if (this.focusLightHelper) this.focusLightHelper.update();
  }

  isIgnoredPickObject(obj) {
    // Ignore spotlight helper and its internals
    if (obj === this.focusLight) return true;
    if (this.focusLightHelper && (obj === this.focusLightHelper || obj.parent === this.focusLightHelper)) return true;

    // Ignore dock ground tiles (from your DockManager)
    const t = obj?.userData?.type;
    if (t === 'Dock Tile Child') return true;

    // Optional: if you also want to prevent selecting the Dock Areas entirely, enable this
    const IGNORE_DOCK_AREAS = true;
    if (IGNORE_DOCK_AREAS && (obj?.userData?.type === 'Dock Area' || (obj?.name ?? '').toLowerCase().includes('dock area'))) {
      return true;
    }

    return false;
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
    // Mantemos o hover mesmo com um objeto selecionado
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    let foundHoverable = null;

    for (const intersect of intersects) {
      let currentObject = intersect.object;
      while (currentObject) {
        if (currentObject.userData && currentObject.userData.selectable) {

          // Ignorar o objeto que está atualmente selecionado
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
      // Limpar o hover anterior, mas não mexer no selecionado
      if (this.INTERSECTED && this.INTERSECTED !== this.SELECTED) {
        this.INTERSECTED.traverse(c => {
          if (c.isMesh && c.material) {
            c.material.emissive.setHex(0x000000);
          }
        });
      }

      // Aplicar hover ao novo, se não for o selecionado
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
  setTimeOfDay(hours) { this.dayNight?.setTime(hours); }
  setDayNightSpeed(speed) { this.dayNight?.setSpeed(speed); }
  playDayNight() { this.dayNight?.setPlaying(true); }
  pauseDayNight() { this.dayNight?.setPlaying(false); }
  toggleDayNightPlay() { this.dayNight?.togglePlay(); }
  getTimeOfDay() { return this.dayNight?.timeOfDay ?? 0; }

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

        this.focusLightHelper.position.set(
          this.camera.position.x * invScale,
          this.camera.position.y * invScale,
          this.camera.position.z * invScale
        );

        if (this.focusLightHelper) {
          this.focusLightHelper.update();
        }
      }

      if (this.camera.position.y < 2) this.camera.position.y = 5;
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}

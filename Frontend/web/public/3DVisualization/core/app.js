import * as THREE from 'three';
import { OrbitControls } from 'controls';
import * as TWEEN from 'TWEEN';

export class App {
  constructor() {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;  // Enable shadows
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Softer shadows
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x87ceeb);  // Sky / fog color
    document.body.appendChild(this.renderer.domElement);

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    // 🌫️ Fog (same color as the sky for a smooth horizon)
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.002);

    // Global scale (as you already had)
    this.scene.scale.set(0.1, 0.1, 0.1);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      5,
      8000
    );
    this.camera.position.set(100, 60, 150);  // Camera starting position
    this.INITIAL_CAMERA_POSITION = this.camera.position.clone();

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;

    // Allow full vertical range
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI;
    this.controls.enableZoom = true;

    const center = new THREE.Vector3(0, 0, 0);
    this.controls.target.copy(center);
    this.camera.lookAt(center);
    this.INITIAL_CONTROLS_TARGET = center.clone();

    // 💡 Lighting
    this.addLighting();

    // 🌊 Water plane
    this.addWater();

    // Object Picking
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.SELECTED = null;

    // --- Resize handling
    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('click', (event) => this.onPointerClick(event));
    window.addEventListener('mousemove', (event) => this.onPointerMove(event));

    // Basic error logging
    window.addEventListener('error', (e) =>
      console.error('Global error:', e.error || e.message)
    );
    window.addEventListener('unhandledrejection', (e) =>
      console.error('Unhandled promise rejection:', e.reason)
    );
  }

  // Function to add lighting (sun and ambient light)
  addLighting() {
    // Sunlight (DirectionalLight)
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.position.set(200, 400, -200);
    sun.castShadow = true;

    // Configure shadow properties for softer, better shadows
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 1000;

    sun.shadow.camera.left = -200;
    sun.shadow.camera.right = 200;
    sun.shadow.camera.top = 200;
    sun.shadow.camera.bottom = -200;

    sun.shadow.normalBias = 0.02;
    sun.shadow.bias = -0.001;   // Reduce shadow acne
    sun.shadow.radius = 4;      // Slight softness

    this.scene.add(sun);

    // Helpers (you can comment these out later)
    const helper = new THREE.DirectionalLightHelper(sun);
    //this.scene.add(helper);

    const cameraHelper = new THREE.CameraHelper(sun.shadow.camera);
    //this.scene.add(cameraHelper);

    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    this.scene.add(ambientLight);

    console.log('New lighting added');
  }

  // 🌊 Simple water surface: a big plane with a shiny blue material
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
    this.pointer.y = - (event.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const intersects = this.raycaster.intersectObjects(this.scene.children, true);

    if (intersects.length > 0) {
      const hitObject = intersects[0].object;

      let selectableObject = hitObject;
      while (selectableObject && !selectableObject.userData.selectable) {
        selectableObject = selectableObject.parent;
      }

      if (selectableObject && selectableObject.userData.selectable) {
        this.setSelectedObject(selectableObject);
      }
    } else {
      this.setSelectedObject(null);
    }
  }

  onPointerMove(event) {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = - (event.clientY / window.innerHeight) * 2 + 1;
  }

  setSelectedObject(newObject) {
    const defaultHighlightColor = 0x228B22;
    if (this.SELECTED) {
      this.SELECTED.traverse(child => {
        if (child.isMesh) {
          if (child.userData.originalMaterial) {
            child.material = child.userData.originalMaterial;
            delete child.userData.originalMaterial;
          }
          else if (child.material) {
            child.material.emissive.setHex(0x000000);
          }
        }
      });
    }

    if (this.SELECTED === newObject) {
      this.SELECTED = null;
    } else {
      this.SELECTED = newObject;
    }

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
            if (!child.userData.originalMaterial) {
              child.userData.originalMaterial = child.material;
            }
            child.material = highlightMaterial;
          }
        });

      } else {
        this.SELECTED.traverse(child => {
          if (child.isMesh && child.material) {
            child.material.emissive.setHex(defaultHighlightColor);
          }
        });
      }

      this.focusCameraOn(this.SELECTED);
    } else {
      this.resetCamera();
    }
  }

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

    if (finalCameraPos.y < 50) {
      finalCameraPos.y = 50;
    }

    new TWEEN.Tween(currentTarget)
      .to(newTarget, 800)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => {
        this.controls.target.copy(currentTarget);
      })
      .start();

    new TWEEN.Tween(currentCameraPos)
      .to(finalCameraPos, 800)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => {
        this.camera.position.copy(currentCameraPos);
      })
      .onComplete(() => {
        this.controls.update();
      })
      .start();
  }

  resetCamera() {
    const currentCameraPos = this.camera.position.clone();
    const currentTarget = this.controls.target.clone();

    const targetPos = this.INITIAL_CONTROLS_TARGET;
    const cameraPos = this.INITIAL_CAMERA_POSITION;

    new TWEEN.Tween(currentTarget)
      .to(targetPos, 1000)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => {
        this.controls.target.copy(currentTarget);
      })
      .start();

    new TWEEN.Tween(currentCameraPos)
      .to(cameraPos, 1000)
      .easing(TWEEN.Easing.Quadratic.InOut)
      .onUpdate(() => {
        this.camera.position.copy(currentCameraPos);
      })
      .onComplete(() => {
        this.controls.update();
      })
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

    if (intersects.length > 0) {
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

      if (foundHoverable && this.INTERSECTED !== foundHoverable) {
        if (this.INTERSECTED) {
          this.INTERSECTED.traverse(child => {
            if (child.isMesh && child.material) {
              child.material.emissive.setHex(0x000000);
            }
          });
        }

        const hoverColor = 0x181818;

        foundHoverable.traverse(child => {
          if (child.isMesh && child.material) {
            if (foundHoverable.userData.type === 'Vessel' || foundHoverable.userData.type === 'Container Block') {
              child.material.emissive.setHex(hoverColor);
            } else {
              child.material.emissive.setHex(hoverColor);
            }
          }
        });

        this.INTERSECTED = foundHoverable;

      } else if (!foundHoverable && this.INTERSECTED) {
        this.INTERSECTED.traverse(child => {
          if (child.isMesh && child.material) {
            child.material.emissive.setHex(0x000000);
          }
        });
        this.INTERSECTED = null;
      }

    } else if (this.INTERSECTED) {
      this.INTERSECTED.traverse(child => {
        if (child.isMesh && child.material) {
          child.material.emissive.setHex(0x000000);
        }
      });
      this.INTERSECTED = null;
    }
  }

  start() {
    const loop = (time) => {
      TWEEN.update(time);
      this.controls.update();
      this.checkHover();
      if (this.camera.position.y < 2) {
        this.camera.position.y = 5;
      }
      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}

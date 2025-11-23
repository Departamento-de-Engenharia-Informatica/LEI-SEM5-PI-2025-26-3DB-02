import * as THREE from 'three';
import { OrbitControls } from 'controls';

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

    // 💡 Lighting
    this.addLighting();

    // 🌊 Water plane
    this.addWater();

    // --- Resize handling
    window.addEventListener('resize', () => this.onResize());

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
    // Large plane to simulate sea/ocean around the port
    const geometry = new THREE.PlaneGeometry(80000, 80000);

    const material = new THREE.MeshPhongMaterial({
      color: 0x1e90ff,      // Dodger blue
      shininess: 80,
      transparent: true,
      opacity: 0.9,
    });

    const water = new THREE.Mesh(geometry, material);
    water.rotation.x = -Math.PI / 2; // Make it horizontal
    water.position.y = -50;            // Sea level
    water.receiveShadow = true;

    this.scene.add(water);
    this.water = water; // store if you want to animate later

    console.log('Water plane added');
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  start() {
    const loop = () => {
      this.controls.update();

      // Ensure the camera doesn't go below the water/ground level
      if (this.camera.position.y < 2) {
        this.camera.position.y = 5;
      }

      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}

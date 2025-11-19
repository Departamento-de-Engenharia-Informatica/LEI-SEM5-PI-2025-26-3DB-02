import * as THREE from 'three';
import { OrbitControls } from 'controls';

export class App {
  constructor() {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;  // Enable shadows
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Softer shadows
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x87ceeb);  // Sky color
    document.body.appendChild(this.renderer.domElement);

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    // Camera
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 8000);
    this.camera.position.set(200, 120, 300);  // Camera starting position

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;

    // Set the polar angle limits to allow full vertical range (up and down)
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI;

    // Allow free vertical movement of the camera
    this.controls.enableZoom = true;

    const center = new THREE.Vector3(0, 0, 0);
    this.controls.target.copy(center);
    this.camera.lookAt(center);

    // --- Clear existing lights and sun, then add new ones
    this.clearLighting();
    this.addLighting();

    // --- Resize handling
    window.addEventListener('resize', () => this.onResize());

    // Basic error logging
    window.addEventListener('error', (e) => console.error('Global error:', e.error || e.message));
    window.addEventListener('unhandledrejection', (e) => console.error('Unhandled promise rejection:', e.reason));
  }

  // Function to clear existing lights and sun
  clearLighting() {
    // Remove all children related to lights (ambient and directional)
    this.scene.children.forEach(child => {
      if (child instanceof THREE.AmbientLight || child instanceof THREE.DirectionalLight) {
        this.scene.remove(child);
        child.dispose();
      }
    });
    console.log("Lighting cleared");
  }

  // Function to add lighting (sun and ambient light)
  addLighting() {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7); // white ambient light, intensity 0.7
    this.scene.add(ambientLight);

    // Sun (Directional light)
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);  // white sunlight, intensity 1.2
    sun.position.set(200, 400, -200); // position the sun
    sun.castShadow = true;  // Enable shadow for the sun
    sun.shadow.mapSize.width = 1024;  // Shadow map resolution (adjust as needed)
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 0.5;  // Shadow camera near/far
    sun.shadow.camera.far = 500;
    this.scene.add(sun);

    // Ensure the sun casts shadows
    sun.target = new THREE.Object3D();  // Make the light target something in the scene (optional)
    sun.target.position.set(0, 0, 0);

    console.log("New lighting added");
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  start() {
    const loop = () => {
      this.controls.update();

      // Ensure the camera doesn't go below the ground level (y = 0)
      if (this.camera.position.y < 2) {
        this.camera.position.y = 5;
      }

      this.renderer.render(this.scene, this.camera);
      requestAnimationFrame(loop);
    };
    loop();
  }
}

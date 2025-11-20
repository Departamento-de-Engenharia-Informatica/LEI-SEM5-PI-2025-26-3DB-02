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

    this.scene.scale.set(0.1, 0.1, 0.1);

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
    this.addLighting();

    // --- Resize handling
    window.addEventListener('resize', () => this.onResize());

    // Basic error logging
    window.addEventListener('error', (e) => console.error('Global error:', e.error || e.message));
    window.addEventListener('unhandledrejection', (e) => console.error('Unhandled promise rejection:', e.reason));
  }

  // Function to add lighting (sun and ambient light)
  addLighting(scene) {
    //sunlight (DirectionalLight)
    const sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.position.set(200, 400, -200);
    sun.castShadow = true;

    //configure the shadow properties to make the shadows softer
    sun.shadow.mapSize.width = 2048;  // Higher resolution shadows
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 5000; // Increase far distance for large scenes

    // Add to the scene
    this.scene.add(sun);

    const helper = new THREE.DirectionalLightHelper(sun);
    this.scene.add(helper);

    const cameraHelper = new THREE.CameraHelper(sun.shadow.camera);
    this.scene.add(cameraHelper);

    sun.shadow.camera.left = -1000;    // Increase the shadow camera range
    sun.shadow.camera.right = 1000;
    sun.shadow.camera.top = 1000;
    sun.shadow.camera.bottom = -1000;

    sun.shadow.bias = -0.001;  // Adjust this to fix shadow artifacts
    sun.shadow.radius = 10;     // Soften shadow edges


    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7); // white ambient light, intensity 0.7
    this.scene.add(ambientLight);


    /*
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7); // white ambient light, intensity 0.7
    //this.scene.add(ambientLight);

    // Sun (Directional light)
    const color = 0xFFFFFF;
    const intensity = 2000000;
    const light = new THREE.PointLight(color, intensity, 2000);
    light.position.set(0, 1000, 0);
    this.scene.add(light);
    const helper = new THREE.PointLightHelper(light);
    this.scene.add(helper);

    // 1. Create the sphere geometry
    const geometry = new THREE.SphereGeometry(
      10,     // radius
      32,    // width segments
      32     // height segments
    );*/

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

import * as THREE from 'three';
import { OrbitControls } from 'controls';

export class App {
    constructor() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace; // r168+
        this.renderer.setClearColor(0x87ceeb); // sky color so you don't see pure black
        document.body.appendChild(this.renderer.domElement);

        // Scene
        this.scene = new THREE.Scene();
        // optional: also set background in case clearColor is overridden
        this.scene.background = new THREE.Color(0x87ceeb);

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 8000);
        this.camera.position.set(200, 120, 300);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;

        // Look at the origin (where you’re placing containers side-by-side)
        const center = new THREE.Vector3(0, 0, 0);
        this.controls.target.copy(center);
        this.camera.lookAt(center);

        // --- SAFE FALLBACK LIGHTS (so you see *something* even if your world forgets to add lights)
        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
        hemi.position.set(0, 200, 0);
        this.scene.add(hemi);

        const sun = new THREE.DirectionalLight(0xffffff, 0.9);
        sun.position.set(200, 400, -200);
        sun.castShadow = true;
        this.scene.add(sun);

        // --- DEBUG HELPERS (you can remove later)
        const grid = new THREE.GridHelper(500, 50);
        this.scene.add(grid);
        const axes = new THREE.AxesHelper(100);
        this.scene.add(axes);

        // Resize
        window.addEventListener('resize', () => this.onResize());

        // Basic error logging to catch 404s, etc.
        window.addEventListener('error', (e) => console.error('Global error:', e.error || e.message));
        window.addEventListener('unhandledrejection', (e) => console.error('Unhandled promise rejection:', e.reason));
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    start() {
        const loop = () => {
            this.controls.update();
            this.renderer.render(this.scene, this.camera);
            requestAnimationFrame(loop);
        };
        loop();
    }
}

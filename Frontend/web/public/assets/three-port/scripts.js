// Importando Three.js e OrbitControls usando o import map
import * as THREE from 'three';
import { OrbitControls } from 'controls';
import { GLTFLoader } from 'GLTFLoader';
import { Water } from 'Water'; // precisa do módulo Water.js do three/examples/jsm/objects/Water.js

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setClearColor(0x87ceeb); // cor de céu
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// Scene
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x87ceeb, 1, 500);

// Camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(0, 10, 25);

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const sunlight = new THREE.DirectionalLight(0xfff5e1, 2.5);
sunlight.position.set(50, 100, -50);
sunlight.castShadow = true;
sunlight.shadow.mapSize.width = 2048;
sunlight.shadow.mapSize.height = 2048;
sunlight.shadow.camera.near = 1;
sunlight.shadow.camera.far = 500;
scene.add(sunlight);

// --- SUN ---
const sunGeometry = new THREE.SphereGeometry(3, 32, 32);
const sunMaterial = new THREE.MeshBasicMaterial({
  color: 0xffee88,
  emissive: 0xffcc33,
  emissiveIntensity: 3.0,
});
const sun = new THREE.Mesh(sunGeometry, sunMaterial);
sun.position.copy(sunlight.position);
scene.add(sun);

// --- BETTER LAND (Procedural Terrain) ---
const size = 400;
const divisions = 256;
const landGeometry = new THREE.PlaneGeometry(size, size, divisions, divisions);
const landMaterial = new THREE.MeshStandardMaterial({
  map: new THREE.TextureLoader().load('https://threejs.org/examples/textures/terrain/grasslight-big.jpg'),
  normalMap: new THREE.TextureLoader().load('https://threejs.org/examples/textures/terrain/grasslight-big-nm.jpg'),
  roughness: 1,
  metalness: 0,
});
landMaterial.map.wrapS = landMaterial.map.wrapT = THREE.RepeatWrapping;
landMaterial.map.repeat.set(10, 10);

// Heightmap-like deformation using noise
function generateHeight(x, y) {
  return (
    Math.sin(x * 0.02) * 2 +
    Math.cos(y * 0.015) * 1.5 +
    (Math.sin(x * 0.04) + Math.cos(y * 0.03)) * 0.7
  );
}

const pos = landGeometry.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i);
  const y = pos.getY(i);
  const height = generateHeight(x, y);
  pos.setZ(i, height);
}
pos.needsUpdate = true;
landGeometry.computeVertexNormals();

const land = new THREE.Mesh(landGeometry, landMaterial);
land.rotation.x = -Math.PI / 2;
land.position.set(-200, -1, 0);
land.receiveShadow = true;
land.castShadow = false;
scene.add(land);

// --- WATER ---
const waterGeometry = new THREE.PlaneGeometry(400, 400);
const water = new Water(waterGeometry, {
  textureWidth: 512,
  textureHeight: 512,
  waterNormals: new THREE.TextureLoader().load(
    'https://threejs.org/examples/textures/waternormals.jpg',
    function (texture) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    }
  ),
  sunDirection: sunlight.position.clone().normalize(),
  sunColor: 0xffffff,
  waterColor: 0x001e0f,
  distortionScale: 3.7,
  fog: scene.fog !== undefined,
});
water.rotation.x = -Math.PI / 2;
water.position.y = -1.2;
water.position.x = 100;
scene.add(water);

// OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// GLTF Loader (ship)
const loader = new GLTFLoader();
loader.load(
  './container_ship_2.glb',
  function (gltf) {
    const ship = gltf.scene;
    ship.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    ship.position.set(100, -4.5, 0);
    scene.add(ship);

    // Focus camera on ship
    const shipBox = new THREE.Box3().setFromObject(ship);
    const shipCenter = new THREE.Vector3();
    shipBox.getCenter(shipCenter);
    camera.position.set(shipCenter.x + 20, shipCenter.y + 10, shipCenter.z + 30);
    controls.target.copy(shipCenter);
    controls.update();
  },
  undefined,
  (error) => console.error('Erro ao carregar GLTF:', error)
);

// Animation
function animate(time) {
  // Sun motion
  sun.position.x = Math.sin(time * 0.0001) * 100;
  sun.position.y = 80 + Math.sin(time * 0.00005) * 10;
  sunlight.position.copy(sun.position);

  // Water animation
  water.material.uniforms['time'].value += 1.0 / 60.0;

  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

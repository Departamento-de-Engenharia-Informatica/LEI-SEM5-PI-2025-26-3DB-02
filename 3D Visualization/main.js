import { App } from './core/app.js';
import { PortScene } from './world/portScene.js';

// 1️⃣ Create the Three.js app (renderer, scene, camera, controls)
const app = new App();

// 2️⃣ Build the port scene (dock, vessels, containers, warehouses)
const port = new PortScene(app);

// 3️⃣ Start the animation/render loop
app.start();

// 4️⃣ Optional: expose for console debugging
window.app = app;
window.port = port;

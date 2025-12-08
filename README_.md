# SGRAI Repository Structure Documentation

This document explains the structure of the SGRAI repository, focusing on how the **3D visualization engine** (Three.js) and the **Angular UI** communicate and work together.

---

## 📦 Folder Structure Overview
```
/Frontend/web/public/3DVisualization
│
├── Assets/ → 3D models (GLB/GLTF files)
├── Textures/ → Ground, dock, and surface textures
├── core/ → Scene initialization (renderer, camera, lights, water, fog)
├── world/ → Object placement rules (cranes, vessels, containers…)
├── index.html → Entry point for the standalone 3D page
└── main.js → Bootstraps scene + loads layout + managers
```
---

## 🌐 Three.js Environment (`/3DVisualization`)

This folder contains everything related to the **interactive 3D port simulation**.

### 🔹 **Assets/**
3D models such as:
- Quay cranes
- Yard cranes
- Containers
- Ships

Models are loaded by the custom loader in `core/loader.js`.

### 🔹 **Textures/**
Surface materials used for the dock, including:
- Asphalt textures
- StoneBricks textures
- Roughness maps
- Normal maps


### 🔹 **core/**
Contains code that initializes the scene:
- Renderer
- Camera
- OrbitControls
- Lights (Directional Light, Ambient Light)
- Water surface
- Fog
- Shadows

### 🔹 **world/**
Contains **placement logic and rules**, e.g.:
- Crane positions and automatic orientation
- Container stacking
- Vessel alignment
- Ground and tile management

Examples:
- `craneManager.js`
- `groundManager.js`
- `vesselManager.js`

### 🔹 **index.html**
The standalone HTML page hosting the Three.js canvas.

### 🔹 **main.js**
- Receives the layout from Angular (`initPortFromLayout`)
- Receives textures and color tint
- Loads world managers
- Starts render loop


---

## 🎯 Summary
Three.js folder (/Frontend/web/public/3DVisualization)

- Contains all 3D logic, models, water, fog, shadows

- World managers define placement rules

- Fully independent real-time renderer

Angular folder(/Frontend/web/src/app/features/3dDock)

- Provides grid UI and layout editor

 - Controls ground tiles, cranes, textures

- Sends grid + texture/tint configuration to the 3D engine

Together, they form a complete dock layout editor and real-time 3D visualization system.

--- 
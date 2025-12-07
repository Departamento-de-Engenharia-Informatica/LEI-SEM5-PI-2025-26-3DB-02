import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 12;     // 0–24 hours
    this.isPlaying = false;  // play or pause
    this.speed = 1;          // hours per second

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(this.ambientLight);

    // Sun directional light
    this.sunLight = new THREE.DirectionalLight(0xffffff, 3);
    this.sunLight.castShadow = true;

    // Shadow settings for the sun
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;

    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 1000;

    this.sunLight.shadow.camera.left = -200;
    this.sunLight.shadow.camera.right = 200;
    this.sunLight.shadow.camera.top = 200;
    this.sunLight.shadow.camera.bottom = -200;

    this.sunLight.shadow.normalBias = 0.02;
    this.sunLight.shadow.bias = -0.001;

    // Optional softness, can tune
    this.sunLight.shadow.radius = 4;

    scene.add(this.sunLight);

    // Light target
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;

    // Sky colors
    this.dayColor = new THREE.Color(0x87ceeb);
    this.nightColor = new THREE.Color(0x050816);
  }

  setTime(time) {
    this.timeOfDay = ((time % 24) + 24) % 24;
    this.updateEnvironment();
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  setPlaying(p) {
    this.isPlaying = p;
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
  }

  update(delta) {
    if (!this.isPlaying) return;
    this.timeOfDay += delta * this.speed;
    if (this.timeOfDay >= 24) this.timeOfDay -= 24;
    this.updateEnvironment();
  }

  updateEnvironment() {
    const t = this.timeOfDay / 24;
    const angle = (t - 0.25) * Math.PI * 2;
    const r = 400;

    // Sun orbit
    this.sunLight.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 50);
    this.sunTarget.position.set(0, 0, 0);

    // Daylight intensity
    const daylight = Math.max(0, Math.sin(angle));
    this.sunLight.intensity = 3 * daylight;
    this.ambientLight.intensity = 0.2 + 0.5 * daylight;

    // Sky and fog
    const sky = this.nightColor.clone().lerp(this.dayColor, daylight);
    this.scene.background = sky;
    if (this.scene.fog) this.scene.fog.color.copy(sky);
  }
}

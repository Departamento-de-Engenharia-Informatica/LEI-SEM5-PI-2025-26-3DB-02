import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 12;     // 0 a 24
    this.isPlaying = false;
    this.speed = 1;

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(this.ambientLight);

    // Sun directional light
    this.sunLight = new THREE.DirectionalLight(0xffffff, 3);
    this.sunLight.castShadow = true;

    // Shadow configuration
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 2000;

    this.sunLight.shadow.camera.left = -600;
    this.sunLight.shadow.camera.right = 600;
    this.sunLight.shadow.camera.top = 600;
    this.sunLight.shadow.camera.bottom = -600;

    this.sunLight.shadow.bias = -0.0008;
    this.sunLight.shadow.normalBias = 0.02;
    this.sunLight.shadow.radius = 4;

    scene.add(this.sunLight);

    // Target for sun direction
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;

    // Sky colors
    this.nightColor = new THREE.Color(0x030510);     // noite
    this.preDawnColor = new THREE.Color(0x1a1e30);   // antes do amanhecer
    this.dawnColor = new THREE.Color(0xffc9a6);      // amanhecer suave
    this.dayColor = new THREE.Color(0x87ceeb);       // dia normal
    this.sunsetColor = new THREE.Color(0xffa566);    // entardecer laranja
    this.twilightColor = new THREE.Color(0x39285f);  // twilight apos por do sol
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
    const t = this.timeOfDay;

    // Sun orbit
    const angle = ((t / 24) - 0.25) * Math.PI * 2;
    const r = 400;

    this.sunLight.position.set(
      Math.cos(angle) * r,
      Math.sin(angle) * r,
      50
    );

    this.sunTarget.position.set(0, 0, 0);

    // Daylight intensity
    const daylight = Math.max(0, Math.sin(angle));
    this.sunLight.intensity = 3 * daylight;
    this.ambientLight.intensity = 0.2 + 0.5 * daylight;

    // Sky color
    let sky;

    if (t < 5) {
      sky = this.nightColor.clone().lerp(this.preDawnColor, (t - 0) / 5);
    } else if (t < 7) {
      sky = this.preDawnColor.clone().lerp(this.dawnColor, (t - 5) / 2);
    } else if (t < 17) {
      sky = this.dawnColor.clone().lerp(this.dayColor, (t - 7) / 10);
    } else if (t < 19) {
      sky = this.dayColor.clone().lerp(this.sunsetColor, (t - 17) / 2);
    } else if (t < 21) {
      sky = this.sunsetColor.clone().lerp(this.twilightColor, (t - 19) / 2);
    } else {
      sky = this.twilightColor.clone().lerp(this.nightColor, (t - 21) / 3);
    }

    this.scene.background = sky;
    if (this.scene.fog) this.scene.fog.color.copy(sky);
  }
}

// world/dayNightCycle.js
import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 12;     // 0-24 hours
    this.isPlaying = false;  // play or pause
    this.speed = 1;          // hours per second

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(this.ambientLight);

    // Sun directional light
    this.sunLight = new THREE.DirectionalLight(0xffffff, 3);
    this.sunLight.castShadow = true;
    scene.add(this.sunLight);

    // Target for the sun
    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;

    // Base colors
    this.nightColor = new THREE.Color(0x050816);
    this.dayColor = new THREE.Color(0x87ceeb);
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

  // More realistic sky, different colors for dawn and dusk
  updateEnvironment() {
    const h = this.timeOfDay; // hour 0-24

    // Sun orbit stays tied to time of day
    const t = h / 24;
    const angle = (t - 0.25) * Math.PI * 2;
    const r = 400;

    this.sunLight.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 50);
    this.sunTarget.position.set(0, 0, 0);

    // Light intensity based on height of the sun
    const daylight = Math.max(0, Math.sin(angle));
    this.sunLight.intensity = 3 * daylight;
    this.ambientLight.intensity = 0.2 + 0.5 * daylight;

    // Colors for different periods
    const nightColor = new THREE.Color(0x050816);        // night, deep blue
    const preDawnColor = new THREE.Color(0x141b33);      // before dawn, very dark blue
    const dawnColor = new THREE.Color(0xffb7c5);         // dawn, soft pink
    const morningColor = new THREE.Color(0xbfdcff);      // morning, pale blue
    const dayColor = new THREE.Color(0x87ceeb);          // midday
    const lateAfternoonColor = new THREE.Color(0xffd9a3); // late afternoon, warm light
    const sunsetColor = new THREE.Color(0xff8c4a);       // dusk, orange
    const twilightColor = new THREE.Color(0x1b2340);     // after sunset, dark blue

    const lerp = (c1, c2, t) => c1.clone().lerp(c2, THREE.MathUtils.clamp(t, 0, 1));

    let sky;

    if (h < 4) {
      // Deep night 0-4
      sky = nightColor.clone();
    } else if (h < 6) {
      // Night to dawn 4-6
      const k = (h - 4) / 2;
      sky = lerp(preDawnColor, dawnColor, k);
    } else if (h < 9) {
      // Dawn to morning 6-9
      const k = (h - 6) / 3;
      sky = lerp(dawnColor, morningColor, k);
    } else if (h < 14) {
      // Morning to clear day 9-14
      const k = (h - 9) / 5;
      sky = lerp(morningColor, dayColor, k);
    } else if (h < 17) {
      // Day to late afternoon 14-17
      const k = (h - 14) / 3;
      sky = lerp(dayColor, lateAfternoonColor, k);
    } else if (h < 19.5) {
      // Late afternoon to sunset 17-19.5
      const k = (h - 17) / 2.5;
      sky = lerp(lateAfternoonColor, sunsetColor, k);
    } else if (h < 21.5) {
      // Sunset to twilight 19.5-21.5
      const k = (h - 19.5) / 2;
      sky = lerp(sunsetColor, twilightColor, k);
    } else if (h < 24) {
      // Twilight to night 21.5-24
      const k = (h - 21.5) / 2.5;
      sky = lerp(twilightColor, nightColor, k);
    } else {
      sky = nightColor.clone();
    }

    this.scene.background = sky;
    if (this.scene.fog) this.scene.fog.color.copy(sky);
  }
}

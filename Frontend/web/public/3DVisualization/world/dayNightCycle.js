// world/dayNightCycle.js
import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 12;      // 0 to 24
    this.isPlaying = false;   // play or pause
    this.speed = 1;           // hours per second

    this.currentDaylight = 1;

    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(this.ambientLight);

    // Sun light, main shadow caster
    this.sunLight = new THREE.DirectionalLight(0xffffff, 3);
    this.sunLight.castShadow = true;

    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 2000;

    this.sunLight.shadow.camera.left = -500;
    this.sunLight.shadow.camera.right = 500;
    this.sunLight.shadow.camera.top = 500;
    this.sunLight.shadow.camera.bottom = -500;

    this.sunLight.shadow.normalBias = 0.02;
    this.sunLight.shadow.bias = -0.001;

    scene.add(this.sunLight);

    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;

    // Moon light, cool fill for night
    this.moonLight = new THREE.DirectionalLight(0xbfd4ff, 0.45);
    this.moonLight.castShadow = false;
    scene.add(this.moonLight);

    this.moonTarget = new THREE.Object3D();
    scene.add(this.moonTarget);
    this.moonLight.target = this.moonTarget;

    // Visible sun and moon
    this.sunMesh = this.createSun();
    scene.add(this.sunMesh);

    this.moonMesh = this.createMoon();
    scene.add(this.moonMesh);

    // Sky colors
    this.dayZenithColor = new THREE.Color(0x87ceeb);
    this.dayHorizonColor = new THREE.Color(0xcbe6ff);
    this.sunriseColor = new THREE.Color(0xffc9a3);
    this.sunsetColor = new THREE.Color(0xff8a3c);
    this.nightColor = new THREE.Color(0x010109);

    // Fog density
    this.dayFogDensity = 0.002;
    this.nightFogDensity = 0.0035;

    // Stars
    this.stars = this.createStars();
    this.starsBaseOpacity = 0;
    scene.add(this.stars);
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

  bell(time, centerHour, widthHours) {
    const d = Math.abs(time - centerHour) / widthHours;
    if (d >= 1) return 0;
    const s = 1 - d;
    return s * s * (3 - 2 * s);
  }

  update(delta) {
    if (this.isPlaying) {
      this.timeOfDay += delta * this.speed;
      if (this.timeOfDay >= 24) this.timeOfDay -= 24;
      if (this.timeOfDay < 0) this.timeOfDay += 24;
    }

    this.updateEnvironment();
    this.updateStars(delta);
  }

  updateEnvironment() {
    const t = this.timeOfDay / 24;
    const angle = (t - 0.25) * Math.PI * 2;
    const radiusSun = 500;
    const radiusMoon = 480;

    // Sun light position
    this.sunLight.position.set(
      Math.cos(angle) * radiusSun,
      Math.sin(angle) * radiusSun,
      80
    );
    this.sunTarget.position.set(0, 0, 0);

    // Moon light on the opposite side
    const moonAngle = angle + Math.PI;
    this.moonLight.position.set(
      Math.cos(moonAngle) * radiusMoon,
      Math.sin(moonAngle) * radiusMoon,
      -60
    );
    this.moonTarget.position.set(0, 0, 0);

    // Move sun and moon meshes to match lights
    if (this.sunMesh) {
      this.sunMesh.position.copy(this.sunLight.position);
    }
    if (this.moonMesh) {
      this.moonMesh.position.copy(this.moonLight.position);
    }

    const daylight = Math.max(0, Math.sin(angle));
    this.currentDaylight = daylight;

    const sunriseFactor = this.bell(this.timeOfDay, 6, 1.5);
    const sunsetFactor = this.bell(this.timeOfDay, 18, 1.5);
    const warmMix = THREE.MathUtils.clamp(sunriseFactor + sunsetFactor, 0, 1);

    const baseSky = this.nightColor.clone().lerp(this.dayZenithColor, daylight);

    if (warmMix > 0) {
      const warmColor = this.sunriseColor.clone().lerp(
        this.sunsetColor,
        sunsetFactor / Math.max(warmMix, 0.0001)
      );
      baseSky.lerp(warmColor, warmMix * 0.9);
    }

    this.scene.background = baseSky;

    if (this.scene.fog) {
      this.scene.fog.color.copy(baseSky);
      this.scene.fog.density = THREE.MathUtils.lerp(
        this.nightFogDensity,
        this.dayFogDensity,
        daylight
      );
    }

    // Lights
    this.sunLight.intensity = 2.2 * daylight + 0.9 * warmMix;

    const moonAmount = 1 - daylight;
    this.moonLight.intensity = 0.55 * moonAmount;

    this.ambientLight.intensity =
      0.12 + 0.55 * daylight + 0.15 * warmMix;

    // Sun visibility and bloom feel
    if (this.sunMesh) {
      this.sunMesh.visible = daylight > 0.02;
      const sunScale = 40 + 30 * daylight;
      this.sunMesh.scale.setScalar(sunScale);
      const sunMat = this.sunMesh.material;
      if (sunMat) {
        sunMat.opacity = THREE.MathUtils.clamp(0.6 + 0.4 * daylight, 0, 1);
      }
    }

    // Moon visibility
    if (this.moonMesh) {
      const moonVisible = moonAmount > 0.1;
      this.moonMesh.visible = moonVisible;
      const moonScale = 35 + 20 * moonAmount;
      this.moonMesh.scale.setScalar(moonScale);
      const moonMat = this.moonMesh.material;
      if (moonMat) {
        moonMat.opacity = THREE.MathUtils.clamp(0.4 + 0.5 * moonAmount, 0, 1);
      }
    }

    // Stars base opacity
    const baseOpacity = THREE.MathUtils.clamp(
      1 - THREE.MathUtils.smoothstep(daylight, 0.1, 0.35),
      0,
      1
    );
    this.starsBaseOpacity = baseOpacity;

    if (this.stars && this.stars.material && daylight <= 0.35) {
      this.stars.material.opacity = baseOpacity;
    } else if (this.stars && this.stars.material) {
      this.stars.material.opacity = 0;
    }
  }

  createStars() {
    const count = 2500;
    const radius = 6500;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      let x = Math.random() * 2 - 1;
      let y = Math.random() * 2 - 1;
      let z = Math.random() * 2 - 1;

      const len = Math.sqrt(x * x + y * y + z * z) || 1;
      x /= len;
      y /= len;
      z /= len;

      if (y < 0) y = -y;

      x *= radius;
      y *= radius;
      z *= radius;

      const idx = i * 3;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;

      sizes[i] = 0.6 + Math.random() * 0.8;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.9)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    const starTexture = new THREE.CanvasTexture(canvas);
    starTexture.needsUpdate = true;

    const mat = new THREE.PointsMaterial({
      map: starTexture,
      color: 0xffffff,
      transparent: true,
      size: 7,
      sizeAttenuation: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      opacity: 0
    });

    const points = new THREE.Points(geom, mat);
    points.userData.twinkleTimer = 0;

    return points;
  }

  updateStars(delta) {
    if (!this.stars || !this.stars.material) return;

    const daylight = this.currentDaylight ?? 1;

    if (daylight > 0.35 || this.starsBaseOpacity <= 0.001) {
      this.stars.material.opacity = 0;
      return;
    }

    this.stars.userData.twinkleTimer += delta;
    const t = this.stars.userData.twinkleTimer;

    const twinkleRaw =
      0.25 * Math.sin(t * 3.2) +
      0.18 * Math.sin(t * 6.7);

    const twinkleNorm = 0.5 + 0.5 * THREE.MathUtils.clamp(twinkleRaw, -1, 1);

    const base = this.starsBaseOpacity || 0;
    const finalOpacity = THREE.MathUtils.clamp(
      base * (0.7 + 0.6 * twinkleNorm),
      0,
      1
    );

    this.stars.material.opacity = finalOpacity;
  }

  createSun() {
    const geometry = new THREE.SphereGeometry(1, 32, 32);

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, 'rgba(255,255,220,1)');
    gradient.addColorStop(0.4, 'rgba(255,240,180,0.95)');
    gradient.addColorStop(1, 'rgba(255,200,120,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    const sunTexture = new THREE.CanvasTexture(canvas);
    sunTexture.needsUpdate = true;

    const material = new THREE.MeshBasicMaterial({
      map: sunTexture,
      transparent: true,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(60);
    mesh.renderOrder = 2;

    return mesh;
  }

  createMoon() {
    const geometry = new THREE.SphereGeometry(1, 32, 32);

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, 'rgba(230,235,255,1)');
    gradient.addColorStop(0.5, 'rgba(190,200,230,0.9)');
    gradient.addColorStop(1, 'rgba(160,170,200,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    const moonTexture = new THREE.CanvasTexture(canvas);
    moonTexture.needsUpdate = true;

    const material = new THREE.MeshBasicMaterial({
      map: moonTexture,
      transparent: true,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(50);
    mesh.renderOrder = 2;

    return mesh;
  }
}

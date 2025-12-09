import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 12;
    this.isPlaying = false;
    this.speed = 1;

    this.currentDaylight = 1;

    // Distância aparente de sol e lua
    this.skyObjectRadius = 4000;

    // Luz ambiente
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(this.ambientLight);

    // Luz do sol, responsável pelas sombras principais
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

    // Luz da lua, preenchimento frio de noite, com sombras fracas
    this.moonLight = new THREE.DirectionalLight(0xbfd4ff, 0.35);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.width = 512;
    this.moonLight.shadow.mapSize.height = 512;
    this.moonLight.shadow.camera.near = 50;
    this.moonLight.shadow.camera.far = 1200;
    this.moonLight.shadow.camera.left = -300;
    this.moonLight.shadow.camera.right = 300;
    this.moonLight.shadow.camera.top = 300;
    this.moonLight.shadow.camera.bottom = -300;
    this.moonLight.shadow.bias = -0.0001;
    this.moonLight.shadow.normalBias = 0.02;
    scene.add(this.moonLight);

    this.moonTarget = new THREE.Object3D();
    scene.add(this.moonTarget);
    this.moonLight.target = this.moonTarget;

    // Sol e lua visuais
    this.sunMesh = this.createSun();
    scene.add(this.sunMesh);

    this.moonMesh = this.createMoon();
    scene.add(this.moonMesh);

    // Cores do céu
    this.dayZenithColor = new THREE.Color(0x87ceeb);
    this.dayHorizonColor = new THREE.Color(0xcbe6ff);
    this.sunriseColor = new THREE.Color(0xffc9a3);
    this.sunsetColor = new THREE.Color(0xff8a3c);
    this.nightColor = new THREE.Color(0x010109);

    // Densidade do nevoeiro
    this.dayFogDensity = 0.002;
    this.nightFogDensity = 0.0035;

    // Estrelas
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

    // Posição da luz do sol
    const radiusLight = 500;
    this.sunLight.position.set(
      Math.cos(angle) * radiusLight,
      Math.sin(angle) * radiusLight,
      80
    );
    this.sunTarget.position.set(0, 0, 0);

    // Posição da luz da lua
    const moonAngle = angle + Math.PI;
    const radiusMoonLight = 480;
    this.moonLight.position.set(
      Math.cos(moonAngle) * radiusMoonLight,
      Math.sin(moonAngle) * radiusMoonLight,
      -60
    );
    this.moonTarget.position.set(0, 0, 0);

    // Direções normalizadas para sol e lua no céu
    const sunDir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.12).normalize();
    const moonDir = new THREE.Vector3(Math.cos(moonAngle), Math.sin(moonAngle), 0.05).normalize();

    // Alturas relativas ao horizonte
    const sunHeight = sunDir.y;
    const moonHeight = moonDir.y;

    // Fatores de fade suaves perto do horizonte
    // 0 abaixo de cerca de -0.08 e 1 acima de cerca de 0.15
    const sunFadeHeight = THREE.MathUtils.smoothstep(sunHeight, -0.08, 0.15);
    const daylight = Math.max(0, sunHeight);
    this.currentDaylight = daylight;

    const moonAmount = 1 - daylight;
    const moonFadeHeight = THREE.MathUtils.smoothstep(moonHeight, -0.08, 0.12);
    const moonFade = THREE.MathUtils.clamp(moonAmount * moonFadeHeight, 0, 1);

    // Sol e lua no céu, sempre acima da linha do mar
    if (this.sunMesh) {
      const dir = sunDir.clone();
      if (dir.y < 0.02) dir.y = 0.02;
      dir.normalize();
      this.sunMesh.position.copy(dir).multiplyScalar(this.skyObjectRadius);
      this.sunMesh.lookAt(0, 0, 0);
    }

    if (this.moonMesh) {
      const dir = moonDir.clone();
      if (dir.y < 0.02) dir.y = 0.02;
      dir.normalize();
      this.moonMesh.position.copy(dir).multiplyScalar(this.skyObjectRadius);
      this.moonMesh.lookAt(0, 0, 0);
    }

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

    // Intensidades das luzes
    this.sunLight.intensity = 2.7 * daylight + 1.0 * warmMix;

    const moonShadowFactor = moonFade;
    const nightShadow = moonShadowFactor > 0.25;

    this.moonLight.intensity = 0.45 * moonShadowFactor;
    this.moonLight.castShadow = nightShadow;

    this.ambientLight.intensity = 0.12 + 0.55 * daylight + 0.15 * warmMix;

    // Sol bem visível, branco, com fade suave
    if (this.sunMesh) {
      const sunScale = 170 + 60 * daylight;
      this.sunMesh.scale.setScalar(sunScale);

      const sunMat = /** @type {THREE.MeshBasicMaterial} */ (this.sunMesh.material);
      if (sunMat) {
        sunMat.color.setRGB(1.0, 1.0, 0.96);
        sunMat.opacity = sunFadeHeight;
      }

      this.sunMesh.visible = sunFadeHeight > 0.02;
    }

    // Lua só aparece de noite com fade suave
    if (this.moonMesh) {
      const moonVisible = moonFade > 0.02;
      this.moonMesh.visible = moonVisible;

      if (moonVisible) {
        const moonScale = 130 + 50 * moonAmount;
        this.moonMesh.scale.setScalar(moonScale);

        const moonMat = /** @type {THREE.MeshBasicMaterial} */ (this.moonMesh.material);
        if (moonMat) {
          moonMat.color.setRGB(0.96, 0.97, 1.0);
          moonMat.opacity = moonFade;
        }
      }
    }

    // Estrelas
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
      depthTest: true,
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

    ctx.clearRect(0, 0, size, size);

    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.6, 'rgba(255,255,245,1)');
    gradient.addColorStop(1, 'rgba(255,255,245,0.1)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    const sunTexture = new THREE.CanvasTexture(canvas);
    sunTexture.needsUpdate = true;

    const material = new THREE.MeshBasicMaterial({
      map: sunTexture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      color: 0xffffff
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(170);
    mesh.renderOrder = 10;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    return mesh;
  }

  createMoon() {
    const geometry = new THREE.SphereGeometry(1, 32, 32);

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    ctx.fillStyle = '#e4e7f0';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(150,160,185,0.5)';
    for (let i = 0; i < 15; i++) {
      const r = 10 + Math.random() * 20;
      const ang = Math.random() * Math.PI * 2;
      const dist = (size / 2 - 25) * Math.random();
      const cx = size / 2 + Math.cos(ang) * dist;
      const cy = size / 2 + Math.sin(ang) * dist;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const gradient = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    gradient.addColorStop(0, 'rgba(255,255,255,0.7)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    const moonTexture = new THREE.CanvasTexture(canvas);
    moonTexture.needsUpdate = true;

    const material = new THREE.MeshBasicMaterial({
      map: moonTexture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      color: 0xffffff
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(130);
    mesh.renderOrder = 9;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    return mesh;
  }
}

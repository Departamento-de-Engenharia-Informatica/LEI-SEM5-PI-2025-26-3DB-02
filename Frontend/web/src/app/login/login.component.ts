import {AfterViewInit, Component, ElementRef, OnDestroy} from '@angular/core';
import {AuthService} from '@auth0/auth0-angular';
import {environment} from '../../environments/environment';
import {AsyncPipe, NgIf} from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-login',
  templateUrl: './login.component.html',
  imports: [
    NgIf,
    AsyncPipe
  ],
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements AfterViewInit, OnDestroy {
  constructor(protected auth: AuthService, private el: ElementRef) {
  }

  private resizeHandler?: () => void;
  private rafId = 0;

  signIn() {
    this.auth.loginWithRedirect({
      authorizationParams: {
        audience: environment.auth0.audience,
        scope: 'openid profile email offline_access',
        redirect_uri: environment.auth0.redirectUri
      }
    });
  }

  ngAfterViewInit(): void {
    const canvas: HTMLCanvasElement = this.el.nativeElement.querySelector('#scene');
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;

    const fit = () => {
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    this.resizeHandler = () => fit();
    window.addEventListener('resize', this.resizeHandler);

    const TAU = Math.PI * 2;
    const params = {
      skyWarm: '#ffdca8',
      skyBlue: '#cfe9ff',
      seaTop: '#56b0e3',
      seaMid: '#2d82c9',
      seaBottom: '#1a4f7a',
      waterHeight: 0.45,
      sunX: 0.10,
      sunY: 0.10,
      sunSize: 80,
      sunGlow: 0.5,
      clouds: true,
      cloudOpacity: 0.28,
      cloudSpeed: 8,
      vesselBaseX: 0.059,
      vesselY: -4,
      vesselWidth: 659,
      vesselDrift: 14,
      vesselDriftSpeed: 0.06,
      vesselBob: 0,
      vesselBobSpeed: 0.20,
      vesselHullMid: '#2e5778',
      vesselHullLight: '#20384f',
      vesselHullDark: '#0f1f2e',
      vesselDeck: '#c0c0c0',
      vesselBridge: '#4a5a6a',
      vesselBridgeLight: '#e7eef6',
      vesselBridgeWin: '#a3c2e0',
      funnelColor: '#b72e1a',
      funnelLight: '#f04b3a',
      bayCols: 8,
      bayRows: 3,
      containerGap: 2,
      containerPalette: ['#ff8a2a', '#2f86c6', '#1aa7ec', '#7fbc41', '#af6ae0', '#e05b5b'],
      craneWidth: 420,
      craneRight: 0.08,
      craneSwing: 3,
      craneSwingSpeed: 0.08,
      craneLift: 70,
      craneLiftSpeed: 0.13,
      craneColor: '#4e5864',
      craneDark: '#3f4752',
      containerColor: '#ff8a2a',
      cargoBase: 70,
      cargoStiffness: 0.15,
      cargoDamping: 0.82,
      reflections: true,
      reflectionOpacity: 0.18,
      shimmer: 0.12,
      waveSpeed: 30
    } as const;

    const clouds = [
      {x: -400, y: 0.12, s: 1.0},
      {x: -1400, y: 0.18, s: 1.25},
      {x: -4000, y: 0.24, s: 0.9},
      {x: -2000, y: 0.16, s: 1.1},
      {x: -3600, y: 0.22, s: 0.95},
      {x: -3200, y: 0.14, s: 1.3},
      {x: -3456, y: 0.20, s: 1.05},
      {x: -4700, y: 0.26, s: 0.85},
      {x: -5400, y: 0.19, s: 1.15},
      {x: -2341, y: 0.23, s: 1.0},
      {x: -4562, y: 0.15, s: 1.2},
      {x: -7500, y: 0.21, s: 0.9},
      {x: -9127, y: 0.25, s: 1.05}
    ];

    function drawRoundedRect(
      c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number
    ) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    function drawSky(w: number, h: number, t: number) {
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.3);

      const topSky = '#8eb8e1';
      const midSky = '#7bb2d9';
      const horizonSky = '#f9d599';
      const warmSky = '#ffbc7a';

      g.addColorStop(0, topSky);
      g.addColorStop(0.4, midSky);
      g.addColorStop(0.7, horizonSky);
      g.addColorStop(1, warmSky);

      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const sunR = params.sunSize;
      const sunX = w * params.sunX;
      const sunY = h * params.sunY;
      const grad = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255, 220, 140, 0.9)');
      grad.addColorStop(0.75, `rgba(255, 230, 180, ${0.5 * params.sunGlow})`);
      grad.addColorStop(1, 'rgba(255,230,180,0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, TAU);
      ctx.fill();

      drawSeagulls(ctx, t, w);
    }

    function drawCloud(x: number, y: number, scale: number, opacity: number) {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.ellipse(0, 0, 100, 35, 0, 0, TAU);
      ctx.ellipse(80, -10, 90, 40, 0, 0, TAU);
      ctx.ellipse(-90, -6, 80, 30, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    function drawSea(w: number, h: number, t: number) {
      const waterTop = h * (1 - params.waterHeight);

      const horizonWaveAmp = 12;
      const horizonWaveLen = 400;

      ctx.beginPath();
      ctx.moveTo(0, waterTop);
      for (let x = 0; x <= w; x += 1) {
        const yOffset = horizonWaveAmp * Math.sin((x / horizonWaveLen) + t * 0.3);
        ctx.lineTo(x, waterTop + yOffset);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, waterTop, 0, h);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.2, '#56b0e3');
      g.addColorStop(0.5, '#2d82c9');
      g.addColorStop(1, '#1a4f7a');
      ctx.fillStyle = g;
      ctx.fill();

      const waveAmplitude = 10;
      const waveLength = 200;
      const waveSpeed = params.waveSpeed * 0.02;

      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 2;
      for (let y = waterTop; y < h; y += 20) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 1) {
          const dy = waveAmplitude * Math.sin((x / waveLength) + t * waveSpeed + y * 0.05);
          if (x === 0) ctx.moveTo(x, y + dy);
          else ctx.lineTo(x, y + dy);
        }
        ctx.stroke();
      }
      ctx.restore();

      const shimmer = params.shimmer;
      if (shimmer > 0) {
        ctx.save();
        ctx.globalAlpha = shimmer;
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        for (let i = 0; i < 7; i++) {
          const x = (t * 50 + i * 200) % (w + 200) - 100;
          const y = waterTop + Math.random() * 50;
          ctx.beginPath();
          ctx.ellipse(x, y, 60 + Math.random() * 20, 8 + Math.random() * 5, Math.random() * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      fishes.forEach(fish => drawFish(fish, t, waterTop, canvas.clientWidth));

      return waterTop;
    }

    interface Fish {
      x: number;
      y: number;
      size: number;
      speed: number;
      offset: number;
    }

    const fishes: Fish[] = [];
    const fishCount = 12;

    function initFishes(canvasWidth: number, canvasHeight: number) {
      fishes.length = 0; // limpa
      for (let i = 0; i < fishCount; i++) {
        fishes.push({
          x: Math.random() * canvasWidth,
          y: canvasHeight * 0.2 + Math.random() * canvasHeight * 0.6,
          size: 8 + Math.random() * 6,
          speed: 0.1 + Math.random() * 0.3,
          offset: Math.random() * Math.PI * 2
        });
      }
    }
    function drawFish(fish: Fish, t: number, waterTop: number, canvasWidth: number) {
      ctx.save();
      ctx.translate(fish.x, waterTop + fish.y);

      const tailSwing = Math.sin(t * 2 + fish.offset) * (fish.size * 0.3);

      ctx.fillStyle = '#888888';
      ctx.beginPath();
      ctx.ellipse(0, 0, fish.size, fish.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#555555';
      ctx.beginPath();
      ctx.moveTo(-fish.size, 0);
      ctx.lineTo(-fish.size - tailSwing, fish.size * 0.3);
      ctx.lineTo(-fish.size - tailSwing, -fish.size * 0.3);
      ctx.closePath();
      ctx.fill();

      const eyeSize = fish.size * 0.12;
      ctx.fillStyle = '#161624';
      ctx.beginPath();
      ctx.arc(fish.size * 0.5, -fish.size * 0.1, eyeSize, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      fish.x += fish.speed;
      if (fish.x > canvasWidth + fish.size) fish.x = -fish.size;
    }

    interface Seagull {
      x: number;
      y: number;
      size: number;
      flapOffset: number;
      speed: number;
    }

    const seagulls: Seagull[] = [];

    function initSeagulls(canvasWidth: number, canvasHeight: number, count = 5) {
      seagulls.length = 0;
      for (let i = 0; i < count; i++) {
        seagulls.push({
          x: Math.random() * canvasWidth,
          y: Math.random() * canvasHeight * 0.25,
          size: 10 + Math.random() * 10,
          flapOffset: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 0.2
        });
      }
    }

    function drawSeagull(ctx: CanvasRenderingContext2D, g: Seagull, t: number) {
      ctx.save();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;

      const flap = Math.sin(t * 4 + g.flapOffset) * g.size * 0.7;

      ctx.beginPath();
      ctx.moveTo(g.x - g.size / 2, g.y);
      ctx.quadraticCurveTo(g.x, g.y - flap, g.x + g.size / 2, g.y);
      ctx.stroke();

      ctx.restore();
    }

    interface ContainerCell {
      x: number; y: number; w: number; h: number;
      color: string; panelsR: number; panelsC: number;
    }
    const vesselContainers: ContainerCell[] = [];

    function initVesselContainers(vw: number, vh: number) {
      vesselContainers.length = 0;

      const cols = params.bayCols | 0;
      const rows = params.bayRows | 0;
      const gap  = params.containerGap * 0.1;
      const deckPadL = vw * 0.12;
      const deckPadR = vw * 0.22;
      const deckTop  = -vh * 0.02;
      const deckX    = deckPadL + 6;
      const deckW    = vw - deckPadL - deckPadR - 12;

      const cellW = (deckW - gap * (cols - 1)) / cols;
      const cellH = Math.min(vh * 0.12, cellW * 0.55);

      let seed = 12345;
      const rand = () => (seed = (seed * 1664525 + 1013904223) | 0, ((seed >>> 0) % 1000) / 1000);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const offset = (rows > 1 ? (rows - 1 - r) * (cellW * 0.02) : 0);
          const jitterX = (rand() - 0.5) * gap;
          const jitterY = (rand() - 0.5) * gap;

          const x = deckX + c * (cellW + gap) + offset + jitterX;
          const y = deckTop - (r + 1) * (cellH + gap) + jitterY;

          const baseColor = params.containerPalette[(c + r * 2) % params.containerPalette.length];
          const panelsR = 1 + ((c + r) % 2);
          const panelsC = 1 + ((c * 2 + r) % 2);

          vesselContainers.push({
            x, y, w: cellW, h: cellH,
            color: baseColor,
            panelsR, panelsC
          });
        }
      }
    }

    function drawStackedContainers() {
      for (const cell of vesselContainers) {
        const grad = ctx.createLinearGradient(cell.x, cell.y, cell.x, cell.y + cell.h);
        grad.addColorStop(0, lightenColor(cell.color, 0.1));
        grad.addColorStop(1, cell.color);
        ctx.fillStyle = grad;

        drawRoundedRect(ctx, cell.x, cell.y, cell.w, cell.h, 3);
        ctx.fill();

        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#000';
        ctx.fillRect(cell.x + cell.w - 2, cell.y + 1, 2, cell.h - 2);
        ctx.fillRect(cell.x + 1, cell.y + cell.h - 2, cell.w - 2, 2);
        ctx.restore();

        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        for (let pr = 0; pr < cell.panelsR; pr++) {
          for (let pc = 0; pc < cell.panelsC; pc++) {
            const px = cell.x + pc * (cell.w / cell.panelsC);
            const py = cell.y + pr * (cell.h / cell.panelsR);
            ctx.strokeRect(px + 2, py + 2, cell.w / cell.panelsC - 4, cell.h / cell.panelsR - 4);
          }
        }
      }
    }

    function lightenColor(color: string, percent: number) {
      const num = parseInt(color.replace("#", ""), 16);
      const r = Math.min(255, ((num >> 16) & 0xFF) + 255 * percent);
      const g = Math.min(255, ((num >> 8) & 0xFF) + 255 * percent);
      const b = Math.min(255, (num & 0xFF) + 255 * percent);
      return `rgb(${r | 0},${g | 0},${b | 0})`;
    }

    function drawVesselCore(vw: number, vh: number) {
      const hullH = vh * 0.45;
      const deckH = vh * 0.15;
      const deckY = 0;
      const keelY = hullH * 0.95;
      const bowLen = vw * 0.16;
      const sternCut = vw * 0.08;

      const hullGrad = ctx.createLinearGradient(0, 0, 0, hullH);
      hullGrad.addColorStop(0, params.vesselHullLight);
      hullGrad.addColorStop(1, params.vesselHullDark);
      ctx.fillStyle = hullGrad;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(vw - bowLen, 0);
      ctx.quadraticCurveTo(vw - bowLen * 0.5, 0, vw, hullH * 0.8);
      ctx.lineTo(sternCut, hullH);
      ctx.quadraticCurveTo(sternCut * 0.5, hullH * 0.8, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = params.vesselDeck;
      drawRoundedRect(ctx, sternCut, -deckH, vw - sternCut - bowLen, deckH, 6);
      ctx.fill();

      ctx.fillStyle = '#d65a3a';
      ctx.beginPath();
      ctx.moveTo(vw * 0.10, keelY - 6);
      ctx.lineTo(vw - bowLen * 0.5, keelY - 10);
      ctx.lineTo(vw - bowLen * 0.35, keelY - 2);
      ctx.lineTo(vw * 0.12, keelY + 2);
      ctx.closePath();
      ctx.fill();

      const deckPadL = vw * 0.12;
      const deckTop = deckY - vh * 0.02;
      drawStackedContainers();

      const bridgeW = vw * 0.22;
      const bridgeH = vh * 0.28;
      const bridgeX = deckPadL - vw * 0.04;
      const bridgeY = deckTop - bridgeH + 6;
      ctx.fillStyle = params.vesselBridge;
      drawRoundedRect(ctx, bridgeX, bridgeY, bridgeW, bridgeH, 4);
      ctx.fill();

      ctx.fillStyle = params.vesselBridgeWin;
      const winPad = 6;
      const winW = bridgeW - winPad * 2;
      const winH = 8;
      for (let i = 0; i < 3; i++) {
        drawRoundedRect(ctx, bridgeX + winPad, bridgeY + winPad + i * 14, winW, winH, 2);
        ctx.fill();
      }

      const rearBridgeW = bridgeW * 0.5;
      const rearBridgeH = bridgeH * 2;
      const rearBridgeX = vw * 0.72;
      const rearBridgeY = bridgeY - (rearBridgeH - bridgeH);

      ctx.fillStyle = params.vesselBridge;
      drawRoundedRect(ctx, rearBridgeX, rearBridgeY, rearBridgeW, rearBridgeH, 4);
      ctx.fill();

      ctx.fillStyle = params.vesselBridgeWin;
      const rearWinW = rearBridgeW - winPad * 2;
      const rearWinH = 8;
      for (let i = 0; i < 6; i++) {
        drawRoundedRect(ctx, rearBridgeX + winPad, rearBridgeY + winPad + i * 14, rearWinW, rearWinH, 2);
        ctx.fill();
      }

      const funnelW2 = rearBridgeW * 0.6;
      const funnelH2 = vh * 0.25;
      ctx.fillStyle = params.funnelColor;
      drawRoundedRect(ctx, rearBridgeX + rearBridgeW * 0.2, rearBridgeY - funnelH2 + 4, funnelW2, funnelH2, 4);
      ctx.fill();
      drawSmoke(rearBridgeX + rearBridgeW * 0.5, rearBridgeY - funnelH2, 1.5);

      const funnelW = 20, funnelH = 50;
      ctx.fillStyle = params.funnelColor;
      drawRoundedRect(ctx, bridgeX + bridgeW * 0.7, bridgeY - funnelH + 8, funnelW, funnelH, 4);
      ctx.fill();
      ctx.fillStyle = params.funnelLight;
      ctx.fillRect(bridgeX + bridgeW * 0.7, bridgeY - funnelH + 8, funnelW, funnelH * 0.3);
      const funnel2W = 12, funnel2H = 30;
      ctx.fillStyle = params.funnelColor;
      drawRoundedRect(ctx, bridgeX + bridgeW * 0.2, bridgeY - funnel2H + 8, funnel2W, funnel2H, 3);
      ctx.fill();
      ctx.fillStyle = params.funnelLight;
      ctx.fillRect(bridgeX + bridgeW * 0.2, bridgeY - funnel2H + 8, funnel2W, funnel2H * 0.3);
      drawSmoke(bridgeX + bridgeW * 0.7 + funnelW / 2, bridgeY - funnelH + 8, 1.2);
      drawSmoke(bridgeX + bridgeW * 0.2 + funnel2W / 2, bridgeY - funnel2H + 8, 0.8);

      ctx.strokeStyle = '#555';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bridgeX + bridgeW * 0.5, bridgeY - 4);
      ctx.lineTo(bridgeX + bridgeW * 0.5, bridgeY - 18);
      ctx.stroke();
    }

    function drawSmoke(x: number, y: number, scale: number) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = 'rgba(180,180,180,0.7)';
      for (let i = 0; i < 7; i++) {
        const offsetX = (Math.random() - 0.5) * 15 * scale;
        const offsetY = -i * 15 * scale - Math.random() * 6;
        const radius = 10 * scale - i * 0.8;
        ctx.beginPath();
        ctx.arc(x + offsetX, y + offsetY, radius, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawVessel(w: number, h: number, waterTop: number, t: number) {
      const baseX = w * params.vesselBaseX;
      const drift = params.vesselDrift * Math.sin(t * TAU * params.vesselDriftSpeed);
      const bob = params.vesselBob * Math.sin(t * TAU * params.vesselBobSpeed);
      const vx = baseX + drift;
      const vw = params.vesselWidth;
      const vh = vw * 0.22;
      const waterlineHullY = vh * 0.32;
      const vy = waterTop - waterlineHullY + params.vesselY + bob;

      ctx.save();
      ctx.translate(vx, vy);
      drawVesselCore(vw, vh);
      ctx.restore();

      if (params.reflections) {
        ctx.save();
        ctx.globalAlpha = params.reflectionOpacity;
        ctx.translate(0, waterTop * 2);
        ctx.scale(1, -1);
        ctx.translate(vx, vy - waterTop * 2);
        drawVesselCore(vw, vh);
        ctx.restore();
      }
    }

    const cargo = {y: NaN as any as number, v: 0};

    function drawCraneCore(cw: number, swing: number, trolleyX: number, cableLen: number) {
      const baseHeight = 20;
      ctx.fillStyle = params.craneDark;
      drawRoundedRect(ctx, 0, -baseHeight, cw, baseHeight, 4);
      ctx.fill();

      const towerW = 20;
      const towerH = 160;
      const towerX = cw * 0.65;
      const towerTopY = -towerH - baseHeight;

      ctx.fillStyle = params.craneColor;
      drawRoundedRect(ctx, towerX, towerTopY, towerW, towerH, 3);
      ctx.fill();

      ctx.strokeStyle = params.craneDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const y1 = towerTopY + i * (towerH / 5);
        ctx.moveTo(towerX, y1);
        ctx.lineTo(towerX + towerW, y1 + towerH / 6);
      }
      ctx.stroke();

      ctx.save();
      const pivotX = towerX + towerW / 2;
      ctx.translate(pivotX, towerTopY);
      ctx.rotate(swing);

      ctx.fillStyle = params.craneColor;
      ctx.fillRect(-cw * 0.55, -8, cw * 0.55, 8);

      ctx.fillStyle = params.craneDark;
      drawRoundedRect(ctx, -24, -10, 20, 16, 3);
      ctx.fill();

      ctx.fillStyle = params.craneDark;
      ctx.fillRect(trolleyX - 15, -10, 30, 14);
      ctx.fillRect(trolleyX, 4, 2, cableLen);

      ctx.save();
      ctx.translate(trolleyX, 4 + cableLen);
      ctx.strokeStyle = params.craneDark;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-10, 10);
      ctx.moveTo(0, 0);
      ctx.lineTo(10, 10);
      ctx.stroke();

      ctx.fillStyle = params.containerColor;
      drawRoundedRect(ctx, -36, 14, 72, 36, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      drawRoundedRect(ctx, -36, 14, 72, 36, 4);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      ctx.fillStyle = params.craneDark;
      drawRoundedRect(ctx, cw * 0.63 + 16, -200, 80, 50, 10);
      ctx.fill();

      const cabinX = cw * 0.63 + 16;
      const cabinY = -200;
      const cabinW = 80;
      const cabinH = 50;

      const winGrad = ctx.createLinearGradient(cabinX, cabinY, cabinX, cabinY + cabinH);
      winGrad.addColorStop(0, 'rgba(180, 210, 240, 0.9)');
      winGrad.addColorStop(0.5, 'rgba(220, 240, 255, 0.7)');
      winGrad.addColorStop(1, 'rgba(150, 190, 230, 0.9)')

      ctx.fillStyle = winGrad;
      drawRoundedRect(ctx, cabinX + 10, cabinY + 10, cabinW - 20, cabinH - 20, 6);
      ctx.fill();

      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(cabinX + 14, cabinY + 14);
      ctx.lineTo(cabinX + cabinW - 24, cabinY + 14);
      ctx.lineTo(cabinX + cabinW - 34, cabinY + 24);
      ctx.lineTo(cabinX + 24, cabinY + 24);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function drawCrane(w: number, h: number, deckTop: number, t: number) {
      const cw = params.craneWidth;
      const cx = w * (1.05 - params.craneRight) - cw;
      const cy = deckTop;

      const swing = (params.craneSwing * Math.sin(t * TAU * params.craneSwingSpeed)) * Math.PI / 180;
      const lift = params.craneLift * (0.5 - 0.5 * Math.cos(t * TAU * params.craneLiftSpeed));

      if (Number.isNaN(cargo.y)) cargo.y = params.cargoBase;

      const target = params.cargoBase + lift;
      const dy = target - cargo.y;
      cargo.v += dy * params.cargoStiffness;
      cargo.v *= params.cargoDamping;
      cargo.y += cargo.v;

      const minCableLen = 24;
      const maxCableLen = Math.max(minCableLen, 180 - (4 + 50) - 8);
      cargo.y = Math.min(Math.max(cargo.y, minCableLen), maxCableLen);

      const trolleyX = -cw * 0.25;
      const cableLen = cargo.y;

      ctx.save();
      ctx.translate(cx, cy);
      drawCraneCore(cw, swing, trolleyX, cableLen);

      ctx.restore();
    }

    function drawDockBase(w: number, h: number, waterTop: number) {
      const baseWidth = w * 0.31;
      const baseHeight = h * 0.03;
      const baseX = w - baseWidth;
      const baseY = waterTop - baseHeight * 0.5;
      const radius = 10;

      const grad = ctx.createLinearGradient(baseX, baseY, baseX, baseY + baseHeight);
      grad.addColorStop(0, '#555');
      grad.addColorStop(1, '#333');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX + radius, baseY);
      ctx.lineTo(baseX + baseWidth, baseY);
      ctx.lineTo(baseX + baseWidth, baseY + baseHeight);
      ctx.lineTo(baseX + radius, baseY + baseHeight);
      ctx.quadraticCurveTo(baseX, baseY + baseHeight, baseX, baseY + baseHeight - radius);
      ctx.lineTo(baseX, baseY + radius);
      ctx.quadraticCurveTo(baseX, baseY, baseX + radius, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#6a6a6a';
      ctx.beginPath();
      ctx.moveTo(baseX + radius, baseY - 4);
      ctx.lineTo(baseX + baseWidth, baseY - 4);
      ctx.lineTo(baseX + baseWidth, baseY);
      ctx.lineTo(baseX + radius, baseY);
      ctx.quadraticCurveTo(baseX, baseY, baseX, baseY + radius);
      ctx.lineTo(baseX, baseY - 4 + radius);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.25;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(baseX - 5, baseY + baseHeight - 2, baseWidth + 10, 6);
      ctx.globalAlpha = 1;
    }

    function drawAnchor(dockX: number, dockY: number, dockWidth: number, scale = 1) {
      const anchorX = dockX + dockWidth * 0.8;
      const anchorY = dockY - 4;
      const angle = Math.PI / 12

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.scale(scale, scale);
      ctx.strokeStyle = '#222';
      ctx.fillStyle = '#444';
      ctx.lineWidth = 3;
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 13);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 12, Math.PI, 0, true);
      ctx.stroke();

      const leftArmStart = [-12, -5];
      const rightArmStart = [12, -6];
      function drawArrow(x: number, y: number, size = 6) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - size / 2, y + size);
        ctx.lineTo(x + size / 2, y + size);
        ctx.closePath();
        ctx.fillStyle = '#222';
        ctx.fill();
      }

      drawArrow(leftArmStart[0], leftArmStart[1]);
      drawArrow(rightArmStart[0], rightArmStart[1]);

      ctx.beginPath();
      ctx.arc(0, -15, 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -15, 2, 0, Math.PI * 2);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }

    const start = performance.now();

    initFishes(canvas.clientWidth, canvas.clientHeight * params.waterHeight);
    initSeagulls(canvas.clientWidth, canvas.clientHeight);
    const vw = params.vesselWidth;
    const vh = vw * 0.22;
    initVesselContainers(vw, vh);

    function drawSeagulls(ctx: CanvasRenderingContext2D, t: number, canvasWidth: number) {
      seagulls.forEach(g => {
        drawSeagull(ctx, g, t);
        g.x += g.speed;
        if (g.x > canvasWidth + g.size) g.x = -g.size;
      });
    }

    const frame = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = (now - start) / 1000;

      drawSky(w, h, t);
      if (params.clouds) {
        clouds.forEach((c, i) => {
          c.x += (params.cloudSpeed + i * 1.2) * (1 / 60);
          if (c.x > w + 400) c.x = -400 - Math.random() * 400;
          drawCloud(c.x, h * c.y, 1.0 * (c as any).s, params.cloudOpacity);
        });
      }
      const waterTop = drawSea(w, h, t);
      drawVessel(w, h, waterTop, t);
      drawDockBase(w, h, waterTop);
      drawAnchor(w - w * 0.26, waterTop - 20, w * 0.31, 1.2);
      drawCrane(w, h, waterTop, t);

      this.rafId = requestAnimationFrame(frame);
    };

    this.rafId = requestAnimationFrame(frame);
  }

  ngOnDestroy(): void {
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }
}

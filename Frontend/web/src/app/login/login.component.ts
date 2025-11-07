import {Component, AfterViewInit, ElementRef, OnDestroy} from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { environment } from '../../environments/environment';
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
  constructor(protected auth: AuthService, private el: ElementRef) {}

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

    // --- Fit ao viewport + HiDPI ---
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

    // --- Parâmetros e helpers ---
    const TAU = Math.PI * 2;
    const params = {
      skyWarm: '#ffdca8',
      skyBlue: '#cfe9ff',
      seaTop: '#9fd4f5',
      seaMid: '#6fbbe7',
      seaBottom: '#3f97c7',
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
      vesselHullDark: '#20384f',
      vesselHullMid: '#2e5778',
      vesselDeck: '#3f6f94',
      vesselBridge: '#e7eef6',
      vesselBridgeWin: '#2a3b48',
      funnelColor: '#f04b3a',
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
      { x: -400, y: 0.12, s: 1.0 },
      { x: -900, y: 0.18, s: 1.25 },
      { x: -700, y: 0.24, s: 0.9 }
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

    function drawSky(w: number, h: number) {
      const g = ctx.createLinearGradient(0, 0, w * 0.6, h * 0.3);
      g.addColorStop(0, params.skyWarm);
      g.addColorStop(1, params.skyBlue);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const sunR = params.sunSize;
      const sunX = w * params.sunX;
      const sunY = h * params.sunY;
      const grad = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255, 211, 107, 0.95)');
      grad.addColorStop(0.75, `rgba(255, 233, 176, ${0.6 * params.sunGlow})`);
      grad.addColorStop(1, 'rgba(255,233,176,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, TAU);
      ctx.fill();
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
      const g = ctx.createLinearGradient(0, waterTop, 0, h);
      g.addColorStop(0, params.seaTop);
      g.addColorStop(0.6, params.seaMid);
      g.addColorStop(1, params.seaBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, waterTop, w, h - waterTop);

      const shimmer = params.shimmer;
      if (shimmer > 0) {
        const shift = (t * params.waveSpeed) % 80;
        ctx.save();
        ctx.globalAlpha = shimmer;
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 1;
        for (let y = waterTop + 10; y < h; y += 24) {
          ctx.beginPath();
          for (let x = -80 + shift; x < w + 80; x += 80) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + 40, y + 1);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      return waterTop;
    }

    function drawStackedContainers(deckX: number, deckW: number, deckTop: number, vh: number) {
      const cols = params.bayCols | 0;
      const rows = params.bayRows | 0;
      const gap = params.containerGap;
      const cellW = (deckW - gap * (cols - 1)) / cols;
      const cellH = Math.min(vh * 0.12, cellW * 0.55);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const offset = (rows > 1 ? (rows - 1 - r) * (cellW * 0.03) : 0);
          const x = deckX + c * (cellW + gap) + offset;
          const y = deckTop - (r + 1) * (cellH + gap);
          const color = params.containerPalette[(c + r * 2) % params.containerPalette.length];
          ctx.save();
          ctx.fillStyle = color;
          drawRoundedRect(ctx, x, y, cellW, cellH, 4);
          ctx.fill();
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = '#000';
          for (let k = 1; k < 4; k++) {
            const rx = x + (k * (cellW / 5));
            ctx.fillRect(rx, y + 6, 2, cellH - 12);
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }
    }

    function drawVesselCore(vw: number, vh: number) {
      const hullH = vh * 0.32;
      const deckY = 0;
      const keelY = hullH * 0.95;
      const bowLen = vw * 0.16;
      const sternCut = vw * 0.08;
      const sheer = -vh * 0.02;

      ctx.fillStyle = params.vesselHullDark;
      ctx.beginPath();
      ctx.moveTo(0, deckY);
      ctx.lineTo(vw - bowLen, deckY + sheer * 0.2);
      ctx.quadraticCurveTo(vw - bowLen * 0.2, deckY + hullH * 0.10, vw, deckY + hullH * 0.28);
      ctx.lineTo(vw * 0.12, keelY);
      ctx.lineTo(sternCut, keelY * 0.92);
      ctx.lineTo(0, deckY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d65a3a';
      ctx.beginPath();
      ctx.moveTo(vw * 0.12, keelY - 6);
      ctx.lineTo(vw - bowLen * 0.66, keelY - 10);
      ctx.lineTo(vw - bowLen * 0.52, keelY - 2);
      ctx.lineTo(vw * 0.16, keelY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = params.vesselDeck;
      const deckPadL = vw * 0.12;
      const deckPadR = vw * 0.22;
      const deckTop = deckY - vh * 0.02;
      const deckH = vh * 0.06;
      drawRoundedRect(ctx, deckPadL, deckTop, vw - deckPadL - deckPadR, deckH, 6);
      ctx.fill();

      drawStackedContainers(deckPadL + 6, vw - deckPadL - deckPadR - 12, deckTop, vh);

      const bridgeW = vw * 0.16;
      const bridgeH = vh * 0.24;
      const bridgeX = deckPadL - vw * 0.04;
      const bridgeY = deckTop - bridgeH + 6;
      ctx.fillStyle = params.vesselBridge;
      drawRoundedRect(ctx, bridgeX, bridgeY, bridgeW, bridgeH, 8);
      ctx.fill();

      ctx.fillStyle = params.vesselBridgeWin;
      const winPad = 10, winH = 12, winW = bridgeW - winPad * 2;
      drawRoundedRect(ctx, bridgeX + winPad, bridgeY + winPad + 6, winW, winH, 4);
      ctx.fill();
      drawRoundedRect(ctx, bridgeX + winPad, bridgeY + winPad + 26, winW, winH, 4);
      ctx.fill();

      const funnelW = 18, funnelH = 38;
      ctx.fillStyle = params.funnelColor;
      drawRoundedRect(ctx, bridgeX + bridgeW * 0.72, bridgeY - funnelH + 10, funnelW, funnelH, 6);
      ctx.fill();

      ctx.fillStyle = params.vesselBridgeWin;
      ctx.fillRect(bridgeX + bridgeW * 0.40, bridgeY - 12, 4, 12);
      ctx.beginPath();
      ctx.arc(bridgeX + bridgeW * 0.40 + 2, bridgeY - 16, 6, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(vw - bowLen * 0.35, hullH * 0.86);
      ctx.quadraticCurveTo(vw - bowLen * 0.48, hullH * 0.78, vw - bowLen * 0.62, hullH * 0.86);
      ctx.stroke();
    }

    function drawVessel(w: number, h: number, waterTop: number, t: number) {
      const baseX = w * params.vesselBaseX;
      const drift = params.vesselDrift * Math.sin(t * TAU * params.vesselDriftSpeed);
      const bob = params.vesselBob * Math.sin(t * TAU * params.vesselBobSpeed);
      const vx = baseX + drift;
      const vw = params.vesselWidth;
      const vh = vw * 0.22;
      const waterlineHullY = vh * 0.32;
      const vy = (waterTop - waterlineHullY) + params.vesselY + bob;

      ctx.save();
      ctx.translate(vx, vy);
      drawVesselCore(vw, vh);
      ctx.restore();

      if (params.reflections) {
        const a = params.reflectionOpacity;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(0, waterTop * 2);
        ctx.scale(1, -1);
        ctx.translate(vx, vy - waterTop * 2);
        drawVesselCore(vw, vh);
        ctx.restore();
      }
    }

    const cargo = { y: NaN as any as number, v: 0 };

    function drawCraneCore(cw: number, swing: number, trolleyX: number, cableLen: number) {
      ctx.fillStyle = params.craneDark;
      drawRoundedRect(ctx, 10, 0, cw - 20, 14, 3);
      ctx.fill();

      ctx.fillStyle = params.craneColor;
      ctx.fillRect(cw * 0.65, -180, 16, 180);

      ctx.save();
      ctx.translate(cw * 0.65 + 8, -180);
      ctx.rotate(swing);
      ctx.fillStyle = params.craneColor;
      ctx.fillRect(-cw * 0.55, -8, cw * 0.55, 8);

      ctx.fillStyle = params.craneDark;
      ctx.fillRect(trolleyX - 15, -12, 30, 16);
      ctx.fillRect(trolleyX - 1, 4, 2, cableLen);

      ctx.save();
      ctx.translate(trolleyX, 4 + cableLen);
      ctx.strokeStyle = params.craneDark;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-12, 10);
      ctx.moveTo(0, 0);
      ctx.lineTo(12, 10);
      ctx.stroke();

      ctx.fillStyle = params.containerColor;
      drawRoundedRect(ctx, -36, 14, 72, 36, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.08)';
      drawRoundedRect(ctx, -36, 14, 72, 36, 4);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      ctx.fillStyle = params.craneDark;
      drawRoundedRect(ctx, cw * 0.65 + 16, -188, 58, 28, 6);
      ctx.fill();
    }

    function drawCrane(w: number, h: number, waterTop: number, t: number) {
      const cw = params.craneWidth;
      const cx = w * (1 - params.craneRight) - cw;
      const cy = waterTop;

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
      if (cargo.y < minCableLen) { cargo.y = minCableLen; if (cargo.v < 0) cargo.v = 0; }
      if (cargo.y > maxCableLen) { cargo.y = maxCableLen; if (cargo.v > 0) cargo.v = 0; }

      const trolleyX = -cw * 0.25;
      const cableLen = cargo.y;

      ctx.save();
      ctx.translate(cx, cy);
      drawCraneCore(cw, swing, trolleyX, cableLen);

      if (params.reflections) {
        const a = params.reflectionOpacity;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(0, waterTop * 2);
        ctx.scale(1, -1);
        ctx.translate(cx, cy - waterTop * 2);
        drawCraneCore(cw, swing, trolleyX, cableLen);
        ctx.restore();
      }

      ctx.restore();
    }

    // --- Loop de animação ---
    const start = performance.now();
    const frame = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const t = (now - start) / 1000;

      drawSky(w, h);
      if (params.clouds) {
        clouds.forEach((c, i) => {
          c.x += (params.cloudSpeed + i * 1.2) * (1 / 60);
          if (c.x > w + 400) c.x = -600;
          drawCloud(c.x, h * c.y, 1.0 * (c as any).s, params.cloudOpacity);
        });
      }
      const waterTop = drawSea(w, h, t);
      drawVessel(w, h, waterTop, t);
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

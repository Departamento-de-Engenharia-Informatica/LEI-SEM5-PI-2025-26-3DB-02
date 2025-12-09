// main.js
import { App } from './core/app.js';
import { PortScene } from './world/portScene.js';

/**
 * Called from Angular (iframe) when we have a layout to render.
 */
window.initPortFromLayout = function (layout, user, storageAreas, vesselVisits, resources, dock, texturesConfig, color) {
  const app = new App(user, storageAreas, vesselVisits, resources);
  const port = new PortScene(app, layout, user, storageAreas, vesselVisits, resources, dock, texturesConfig, color);

  app.port = port;

  window.app = app;
  window.port = port;

  setupDayNightControls(app);

  app.start();

  initAuth0().catch(err => console.error('Auth0 failed:', err));
};

async function initAuth0() {
  const auth0 = await createAuth0Client({
    domain: 'YOUR_DOMAIN',
    client_id: 'YOUR_CLIENT_ID',
    redirect_uri: window.location.origin
  });

  if (window.location.search.includes('code=') && window.location.search.includes('state=')) {
    await auth0.handleRedirectCallback();
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  const isAuthenticated = await auth0.isAuthenticated();
  const user = isAuthenticated ? await auth0.getUser() : null;

  const role = user?.['https://yourapp.com/role'] ?? 'Visitor';
  window.currentUser = {
    role,
    permissions: ROLE_PERMISSIONS[role] ?? []
  };

  console.log('Auth0 ready, currentUser:', window.currentUser);
}

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

/** Define tema visual para certa hora */
function getTimeTheme(hours) {
  const h = ((hours % 24) + 24) % 24;

  if (h >= 5 && h < 7.5) {
    return {
      trackFrom: '#1f2933',
      trackTo: '#f97316',
      thumbColor: '#fde68a',
      icon: '🌅',
      iconColor: '#7c2d12'
    };
  }

  if (h >= 7.5 && h < 17.5) {
    return {
      trackFrom: '#38bdf8',
      trackTo: '#e0f2fe',
      thumbColor: '#ffffff',
      icon: '☀️',
      iconColor: '#f97316'
    };
  }

  if (h >= 17.5 && h < 20) {
    return {
      trackFrom: '#0f172a',
      trackTo: '#f97316',
      thumbColor: '#fed7aa',
      icon: '🌇',
      iconColor: '#7c2d12'
    };
  }

  return {
    trackFrom: '#020617',
    trackTo: '#0f172a',
    thumbColor: '#e5e7eb',
    icon: '🌙',
    iconColor: '#0f172a'
  };
}

/**
 * Wire HTML controls to the App.
 */
function setupDayNightControls(app) {
  const controlsBar = document.getElementById('time-controls');
  const timeSlider = document.getElementById('time-of-day');
  const timePicker = document.getElementById('time-picker');
  const playBtn = document.getElementById('play-toggle');
  const speedSelect = document.getElementById('speed-select');
  const datePicker = document.getElementById('sim-date');
  const sliderWrapper = document.getElementById('time-slider-wrapper');
  const thumbVisual = document.getElementById('time-thumb-visual');
  const fillBar = document.getElementById('time-slider-fill');

  if (!controlsBar || !timeSlider || !timePicker || !playBtn || !speedSelect || !datePicker || !sliderWrapper || !thumbVisual || !fillBar) {
    console.warn('Day/night controls not found in HTML');
    return;
  }

  // impedir escrever manualmente na caixa de hora
  timePicker.addEventListener('keydown', e => e.preventDefault());

  controlsBar.style.display = 'flex';

  function hoursToTimeString(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }

  function applyTheme(hours) {
    const theme = getTimeTheme(hours);
    sliderWrapper.style.background = `linear-gradient(90deg, ${theme.trackFrom}, ${theme.trackTo})`;

    const fraction = clamp01(hours / 24);
    fillBar.style.width = `${fraction * 100}%`;

    thumbVisual.textContent = theme.icon;
    thumbVisual.style.width = '26px';
    thumbVisual.style.height = '26px';
    thumbVisual.style.fontSize = '15px';
    thumbVisual.style.background =
      `radial-gradient(circle at 30% 30%, ${theme.thumbColor}, #e5e7eb)`;
    thumbVisual.style.color = theme.iconColor;

    const wrapperRect = sliderWrapper.getBoundingClientRect();
    const usableWidth = wrapperRect.width;
    const xPos = fraction * usableWidth;
    thumbVisual.style.left = `${xPos}px`;
  }

  function updateAllFromHours(hours, pausePlayback) {
    const clamped = ((hours % 24) + 24) % 24;

    app.setTimeOfDay(clamped);
    timeSlider.value = clamped.toString();
    timePicker.value = hoursToTimeString(clamped);
    applyTheme(clamped);

    if (pausePlayback) {
      app.pauseDayNight();
      playBtn.textContent = 'Play';
    }
  }

  const now = new Date();
  const initialTime = now.getHours() + now.getMinutes() / 60;

  const todayIso = now.toISOString().substring(0, 10);
  datePicker.value = todayIso;
  app.simulationDate = todayIso;

  updateAllFromHours(initialTime, false);

  timeSlider.addEventListener('input', () => {
    const value = Number(timeSlider.value);
    updateAllFromHours(value, true);
  });

  timePicker.addEventListener('change', () => {
    if (!timePicker.value) return;
    const [hStr, mStr] = timePicker.value.split(':');
    const h = Number(hStr) || 0;
    const m = Number(mStr) || 0;
    const hours = h + m / 60;
    updateAllFromHours(hours, true);
  });

  playBtn.addEventListener('click', () => {
    app.toggleDayNightPlay();
    playBtn.textContent = app.dayNight?.isPlaying ? 'Pause' : 'Play';
  });

  speedSelect.addEventListener('change', () => {
    app.setDayNightSpeed(Number(speedSelect.value));
  });

  datePicker.addEventListener('change', () => {
    app.simulationDate = datePicker.value;
  });

  let lastTime = initialTime;

  function syncSliderLoop() {
    if (app.dayNight?.isPlaying) {
      const t = app.getTimeOfDay();
      const delta = t - lastTime;

      if (delta < -12) {
        const d = new Date(datePicker.value);
        if (!Number.isNaN(d.getTime())) {
          d.setDate(d.getDate() + 1);
          const iso = d.toISOString().substring(0, 10);
          datePicker.value = iso;
          app.simulationDate = iso;
        }
      }

      lastTime = t;

      timeSlider.value = t.toString();
      timePicker.value = hoursToTimeString(t);
      applyTheme(t);
    }

    requestAnimationFrame(syncSliderLoop);
  }

  syncSliderLoop();
}

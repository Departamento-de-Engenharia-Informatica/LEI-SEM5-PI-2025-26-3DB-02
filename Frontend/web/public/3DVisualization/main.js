// main.js
import { App } from './core/app.js';
import { PortScene } from './world/portScene.js';

/**
 * Called from Angular (iframe) when we have a layout to render.
 */
window.initPortFromLayout = function (layout, user, storageAreas, vesselVisits, resources, dock, texturesConfig, color) {
  const app = new App(user, storageAreas, vesselVisits, resources);
  const port = new PortScene(app, layout, user, storageAreas, vesselVisits, resources, dock, texturesConfig, color);

  // ligar o App ao PortScene
  app.port = port;

  // debug global
  window.app = app;
  window.port = port;

  // ligar controlos de dia/noite
  setupDayNightControls(app);

  // loop de render
  app.start();

  // Auth0 opcional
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


/**
 * Wire HTML controls -> App
 */
function setupDayNightControls(app) {
  const controlsBar = document.getElementById('time-controls');
  const timeSlider  = document.getElementById('time-of-day');
  const timeInput   = document.getElementById('time-input');
  const playBtn     = document.getElementById('play-toggle');
  const speedSelect = document.getElementById('speed-select');
  const datePicker  = document.getElementById('sim-date');

  if (!controlsBar || !timeSlider || !playBtn || !speedSelect || !datePicker || !timeInput) {
    console.warn('Day/night controls not found in HTML');
    return;
  }

  // mostrar barra quando o 3D está pronto
  controlsBar.style.display = 'flex';

  // impedir escrita via teclado no input de hora, mas deixar abrir o picker
  timeInput.addEventListener('keydown', (e) => {
    e.preventDefault();
  });
  timeInput.addEventListener('keypress', (e) => {
    e.preventDefault();
  });
  timeInput.addEventListener('paste', (e) => {
    e.preventDefault();
  });

  // atualiza slider e input de hora a partir de um valor em horas
  function syncTimeControls(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    const hh = h.toString().padStart(2, '0');
    const mm = m.toString().padStart(2, '0');

    timeSlider.value = hours.toString();
    timeInput.value = `${hh}:${mm}`;
  }

  // Hora inicial igual à do sistema
  const now = new Date();
  const initialTime = now.getHours() + now.getMinutes() / 60;

  app.setTimeOfDay(initialTime);
  syncTimeControls(initialTime);

  // Data inicial
  const todayIso = now.toISOString().substring(0, 10);
  datePicker.value = todayIso;
  app.simulationDate = todayIso;

  // Slider, mudança manual de hora
  timeSlider.addEventListener('input', () => {
    const value = Number(timeSlider.value);
    app.setTimeOfDay(value);
    syncTimeControls(value);
    app.pauseDayNight();
    playBtn.textContent = 'Play';
  });

  // Input time com picker, sem teclado
  timeInput.addEventListener('change', () => {
    const val = timeInput.value;
    if (!val) return;

    const parts = val.split(':');
    if (parts.length < 1) return;

    const h = Number(parts[0]);
    const m = Number(parts[1] ?? '0');
    if (Number.isNaN(h) || Number.isNaN(m)) return;

    const hours = h + m / 60;
    app.setTimeOfDay(hours);
    syncTimeControls(hours);
    app.pauseDayNight();
    playBtn.textContent = 'Play';
  });

  // Play, Pause
  playBtn.addEventListener('click', () => {
    app.toggleDayNightPlay();
    playBtn.textContent = app.dayNight?.isPlaying ? 'Pause' : 'Play';
  });

  // Velocidade
  speedSelect.addEventListener('change', () => {
    app.setDayNightSpeed(Number(speedSelect.value));
  });

  // Data de simulação
  datePicker.addEventListener('change', () => {
    app.simulationDate = datePicker.value;
  });

  // Sincronizar enquanto anima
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
      syncTimeControls(t);
    }
    requestAnimationFrame(syncSliderLoop);
  }

  syncSliderLoop();
}

// main.js
import { App } from './core/app.js';
import { PortScene } from './world/portScene.js';

/**
 * Called from Angular (iframe) when we have a layout to render.
 */
window.initPortFromLayout = function (layout, storageAreas, vesselVisits, resources, texturesConfig, color) {
  const app = new App(storageAreas, vesselVisits, resources);
  const port = new PortScene(app, layout, storageAreas, vesselVisits, resources, texturesConfig, color);

  // 🔗 let App know about the PortScene (and vesselManager)
  app.port = port;

  // Expose for debugging
  window.app = app;
  window.port = port;

  // Connect HTML controls with the App
  setupDayNightControls(app);

  // Start render loop
  app.start();
};

/**
 * Wire HTML controls -> App
 */
function setupDayNightControls(app) {
  const controlsBar = document.getElementById('time-controls');
  const timeSlider  = document.getElementById('time-of-day');
  const timeLabel   = document.getElementById('time-label');
  const playBtn     = document.getElementById('play-toggle');
  const speedSelect = document.getElementById('speed-select');
  const datePicker  = document.getElementById('sim-date');

  if (!controlsBar || !timeSlider || !timeLabel || !playBtn || !speedSelect || !datePicker) {
    console.warn('Day/night controls not found in HTML');
    return;
  }

  // 🔵 show bar only now (when 3D is really active)
  controlsBar.style.display = 'flex';

  // Update "HH:MM" text
  function updateTimeLabel(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    timeLabel.textContent =
      `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  }

  // Initial time = current system time
  const now = new Date();
  const initialTime = now.getHours() + now.getMinutes() / 60;

  app.setTimeOfDay(initialTime);
  updateTimeLabel(initialTime);
  timeSlider.value = initialTime.toString();

  // Set today in date input
  const todayIso = now.toISOString().substring(0, 10);
  datePicker.value = todayIso;
  app.simulationDate = todayIso;

  // Slider: manual time change (also pauses)
  timeSlider.addEventListener('input', () => {
    const value = Number(timeSlider.value);
    app.setTimeOfDay(value);
    updateTimeLabel(value);
    app.pauseDayNight();
    playBtn.textContent = 'Play';
  });

  // Play / Pause
  playBtn.addEventListener('click', () => {
    app.toggleDayNightPlay();
    playBtn.textContent = app.dayNight?.isPlaying ? 'Pause' : 'Play';
  });

  // Speed options: 0.5, 1, 2, 5, 20
  speedSelect.addEventListener('change', () => {
    app.setDayNightSpeed(Number(speedSelect.value));
  });

  // Date change (stored in app, not used for lighting)
  datePicker.addEventListener('change', () => {
    app.simulationDate = datePicker.value;
  });

  // Keep slider and label in sync while playing
  let lastTime = initialTime;

  function syncSliderLoop() {
    if (app.dayNight?.isPlaying) {
      const t = app.getTimeOfDay();

      // If we passed midnight (e.g., 23 → 1)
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
      updateTimeLabel(t);
    }
    requestAnimationFrame(syncSliderLoop);
  }

  syncSliderLoop();
}

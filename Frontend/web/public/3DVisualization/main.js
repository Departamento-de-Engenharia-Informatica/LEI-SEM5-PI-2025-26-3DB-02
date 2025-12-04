// main.js
import { App } from './core/app.js';
import { PortScene } from './world/portScene.js';

window.initPortFromLayout = function (layout, options) {
  // options is expected to be { textures, colorTint } from Angular
  const texturesConfig = options?.textures ?? null;
  const colorTint = options?.colorTint ?? null;

  // Create Three.js app (renderer, scene, camera, controls)
  const app = new App();

  // Build the port scene (dock, vessels, containers, warehouses)
  const port = new PortScene(app, layout, texturesConfig, colorTint);

  // Expose for console debugging
  window.app = app;
  window.port = port;

  // Hook UI controls for the day/night cycle
  setupDayNightControls(app);

  // Start the render loop
  app.start();
};

function setupDayNightControls(app) {
  const timeSlider = document.getElementById('time-of-day');
  const timeLabel = document.getElementById('time-label');
  const playBtn = document.getElementById('play-toggle');
  const speedSelect = document.getElementById('speed-select');
  const datePicker = document.getElementById('date-picker');

  if (!timeSlider || !timeLabel || !playBtn || !speedSelect || !datePicker) {
    console.warn('Day/night controls not found in HTML');
    return;
  }

  // Simulated date (used by UI)
  let currentSimDate = new Date();
  let lastTimeOfDay = 0;

  function formatDateForInput(date) {
    return date.toISOString().slice(0, 10); // YYYY-MM-DD
  }

  function updateDatePickerFromDate() {
    datePicker.value = formatDateForInput(currentSimDate);
  }

  // Helper to format and update the time label
  function updateTimeLabel(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    const hh = h.toString().padStart(2, '0');
    const mm = m.toString().padStart(2, '0');
    timeLabel.textContent = `${hh}:${mm}`;
  }

  // Initialize date picker with today's date
  function initDatePicker() {
    updateDatePickerFromDate();
  }

  // Initialize time with current real time
  function initTimeFromNow() {
    const now = new Date();
    currentSimDate = now;
    const initialTime = now.getHours() + now.getMinutes() / 60;

    app.setTimeOfDay(initialTime);
    updateTimeLabel(initialTime);
    timeSlider.value = initialTime.toString();
    lastTimeOfDay = initialTime;
  }

  initDatePicker();
  initTimeFromNow();
  app.setDayNightSpeed(1);

  // When user changes the calendar date
  datePicker.addEventListener('change', () => {
    const value = datePicker.value; // "YYYY-MM-DD"
    if (!value) return;

    const [year, month, day] = value.split('-').map(Number);
    const hours = app.getTimeOfDay();
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);

    // Keep time-of-day, change only the date part
    currentSimDate = new Date(year, month - 1, day, h, m, 0, 0);
  });

  // Slider: manual time change (also pauses the cycle)
  timeSlider.addEventListener('input', () => {
    const value = Number(timeSlider.value);
    app.setTimeOfDay(value);
    updateTimeLabel(value);

    // Update simulated time-of-day, keeping date
    const h = Math.floor(value);
    const m = Math.round((value - h) * 60);
    currentSimDate.setHours(h, m, 0, 0);

    lastTimeOfDay = value;
    app.pauseDayNight();
    playBtn.textContent = 'Play';
  });

  // Play / Pause button
  playBtn.addEventListener('click', () => {
    app.toggleDayNightPlay();
    playBtn.textContent = app.dayNight?.isPlaying ? 'Pause' : 'Play';
  });

  // Speed selector
  speedSelect.addEventListener('change', () => {
    app.setDayNightSpeed(Number(speedSelect.value));
  });

  // Sync UI with simulation while playing:
  //  - slider follows automatically
  //  - time label updates
  //  - when time-of-day wraps (23h -> 0h), date++ and calendar updates
  function syncUI() {
    if (app.dayNight?.isPlaying) {
      const t = app.getTimeOfDay();
      if (!Number.isNaN(t)) {
        // Detect wrap-around: went from near 24 back to near 0
        // (we use a small margin to avoid noise)
        if (t < lastTimeOfDay - 0.5) {
          // New day
          currentSimDate.setDate(currentSimDate.getDate() + 1);
          updateDatePickerFromDate();
        }

        lastTimeOfDay = t;

        timeSlider.value = t.toString();
        updateTimeLabel(t);

        const h = Math.floor(t);
        const m = Math.round((t - h) * 60);
        currentSimDate.setHours(h, m, 0, 0);
      }
    }

    requestAnimationFrame(syncUI);
  }

  syncUI();
}

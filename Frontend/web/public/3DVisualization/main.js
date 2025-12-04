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

  if (!timeSlider || !timeLabel || !playBtn || !speedSelect) {
    console.warn('Day/night controls not found in HTML');
    return;
  }

  function updateTimeLabel(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    const hh = h.toString().padStart(2, '0');
    const mm = m.toString().padStart(2, '0');
    timeLabel.textContent = `${hh}:${mm}`;
  }

  const initialTime = 12;
  app.setTimeOfDay(initialTime);
  updateTimeLabel(initialTime);
  app.setDayNightSpeed(1);
  timeSlider.value = initialTime.toString();

  // Slider: manual time change (also pauses the cycle)
  timeSlider.addEventListener('input', () => {
    const value = Number(timeSlider.value);
    app.setTimeOfDay(value);
    updateTimeLabel(value);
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
}

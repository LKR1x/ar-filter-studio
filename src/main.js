import './style.css';
import { filters } from './config/filters.js';
import { getTheme } from './config/themes.js';
import { AREngine } from './ar/engine.js';
import { captureFramedPhoto, downloadPhoto } from './ar/capture.js';
import { createFilterBar } from './ui/FilterBar.js';
import { createCaptureControls } from './ui/CaptureControls.js';
// import { createCalibrator } from './ui/Calibrator.js'; // Uncomment with DEBUG_CALIBRATOR = true to tune new 3D models

// Set to true (and uncomment import above) whenever you want to align a new 3D model
const DEBUG_CALIBRATOR = false;

const container = document.querySelector('#ar-container');
const uiRoot = document.querySelector('#ui-root');
const startOverlay = document.querySelector('#start-overlay');
const startBtn = document.querySelector('#start-btn');

const theme = getTheme();
const engine = new AREngine(container);

let filterBar;
let calibrator = null;

async function handleSelectFilter(filter) {
  filterBar.setLoading(filter.id, true);
  try {
    await engine.applyFilter(filter);
    filterBar.setActive(filter.id);

    if (DEBUG_CALIBRATOR && calibrator) {
      if (filter.type === 'model-3d') {
        const t = engine.getActiveTransform();
        if (t) calibrator.showFor3D(t);
      } else {
        calibrator.hide();
      }
    }
  } catch (err) {
    console.error(err);
    filterBar.showError(err.message || 'Failed to load filter.');
  } finally {
    filterBar.setLoading(filter.id, false);
  }
}

async function startAR() {
  startBtn.textContent = 'Starting Camera...';
  startBtn.disabled = true;

  try {
    await engine.start();
    startOverlay.classList.add('hidden');

    filterBar = createFilterBar({
      filters,
      theme,
      onSelect: handleSelectFilter,
    });

    const captureControls = createCaptureControls({
      onCapture: () => {
        try {
          return captureFramedPhoto(engine);
        } catch (err) {
          filterBar.showError(err.message || 'Could not capture photo.');
          return null;
        }
      },
      onSave: ({ dataUrl, filename }) => downloadPhoto(dataUrl, filename),
    });

    // Single bottom-anchored responsive stage: shutter centered above card hand
    const bottomHud = document.createElement('div');
    bottomHud.className =
      'fixed inset-x-0 bottom-0 z-20 flex flex-col items-center pt-10 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none';
    bottomHud.append(captureControls.barElement, filterBar.element);

    uiRoot.append(bottomHud, ...captureControls.overlayElements);

    /* ── Debug 3D Calibrator (hidden by default) ──
    if (DEBUG_CALIBRATOR) {
      calibrator = createCalibrator({
        theme,
        onChange: (transform) => engine.updateActiveTransform(transform),
        onReset: () => engine.resetActiveTransform(),
      });
      uiRoot.appendChild(calibrator.element);
    }
    */

    const initial = filters.find((f) => f.id === 'nanami') ?? filters[0];
    await handleSelectFilter(initial);
  } catch (err) {
    console.error(err);
    startBtn.textContent = 'Retry Camera';
    startBtn.disabled = false;
  }
}

startBtn.addEventListener('click', startAR);
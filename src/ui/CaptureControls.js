export function createCaptureControls({ onCapture, onSave }) {
  // Centered shutter button container
  const bar = document.createElement('div');
  bar.className = 'pointer-events-auto flex items-center justify-center mb-1';

  // Main Photo Shutter Button
  const shutterBtn = document.createElement('button');
  shutterBtn.type = 'button';
  shutterBtn.setAttribute('aria-label', 'Take Photo');
  shutterBtn.className =
    'group relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full border-[3px] border-white/95 bg-white/15 backdrop-blur-md p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition duration-150 hover:scale-105 active:scale-90 cursor-pointer flex items-center justify-center';
  shutterBtn.innerHTML = `
    <span class="w-full h-full rounded-full bg-white group-active:bg-zinc-200 transition"></span>
  `;

  bar.appendChild(shutterBtn);

  // Full-screen flash overlay
  const flash = document.createElement('div');
  flash.className = 'fixed inset-0 z-40 bg-white pointer-events-none opacity-0';

  // Framed photo preview modal
  const modal = document.createElement('div');
  modal.className = 'fixed inset-0 z-50 hidden flex-col items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6 gap-4';

  const previewImg = document.createElement('img');
  previewImg.alt = 'Captured AR photo';
  previewImg.className = 'max-h-[72dvh] max-w-[92vw] w-auto h-auto rounded-lg shadow-2xl object-contain';

  const modalActions = document.createElement('div');
  modalActions.className = 'flex items-center gap-3';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className =
    'px-5 py-2.5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-sm font-semibold text-white transition active:scale-95 cursor-pointer';
  closeBtn.textContent = 'Retake';

  const modalSaveBtn = document.createElement('button');
  modalSaveBtn.type = 'button';
  modalSaveBtn.className =
    'flex items-center gap-2 px-6 py-2.5 rounded-full bg-white hover:bg-zinc-100 text-zinc-950 text-sm font-bold shadow-xl transition active:scale-95 cursor-pointer';
  modalSaveBtn.innerHTML = `
    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
      <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
    </svg>
    <span>Save Photo</span>
  `;

  modalActions.append(closeBtn, modalSaveBtn);
  modal.append(previewImg, modalActions);

  let lastPhoto = null;

  function triggerFlash() {
    flash.classList.remove('animate-shutter-flash');
    void flash.offsetWidth;
    flash.classList.add('animate-shutter-flash');
  }

  function handleSave() {
    if (!lastPhoto) return;
    onSave(lastPhoto);
    modalSaveBtn.querySelector('span').textContent = 'Saved!';
    setTimeout(() => {
      modalSaveBtn.querySelector('span').textContent = 'Save Photo';
    }, 1400);
  }

  shutterBtn.addEventListener('click', () => {
    const result = onCapture();
    if (!result) return;

    lastPhoto = result;
    triggerFlash();

    previewImg.src = result.dataUrl;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });

  modalSaveBtn.addEventListener('click', handleSave);

  closeBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  });

  return {
    barElement: bar,
    overlayElements: [flash, modal],
  };
}
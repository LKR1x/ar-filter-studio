export function createCalibrator({ theme, onChange, onReset }) {
  const root = document.createElement('div');
  root.className = 'fixed top-4 right-4 z-20 hidden flex-col items-end gap-2';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = `px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer shadow-lg transition active:scale-95 ${theme.panelBg}`;
  toggleBtn.textContent = '🎛️ Tune 3D';
  root.appendChild(toggleBtn);

  const panel = document.createElement('div');
  panel.className = `hidden w-64 p-3.5 rounded-2xl border shadow-2xl space-y-2.5 text-xs ${theme.panelBg}`;
  root.appendChild(panel);

  const fields = [
    { key: 'scale', label: 'Scale', min: 0.01, max: 5, step: 0.01 },
    { key: 'x', label: 'Pos X', min: -3, max: 3, step: 0.02 },
    { key: 'y', label: 'Pos Y', min: -3, max: 3, step: 0.02 },
    { key: 'z', label: 'Pos Z', min: -3, max: 3, step: 0.02 },
    { key: 'rx', label: 'Rot X°', min: -180, max: 180, step: 1 },
    { key: 'ry', label: 'Rot Y°', min: -180, max: 180, step: 1 },
    { key: 'rz', label: 'Rot Z°', min: -180, max: 180, step: 1 },
  ];

  const inputs = {};
  const current = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 };

  for (const f of fields) {
    const row = document.createElement('div');
    row.className = 'space-y-0.5';

    const top = document.createElement('div');
    top.className = 'flex items-center justify-between gap-2';
    top.innerHTML = `<label class="text-zinc-300 font-medium">${f.label}</label>`;

    // Editable numeric box lets you type huge/tiny Blender scales (e.g. 0.005 or 50)
    const num = document.createElement('input');
    num.type = 'number';
    num.step = f.step;
    num.className = 'w-16 px-1.5 py-0.5 rounded bg-white/10 text-right text-[11px] outline-none focus:ring-1 focus:ring-white/40';
    top.appendChild(num);

    const range = document.createElement('input');
    range.type = 'range';
    range.min = f.min;
    range.max = f.max;
    range.step = f.step;
    range.className = 'w-full accent-indigo-500 cursor-pointer';

    const sync = (val) => {
      const parsed = parseFloat(val);
      if (Number.isNaN(parsed)) return;
      current[f.key] = parsed;
      num.value = parsed;
      range.value = Math.min(f.max, Math.max(f.min, parsed));
      onChange({ ...current });
    };

    range.addEventListener('input', (e) => sync(e.target.value));
    num.addEventListener('change', (e) => sync(e.target.value));

    row.append(top, range);
    panel.appendChild(row);
    inputs[f.key] = { num, range };
  }

  const actions = document.createElement('div');
  actions.className = 'flex gap-2 pt-1';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-medium cursor-pointer transition';
  resetBtn.textContent = 'Reset';
  resetBtn.addEventListener('click', () => {
    const t = onReset();
    if (t) setValues(t);
  });

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = `flex-1 py-1.5 rounded-lg font-semibold cursor-pointer transition ${theme.accentBtn}`;
  copyBtn.textContent = 'Copy Config';
  copyBtn.addEventListener('click', async () => {
    const snippet = `position: [${current.x}, ${current.y}, ${current.z}],\nrotation: [${current.rx}, ${current.ry}, ${current.rz}],\nscale: ${current.scale},`;
    try {
      await navigator.clipboard.writeText(snippet);
      copyBtn.textContent = 'Copied!';
    } catch {
      console.log(snippet);
      copyBtn.textContent = 'Logged!';
    }
    setTimeout(() => (copyBtn.textContent = 'Copy Config'), 1500);
  });

  actions.append(resetBtn, copyBtn);
  panel.appendChild(actions);

  toggleBtn.addEventListener('click', () => {
    panel.classList.toggle('hidden');
  });

  function setValues(t) {
    Object.assign(current, t);
    for (const f of fields) {
      inputs[f.key].num.value = current[f.key];
      inputs[f.key].range.value = Math.min(f.max, Math.max(f.min, current[f.key]));
    }
  }

  return {
    element: root,
    showFor3D(transform) {
      setValues(transform);
      root.classList.remove('hidden');
      root.classList.add('flex');
    },
    hide() {
      root.classList.add('hidden');
      root.classList.remove('flex');
      panel.classList.add('hidden');
    },
  };
}
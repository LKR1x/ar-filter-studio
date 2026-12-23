const HAND_TILTS = ['-rotate-3', 'rotate-2', '-rotate-2', 'rotate-3', '-rotate-1', 'rotate-2'];

export function createFilterBar({ filters, theme, onSelect }) {
  const root = document.createElement('div');
  root.className = 'w-full flex flex-col items-center pointer-events-none';

  // Floating error toast
  const toast = document.createElement('div');
  toast.className =
    'hidden mb-2 px-4 py-2 rounded-xl bg-red-950/90 border border-red-400/40 text-red-100 text-xs max-w-sm text-center backdrop-blur-md shadow-lg';
  root.appendChild(toast);

  // Scrollable card-game hand (no dock box, generous top room for card lift-up)
  const hand = document.createElement('div');
  hand.className =
    'pointer-events-auto flex items-end justify-start sm:justify-center gap-1.5 sm:gap-2 w-full max-w-full overflow-x-auto no-scrollbar px-5 pt-7 pb-2';
  root.appendChild(hand);

  // Mouse wheel horizontal scroll on PC
  hand.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY !== 0 && hand.scrollWidth > hand.clientWidth) {
        e.preventDefault();
        hand.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );

  const cardEntries = new Map();
  let activeId = null;

  filters.forEach((filter, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';

    // Full-bleed card artwork (or clean fallback icon for 'Off')
    const art = document.createElement('div');
    art.className = 'absolute inset-0 bg-zinc-900 flex items-center justify-center';

    const fallback = document.createElement('span');
    fallback.className = 'text-3xl sm:text-4xl leading-none opacity-85';
    fallback.textContent = filter.icon ?? '✨';

    if (filter.thumbnail) {
      const img = document.createElement('img');
      img.src = filter.thumbnail;
      img.alt = filter.name;
      img.draggable = false;
      img.className = 'w-full h-full object-cover';
      img.addEventListener('error', () => {
        img.classList.add('hidden');
        fallback.classList.remove('hidden');
      });
      fallback.classList.add('hidden');
      art.append(img, fallback);
    } else {
      art.appendChild(fallback);
    }

    // Bottom dark fade for crisp card title legibility
    const shade = document.createElement('div');
    shade.className = 'absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none';

    // Only keep the 2D / 3D badge on top of the card
    const badgeText = filter.type === 'model-3d' ? '3D' : filter.type === 'face-2d' ? '2D' : '';
    const badgeClass = filter.type === 'model-3d' ? theme.badge3d : theme.badge2d;

    let badge = null;
    if (badgeText) {
      badge = document.createElement('span');
      badge.className = `absolute top-1.5 right-1.5 z-10 text-[9px] sm:text-[10px] font-extrabold tracking-wide px-1.5 py-0.5 rounded-md leading-none backdrop-blur-md border border-white/15 ${badgeClass}`;
      badge.textContent = badgeText;
    }

    // Card title at bottom edge
    const label = document.createElement('span');
    label.className = 'relative z-10 mt-auto w-full px-1.5 pb-1.5 text-[11px] sm:text-xs font-bold tracking-tight text-white drop-shadow text-center truncate';
    label.textContent = filter.name;

    btn.append(art, shade);
    if (badge) btn.appendChild(badge);
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      onSelect(filter);
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });

    hand.appendChild(btn);

    const idleTilt = HAND_TILTS[index % HAND_TILTS.length];
    cardEntries.set(filter.id, { btn, idleTilt });
  });

  function syncCards() {
    for (const [id, { btn, idleTilt }] of cardEntries.entries()) {
      const isActive = id === activeId;
      btn.className = [
        'relative shrink-0 flex flex-col overflow-hidden rounded-xl sm:rounded-2xl',
        'w-[76px] h-[106px] sm:w-[94px] sm:h-[130px] md:w-[104px] md:h-[144px]',
        'transition-all duration-200 ease-out cursor-pointer select-none origin-bottom',
        isActive
          ? 'z-20 -translate-y-4 sm:-translate-y-5 scale-105 rotate-0 border border-white/90 ring-2 ring-white/40 shadow-[0_14px_30px_rgba(0,0,0,0.65)]'
          : `z-10 hover:z-20 hover:-translate-y-2.5 hover:rotate-0 border border-white/15 opacity-90 hover:opacity-100 shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${idleTilt}`,
      ].join(' ');
    }
  }

  syncCards();

  let toastTimer = null;

  return {
    element: root,
    setActive(newActiveId) {
      activeId = newActiveId;
      syncCards();
    },
    setLoading(id, isLoading) {
      const entry = cardEntries.get(id);
      if (!entry) return;
      entry.btn.classList.toggle('animate-pulse', isLoading);
      entry.btn.disabled = isLoading;
    },
    showError(message) {
      toast.textContent = message;
      toast.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.add('hidden'), 4500);
    },
  };
}
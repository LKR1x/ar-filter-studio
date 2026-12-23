export const ACTIVE_THEME = 'studio'; // 'studio' | 'crimson' | 'cyber'

export const themes = {
  studio: {
    barBg: 'bg-zinc-950/70 border-white/10 backdrop-blur-xl',
    btnIdle: 'bg-white/5 hover:bg-white/15 text-zinc-200 border-white/10',
    btnActive: 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-500/30',
    badge2d: 'bg-cyan-500/20 text-cyan-200',
    badge3d: 'bg-amber-500/20 text-amber-200',
    panelBg: 'bg-zinc-950/85 border-white/15 backdrop-blur-xl text-white',
    accentBtn: 'bg-indigo-600 hover:bg-indigo-500 text-white',
  },
  crimson: {
    barBg: 'bg-black/75 border-red-500/25 backdrop-blur-xl',
    btnIdle: 'bg-white/5 hover:bg-red-500/15 text-zinc-200 border-white/10',
    btnActive: 'bg-red-600 text-white border-red-400 shadow-lg shadow-red-600/30',
    badge2d: 'bg-rose-500/20 text-rose-200',
    badge3d: 'bg-orange-500/20 text-orange-200',
    panelBg: 'bg-black/85 border-red-500/25 backdrop-blur-xl text-white',
    accentBtn: 'bg-red-600 hover:bg-red-500 text-white',
  },
  cyber: {
    barBg: 'bg-slate-950/75 border-cyan-400/25 backdrop-blur-xl',
    btnIdle: 'bg-cyan-500/5 hover:bg-cyan-500/15 text-cyan-100 border-cyan-400/20',
    btnActive: 'bg-cyan-500 text-slate-950 border-cyan-200 shadow-lg shadow-cyan-400/30',
    badge2d: 'bg-fuchsia-500/25 text-fuchsia-200',
    badge3d: 'bg-emerald-500/25 text-emerald-200',
    panelBg: 'bg-slate-950/85 border-cyan-400/30 backdrop-blur-xl text-cyan-50',
    accentBtn: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950',
  },
};

export function getTheme() {
  return themes[ACTIVE_THEME] || themes.studio;
}
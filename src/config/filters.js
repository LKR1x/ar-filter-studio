/**
 * Filter Registry — single source of truth for all 2D & 3D filters.
 * - type: 'none' | 'face-2d' | 'model-3d'
 * - rotation values are in DEGREES
 * - occluder: true hides parts that wrap behind your face/head
 * - thumbnail (optional): e.g. './thumbnails/loki.webp' — falls back to icon if missing
 */
export const filters = [
  {
    id: 'none',
    name: 'Off',
    icon: '🚫',
    type: 'none',
  },

  // ── 2D FACE UV FILTERS ──────────────────────────────
  {
    id: 'aang',
    name: 'Aang',
    //icon: '⬇️',
    type: 'face-2d',
    texture: './textures/aang.png',
    opacity: 1,
    thumbnail: './thumbnails/aang.jpg',
  },
  {
    id: 'sukuna',
    name: 'Sukuna',
    //icon: '👁️',
    type: 'face-2d',
    texture: './textures/sukuna.png',
    opacity: 1,
    thumbnail: './thumbnails/sukuna.jpg',
  },

  // ── 3D GLB FILTERS ──────────────────────────────────
  {
    id: 'nanami',
    name: 'Nanami',
    //icon: '🕶️',
    type: 'model-3d',
    model: './models/nanami.glb',
    anchorIndex: 168, // Nose bridge
    occluder: true,   // Tucks glasses arms behind your head
    position: [0, -0.18, -0.38],
    rotation: [0, -2, 0],
    scale: 7,
    thumbnail: './thumbnails/nanami.jpg',
  },
  {
    id: 'loki',
    name: 'Loki',
    //icon: '👑',
    type: 'model-3d',
    model: './models/loki.glb',
    anchorIndex: 10,  // Forehead / crown area
    occluder: true,   // Set to false if the crown clips with your face
    position: [0.04, -0.18, -0.36],
    rotation: [8, -5, 0],
    scale: 0.82,  
    thumbnail: './thumbnails/loki.jpg',
  },
  {
    id: 'stevehead',
    name: 'Steve',
    //icon: '🟫',
    type: 'model-3d',
    model: './models/stevehead.glb',
    anchorIndex: 168,
    occluder: true,  // Keep false so your face doesn't cut into the cube head
    position: [0, 0, -0.88],
    rotation: [0, 0, 0],
    scale: 0.26,
    thumbnail: './thumbnails/steve.png',
  },
  {
    id: 'mahoraga',
    name: 'Mahoraga',
    //icon: '☸️',
    type: 'model-3d',
    model: './models/mahoraga.glb',
    anchorIndex: 10,  // Forehead / top of head
    occluder: true,  // Flip to true if you want the wheel to pass behind your face
    position: [0, 0.28, -0.62],
    rotation: [0, 0, 0],
    scale: 1.08,
    thumbnail: './thumbnails/mahoraga.jpg',
  },
    {
    id: 'batman',
    name: 'Batman',
    //icon: '☸️',
    type: 'model-3d',
    model: './models/batman.glb',
    anchorIndex: 10,  // Forehead / top of head
    occluder: false,  // Flip to true if you want the wheel to pass behind your face
    position: [0, -0.68, -0.02],
    rotation: [-12, 0, 0],
    scale: 6.5,
    thumbnail: './thumbnails/batman.jpg',
  },
];
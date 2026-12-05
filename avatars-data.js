// Avatares ficam em assets/vini-avatar.svg e assets/rd-avatar.svg
// Para usar PNG realista, coloque assets/vini-avatar.png e assets/rd-avatar.png
// O helper avatarSrc em ui.js tenta PNG e cai no SVG automaticamente.
export const AVATARS = {};
export const avatarSrc = id => `assets/${id}-avatar.png`;

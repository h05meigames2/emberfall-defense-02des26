// EMBERFALL tuning constants: arena, lighthouse, player, wisps, waves, scoring.
// One job: every number the game balances on lives here, so tuning never
// means hunting through logic files.

export const ARENA = {
  width: 960,
  height: 600,
  lighthouseX: 480,
  lighthouseY: 300,
  lighthouseRadius: 42,
  lighthouseGlow: 190,
};

export const PLAYER = {
  radius: 14,
  speed: 265,
  fireInterval: 0.16,
  rapidFireInterval: 0.07,
  bulletSpeed: 540,
  bulletRadius: 4,
  bulletLife: 0.9,
};

export const LIGHTHOUSE = {
  maxIntegrity: 3,
  maxShieldSeconds: 8,
};

export const WISP_KINDS = {
  ember:  { radius: 10, hp: 1, speed: 118, score: 100, color: '#ffb347', glow: '#ff7b00' },
  wisp:   { radius: 15, hp: 2, speed: 82,  score: 150, color: '#ff5e3a', glow: '#ff2e63' },
  brute:  { radius: 24, hp: 5, speed: 46,  score: 400, color: '#c86bff', glow: '#7b2fff' },
};

export const PICKUPS = {
  shield: { radius: 13, seconds: 8, color: '#4dd8ff', label: 'SHIELD' },
  rapid:  { radius: 13, seconds: 6, color: '#ffe14d', label: 'RAPID FIRE' },
  heart:  { radius: 13, seconds: 0, color: '#ff5e7a', label: '+1 LIGHT' },
};

export const SCORING = {
  comboWindowSeconds: 2.5,
  comboMax: 5,
  waveClearBonusPerWave: 250,
  grazeBonus: 25,
};

// Wave n: how many wisps, how fast they arrive, how fast they move.
export function wavePlan(wave) {
  const count = 6 + wave * 3;
  const spawnInterval = Math.max(0.45, 1.35 - wave * 0.09);
  const speedScale = 1 + (wave - 1) * 0.07;
  const bruteChance = Math.min(0.30, 0.04 + wave * 0.02);
  const emberChance = Math.min(0.45, 0.18 + wave * 0.02);
  return { count, spawnInterval, speedScale, bruteChance, emberChance };
}

export const COLORS = {
  background: '#05060f',
  seaDeep: '#0a1030',
  star: '#cdd8ff',
  scoreText: '#ffe9a8',
  hudDim: '#8fa3cc',
  danger: '#ff3b30',
  beam: 'rgba(255, 233, 168, 0.16)',
};

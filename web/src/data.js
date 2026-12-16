// Game data ported from the Unreal project (Source/DawnRun/DawnRunTypes.h, aaa-pass branch).
// Unreal works in centimetres; everything here is metres.

export const HEROES = [
  { id: 'cinder', name: 'CINDER', role: 'DEMOLITIONS', ability: 'STICKY BOMB', ult: 'AIRSTRIKE', color: 0xff7a2e, weapon: 0, cooldown: 12,
    blurb: 'Throws a sticky bomb (Q, press again to blow it). Ultimate calls an airstrike where you aim.' },
  { id: 'sol', name: 'SOL', role: 'MEDIC', ability: 'HEAL AURA', ult: 'LAST LIGHT', color: 0x3ddb85, weapon: 1, cooldown: 12,
    blurb: 'Heal aura restores 30% health. Ultimate heals you to full and gives you a second wind.' },
  { id: 'anvil', name: 'ANVIL', role: 'TANK', ability: 'SHIELD WALL', ult: 'IRON LINE', color: 0xe6edf5, weapon: 2, cooldown: 15,
    blurb: 'Drops a shield wall that blocks zombies. Shotgun breaks Subject Seven\'s armor. Ultimate stuns and throws back everything near you.' },
  { id: 'kite', name: 'KITE', role: 'SCOUT', ability: 'SCAN PULSE', ult: 'DEADEYE', color: 0x59a8ff, weapon: 3, cooldown: 15,
    blurb: 'Scan pulse marks zombies through walls for +50% damage. Ultimate marks everything and refills your magazine.' },
];

// recoil: [pitch, yaw] in degrees per shot for a learnable spray pattern (first shot is always on the crosshair).
// spread is the cone half-angle in degrees when standing still.
export const WEAPONS = [
  { name: 'ASSAULT RIFLE', damage: 32, interval: 0.12, pellets: 1, spread: 0.6, range: 100, mag: 30, reserve: 180, recoil: 0.35, reload: 1.6, pen: 1, sound: 'rifle', pitch: 1.0, color: 0xff7a2e, auto: true, pattern: 'rifle' },
  { name: 'SMG', damage: 21, interval: 0.075, pellets: 1, spread: 1.6, range: 60, mag: 40, reserve: 240, recoil: 0.22, reload: 1.4, pen: 1, sound: 'smg', pitch: 1.0, color: 0x3ddb85, auto: true, pattern: 'smg' },
  { name: 'SHOTGUN', damage: 17, interval: 0.85, pellets: 8, spread: 6.0, range: 25, mag: 8, reserve: 48, recoil: 1.4, reload: 2.2, pen: 1, sound: 'shotgun', pitch: 1.0, color: 0xe6edf5, auto: false, pattern: 'kick' },
  { name: 'MARKSMAN RIFLE', damage: 80, interval: 0.4, pellets: 1, spread: 0.0, range: 150, mag: 10, reserve: 60, recoil: 1.1, reload: 1.8, pen: 2, sound: 'marksman', pitch: 1.0, color: 0x59a8ff, auto: false, pattern: 'kick' },
  // Found on the ground.
  { name: 'LMG', damage: 27, interval: 0.09, pellets: 1, spread: 1.4, range: 90, mag: 80, reserve: 240, recoil: 0.3, reload: 3.2, pen: 1, sound: 'rifle', pitch: 0.85, color: 0xff4d33, auto: true, pattern: 'rifle' },
  { name: 'MAGNUM', damage: 110, interval: 0.5, pellets: 1, spread: 0.2, range: 80, mag: 6, reserve: 42, recoil: 1.6, reload: 2.0, pen: 2, sound: 'marksman', pitch: 1.25, color: 0xffd94d, auto: false, pattern: 'kick' },
  { name: 'AUTO SHOTGUN', damage: 14, interval: 0.3, pellets: 7, spread: 7.0, range: 22, mag: 12, reserve: 60, recoil: 0.9, reload: 2.4, pen: 1, sound: 'shotgun', pitch: 1.15, color: 0xf273e6, auto: true, pattern: 'kick' },
  { name: 'SNIPER', damage: 220, interval: 1.2, pellets: 1, spread: 0.0, range: 200, mag: 5, reserve: 30, recoil: 2.2, reload: 2.6, pen: 4, sound: 'marksman', pitch: 0.8, color: 0x9966ff, auto: false, pattern: 'kick', scope: true },
  { name: 'MACHINE PISTOL', damage: 16, interval: 0.055, pellets: 1, spread: 2.6, range: 40, mag: 32, reserve: 256, recoil: 0.15, reload: 1.2, pen: 1, sound: 'smg', pitch: 1.25, color: 0x4dffe6, auto: true, pattern: 'smg' },
];
export const FIRST_FOUND_WEAPON = 4;
export const MACHINE_PISTOL = 8;
export const isShotgun = (w) => WEAPONS[w].pellets > 1;

// Fixed spray patterns: how far each successive shot climbs (pitch) and drifts (yaw), as multiples of the gun's recoil.
// Learnable on purpose: the same gun always kicks the same way, so you can pull against it.
export const PATTERNS = {
  rifle: [[0, 0], [1, 0], [1.1, 0.1], [1.2, -0.1], [1.2, 0.2], [1.1, 0.3], [0.9, 0.5], [0.5, 1.1], [0.4, 1.2], [0.3, 0.9],
    [0.3, -0.4], [0.3, -1.3], [0.3, -1.4], [0.3, -1.1], [0.2, -0.6], [0.2, 0.8], [0.2, 1.3], [0.2, 1.2], [0.2, 0.6], [0.2, -0.8]],
  smg: [[0, 0], [0.8, 0], [0.9, 0.2], [1, -0.2], [1, 0.3], [0.9, 0.4], [0.7, -0.6], [0.5, -0.7], [0.4, 0.8], [0.4, 0.7],
    [0.3, -0.7], [0.3, -0.6], [0.3, 0.7], [0.3, 0.6]],
  kick: [[1, 0.15]],
};

export const KNIFE = { damage: 45, range: 1.65, cooldown: 0.55 };

// Zombies: health, speed (m/s), damage, attack interval, colour, scale (aaa-pass balance).
export const ZOMBIES = {
  walker: { health: 60, speed: 1.7, damage: 10, interval: 1.3, color: 0x3a4a32, skin: 0x8a8f6a, scale: 1.0 },
  runner: { health: 40, speed: 4.7, damage: 7, interval: 0.9, color: 0x4a1d16, skin: 0x9a7f6a, scale: 0.92 },
  screamer: { health: 50, speed: 2.6, damage: 5, interval: 1.2, color: 0x5c5226, skin: 0xb3a77a, scale: 1.0 },
  brute: { health: 450, speed: 1.4, damage: 25, interval: 1.6, color: 0x4d1a1f, skin: 0x7d6a5d, scale: 1.45 },
  boss: { health: 2250, speed: 2.6, damage: 20, interval: 1.5, color: 0x6b6675, skin: 0x8f8a99, scale: 2.4 },
  grabber: { health: 90, speed: 4.0, damage: 5, interval: 1.2, color: 0x6b6152, skin: 0xc4b9a3, scale: 0.95 },
};
export const HEADSHOT_MULT = 3;

// Difficulty is about what you can see. Fog is the density of the night (higher = you see less far),
// light scales the moon and sky light, outline is when a zombie shows a red marker through walls
// ('all' = always, 'near' = only within outlineRange metres, 'none' = never).
export const DIFFICULTY = [
  { name: 'EASY', clock: 1200, capScale: 0.7, zombieDamage: 0.7, bossHealth: 0.7, revives: 3, scoreMult: 1,
    fog: 0.018, light: 1.25, outline: 'all', outlineRange: 0, blurb: 'Bright night. Zombies glow red, even through walls.' },
  { name: 'MEDIUM', clock: 900, capScale: 1.0, zombieDamage: 1.0, bossHealth: 1.0, revives: 2, scoreMult: 1.5,
    fog: 0.04, light: 0.7, outline: 'near', outlineRange: 12, blurb: 'Dim night. Zombies only show when they are close.' },
  { name: 'HARD', clock: 720, capScale: 1.0, zombieDamage: 1.4, bossHealth: 1.5, revives: 1, scoreMult: 2,
    fog: 0.075, light: 0.38, outline: 'none', outlineRange: 0, blurb: 'Pitch dark. No markers. Use your flashlight (L) and your ears.' },
];

// Valorant-style buy menu: credits come from kills, you buy in a safe room or in the first 25 s.
// Armor soaks ARMOR_ABSORB of each hit until it is used up (light 25, heavy 50), like Valorant's shields.
export const ARMOR_ABSORB = 0.66;
export const START_CREDITS = 800;
export const BUY_WINDOW = 25;
export const SHOP = [
  { id: 'light', name: 'LIGHT ARMOR', cost: 400, kind: 'armor', amount: 25 },
  { id: 'heavy', name: 'HEAVY ARMOR', cost: 1000, kind: 'armor', amount: 50 },
  { id: 'medkit', name: 'MEDKIT', cost: 300, kind: 'heal' },
  { id: 'mpistol', name: 'MACHINE PISTOL', cost: 500, kind: 'gun', gun: 8 },
  { id: 'magnum', name: 'MAGNUM', cost: 800, kind: 'gun', gun: 5 },
  { id: 'ashot', name: 'AUTO SHOTGUN', cost: 1300, kind: 'gun', gun: 6 },
  { id: 'lmg', name: 'LMG', cost: 1600, kind: 'gun', gun: 4 },
  { id: 'sniper', name: 'SNIPER', cost: 2500, kind: 'gun', gun: 7 },
];
export const KILL_CREDITS = { walker: 20, runner: 30, screamer: 40, grabber: 60, brute: 150, boss: 500 };
export const KILL_SCORE = { walker: 10, runner: 15, screamer: 20, grabber: 40, brute: 100, boss: 2000 };
export const SCORE = { headshot: 1.5, mission: 500, perSecondLeft: 2, perRevive: 300, perSecondSurvived: 2, surviveWin: 500 };

// Survive mode: one objective, stay alive until sunrise. Supply breaks reopen the buy menu.
export const SURVIVE = { seconds: 300, breakEvery: 60, breakLength: 12 };

export const PLAYER = {
  maxHealth: 100,
  walk: 6.0,
  sprintMult: 1.45,
  adsMult: 0.6,
  crouchMult: 0.5,
  jump: 4.6,
  gravity: 13.5,
  radius: 0.4,
  height: 1.84,
  eye: 1.62,
  crouchEye: 1.05,
  step: 0.45,
  bleedOut: 30,
  selfRevive: 4,
  shoveRange: 2.6,
  shoveCharges: 3,
  shoveRecharge: 2.5,
  curePulseRadius: 8,
  curePulseCooldown: 25,
};

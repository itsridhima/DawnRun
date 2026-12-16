// Touch controls for phones and tablets, laid out like a mobile shooter:
// - Left thumb: a move stick (it jumps to where the thumb lands; push all the way forward to sprint).
//   A small fire button sits above it so you can shoot while strafing.
// - Right thumb: drag anywhere to look. The big FIRE button also turns the camera while held.
//   Jump and crouch sit in the corner, reload and aim beside FIRE, ability and ultimate above.
// - Bottom centre: health and a weapon bar (tap a weapon to switch).
// - Top right: minimap (tap it for the full map). Context actions (USE, GO) appear as pills only when they apply.
import { Minimap } from './minimap.js';
import { PLAYER as PL, WEAPONS } from './data.js';

const params = new URLSearchParams(location.search);
export const IS_TOUCH = params.has('mobile') || (matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0);

// The game's text names keyboard keys. On touch, name the buttons instead.
const SWAPS = [
  [/HOLD F TO GET (BACK )?UP/g, 'HOLD USE TO GET $1UP'],
  [/^HOLD F {2}USE$/, 'HOLD TO USE'],
  [/^HOLD F {2}/, 'HOLD TO '],
  [/HOLD F\b/g, 'HOLD USE'],
  [/^F {2}/, ''],
  [/^E {2}/, ''],
  [/GRABBED\. PRESS V/g, 'GRABBED. TAP SHOVE'],
  [/\bG FOR A CURE PULSE/g, 'TAP CURE FOR A CURE PULSE'],
  [/^G {2}CURE PULSE/, 'CURE PULSE'],
  [/\(ENTER TO GO NOW\)/g, '(TAP GO TO LEAVE NOW)'],
  [/PRESS 2 OR 3/g, 'TAP ANOTHER WEAPON'],
  [/PRESS Q TO BLOW IT/g, 'TAP ABILITY TO BLOW IT'],
  [/CLICK OR SPACE TO SKIP/g, 'TAP TO SKIP'],
];
export const touchText = (t) => {
  if (!IS_TOUCH || typeof t !== 'string') return t;
  for (const [re, to] of SWAPS) t = t.replace(re, to);
  return t;
};

const LOOK_SENS = 0.0048;   // radians per pixel at normal zoom
const SPRINT_AT = 0.92;     // push this far forward to sprint

// Line icons (24x24, drawn with the current colour).
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  fire: svg('<path d="M12 2.5c2.2 2.2 3.2 4.6 3.2 7.6V18H8.8v-7.9c0-3 1-5.4 3.2-7.6z"/><path d="M7.5 21.5h9"/>'),
  aim: svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>'),
  reload: svg('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20.5 3.5V9H15"/>'),
  jump: svg('<path d="M6 13l6-6 6 6"/><path d="M6 19l6-6 6 6"/>'),
  crouch: svg('<circle cx="12" cy="5" r="2.2"/><path d="M12 8v5l4 3v4M12 13l-4 2-1 5"/>'),
  shove: svg('<path d="M3 12h10"/><path d="M10 7l5 5-5 5"/><path d="M19 5v14"/>'),
  light: svg('<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6 6 0 0 0-3.8 10.6c.5.4.8 1 .8 1.6V15h6v-.3c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 2.5z"/>'),
  pause: svg('<path d="M9 5v14M15 5v14"/>'),
  cure: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M7.5 12h9"/>'),
  ult: svg('<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>'),
  cinder: svg('<circle cx="11" cy="14" r="6.5"/><path d="M15.5 9.5L18 7M18 7l2.5-1M18 7l.5-2.5"/>'),
  sol: svg('<path d="M12 21s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7.5 2.8C19.5 16.4 12 21 12 21z"/><path d="M12 11.5v5M9.5 14h5"/>'),
  anvil: svg('<path d="M12 2.5l8 3v6c0 5-3.5 8.6-8 10-4.5-1.4-8-5-8-10v-6z"/>'),
  kite: svg('<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2"/>'),
};

const btn = (id, k, icon, label, cls = '') => `<div class="tb ${cls}" id="${id}" data-k="${k}">${ICON[icon] || ''}${label ? `<span>${label}</span>` : ''}</div>`;

export class TouchControls {
  constructor({ getGame, onPause }) {
    this.getGame = getGame;
    this.onPause = onPause;
    this.stick = null;        // { id, ox, oy, r }
    this.looks = new Map();   // pointerId -> { x, y }
    this.crouchOn = false;
    this.aimOn = false;
    this.lastHp = 100;
    this.build();
  }

  build() {
    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div id="tStick"><div id="tKnob"></div></div>
      ${btn('tFireL', 'fire', 'fire', '', 'fire small')}
      ${btn('tFire', 'fire', 'fire', '', 'fire')}
      ${btn('tAim', 'aim', 'aim', 'AIM')}
      ${btn('tReload', 'KeyR', 'reload', 'RELOAD')}
      ${btn('tJump', 'Space', 'jump', 'JUMP')}
      ${btn('tCrouch', 'crouch', 'crouch', 'CROUCH')}
      ${btn('tShove', 'KeyV', 'shove', 'SHOVE')}
      ${btn('tAbility', 'KeyQ', 'cinder', '', 'skill')}
      ${btn('tUlt', 'KeyX', 'ult', '', 'skill')}
      ${btn('tCure', 'KeyG', 'cure', 'CURE', 'hot')}
      ${btn('tBuy', 'KeyB', 'buy', 'BUY', 'hot')}
      ${btn('tPause', 'pause', 'pause', '', 'sm')}
      ${btn('tLight', 'KeyL', 'light', '', 'sm')}
      <div class="tpill" id="tUse" data-k="use"></div>
      <div class="tpill go" id="tGo" data-k="Enter">GO NOW</div>
      <div id="tWeapons"></div>
      <div id="tInfo"></div>
      <div id="tVitals"><b id="tHpNum">100</b><div id="tBars"><div id="tArmor"><div id="tArmorFill"></div></div><div id="tHealth"><div id="tHpFill"></div><span id="tHpText"></span></div></div><i id="tRevives"></i></div>`;
    document.body.appendChild(root);
    this.root = root;
    this.knob = root.querySelector('#tKnob');
    this.stickEl = root.querySelector('#tStick');
    this.el = {};
    root.querySelectorAll('[id]').forEach((b) => { this.el[b.id] = b; });

    // Buttons and pills: press on down, release on up. FIRE also looks while held.
    root.querySelectorAll('.tb, .tpill').forEach((b) => this.bindPress(b, b.dataset.k));

    // Weapon bar: tap a slot.
    this.el.tWeapons.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const s = e.target.closest('[data-s]');
      const P = this.player;
      if (!s || !P || this.getGame().paused) return;
      P.select(s.dataset.s === 'knife' ? 'knife' : +s.dataset.s);
    });

    // Open screen: stick on the left, look on the right.
    root.addEventListener('pointerdown', (e) => {
      if (e.target !== root) return;
      e.preventDefault();
      try { root.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      if (e.clientX < window.innerWidth * 0.42 && !this.stick) {
        this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, r: this.stickEl.offsetWidth * 0.42 };
        this.stickEl.style.left = `${e.clientX}px`;
        this.stickEl.style.top = `${e.clientY}px`;
        this.stickEl.classList.add('on');
        this.setStick(0, 0);
      } else {
        this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
    });
    root.addEventListener('pointermove', (e) => {
      if (this.stick && e.pointerId === this.stick.id) {
        const R = this.stick.r;
        let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        this.setStick(dx / R, dy / R);
      } else if (this.looks.has(e.pointerId)) this.lookMove(e);
    });
    const end = (e) => {
      if (this.stick && e.pointerId === this.stick.id) this.releaseStick();
      this.looks.delete(e.pointerId);
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
  }

  bindPress(b, k) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { b.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      b.classList.add('down');
      this.press(k, true);
      if (k === 'fire') this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const up = (e) => {
      if (!b.classList.contains('down')) return;
      b.classList.remove('down');
      this.press(k, false);
      this.looks.delete(e.pointerId);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointermove', (e) => { if (this.looks.has(e.pointerId)) this.lookMove(e); });
  }

  get player() { const g = this.getGame(); return g && !g.over ? g.player : null; }

  releaseStick() {
    this.stick = null;
    this.stickEl.classList.remove('on');
    this.stickEl.style.left = this.stickEl.style.top = '';
    this.setStick(0, 0);
  }

  setStick(x, y) {
    const R = this.stick?.r || 0;
    this.knob.style.transform = `translate(${x * R}px, ${y * R}px)`;
    this.stickEl.classList.toggle('sprint', -y > SPRINT_AT);
    const P = this.player;
    if (!P) return;
    const f = -y, s = x;
    P.stick = (x || y) ? { f, s } : null;
    P.keys.ShiftLeft = f > SPRINT_AT;
  }

  lookMove(e) {
    const last = this.looks.get(e.pointerId);
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    last.x = e.clientX; last.y = e.clientY;
    const g = this.getGame(), P = this.player;
    if (!P || g.paused) return;
    const k = LOOK_SENS * (P.camera.fov / 75);
    P.yaw -= dx * k;
    P.pitch -= dy * k;
    P.look.dx += dx; P.look.dy += dy;
  }

  press(k, down) {
    const g = this.getGame(), P = this.player;
    if (k === 'pause') { if (down) this.onPause(); return; }
    if (!P || g.paused) return;
    if (g.hud.cut.playing) { if (down) g.hud.cut.skip(); return; }
    switch (k) {
      case 'fire': P.mouse.left = down; if (!down) P.triggerHeld = false; break;
      case 'aim': if (down) { this.aimOn = !this.aimOn; P.mouse.right = this.aimOn; } break;
      case 'crouch': if (down) { this.crouchOn = !this.crouchOn; P.keys.KeyC = this.crouchOn; } break;
      // USE does what F and E do on a keyboard: hold to interact or get up, tap to take a gun.
      case 'use': P.key('KeyF', down); P.key('KeyE', down); break;
      default: P.key(k, down);
    }
  }

  // Called every frame: keep the controls in step with the game.
  update(g, dt) {
    const P = g.player, E = this.el;
    if (this.mapFor !== g) {
      this.map?.dispose();
      this.map = new Minimap(g.level, this.root);
      this.mapFor = g;
      E.tAbility.innerHTML = ICON[P.hero.id] || ICON.ult;
      this.weaponKey = null;
    }
    this.map.update(dt, g);

    // Context pills: USE shows the game's own prompt; GO only in a safe room.
    const prompt = document.getElementById('prompt');
    const useText = prompt.style.display === 'block' ? prompt.textContent : '';
    if (E.tUse.textContent !== useText) E.tUse.textContent = useText;
    E.tUse.classList.toggle('on', !!useText);
    E.tGo.classList.toggle('on', !!g.mission?.startsWith?.('SAFE'));
    E.tCure.style.display = P.carrying ? 'flex' : 'none';
    E.tBuy.style.display = g.canBuy() ? 'flex' : 'none';
    const info = `$${P.credits}     SCORE ${g.score}`;
    if (E.tInfo.textContent !== info) E.tInfo.textContent = info;
    E.tCure.classList.toggle('cool', P.cureCd > 0);

    // Ability and ultimate: a dark wedge shows the time left.
    const abReady = P.abilityCd <= 0 || (P.sticky && P.sticky.stuck);
    const abLeft = abReady ? 0 : Math.min(1, P.abilityCd / (P.hero.cooldown || 12));
    E.tAbility.style.setProperty('--cd', abLeft);
    E.tAbility.classList.toggle('ready', !!abReady);
    E.tAbility.dataset.t = abReady ? '' : Math.ceil(P.abilityCd);
    E.tUlt.style.setProperty('--cd', 1 - Math.min(1, P.ult));
    E.tUlt.classList.toggle('ready', P.ult >= 1);
    E.tUlt.dataset.t = P.ult >= 1 ? '' : `${Math.floor(P.ult * 100)}%`;
    E.tShove.dataset.t = '•'.repeat(P.shoveCharges);
    E.tAim.classList.toggle('lit', this.aimOn);
    E.tCrouch.classList.toggle('lit', this.crouchOn);
    E.tLight.classList.toggle('lit', !!P.flashlightOn);
    E.tReload.classList.toggle('lit', !!(P.ammo && P.ammo.mag <= Math.ceil(P.weapon.mag * 0.2)));

    // Weapon bar: rebuild when the guns change, otherwise just the numbers.
    const key = `${P.slots[0].w},${P.slots[1].w}`;
    if (key !== this.weaponKey) {
      this.weaponKey = key;
      E.tWeapons.innerHTML = [0, 1].map((i) => `<div data-s="${i}"><b>${WEAPONS[P.slots[i].w].name}</b><span></span></div>`).join('') + '<div data-s="knife" class="knife"><b>KNIFE</b></div>';
      this.wSlots = [...E.tWeapons.children];
    }
    [0, 1, 'knife'].forEach((s, i) => {
      const el = this.wSlots[i];
      el.classList.toggle('on', P.slot === s);
      if (s !== 'knife') {
        const a = P.slots[s], t = P.slot === s && P.reloading > 0 ? 'RELOADING' : `${a.mag} / ${a.reserve}`;
        const span = el.lastChild;
        if (span.textContent !== t) span.textContent = t;
        el.classList.toggle('low', a.mag <= Math.ceil(WEAPONS[a.w].mag * 0.2));
      }
    });

    // Health
    const hp = Math.max(0, P.health);
    E.tHpFill.style.width = `${P.downed ? (P.bleed / PL.bleedOut) * 100 : hp}%`;
    const hpState = P.downed ? 'down' : hp < 30 ? 'low' : '';
    E.tHealth.className = hpState;
    E.tVitals.className = hpState;
    E.tHpText.textContent = P.downed ? `DOWN ${Math.ceil(P.bleed)}` : '';
    E.tHpNum.textContent = P.downed ? Math.ceil(P.bleed) : Math.ceil(hp);
    E.tArmorFill.style.width = `${Math.min(100, (P.armor / 50) * 100)}%`;
    E.tArmor.classList.toggle('has', P.armor > 0);
    E.tRevives.textContent = '+'.repeat(P.revives);
    // A short buzz when hit (Android; iPhone browsers ignore it).
    if (hp < this.lastHp - 4 && navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(25);
    this.lastHp = hp;

    // Dropping to the knife or getting downed ends ADS.
    if (this.aimOn && (P.slot === 'knife' || P.downed)) { this.aimOn = false; P.mouse.right = false; }
  }

  show(on) {
    this.root.style.display = on ? 'block' : 'none';
    if (!on && this.map) this.map.big.classList.remove('on');
  }

  // Let go of everything (pause, blur, new run).
  reset() {
    this.looks.clear(); this.crouchOn = false; this.aimOn = false;
    this.releaseStick();
    this.root.querySelectorAll('.down').forEach((b) => b.classList.remove('down'));
    const P = this.player;
    if (P) { P.stick = null; P.mouse.left = P.mouse.right = false; for (const k in P.keys) P.keys[k] = false; }
  }
}

// Gentle aim assist for thumbs: while firing or aiming, pull toward the nearest visible zombie close to the crosshair.
export function aimAssist(game, dt) {
  const P = game.player;
  if (!P || P.dead || P.slot === 'knife' || !(P.mouse.left || P.mouse.right)) return;
  const e = P.eye(), cone = P.ads ? 0.09 : 0.06;
  let best = null, bestA = cone;
  for (const z of game.horde.list) {
    if (z.dead) continue;
    const tz = z.pos.z + 1.25 * z.scale;
    const dx = z.pos.x - e.x, dy = z.pos.y - e.y, dz = tz - e.z;
    const h = Math.hypot(dx, dy), d = Math.hypot(h, dz);
    if (d > 40 || d < 0.5) continue;
    let ay = Math.atan2(dy, dx) - P.yaw;
    ay = Math.atan2(Math.sin(ay), Math.cos(ay));
    const ap = Math.atan2(dz, h) - P.pitch;
    const a = Math.hypot(ay, ap);
    if (a >= bestA) continue;
    if (game.level.raycast(e, { x: dx / d, y: dy / d, z: dz / d }, d) < d - 0.6) continue;
    best = { ay, ap }; bestA = a;
  }
  if (!best) return;
  const pull = Math.min(1, dt * (P.ads ? 7 : 4.5));
  P.yaw += best.ay * pull;
  P.pitch += best.ap * pull;
}

// Touch controls for phones and tablets.
// Left side: a floating stick that appears where the thumb lands (push it all the way forward to sprint).
// Right side: drag anywhere to look. FIRE also looks while held, so you can shoot and aim with one thumb.

const params = new URLSearchParams(location.search);
export const IS_TOUCH = params.has('mobile') || (matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0);

// The game's text names keyboard keys. On touch, name the buttons instead.
const SWAPS = [
  [/HOLD F TO GET (BACK )?UP/g, 'HOLD USE TO GET $1UP'],
  [/HOLD F\b/g, 'HOLD USE'],
  [/^F {2}/, 'USE  '],
  [/^E {2}/, 'USE  '],
  [/GRABBED\. PRESS V/g, 'GRABBED. TAP SHOVE'],
  [/\bG FOR A CURE PULSE/g, 'TAP CURE FOR A CURE PULSE'],
  [/^G {2}CURE PULSE/, 'CURE PULSE'],
  [/\(ENTER TO GO NOW\)/g, '(TAP GO TO LEAVE NOW)'],
  [/PRESS 2 OR 3/g, 'TAP SWAP'],
  [/PRESS Q TO BLOW IT/g, 'TAP ABILITY TO BLOW IT'],
  [/CLICK OR SPACE TO SKIP/g, 'TAP TO SKIP'],
];
export const touchText = (t) => {
  if (!IS_TOUCH || typeof t !== 'string') return t;
  for (const [re, to] of SWAPS) t = t.replace(re, to);
  return t;
};

const LOOK_SENS = 0.0048;   // radians per pixel at normal zoom
const STICK_R = 56;         // how far the thumb travels for full speed
const SPRINT_AT = 0.92;     // push this far forward to sprint

export class TouchControls {
  constructor({ getGame, onPause }) {
    this.getGame = getGame;
    this.onPause = onPause;
    this.stick = null;        // { id, ox, oy }
    this.looks = new Map();   // pointerId -> { x, y }
    this.crouchOn = false;
    this.aimOn = false;
    this.build();
  }

  build() {
    const root = document.createElement('div');
    root.id = 'touch';
    root.innerHTML = `
      <div id="tStick"><div id="tKnob"></div></div>
      <div class="tb" id="tFire" data-k="fire">FIRE</div>
      <div class="tb" id="tAim" data-k="aim">AIM</div>
      <div class="tb" id="tJump" data-k="Space">JUMP</div>
      <div class="tb" id="tCrouch" data-k="crouch">CROUCH</div>
      <div class="tb" id="tReload" data-k="KeyR">RELOAD</div>
      <div class="tb" id="tSwap" data-k="swap">SWAP</div>
      <div class="tb ab" id="tAbility" data-k="KeyQ">ABILITY</div>
      <div class="tb ab" id="tUlt" data-k="KeyX">ULT</div>
      <div class="tb" id="tShove" data-k="KeyV">SHOVE</div>
      <div class="tb" id="tUse" data-k="use">USE</div>
      <div class="tb sm" id="tPause" data-k="pause">II</div>
      <div class="tb sm" id="tLight" data-k="KeyL">LIGHT</div>
      <div class="tb sm hot" id="tCure" data-k="KeyG">CURE</div>
      <div class="tb sm hot" id="tGo" data-k="Enter">GO</div>`;
    document.body.appendChild(root);
    this.root = root;
    this.knob = root.querySelector('#tKnob');
    this.stickEl = root.querySelector('#tStick');
    this.el = {};
    root.querySelectorAll('.tb').forEach((b) => { this.el[b.id] = b; });

    // Buttons
    root.querySelectorAll('.tb').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        try { b.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
        b.classList.add('down');
        this.press(b.dataset.k, true);
        if (b.dataset.k === 'fire') this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
      });
      const up = (e) => {
        if (!b.classList.contains('down')) return;
        b.classList.remove('down');
        this.press(b.dataset.k, false);
        this.looks.delete(e.pointerId);
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointermove', (e) => { if (this.looks.has(e.pointerId)) this.lookMove(e); });
    });

    // Open screen: stick on the left, look on the right.
    root.addEventListener('pointerdown', (e) => {
      if (e.target !== root) return;
      e.preventDefault();
      try { root.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      if (e.clientX < window.innerWidth * 0.42 && !this.stick) {
        this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY };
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
        let dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy;
        const d = Math.hypot(dx, dy);
        if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
        this.setStick(dx / STICK_R, dy / STICK_R);
      } else if (this.looks.has(e.pointerId)) this.lookMove(e);
    });
    const end = (e) => {
      if (this.stick && e.pointerId === this.stick.id) { this.stick = null; this.stickEl.classList.remove('on'); this.setStick(0, 0); }
      this.looks.delete(e.pointerId);
    };
    root.addEventListener('pointerup', end);
    root.addEventListener('pointercancel', end);
  }

  get player() { const g = this.getGame(); return g && !g.over ? g.player : null; }

  setStick(x, y) {
    this.knob.style.transform = `translate(${x * STICK_R}px, ${y * STICK_R}px)`;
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
      case 'swap': if (down) P.wheel(1); break;
      // USE does what F and E do on a keyboard: hold to interact or get up, tap to take a gun.
      case 'use': P.key('KeyF', down); P.key('KeyE', down); break;
      default: P.key(k, down);
    }
  }

  // Called every frame: keep buttons in step with the game.
  update(g) {
    const P = g.player;
    this.el.tCure.style.display = P.carrying ? 'flex' : 'none';
    this.el.tGo.style.display = g.mission?.startsWith?.('SAFE') ? 'flex' : 'none';
    this.el.tAbility.classList.toggle('ready', P.abilityCd <= 0);
    this.el.tUlt.classList.toggle('ready', document.getElementById('ult').classList.contains('ready'));
    this.el.tAim.classList.toggle('lit', this.aimOn);
    this.el.tCrouch.classList.toggle('lit', this.crouchOn);
    // Dropping to the knife or getting downed ends ADS.
    if (this.aimOn && (P.slot === 'knife' || P.downed)) { this.aimOn = false; P.mouse.right = false; }
  }

  show(on) { this.root.style.display = on ? 'block' : 'none'; }

  // Let go of everything (pause, blur, new run).
  reset() {
    this.stick = null; this.looks.clear(); this.crouchOn = false; this.aimOn = false;
    this.stickEl.classList.remove('on');
    this.root.querySelectorAll('.tb.down').forEach((b) => b.classList.remove('down'));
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

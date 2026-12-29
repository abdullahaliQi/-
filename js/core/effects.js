/* =========================================================
   3. PROCEDURAL WEB AUDIO API SOUND ENGINE & HAPTICS (v4.5-perf)
   ========================================================= */
let audioCtx = null;
let audioUnlockBound = false;
const lastSoundAt = {};
const SOUND_COOLDOWN_MS = {
  click: 45,
  tick: 35,
  chime: 60,
  coin: 60,
  alarm: 150,
  fanfare: 150
};

let reducedMotionMql = null;
let reducedMotionValue = false;
function initReducedMotionObserver() {
  if (reducedMotionMql || !window.matchMedia) return;
  reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotionValue = !!reducedMotionMql.matches;
  const onChange = e => { reducedMotionValue = !!e.matches; };
  if (typeof reducedMotionMql.addEventListener === 'function') {
    reducedMotionMql.addEventListener('change', onChange);
  } else if (typeof reducedMotionMql.addListener === 'function') {
    reducedMotionMql.addListener(onChange);
  }
}
initReducedMotionObserver();

function prefersReducedMotion() {
  return reducedMotionValue;
}

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => { });
  return audioCtx;
}

function bindAudioUnlockOnce() {
  if (audioUnlockBound) return;
  audioUnlockBound = true;
  const unlock = () => {
    if (!state || !state.soundEnabled || state.theme === 'lite') return;
    try {
      const ctx = getAudioCtx();
      if (ctx && ctx.state === 'running') {
        document.removeEventListener('pointerdown', unlock, true);
      }
    } catch { }
  };
  document.addEventListener('pointerdown', unlock, { passive: true, capture: true });
}
bindAudioUnlockOnce();

function disconnectOnEnded(osc, gain) {
  osc.onended = () => {
    try { osc.disconnect(); gain.disconnect(); } catch { }
  };
}

function playSound(type) {
  if (!state || !state.soundEnabled || state.theme === 'lite') return;
  const nowMs = performance.now();
  const minGap = SOUND_COOLDOWN_MS[type] || 40;
  if (lastSoundAt[type] && (nowMs - lastSoundAt[type]) < minGap) return;
  lastSoundAt[type] = nowMs;

  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'fanfare') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.085;
        osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        gain.connect(ctx.destination);
        disconnectOnEnded(osc, gain);
        osc.start(t);
        osc.stop(t + 0.5);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    disconnectOnEnded(osc, gain);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.start(now); osc.stop(now + 0.05);
    } else if (type === 'tick') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now); osc.stop(now + 0.045);
    } else if (type === 'chime') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now); osc.stop(now + 0.43);
    } else if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.setValueAtTime(1318.51, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now); osc.stop(now + 0.4);
    } else if (type === 'alarm') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.25);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now); osc.stop(now + 0.66);
    }
  } catch { }
}

function triggerHaptic(pattern = 15) {
  if (!state || !state.hapticsEnabled || state.theme === 'lite') return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch { }
}

/* =========================================================
   4. RETINA-READY <CANVAS> CONFETTI & ACHIEVEMENT CELEBRATIONS
   ========================================================= */
let confettiParticles = [];
let confettiRunning = false;
let confettiResizeDirty = true;
let confettiVw = 0;
let confettiVh = 0;
let confettiDpr = 1;
let confettiLastTs = 0;
const DEG_TO_RAD = Math.PI / 180;
const CONFETTI_COLORS = ['#38bdf8', '#3b82f6', '#10b981', '#34d399', '#f59e0b', '#e0f2fe', '#a78bfa'];
const CONFETTI_SHAPES = ['rect', 'circle', 'ribbon'];

window.addEventListener('resize', () => { confettiResizeDirty = true; }, { passive: true });

function syncConfettiCanvasSize(canvas) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (confettiResizeDirty || vw !== confettiVw || vh !== confettiVh || dpr !== confettiDpr || canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
    confettiVw = vw;
    confettiVh = vh;
    confettiDpr = dpr;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    confettiResizeDirty = false;
  }
}

function spawnConfettiBurst(vw, vh, originX, originY, count, speedScale) {
  const maxParticles = vw < 640 ? 120 : 180;
  for (let i = 0; i < count; i++) {
    const size = 4.5 + Math.random() * 5.2;
    const shape = CONFETTI_SHAPES[i % 3];
    const w = shape === 'ribbon' ? size * 1.3 : size;
    const h = shape === 'ribbon' ? size * 0.4 : size * 0.65;
    confettiParticles.push({
      x: originX + (Math.random() - 0.5) * (vw * 0.12),
      y: originY,
      vx: (Math.random() - 0.5) * 12 * speedScale,
      vy: -(5 + Math.random() * 9.5) * speedScale,
      radius: size * 0.42,
      w, h,
      hw: w * 0.5,
      hh: h * 0.5,
      color: CONFETTI_COLORS[(i + Math.floor(Math.random() * CONFETTI_COLORS.length)) % CONFETTI_COLORS.length],
      shape,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 14,
      wobble: Math.random() * Math.PI * 2,
      life: 88 + Math.random() * 38
    });
  }
  if (confettiParticles.length > maxParticles) {
    confettiParticles.splice(0, confettiParticles.length - maxParticles);
  }
}

function launchConfetti(intensity = 'normal') {
  if (!state || state.theme === 'lite' || prefersReducedMotion()) return;
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  syncConfettiCanvasSize(canvas);
  const vw = confettiVw;
  const vh = confettiVh;

  if (intensity === 'mega') {
    spawnConfettiBurst(vw, vh, vw * 0.22, vh * 0.58, 38, 1.15);
    spawnConfettiBurst(vw, vh, vw * 0.78, vh * 0.58, 38, 1.15);
    spawnConfettiBurst(vw, vh, vw * 0.50, vh * 0.42, 42, 1.08);
  } else if (intensity === 'subtle') {
    spawnConfettiBurst(vw, vh, vw * 0.50, vh * 0.45, 28, 0.85);
  } else {
    spawnConfettiBurst(vw, vh, vw * 0.50, vh * 0.45, 60, 1.0);
  }

  if (confettiRunning) return;
  confettiRunning = true;
  confettiLastTs = performance.now();

  requestAnimationFrame(function step(now) {
    // Stop decorative work if the user switches to Lite or reduced motion.
    if ((state && state.theme === 'lite') || prefersReducedMotion() || document.hidden) {
      confettiParticles.length = 0;
      confettiRunning = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    if (confettiResizeDirty) syncConfettiCanvasSize(canvas);
    const dt = Math.min(2.2, Math.max(0.5, (now - confettiLastTs) / 16.6667));
    confettiLastTs = now;
    const dpr = confettiDpr;
    const vhBound = confettiVh + 24;
    const drag = Math.pow(0.99, dt);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let write = 0;
    for (let i = 0; i < confettiParticles.length; i++) {
      const p = confettiParticles[i];
      p.vx *= drag;
      p.vy += 0.29 * dt;
      p.wobble += 0.14 * dt;
      p.x += (p.vx + Math.sin(p.wobble) * 0.6) * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.life -= dt;

      if (p.life <= 0 || p.y >= vhBound) continue;
      confettiParticles[write++] = p;

      const rad = p.rot * DEG_TO_RAD;
      const c = Math.cos(rad) * dpr;
      const s = Math.sin(rad) * dpr;
      ctx.setTransform(c, s, -s, c, p.x * dpr, p.y * dpr);
      ctx.globalAlpha = p.life >= 38 ? 1 : Math.max(0, p.life / 38);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.hw, -p.hh, p.w, p.h);
      }
    }
    confettiParticles.length = write;

    if (write > 0) {
      requestAnimationFrame(step);
    } else {
      confettiRunning = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  });
}

const pulseTimers = new WeakMap();
const pulseRafs = new WeakMap();

function getPulseMap(wm, el) {
  let m = wm.get(el);
  if (!m) { m = new Map(); wm.set(el, m); }
  return m;
}

function pulseElement(elOrId, cls = 'is-pulsing', ms = 900) {
  const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
  if (!el || !state || state.theme === 'lite' || prefersReducedMotion()) return;

  const tMap = getPulseMap(pulseTimers, el);
  const rMap = getPulseMap(pulseRafs, el);
  const prevTimer = tMap.get(cls);
  if (prevTimer) { clearTimeout(prevTimer); tMap.delete(cls); }
  const prevRaf = rMap.get(cls);
  if (prevRaf) { cancelAnimationFrame(prevRaf); rMap.delete(cls); }

  const scheduleRemove = () => {
    const tid = setTimeout(() => {
      el.classList.remove(cls);
      tMap.delete(cls);
    }, ms);
    tMap.set(cls, tid);
  };

  if (!el.classList.contains(cls)) {
    el.classList.add(cls);
    scheduleRemove();
  } else {
    el.classList.remove(cls);
    const r1 = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(() => {
        rMap.delete(cls);
        el.classList.add(cls);
        scheduleRemove();
      });
      rMap.set(cls, r2);
    });
    rMap.set(cls, r1);
  }
}

let achievementTimer = null;
let achievementRefs = null;
function celebrateMilestone(title, subtitle = '', intensity = 'mega') {
  playSound(intensity === 'mega' ? 'fanfare' : 'chime');
  triggerHaptic(intensity === 'mega' ? [25, 45, 40] : [20, 30, 20]);
  launchConfetti(intensity);

  let banner = document.getElementById('achievementBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'achievementBanner';
    banner.className = 'achievement-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');

    const ico = document.createElement('div');
    ico.className = 'achievement-ico';
    ico.textContent = '🏆';

    const copy = document.createElement('div');
    const titleEl = document.createElement('div');
    titleEl.className = 'achievement-title';
    titleEl.id = 'achievementTitle';
    const subEl = document.createElement('div');
    subEl.className = 'achievement-sub';
    subEl.id = 'achievementSub';

    copy.appendChild(titleEl);
    copy.appendChild(subEl);
    banner.appendChild(ico);
    banner.appendChild(copy);
    document.body.appendChild(banner);
    achievementRefs = { banner, titleEl, subEl };
  } else if (!achievementRefs || achievementRefs.banner !== banner) {
    achievementRefs = {
      banner,
      titleEl: banner.querySelector('#achievementTitle'),
      subEl: banner.querySelector('#achievementSub')
    };
  }

  const nextTitle = title || 'إنجاز جديد!';
  const nextSub = subtitle || '';
  if (achievementRefs.titleEl && achievementRefs.titleEl.textContent !== nextTitle) {
    achievementRefs.titleEl.textContent = nextTitle;
  }
  if (achievementRefs.subEl) {
    if (achievementRefs.subEl.textContent !== nextSub) achievementRefs.subEl.textContent = nextSub;
    const nextDisp = nextSub ? 'block' : 'none';
    if (achievementRefs.subEl.style.display !== nextDisp) achievementRefs.subEl.style.display = nextDisp;
  }

  requestAnimationFrame(() => banner.classList.add('is-visible'));
  clearTimeout(achievementTimer);
  achievementTimer = setTimeout(() => {
    banner.classList.remove('is-visible');
  }, 3400);
}

/* =========================================================
   5. ANIMATED ODOMETERS (Single Shared rAF Loop)
   ========================================================= */
const odometerCache = {};
const odometerJobs = new Map();
let odometerLoopId = null;

function runOdometerTick(now) {
  odometerLoopId = null;
  for (const [elId, job] of Array.from(odometerJobs.entries())) {
    const el = job.el.isConnected ? job.el : document.getElementById(elId);
    if (!el) {
      odometerJobs.delete(elId);
      continue;
    }
    job.el = el;
    const t = ((state && state.theme === 'lite') || prefersReducedMotion() || document.hidden)
      ? 1 : Math.min(1, (now - job.startTime) / job.duration);
    const eased = 1 - Math.pow(1 - t, 4);
    const val = t < 1 ? (job.startVal + (job.targetVal - job.startVal) * eased) : job.targetVal;
    const nextText = job.formatter(val);
    if (nextText !== job.lastText) {
      el.textContent = nextText;
      job.lastText = nextText;
    }
    if (t >= 1) odometerJobs.delete(elId);
  }
  if (odometerJobs.size > 0) {
    odometerLoopId = requestAnimationFrame(runOdometerTick);
  }
}

function animateOdometer(elId, targetVal, formatter) {
  const el = document.getElementById(elId);
  if (!el) return;
  const safeTarget = Number.isFinite(Number(targetVal)) ? Number(targetVal) : 0;
  const hasPrev = Object.prototype.hasOwnProperty.call(odometerCache, elId);
  const startVal = hasPrev ? odometerCache[elId] : 0;
  odometerCache[elId] = safeTarget;

  const isHiddenTab = !!(el.closest && el.closest('.tab-panel.hidden'));
  if (!state || state.theme === 'lite' || prefersReducedMotion() || isHiddenTab || startVal === safeTarget) {
    odometerJobs.delete(elId);
    const finalText = formatter(safeTarget);
    if (el.textContent !== finalText) el.textContent = finalText;
    return;
  }

  if (hasPrev && Math.abs(safeTarget - startVal) > 0.01) {
    pulseElement(el.closest('.kpi-card') || el, 'is-bumped', 460);
  }

  odometerJobs.set(elId, {
    el,
    startVal,
    targetVal: safeTarget,
    formatter,
    lastText: el.textContent,
    duration: 420,
    startTime: performance.now()
  });

  if (odometerLoopId === null) {
    odometerLoopId = requestAnimationFrame(runOdometerTick);
  }
}

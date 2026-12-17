/* =========================================================
   3. PROCEDURAL WEB AUDIO API SOUND ENGINE & HAPTICS (v4.5)
   ========================================================= */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function playSound(type) {
  if (!state || !state.soundEnabled || state.theme === 'lite') return;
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
        osc.start(t);
        osc.stop(t + 0.5);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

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
  } catch {}
}

function triggerHaptic(pattern = 15) {
  if (!state || !state.hapticsEnabled || state.theme === 'lite') return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch {}
}

/* =========================================================
   4. RETINA-READY <CANVAS> CONFETTI & ACHIEVEMENT CELEBRATIONS
   ========================================================= */
let confettiParticles = [];
let confettiRunning = false;
const MAX_CONFETTI_PARTICLES = 200;

function spawnConfettiBurst(vw, vh, originX, originY, count, speedScale) {
  const colors = ['#38bdf8', '#3b82f6', '#10b981', '#34d399', '#f59e0b', '#e0f2fe', '#a78bfa'];
  const shapes = ['rect', 'circle', 'ribbon'];
  for (let i = 0; i < count; i++) {
    confettiParticles.push({
      x: originX + (Math.random() - 0.5) * (vw * 0.12),
      y: originY,
      vx: (Math.random() - 0.5) * 12 * speedScale,
      vy: -(5 + Math.random() * 9.5) * speedScale,
      size: 4.5 + Math.random() * 5.2,
      color: colors[(i + Math.floor(Math.random() * colors.length)) % colors.length],
      shape: shapes[i % shapes.length],
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 14,
      wobble: Math.random() * Math.PI * 2,
      life: 88 + Math.random() * 38
    });
  }
  if (confettiParticles.length > MAX_CONFETTI_PARTICLES) {
    confettiParticles = confettiParticles.slice(-MAX_CONFETTI_PARTICLES);
  }
}

function launchConfetti(intensity = 'normal') {
  if (!state || state.theme === 'lite' || prefersReducedMotion()) return;
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (intensity === 'mega') {
    spawnConfettiBurst(vw, vh, vw * 0.22, vh * 0.58, 42, 1.15);
    spawnConfettiBurst(vw, vh, vw * 0.78, vh * 0.58, 42, 1.15);
    spawnConfettiBurst(vw, vh, vw * 0.50, vh * 0.42, 46, 1.08);
  } else if (intensity === 'subtle') {
    spawnConfettiBurst(vw, vh, vw * 0.50, vh * 0.45, 32, 0.85);
  } else {
    spawnConfettiBurst(vw, vh, vw * 0.50, vh * 0.45, 68, 1.0);
  }

  if (!confettiRunning) {
    confettiRunning = true;
    requestAnimationFrame(function step() {
      ctx.clearRect(0, 0, vw, vh);
      for (let i = 0; i < confettiParticles.length; i++) {
        const p = confettiParticles[i];
        p.vx *= 0.99;
        p.vy += 0.29;
        p.wobble += 0.14;
        p.x += p.vx + Math.sin(p.wobble) * 0.6;
        p.y += p.vy;
        p.rot += p.vRot;
        p.life--;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 38));
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.65, -p.size * 0.2, p.size * 1.3, p.size * 0.4);
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        }
        ctx.restore();
      }
      confettiParticles = confettiParticles.filter(p => p.life > 0 && p.y < vh + 24);
      if (confettiParticles.length > 0) requestAnimationFrame(step);
      else {
        confettiRunning = false;
        ctx.clearRect(0, 0, vw, vh);
      }
    });
  }
}

function pulseElement(elOrId, cls = 'is-pulsing', ms = 900) {
  const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
  if (!el || state.theme === 'lite' || prefersReducedMotion()) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

let achievementTimer = null;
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
  }

  const titleEl = banner.querySelector('#achievementTitle');
  const subEl = banner.querySelector('#achievementSub');
  if (titleEl) titleEl.textContent = title || 'إنجاز جديد!';
  if (subEl) {
    subEl.textContent = subtitle || '';
    subEl.style.display = subtitle ? 'block' : 'none';
  }

  requestAnimationFrame(() => banner.classList.add('is-visible'));
  clearTimeout(achievementTimer);
  achievementTimer = setTimeout(() => {
    banner.classList.remove('is-visible');
  }, 3400);
}

/* =========================================================
   5. ANIMATED ODOMETERS (Cancellation-Safe requestAnimationFrame)
   ========================================================= */
const odometerCache = {};
const odometerRafs = {};

function animateOdometer(elId, targetVal, formatter) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (odometerRafs[elId]) {
    cancelAnimationFrame(odometerRafs[elId]);
    delete odometerRafs[elId];
  }
  const hasPrev = Object.prototype.hasOwnProperty.call(odometerCache, elId);
  const startVal = hasPrev ? odometerCache[elId] : 0;
  odometerCache[elId] = targetVal;

  if (state.theme === 'lite' || prefersReducedMotion() || startVal === targetVal) {
    el.textContent = formatter(targetVal);
    return;
  }

  if (hasPrev && Math.abs(targetVal - startVal) > 0.01) {
    pulseElement(el.closest('.kpi-card') || el, 'is-bumped', 460);
  }

  const duration = 520;
  const startTime = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = startVal + (targetVal - startVal) * eased;
    el.textContent = formatter(current);
    if (t < 1) odometerRafs[elId] = requestAnimationFrame(frame);
    else {
      el.textContent = formatter(targetVal);
      delete odometerRafs[elId];
    }
  }
  odometerRafs[elId] = requestAnimationFrame(frame);
}

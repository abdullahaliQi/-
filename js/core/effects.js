/* =========================================================
   3. PROCEDURAL WEB AUDIO API SOUND ENGINE & HAPTICS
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

function playSound(type) {
  if (!state || !state.soundEnabled || state.theme === 'lite') return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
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
   4. LIGHTWEIGHT <CANVAS> CONFETTI CELEBRATION ENGINE
   ========================================================= */
let confettiParticles = [];
let confettiRunning = false;

function launchConfetti() {
  if (state.theme === 'lite' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#38bdf8', '#3b82f6', '#10b981', '#f59e0b', '#e0f2fe'];
  for (let i = 0; i < 65; i++) {
    confettiParticles.push({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.45,
      vx: (Math.random() - 0.5) * 11,
      vy: -4 - Math.random() * 9,
      size: 5 + Math.random() * 5,
      color: colors[i % colors.length],
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      life: 85 + Math.random() * 30
    });
  }
  if (!confettiRunning) {
    confettiRunning = true;
    requestAnimationFrame(function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiParticles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += p.vRot;
        p.life--;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      confettiParticles = confettiParticles.filter(p => p.life > 0 && p.y < canvas.height + 20);
      if (confettiParticles.length > 0) requestAnimationFrame(step);
      else { confettiRunning = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
    });
  }
}

/* =========================================================
   5. ANIMATED ODOMETERS (requestAnimationFrame Roll-Up)
   ========================================================= */
const odometerCache = {};
function animateOdometer(elId, targetVal, formatter) {
  const el = document.getElementById(elId);
  if (!el) return;
  const startVal = odometerCache[elId] ?? 0;
  odometerCache[elId] = targetVal;
  if (state.theme === 'lite' || startVal === targetVal) {
    el.textContent = formatter(targetVal);
    return;
  }
  const duration = 520;
  const startTime = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = startVal + (targetVal - startVal) * eased;
    el.textContent = formatter(current);
    if (t < 1) requestAnimationFrame(frame);
    else el.textContent = formatter(targetVal);
  }
  requestAnimationFrame(frame);
}


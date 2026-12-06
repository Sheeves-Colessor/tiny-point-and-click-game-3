// The Keeper's Last Light — sound: tiny WebAudio blips, no audio files.
// Everything is synthesized at run time, so the game loads nothing over the
// network. Audio starts only after a user gesture; if it fails, the game
// plays on silently.

let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

// Call on the first pointer or key gesture so the browser lets us play.
export function unlockAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Sound is garnish; never let it break the game.
  }
}

export function clickBlip() {
  tone(620, 0.07, 'triangle', 0.05);
}

export function pickupChime() {
  tone(523, 0.12, 'sine', 0.07);
  tone(784, 0.18, 'sine', 0.07, 0.09);
}

export function strikeSound() {
  // A match: a short bright snap, then a soft flare.
  tone(1800, 0.05, 'square', 0.03);
  tone(300, 0.25, 'triangle', 0.05, 0.05);
}

export function winChime() {
  // A small rising arpeggio for the beam.
  tone(392, 0.16, 'sine', 0.07);
  tone(523, 0.16, 'sine', 0.07, 0.12);
  tone(659, 0.22, 'sine', 0.07, 0.24);
  tone(784, 0.34, 'sine', 0.07, 0.36);
}

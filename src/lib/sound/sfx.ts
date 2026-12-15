export type SoundKind = "move" | "capture" | "check" | "end";

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(
  ac: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = "triangle",
  delay = 0
) {
  const now = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration + 0.01);
}

export function playChessSound(kind: SoundKind) {
  const ac = getCtx();
  if (!ac) return;
  if (kind === "move") {
    tone(ac, 240, 110, 0.055, 0.14, "triangle");
  } else if (kind === "capture") {
    tone(ac, 320, 95, 0.075, 0.2, "sawtooth");
    tone(ac, 150, 70, 0.05, 0.12, "triangle", 0.015);
  } else if (kind === "check") {
    tone(ac, 520, 390, 0.09, 0.14, "sine");
  } else {
    tone(ac, 330, 260, 0.14, 0.14, "triangle");
    tone(ac, 260, 195, 0.22, 0.12, "triangle", 0.11);
  }
}
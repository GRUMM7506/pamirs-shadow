import { expedition } from '../world/expedition-mode';

/** An original 39-second miniature, driven only by the scene's 60 Hz clock. */
export function prologueScore(c: AudioContext, music: AudioNode, fx: AudioNode) {
  const musicLevel = c.createGain();
  const fxLevel = c.createGain();
  musicLevel.connect(music);
  fxLevel.connect(fx);
  const active = new Map<AudioScheduledSourceNode, number>();
  function releaseBuses() {
    if (stopped && !active.size) {
      musicLevel.disconnect();
      fxLevel.disconnect();
    }
  }
  let stopped = false;
  let lastFrame = -1;
  const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
  let seed = 217;
  const data = noise.getChannelData(0);
  // Repeatable air texture: no recorded material or external assets.
  let brown = 0;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    brown = (brown + (seed / 2147483648 - 1) * 0.025) / 1.025;
    data[i] = brown * 4;
  }
  function envelope(
    source: AudioScheduledSourceNode,
    output: AudioNode,
    length: number,
    attack: number,
    volume: number,
    song: boolean,
    filter?: BiquadFilterNode,
  ) {
    const now = c.currentTime;
    const amp = c.createGain();
    output.connect(amp).connect(song ? musicLevel : fxLevel);
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(volume, now + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, now + length);
    active.set(source, now + length + 0.03);
    source.onended = () => {
      active.delete(source);
      source.disconnect();
      filter?.disconnect();
      amp.disconnect();
      releaseBuses();
    };
    source.start(now);
    source.stop(now + length + 0.03);
  }
  function tone(hz: number, length: number, volume: number, song = true, attack = 0.009, end = hz) {
    const source = c.createOscillator();
    source.type = 'sine';
    source.frequency.setValueAtTime(hz, c.currentTime);
    source.frequency.exponentialRampToValueAtTime(end, c.currentTime + length);
    envelope(source, source, length, attack, volume, song);
  }
  function air(hz: number, length: number, volume: number, attack = 0.6, highpass = false) {
    const source = c.createBufferSource();
    const filter = c.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = highpass ? 'highpass' : 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = 0.6;
    source.connect(filter);
    envelope(source, filter, length, attack, volume, false, filter);
  }
  function pluck(hz: number, volume = 0.045, length = 2.5) {
    // Soft finger attack, a woody fundamental and independently decaying harmonics.
    tone(hz, length, volume);
    tone(hz * 2, length * 0.59, volume * 0.28);
    tone(hz * 3.005, length * 0.33, volume * 0.12);
  }
  function bell(hz: number, volume = 0.035, length = 2.5) {
    tone(hz, length, volume, false, 0.004);
    tone(hz * 2.756, length * 0.55, volume * 0.2, false, 0.003);
  }
  const cues: { frame: number; play: () => void }[] = [];
  const cue = (frame: number, play: () => void) => cues.push({ frame, play });
  // Moonlit ridge: broad wind, distant chimes, a three-note D/A/E signature.
  [0, 205].forEach((frame) => cue(frame, () => air(380, 5.2, 0.12, 1.4)));
  cue(72, () => bell(1174.66, 0.023, 3.8));
  cue(228, () => bell(880, 0.018, 3.1));
  cue(154, () => pluck(146.83, 0.025, 3.4));
  cue(268, () => pluck(220, 0.025, 2.8));
  // Fortress and lamp: leave room around the promise and the spoken lines.
  cue(360, () => tone(73.415, 7.8, 0.036, true, 1.5));
  [392, 518, 682, 856].forEach((frame, i) =>
    cue(frame, () => pluck([293.66, 220, 329.63, 293.66][i]!, 0.035, 3.2)),
  );
  cue(710, () => air(230, 4.6, 0.045, 1.5));
  // Seven seal lights each have a distinct, ascending sympathetic harmonic.
  [293.66, 329.63, 440, 493.88, 587.33, 659.25, 880].forEach((hz, i) => {
    cue(1020 + 36 * i, () => {
      bell(hz, 0.026 + i * 0.001, 2.7);
      pluck(hz / 2, 0.023, 2.4);
    });
  });
  cue(1000, () => tone(73.415, 5, 0.035, true, 1.2));
  cue(1280, () => {
    tone(63, 3.5, 0.13, false, 0.012, 36);
    tone(110, 2.5, 0.035, false, 0.02, 48);
    air(180, 1.7, 0.13, 0.018);
  });
  // Classic: successive lights going out. Expedition: rain and a distant, steady street tune.
  [1360, 1480, 1600].forEach((frame) => cue(frame, () => air(1500, 2.8, 0.12, 0.35, true)));
  const streetNotes = expedition ? [220, 293.66, 261.63, 220, 293.66] : [293.66, 261.63, 220, 164.81, 146.83];
  [1490, 1532, 1574, 1616, 1658].forEach((frame, i) =>
    cue(frame, () => pluck(streetNotes[i]!, 0.027, 1.5)),
  );
  // Antique switchboard: paired mechanical bells, damped between calls.
  [1730, 1820].forEach((frame) =>
    cue(frame, () => {
      bell(740, 0.052, 0.7);
      bell(1036, 0.025, 0.57);
      air(2200, 0.12, 0.09, 0.004, true);
    }),
  );
  // Roof and title: the opening signature returns, quiet beneath final dialogue.
  cue(1920, () => {
    air(460, 6.8, 0.075, 1.2);
    tone(73.415, 6.7, 0.035, true, 0.8);
  });
  [1940, 2018, 2108, 2210].forEach((frame, i) =>
    cue(frame, () => pluck([146.83, 220, 329.63, 293.66][i]!, 0.034, i === 3 ? 2.1 : 3)),
  );
  cue(2245, () => tone(440, 1.45, 0.012, true, 0.25));
  cues.sort((a, b) => a.frame - b.frame);
  let next = 0;
  return {
    tick(t: number) {
      if (stopped || t <= lastFrame) return;
      // Crossings also work when a render frame is dropped.
      while (next < cues.length && cues[next]!.frame <= t) cues[next++]!.play();
      lastFrame = t;
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const now = c.currentTime;
      for (const level of [musicLevel, fxLevel]) {
        level.gain.cancelScheduledValues(now);
        level.gain.setValueAtTime(level.gain.value, now);
        level.gain.linearRampToValueAtTime(0, now + 0.22);
      }
      for (const [source, end] of active) {
        if (end > now + 0.24) source.stop(now + 0.24);
      }
      releaseBuses();
    },
  };
}

/** One voice per cue. No look-ahead callbacks survive a scene change. */
export function prologueScore(c: AudioContext, music: AudioNode, fx: AudioNode) {
  const active = new Set<AudioScheduledSourceNode>();
  const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
  let seed = 217;
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed / 2147483648 - 1;
  }
  function voice(hz: number, end: number, length: number, attack: number, volume: number, air = false, song = false) {
    const now = c.currentTime,
      amp = c.createGain(),
      filter = c.createBiquadFilter();
    let source: AudioScheduledSourceNode;
    if (air) {
      const wind = c.createBufferSource();
      wind.buffer = noise;
      wind.loop = true;
      filter.type = 'bandpass';
      filter.Q.value = 1.3;
      filter.frequency.setValueAtTime(hz, now);
      filter.frequency.exponentialRampToValueAtTime(end, now + length);
      wind.connect(filter).connect(amp);
      source = wind;
    } else {
      const tone = c.createOscillator();
      tone.type = song ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(hz, now);
      tone.frequency.exponentialRampToValueAtTime(end, now + length);
      tone.connect(amp);
      source = tone;
    }
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(volume, now + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + length);
    amp.connect(song ? music : fx);
    source.start();
    source.stop(now + length + 0.02);
    active.add(source);
    source.onended = () => {
      active.delete(source);
      source.disconnect();
      filter.disconnect();
      amp.disconnect();
    };
  }
  const notes = [146.83, 220, 293.66, 329.63, 293.66, 220, 174.61, 196];
  return {
    tick(t: number) {
      if (t === 16 || t === 275 || t === 1930) voice(480, 1250, 2.1, 0.75, 0.13, true);
      if ([129, 229, 2100, 3430].includes(t)) {
        voice(650, 1550, 0.14, 0.004, 0.06);
        voice(950, 920, 0.75, 0.01, 0.026);
      }
      if (t >= 370 && t < 1890 && t % 125 === 0) voice(130, 455, 4.4, 1.35, 0.17, true);
      if (t === 1870) voice(76, 35, 2, 0.02, 0.18);
      if (t === 3430 || t === 3640) voice(180, 70, 3.8, 1.6, 0.22, true);
      if (t === 3570) voice(820, 295, 0.95, 0.08, 0.12, true);
      if (t >= 3480 && t < 3830 && t % 49 === 0) voice(430, 270, 0.44, 0.13, 0.065, true);
      if (t >= 2150 && t < 4300 && (t - 2150) % 50 === 0) {
        const i = (t - 2150) / 50,
          f = notes[i % 8]!;
        voice(f, f, 2.2, 0.015, i < 28 ? 0.048 : 0.083, false, true);
        if (i % 4 === 0) voice(73.42, 73.42, 4, 0.55, 0.085, false, true);
        if (i >= 36) voice(f * 1.5, f * 1.5, 1.8, 0.22, 0.044, false, true);
      }
    },
    stop() {
      for (const node of active) node.stop();
      active.clear();
    },
  };
}

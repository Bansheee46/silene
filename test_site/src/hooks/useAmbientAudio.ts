import { useCallback, useEffect, useRef, useState } from 'react';

type AudioRig = {
  context: AudioContext;
  analyser: AnalyserNode;
  gain: GainNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
};

export function useAmbientAudio() {
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  const rig = useRef<AudioRig | null>(null);

  const create = useCallback(() => {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    const context = new AudioCtor();
    const gain = context.createGain();
    gain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 8;
    const analyser = context.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;

    const oscillators = [55, 82.41, 110.5].map((freq, i) => {
      const osc = context.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
      return osc;
    });

    const lfo = context.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    filter.connect(gain);
    gain.connect(analyser);
    analyser.connect(context.destination);

    return { context, analyser, gain, oscillators, lfo };
  }, []);

  const toggle = useCallback(() => {
    if (!rig.current) rig.current = create();
    const current = rig.current;
    if (!current) return;
    if (current.context.state === 'suspended') void current.context.resume();
    const next = !enabledRef.current;
    enabledRef.current = next;
    current.gain.gain.cancelScheduledValues(current.context.currentTime);
    current.gain.gain.linearRampToValueAtTime(next ? 0.028 : 0, current.context.currentTime + 0.6);
    document.body.dataset.audio = next ? 'on' : 'off';
    setEnabled(next);
  }, [create]);

  const spectrum = useCallback((target: Uint8Array) => {
    rig.current?.analyser.getByteFrequencyData(target);
    return !!rig.current;
  }, []);

  useEffect(() => () => {
    const current = rig.current;
    if (!current) return;
    current.oscillators.forEach((osc) => osc.stop());
    current.lfo.stop();
    void current.context.close();
  }, []);

  return { enabled, toggle, spectrum };
}

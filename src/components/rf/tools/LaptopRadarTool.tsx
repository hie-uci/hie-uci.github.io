'use client';

import { useEffect, useRef, useState } from 'react';
import Link from '@/components/Link';
import { BASE_PATH } from '@/lib/basePath';
import { PERIOD, Ranger, resolution, SAMPLE_RATE, SimulatedRoom, sweepPeriod, SWEEP_HZ } from '@/lib/soundRadar';
import { useMotionMode } from '@/lib/useMotionMode';
import { SoundRadarView } from '../soundRadarView';
import { Note } from '../ui';

const VOLUME = 0.3;
const DRAG_HOLD_MS = 2500;

interface Air {
  context: AudioContext;
  stream: MediaStream;
}

/** Sweep out of the loudspeaker, microphone in, both on one sample clock. Throws what the browser refuses. */
async function goOnAir(onPeriod: (samples: Float32Array) => void): Promise<Air> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
  const context = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: 'interactive' });
  await context.audioWorklet.addModule(`${BASE_PATH}/worklets/sound-radar.js`);
  const buffer = context.createBuffer(1, PERIOD, SAMPLE_RATE);
  buffer.copyToChannel(sweepPeriod(), 0);
  const recorder = new AudioWorkletNode(context, 'recorder', { numberOfOutputs: 0 });
  recorder.port.onmessage = (e: MessageEvent<Float32Array>) => onPeriod(e.data);
  context.createMediaStreamSource(stream).connect(recorder);
  const speaker = new AudioBufferSourceNode(context, { buffer, loop: true });
  speaker.connect(new GainNode(context, { gain: VOLUME })).connect(context.destination);
  speaker.start((Math.ceil(((context.currentTime + 0.1) * SAMPLE_RATE) / PERIOD) * PERIOD) / SAMPLE_RATE);
  return { context, stream };
}

function goOffAir({ context, stream }: Air) {
  stream.getTracks().forEach((t) => t.stop());
  void context.close();
}

/** The simulated hand's own movement, in metres after `t` seconds. */
const wander = (t: number) => 0.52 + 0.24 * Math.sin(t / 0.9) + 0.09 * Math.sin(t / 0.39);

/** The visitor's laptop as a ranging radar with sound. Without the microphone a simulated room takes its place. */
export default function LaptopRadarTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readRef = useRef<HTMLSpanElement>(null);
  const [air, setAir] = useState<Air | null>(null);
  const [trouble, setTrouble] = useState('');
  const feed = useRef<(samples: Float32Array) => void>(() => {});
  const still = useMotionMode() === 'reduced';

  useEffect(() => () => void (air && goOffAir(air)), [air]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const view = new SoundRadarView(canvas);
    const [ranger, room] = [new Ranger(), new SimulatedRoom()];
    let range: number | null = null;
    let [hand, heldAt, clock, owed, last, raf, seen] = [wander(0), -Infinity, 0, 0, 0, 0, true];
    const take = (samples: Float32Array) => {
      const reading = ranger.push(samples);
      if (!reading) return;
      range = reading.range;
      view.add(reading);
    };
    feed.current = take;
    if (!air) for (let i = -860; i < 0; i++) take(room.period(wander((i * PERIOD) / SAMPLE_RATE))); // open with a full picture

    const drag = (e: PointerEvent) => {
      if (air) return;
      hand = view.distanceAt(e.clientY);
      heldAt = performance.now();
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!seen) return;
      if (!air) {
        if (!still && now - heldAt > DRAG_HOLD_MS) hand = wander((clock += dt));
        for (owed += (dt * SAMPLE_RATE) / PERIOD; owed >= 1; owed--) take(room.period(hand));
      }
      view.draw(air ? range : hand);
      if (readRef.current) readRef.current.textContent = range === null ? 'nothing moves' : `${Math.round(range * 100)} cm`;
    };
    const sizes = new ResizeObserver(() => view.resize());
    sizes.observe(canvas);
    const views = new IntersectionObserver((entries) => (seen = entries[entries.length - 1].isIntersecting));
    views.observe(canvas);
    canvas.addEventListener('pointermove', drag);
    canvas.addEventListener('pointerdown', drag);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      canvas.removeEventListener('pointermove', drag);
      canvas.removeEventListener('pointerdown', drag);
    };
  }, [air, still]);

  const toggle = async () => {
    setTrouble('');
    if (air) return setAir(null);
    try {
      setAir(await goOnAir((samples) => feed.current(samples)));
    } catch (e) {
      const { name, message } = e as Error;
      setTrouble(name === 'NotAllowedError' ? 'The browser did not give this page the microphone. The simulation goes on.' : `This device cannot do it: ${message}. The simulation goes on.`);
    }
  };

  const rows = [
    ['This laptop', 'sound, 343 m/s', `${(SWEEP_HZ.to - SWEEP_HZ.from) / 1000} kHz`, `${(resolution() * 100).toFixed(1)} cm`],
    ['Our 49–63 GHz chip', 'radio, 300,000 km/s', 'up to 14 GHz', '1.1 cm ideal, 1.4 cm measured'],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <p className="max-w-xl text-ink-2">
          {air ? 'Wave a hand above the keyboard. Hold still and it loses you: it sees motion.' : 'Your loudspeaker plays a short sweep and the microphone listens for the echo of your hand. Our radar chips do the same with radio waves.'}
        </p>
        <p className="text-right leading-none">
          <span ref={readRef} className="readout block text-4xl font-semibold text-ink">…</span>
          <span className="mt-1.5 block text-sm text-ink-3">distance to the hand</span>
        </p>
      </div>
      <canvas ref={canvasRef} role="img" aria-label="Distance of a moving hand over the last seconds" className={`block h-80 w-full touch-pan-y rounded-lg ${air ? '' : 'cursor-ns-resize'}`} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={toggle} className="btn btn-primary">{air ? 'Stop' : 'Use my speaker and microphone'}</button>
        <p role="status" className="text-sm text-ink-2">
          {trouble || (air ? `On the air: ${SWEEP_HZ.from / 1000} to ${SWEEP_HZ.to / 1000} kHz. The sound stays in this page.` : 'This is a simulation. Drag in the picture to move the hand.')}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm text-ink-2">
          <caption className="pb-2 text-left font-semibold text-ink">One formula for both: smallest step in distance = speed ÷ (2 × sweep)</caption>
          <tbody>
            {rows.map(([name, wave, sweep, step]) => (
              <tr key={name} className="border-t border-line">
                <th scope="row" className="py-2.5 pr-4 font-semibold text-ink">{name}</th>
                <td className="pr-4">{wave}</td>
                <td className="pr-4">sweeps {sweep}</td>
                <td className="font-semibold text-marker-ink">{step}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note>
        Pulse compression of a {(PERIOD / SAMPLE_RATE * 1000).toFixed(0)} ms linear sweep, with echoes that do not change subtracted. The distance counts from the loudspeaker and can be off by a few centimetres. It needs a laptop with its own
        speaker and microphone; headphones and most phones will not do. Nothing is recorded or sent. For the radio version, see the{' '}
        <Link href="/rf-toolbox/fmcw-radar" className="underline underline-offset-4">FMCW calculator</Link> and the <Link href="/chip-gallery/49-63-ghz-fmcw-radar" className="underline underline-offset-4">chip</Link>.
      </Note>
    </div>
  );
}

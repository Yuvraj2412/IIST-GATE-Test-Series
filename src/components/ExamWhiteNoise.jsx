"use client";
import { useState, useEffect, useRef, useCallback } from "react";

const NOISE_PROFILES = [
  { id: "white", label: "White Noise", sub: "Crisp chatter masking" },
  { id: "pink", label: "Soft Rain (Pink)", sub: "Balanced ambient rain" },
  { id: "brown", label: "Deep Brown", sub: "Warm low-frequency focus" },
];

function createNoiseBuffer(ctx, type) {
  const durationSeconds = 5;
  const sampleRate = ctx.sampleRate;
  const frameCount = sampleRate * durationSeconds;
  const buffer = ctx.createBuffer(2, frameCount, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const output = buffer.getChannelData(channel);

    if (type === "pink") {
      // Paul Kellet's refined pink-noise filter (-3 dB/octave)
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;
      }
    } else if (type === "brown") {
      // Brownian noise (-6 dB/octave)
      let lastOut = 0.0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.45;
      }
    } else {
      // Soft White Noise
      for (let i = 0; i < frameCount; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.22;
      }
    }

    // Smooth 40ms loop-boundary crossfade to eliminate any seam click
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.04), 2048);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      output[i] = output[i] * t + output[frameCount - fadeSamples + i] * (1 - t);
    }
  }

  return buffer;
}

export default function ExamWhiteNoise({ active = true }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [profile, setProfile] = useState("white");
  const [volume, setVolume] = useState(35); // 5 - 100
  const [menuOpen, setMenuOpen] = useState(false);

  const audioCtxRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const gainNodeRef = useRef(null);
  const containerRef = useRef(null);

  const stopAudio = useCallback(() => {
    try {
      if (gainNodeRef.current && audioCtxRef.current) {
        const now = audioCtxRef.current.currentTime;
        gainNodeRef.current.gain.cancelScheduledValues(now);
        gainNodeRef.current.gain.setValueAtTime(gainNodeRef.current.gain.value, now);
        gainNodeRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.05);
      }
      const src = sourceNodeRef.current;
      sourceNodeRef.current = null;
      if (src) {
        setTimeout(() => {
          try {
            src.stop();
            src.disconnect();
          } catch {}
        }, 55);
      }
    } catch {}
    setIsPlaying(false);
  }, []);

  const startAudio = useCallback(
    async (selectedProfile = profile, selectedVolume = volume) => {
      try {
        const AudioCtx =
          typeof window !== "undefined"
            ? window.AudioContext || window.webkitAudioContext
            : null;
        if (!AudioCtx) return;

        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          await ctx.resume();
        }

        // Stop any previous buffer source cleanly
        if (sourceNodeRef.current) {
          try {
            sourceNodeRef.current.stop();
            sourceNodeRef.current.disconnect();
          } catch {}
          sourceNodeRef.current = null;
        }

        if (!gainNodeRef.current) {
          const gain = ctx.createGain();
          gain.gain.value = 0.0001;
          gain.connect(ctx.destination);
          gainNodeRef.current = gain;
        }

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value =
          selectedProfile === "white" ? 3800 : selectedProfile === "pink" ? 4500 : 1200;
        filter.connect(gainNodeRef.current);

        const source = ctx.createBufferSource();
        source.buffer = createNoiseBuffer(ctx, selectedProfile);
        source.loop = true;
        source.connect(filter);
        source.start(0);
        sourceNodeRef.current = source;

        const targetGain = Math.max(0.01, Math.min(1, selectedVolume / 100)) * 0.75;
        const now = ctx.currentTime;
        gainNodeRef.current.gain.cancelScheduledValues(now);
        gainNodeRef.current.gain.setValueAtTime(0.0001, now);
        gainNodeRef.current.gain.linearRampToValueAtTime(targetGain, now + 0.08);

        setIsPlaying(true);
      } catch (err) {
        console.error("Could not start white noise audio:", err);
      }
    },
    [profile, volume]
  );

  // Update gain smoothly when slider moves
  useEffect(() => {
    if (!isPlaying || !gainNodeRef.current || !audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const targetGain = Math.max(0.01, Math.min(1, volume / 100)) * 0.75;
    const now = ctx.currentTime;
    gainNodeRef.current.gain.cancelScheduledValues(now);
    gainNodeRef.current.gain.linearRampToValueAtTime(targetGain, now + 0.04);
  }, [volume, isPlaying]);

  // Immediately silence & close when test is no longer active or component unmounts
  useEffect(() => {
    if (!active && isPlaying) {
      stopAudio();
    }
  }, [active, isPlaying, stopAudio]);

  useEffect(() => {
    return () => {
      try {
        if (sourceNodeRef.current) {
          sourceNodeRef.current.stop();
          sourceNodeRef.current.disconnect();
        }
        if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
          audioCtxRef.current.close();
        }
      } catch {}
    };
  }, []);

  // Close popover on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  if (!active) return null;

  const activeProfileObj =
    NOISE_PROFILES.find((p) => p.id === profile) || NOISE_PROFILES[0];

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <div
        className={`inline-flex items-center rounded-md border shadow-sm transition ${
          isPlaying
            ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-500/70 dark:text-emerald-200"
            : "border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-slate-700 dark:text-neutral-200"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (isPlaying) stopAudio();
            else startAudio(profile, volume);
          }}
          title="Toggle White Noise Focus Audio"
          className="inline-flex items-center gap-2 px-3 py-2 text-xs lg:text-sm font-semibold hover:opacity-90 transition whitespace-nowrap"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isPlaying ? "bg-emerald-500 animate-pulse" : "bg-slate-400 dark:bg-neutral-500"
            }`}
          />
          <span>{isPlaying ? activeProfileObj.label : "White Noise"}</span>
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Configure white noise volume and sound profile"
          title="Sound & Volume Options"
          className="px-2 py-2 border-l border-neutral-200 dark:border-neutral-700 hover:bg-black/5 dark:hover:bg-white/10 rounded-r-md transition text-xs"
        >
          ▾
        </button>
      </div>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-2 z-50 w-64 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#111216] p-4 shadow-xl space-y-3.5 text-left">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Exam Focus Sound
              </p>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                Blocks background noise while attempting
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isPlaying) stopAudio();
                else startAudio(profile, volume);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${
                isPlaying
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {isPlaying ? "Mute" : "Play"}
            </button>
          </div>

          <div className="space-y-1.5">
            {NOISE_PROFILES.map((item) => {
              const selected = profile === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setProfile(item.id);
                    startAudio(item.id, volume);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition ${
                    selected
                      ? "border-[#0f4c81] dark:border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-slate-900 dark:text-white font-semibold"
                      : "border-slate-200 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-800/80 text-slate-700 dark:text-neutral-300"
                  }`}
                >
                  <span className="block">{item.label}</span>
                  <span className="block text-[10px] text-slate-500 dark:text-neutral-400 font-normal">
                    {item.sub}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-neutral-800">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-neutral-300">
              <span>Volume</span>
              <span className="tabular-nums">{volume}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-[#0f4c81] cursor-pointer"
            />
          </div>
        </div>
      )}
    </div>
  );
}

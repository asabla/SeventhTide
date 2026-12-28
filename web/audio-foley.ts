export const cueNames = [
  "card",
  "rope",
  "brace",
  "channel",
  "approach",
  "reef",
  "wake",
  "wake-bell",
  "undertow",
  "iron-maw",
  "lantern-mimic",
  "drowned-choir",
  "maw-release",
  "mimic-release",
  "choir-release",
  "maw-attack",
  "mimic-attack",
  "choir-attack",
  "counter-tackle",
  "counter-missed",
  "buoy-chain",
  "buoy-echo",
  "click",
  "lift",
  "tag-lift",
  "tag-return",
  "deal",
  "drop",
  "reject",
  "page",
  "splash",
  "hull-hit",
  "repair",
  "cold",
  "ration",
  "victory",
  "defeat",
  "narrow-rescue",
  "hull-ending",
  "cold-ending",
  "combined-ending",
  "turn",
  "signal",
  "flip",
  "medallion",
  "warmth",
  "stow",
  "cut",
  "latch",
  "storm-rise",
  "breaker-swell",
  "crossing-bell",
  "finale-cable",
  "finale-signal",
  "finale-current",
  "shelter",
  "exposed",
  "blocked",
  "ration-gain",
  "ration-spent",
] as const;
export type Cue = (typeof cueNames)[number];

/** Original procedural foley. Accepts live and offline audio contexts. */
export function synthesizeCue(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cue: Cue,
  delay = 0,
) {
  const now = ctx.currentTime + Math.max(0, delay);
  // Storm and approach are separate from the brief resource voices.
  if (cue === "storm-rise" || cue === "breaker-swell") {
    const breaker = cue === "breaker-swell";
    noise(now, {
      duration: breaker ? 1.12 : 1.46,
      attack: breaker ? 0.13 : 0.56,
      volume: breaker ? 0.28 : 0.21,
      pitch: [breaker ? 360 : 670, 150],
      resonance: 0.85,
    });
    noise(now + (breaker ? 0.38 : 0.68), {
      duration: 0.75,
      attack: 0.08,
      volume: 0.19,
      pitch: [2200, 380],
      resonance: 0.6,
    });
    if (breaker) creak(now + 0.28);
    return;
  }
  if (cue === "crossing-bell") {
    for (const [pitch, length, gain] of [
      [164.8, 1.25, 0.095],
      [283, 0.84, 0.045],
      [415, 0.58, 0.028],
    ] as const) {
      tone(now, pitch, length, gain);
      tone(now + 0.62, pitch * 1.015, length * 0.72, gain * 0.38);
    }
    return;
  }
  if (cue === "finale-cable") {
    noise(now, {
      duration: 0.65,
      attack: 0.1,
      volume: 0.18,
      pitch: [1300, 330],
      resonance: 2.2,
      rope: true,
    });
    creak(now + 0.12);
    tone(now + 0.35, 93, 0.62, 0.045);
    return;
  }
  if (cue === "finale-signal") {
    tone(now, 330, 0.75, 0.085);
    tone(now + 0.38, 440, 0.95, 0.06);
    tone(now + 0.38, 668, 0.8, 0.028);
    return;
  }
  if (cue === "finale-current") {
    noise(now, {
      duration: 1.05,
      attack: 0.26,
      volume: 0.24,
      pitch: [350, 1550],
      resonance: 0.8,
    });
    noise(now + 0.4, {
      duration: 0.6,
      attack: 0.05,
      volume: 0.12,
      pitch: [2150, 450],
      resonance: 0.6,
    });
    return;
  }
  if (cue === "shelter") {
    noise(now, {
      duration: 0.38,
      attack: 0.025,
      volume: 0.19,
      pitch: [900, 220],
      resonance: 1.3,
      rope: true,
    });
    tone(now + 0.18, 146.8, 0.49, 0.035);
    tone(now + 0.27, 220, 0.44, 0.028);
    return;
  }
  if (cue === "exposed") {
    noise(now, {
      duration: 0.68,
      attack: 0.17,
      volume: 0.22,
      pitch: [2100, 1020],
      resonance: 0.75,
    });
    noise(now + 0.21, {
      duration: 0.33,
      attack: 0.065,
      volume: 0.12,
      pitch: [950, 370],
      resonance: 1.6,
    });
    return;
  }
  if (cue === "blocked") {
    noise(now, {
      duration: 0.27,
      attack: 0.006,
      volume: 0.35,
      pitch: [410, 125],
      resonance: 2.1,
    });
    creak(now + 0.07);
    return;
  }
  if (cue === "ration-gain" || cue === "ration-spent") {
    const gain = cue === "ration-gain";
    noise(now, {
      duration: 0.16,
      attack: 0.006,
      volume: 0.2,
      pitch: gain ? [2100, 370] : [820, 170],
      resonance: 1.65,
    });
    tone(now + 0.065, gain ? 312 : 219, 0.22, 0.035);
    if (gain) tone(now + 0.19, 415, 0.26, 0.023);
    else
      noise(now + 0.09, {
        duration: 0.16,
        attack: 0.018,
        volume: 0.13,
        pitch: [1870, 470],
        resonance: 0.65,
      });
    return;
  }
  // Each physical object has a different attack and decay.
  if (cue === "tag-lift" || cue === "tag-return") {
    const lift = cue === "tag-lift";
    // The stiff paper flexes first on lift. On release the cord slips
    // through the eyelet before the tag snaps taut and settles.
    noise(now + (lift ? 0 : 0.058), {
      duration: lift ? 0.105 : 0.135,
      attack: lift ? 0.006 : 0.018,
      volume: lift ? 0.18 : 0.12,
      pitch: lift ? [3200, 1300] : [2100, 480],
      resonance: 0.78,
    });
    noise(now + (lift ? 0.022 : 0), {
      duration: lift ? 0.165 : 0.13,
      attack: 0.024,
      volume: 0.2,
      pitch: lift ? [760, 2350] : [1650, 530],
      resonance: 1.25,
      rope: true,
    });
    if (!lift)
      noise(now + 0.11, {
        duration: 0.098,
        attack: 0.003,
        volume: 0.28,
        pitch: [650, 155],
        resonance: 1.6,
      });
    return;
  }
  if (cue === "flip" || cue === "stow") {
    noise(now, {
      duration: 0.15,
      attack: 0.012,
      volume: 0.23,
      pitch: [3100, 900],
      resonance: 0.65,
    });
    noise(now + (cue === "stow" ? 0.12 : 0.065), {
      duration: 0.16,
      attack: 0.004,
      volume: 0.19,
      pitch: [840, 160],
      resonance: 1.3,
    });
    return;
  }
  if (cue === "medallion" || cue === "latch") {
    noise(now, {
      duration: 0.12,
      attack: 0.003,
      volume: 0.28,
      pitch: [1900, 230],
      resonance: 1.8,
    });
    for (const [pitch, length, gain] of [
      [212, 0.19, 0.05],
      [453, 0.25, 0.04],
      [819, 0.13, 0.025],
    ] as const)
      tone(now + 0.008, pitch, length, gain);
    if (cue === "latch")
      noise(now + 0.09, {
        duration: 0.075,
        attack: 0.004,
        volume: 0.17,
        pitch: [650, 170],
        resonance: 1.5,
      });
    return;
  }
  if (cue === "warmth") {
    noise(now, {
      duration: 0.32,
      attack: 0.06,
      volume: 0.13,
      pitch: [890, 380],
      resonance: 0.6,
    });
    tone(now + 0.05, 164.8, 0.42, 0.038);
    tone(now + 0.15, 246.9, 0.4, 0.027);
    return;
  }
  if (cue === "cut") {
    noise(now, {
      duration: 0.21,
      attack: 0.025,
      volume: 0.24,
      pitch: [1950, 350],
      resonance: 1.2,
      rope: true,
    });
    noise(now + 0.16, {
      duration: 0.58,
      attack: 0.018,
      volume: 0.24,
      pitch: [1700, 130],
      resonance: 0.8,
    });
    return;
  }
  // Short, dry material sounds rather than electronic menu beeps.
  if (
    cue === "click" ||
    cue === "lift" ||
    cue === "deal" ||
    cue === "drop" ||
    cue === "reject" ||
    cue === "page"
  ) {
    const shape = {
      click: [0.055, 0.004, 0.13, 730, 280],
      lift: [0.12, 0.012, 0.19, 2400, 550],
      deal: [0.15, 0.015, 0.19, 1750, 440],
      drop: [0.18, 0.004, 0.3, 790, 110],
      reject: [0.2, 0.023, 0.14, 570, 180],
      page: [0.38, 0.075, 0.22, 2400, 620],
    }[cue];
    const [duration = 0.1, attack = 0.01, volume = 0.1, high = 800, low = 200] =
      shape;
    noise(now, {
      duration,
      attack,
      volume,
      pitch: [high, low],
      resonance: 0.9,
      rope: cue === "page",
    });
    if (cue === "drop") {
      tone(now, 106, 0.11, 0.04);
      noise(now + 0.03, {
        duration: 0.1,
        attack: 0.003,
        volume: 0.11,
        pitch: [1600, 270],
        resonance: 1.4,
      });
    }
    if (cue === "page")
      noise(now + 0.14, {
        duration: 0.21,
        attack: 0.025,
        volume: 0.13,
        pitch: [1300, 420],
        resonance: 0.6,
      });
    return;
  }
  if (
    cue === "splash" ||
    cue === "hull-hit" ||
    cue === "repair" ||
    cue === "cold" ||
    cue === "ration"
  ) {
    if (cue === "splash") {
      noise(now, {
        duration: 0.82,
        attack: 0.035,
        volume: 0.36,
        pitch: [2400, 160],
        resonance: 0.7,
      });
      noise(now + 0.14, {
        duration: 0.51,
        attack: 0.11,
        volume: 0.14,
        pitch: [310, 80],
        resonance: 1.4,
      });
    } else if (cue === "hull-hit") {
      noise(now, {
        duration: 0.39,
        attack: 0.006,
        volume: 0.48,
        pitch: [540, 70],
        resonance: 2.3,
      });
      tone(now, 73, 0.32, 0.09);
      creak(now + 0.12);
    } else if (cue === "repair") {
      for (const knock of [0, 0.105])
        noise(now + knock, {
          duration: 0.13,
          attack: 0.003,
          volume: 0.27,
          pitch: [690, 180],
          resonance: 1.8,
        });
    } else if (cue === "cold") {
      noise(now, {
        duration: 0.4,
        attack: 0.16,
        volume: 0.15,
        pitch: [1700, 700],
        resonance: 0.7,
      });
      tone(now, 103, 0.42, 0.025);
    } else {
      noise(now, {
        duration: 0.23,
        attack: 0.03,
        volume: 0.22,
        pitch: [1300, 320],
        resonance: 1.0,
      });
      tone(now + 0.08, 316, 0.24, 0.027);
    }
    return;
  }
  // Outcome-specific coda: a narrow rescue is relief, not a fanfare;
  // hull failure and exposure have different material voices.
  if (cue === "narrow-rescue") {
    noise(now, {
      duration: 0.6,
      attack: 0.18,
      volume: 0.12,
      pitch: [820, 210],
      resonance: 0.8,
      rope: true,
    });
    for (const [i, hz] of [130.81, 196, 261.63].entries()) {
      tone(now + 0.28 + i * 0.34, hz, 1.12, 0.046);
      tone(now + 0.28 + i * 0.34, hz * 2.01, 0.48, 0.016);
    }
    return;
  }
  if (cue === "hull-ending" || cue === "combined-ending") {
    creak(now);
    noise(now + 0.06, {
      duration: 0.68,
      attack: 0.015,
      volume: 0.23,
      pitch: [420, 75],
      resonance: 1.6,
    });
    noise(now + 0.38, {
      duration: 0.84,
      attack: 0.1,
      volume: 0.12,
      pitch: [950, 190],
      resonance: 0.95,
    });
    tone(now + 0.54, 73.42, 1.05, 0.052);
    if (cue === "combined-ending") {
      tone(now + 0.82, 109, 1.12, 0.034);
      noise(now + 0.6, {
        duration: 0.92,
        attack: 0.28,
        volume: 0.1,
        pitch: [2100, 360],
        resonance: 0.6,
      });
    }
    return;
  }
  if (cue === "cold-ending") {
    noise(now, {
      duration: 1.38,
      attack: 0.32,
      volume: 0.105,
      pitch: [1650, 270],
      resonance: 1.1,
    });
    for (const [i, hz] of [146.83, 110, 82.4].entries())
      tone(now + 0.22 + i * 0.36, hz, 1.12, 0.037);
    return;
  }
  if (
    cue === "victory" ||
    cue === "defeat" ||
    cue === "turn" ||
    cue === "signal"
  ) {
    const notes =
      cue === "victory"
        ? [130.81, 196, 261.63, 329.63]
        : cue === "defeat"
          ? [146.83, 110, 73.42]
          : cue === "signal"
            ? [330, 440]
            : [196, 294];
    notes.forEach((hz, i) => {
      const beat =
        now + i * (cue === "victory" || cue === "defeat" ? 0.31 : 0.13);
      if (cue === "victory" || cue === "defeat") {
        tone(beat, hz * 2.01, 0.85, 0.019);
        tone(beat, hz * 2.76, 0.52, 0.012);
      }
      tone(
        now + i * (cue === "victory" || cue === "defeat" ? 0.31 : 0.13),
        hz,
        cue === "victory" || cue === "defeat" ? 1.6 : 0.37,
        0.045,
      );
    });
    return;
  }
  if (cue === "approach" || cue === "reef") {
    const nearer = cue === "reef";
    tone(now, 147, 0.58, nearer ? 0.14 : 0.09);
    tone(now, 294, 0.42, 0.035);
    const answer = now + (nearer ? 0.75 : 0.48);
    tone(answer, 156, 0.47, 0.065);
    tone(answer, 269, 0.36, 0.033);
    return;
  }
  if (cue === "buoy-chain" || cue === "buoy-echo") {
    const chainFirst = cue === "buoy-chain";
    const chain = now + (chainFirst ? 0 : 0.55);
    const bell = now + (chainFirst ? 0.55 : 0);
    for (const beat of [chain, chain + 0.19])
      noise(beat, {
        duration: 0.16,
        attack: 0.007,
        volume: 0.35,
        pitch: [550, 180],
        resonance: 2.2,
      });
    tone(bell, 205, 0.68, 0.09);
    tone(bell, chainFirst ? 342 : 319, 0.48, 0.065);
    tone(bell, 527, 0.23, 0.035);
    return;
  }
  if (cue === "channel") {
    tone(now, 392, 0.34);
    tone(now + 0.14, 587, 0.48);
    return;
  }
  // These short responses are separate from the resource impacts and score.
  if (cue === "counter-tackle") {
    noise(now, {
      duration: 0.28,
      attack: 0.018,
      volume: 0.2,
      pitch: [1250, 510],
      resonance: 1.8,
      rope: true,
    });
    tone(now + 0.13, 271, 0.22, 0.04);
    return;
  }
  if (cue === "counter-missed") {
    noise(now, {
      duration: 0.33,
      attack: 0.045,
      volume: 0.12,
      pitch: [650, 140],
      resonance: 1.9,
    });
    tone(now + 0.08, 98, 0.35, 0.032);
    return;
  }
  if (cue === "maw-attack" || cue === "maw-release") {
    const strike = cue === "maw-attack";
    if (strike) creak(now);
    noise(now + (strike ? 0.02 : 0.12), {
      duration: strike ? 0.54 : 0.72,
      attack: strike ? 0.012 : 0.14,
      volume: strike ? 0.29 : 0.22,
      pitch: strike ? [420, 78] : [980, 210],
      resonance: 2.4,
    });
    tone(now + 0.11, strike ? 52 : 123, strike ? 0.45 : 0.32, 0.055);
    if (!strike)
      noise(now + 0.34, {
        duration: 0.44,
        attack: 0.065,
        volume: 0.11,
        pitch: [1650, 400],
        resonance: 0.7,
        rope: true,
      });
    return;
  }
  if (cue === "mimic-attack" || cue === "mimic-release") {
    const strike = cue === "mimic-attack";
    glass(now, 0.038);
    if (strike)
      noise(now + 0.32, {
        duration: 0.23,
        attack: 0.014,
        volume: 0.16,
        pitch: [3150, 190],
        resonance: 1.9,
      });
    else glass(now + 0.36, 0.014);
    noise(now, {
      duration: strike ? 0.42 : 0.79,
      attack: strike ? 0.075 : 0.16,
      volume: strike ? 0.22 : 0.12,
      pitch: strike ? [1700, 240] : [1140, 390],
      resonance: 1.6,
    });
    for (const [i, frequency] of (strike
      ? [376, 188, 89]
      : [376, 454, 577]
    ).entries())
      tone(
        now + i * 0.15,
        frequency,
        0.42,
        (strike ? 0.055 : 0.045) / (1 + i * 0.3),
      );
    return;
  }
  if (cue === "choir-attack" || cue === "choir-release") {
    const strike = cue === "choir-attack";
    noise(now, {
      duration: strike ? 0.75 : 0.9,
      attack: strike ? 0.06 : 0.18,
      volume: 0.19,
      pitch: strike ? [1350, 255] : [850, 120],
      resonance: 0.85,
    });
    for (const [i, frequency] of (strike
      ? [87, 131, 137]
      : [131, 196, 262]
    ).entries())
      tone(
        now + i * 0.09,
        frequency,
        strike ? 0.67 : 0.78,
        0.046 / (1 + i * 0.3),
      );
    return;
  }
  if (cue === "iron-maw") {
    noise(now, {
      duration: 0.8,
      attack: 0.06,
      volume: 0.27,
      pitch: [480, 90],
      resonance: 2.1,
    });
    creak(now + 0.14);
    creak(now + 0.44);
    tone(now + 0.23, 49, 0.65, 0.075);
    return;
  }
  if (cue === "lantern-mimic") {
    noise(now, {
      duration: 1.05,
      attack: 0.25,
      volume: 0.15,
      pitch: [1300, 420],
      resonance: 1.4,
    });
    glass(now + 0.15, 0.034);
    glass(now + 0.51, 0.026);
    tone(now + 0.15, 376, 0.76, 0.045);
    tone(now + 0.51, 401, 0.6, 0.035);
    tone(now + 0.51, 193, 0.83, 0.055);
    return;
  }
  if (cue === "drowned-choir") {
    noise(now, {
      duration: 1.2,
      attack: 0.28,
      volume: 0.12,
      pitch: [870, 190],
      resonance: 0.9,
    });
    for (const [pitch, offset] of [
      [87, 0],
      [131, 0.13],
      [137, 0.26],
    ] as const)
      tone(now + offset, pitch, 1.1, 0.045);
    return;
  }
  if (cue === "wake") {
    noise(now, {
      duration: 0.78,
      attack: 0.12,
      volume: 0.15,
      pitch: [610, 140],
      resonance: 0.7,
    });
    creak(now + 0.14);
    // The surf falls away before the knock under the raft.
    noise(now + 1.02, {
      duration: 0.35,
      attack: 0.006,
      volume: 0.42,
      pitch: [280, 80],
      resonance: 2,
    });
    tone(now + 1.02, 91, 0.27, 0.1);
    return;
  }
  if (cue === "wake-bell") {
    for (const [pitch, duration, volume] of [
      [186, 1.5, 0.09],
      [311, 0.85, 0.065],
      [435, 0.42, 0.04],
    ] as const)
      tone(now, pitch, duration, volume);
    tone(now + 0.54, 311, 0.7, 0.018);
    return;
  }
  if (cue === "undertow") {
    noise(now, {
      duration: 0.92,
      attack: 0.2,
      volume: 0.31,
      pitch: [270, 83],
      resonance: 1.9,
    });
    creak(now + 0.31);
    tone(now + 0.17, 59, 0.66, 0.09);
    return;
  }
  if (cue === "card") {
    noise(now, {
      duration: 0.09,
      attack: 0.005,
      volume: 0.22,
      pitch: [1100, 330],
      resonance: 1.1,
    });
    return;
  }
  if (cue === "rope") {
    creak(now);
    return;
  }
  noise(now, {
    duration: 0.14,
    attack: 0.006,
    volume: 0.34,
    pitch: [340, 85],
    resonance: 1.5,
  });
  tone(now, 122, 0.1);

  function creak(start: number) {
    noise(start, {
      duration: 0.4,
      attack: 0.09,
      volume: 0.23,
      pitch: [580, 190],
      resonance: 3,
      rope: true,
    });
  }

  function noise(
    start: number,
    {
      duration,
      attack,
      volume,
      pitch,
      resonance,
      rope,
    }: {
      duration: number;
      attack: number;
      volume: number;
      pitch: [number, number];
      resonance: number;
      rope?: boolean;
    },
  ) {
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    const rub = (2 * Math.PI * 45) / ctx.sampleRate;
    for (let i = 0; i < samples.length; i++) {
      const friction = rope ? 0.55 + 0.45 * Math.sin(i * rub) : 1;
      samples[i] = (2 * Math.random() - 1) * friction;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = resonance;
    filter.frequency.setValueAtTime(pitch[0], start);
    filter.frequency.exponentialRampToValueAtTime(pitch[1], start + duration);
    const gain = envelope(start, attack, duration, volume);
    source.connect(filter).connect(gain);
    source.addEventListener(
      "ended",
      () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      },
      { once: true },
    );
    source.start(start);
  }

  function envelope(
    start: number,
    attack: number,
    duration: number,
    volume: number,
  ) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(destination);
    return gain;
  }

  // The little metal bail strikes the glass, then the lure copies it.
  function glass(start: number, volume: number) {
    tone(start, 1393, 0.21, volume);
    tone(start + 0.009, 2286, 0.12, volume * 0.55);
    noise(start, {
      duration: 0.053,
      attack: 0.002,
      volume: volume * 2,
      pitch: [4700, 1800],
      resonance: 0.8,
    });
  }
  function tone(
    start: number,
    pitch: number,
    duration: number,
    volume = 0.075,
  ) {
    const sound = ctx.createOscillator();
    sound.frequency.value = pitch;
    const gain = envelope(start, 0.006, duration, volume);
    sound.connect(gain);
    sound.addEventListener(
      "ended",
      () => {
        sound.disconnect();
        gain.disconnect();
      },
      { once: true },
    );
    sound.start(start);
    sound.stop(start + duration);
  }
}

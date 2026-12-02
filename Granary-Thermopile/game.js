/**
 * Granary Thermopile - Industrial Grain Elevator, Cooling Embers & Thermopiles
 * ============================================================================
 * Core architecture:
 *   1. CONFIG, PALETTE, LEVELS & GAME_STATES : Constants, palette, 7 levels.
 *   2. AudioFeedback                         : Synthesized UI, jump & energy audio.
 *   3. InputManager                          : Keyboard & logical mouse tracking.
 *   4. CollisionUtils                        : Reusable AABB, one-way, slope & edge physics.
 *   5. Player                                : Industrial explorer & physics.
 *   6. CoolingEmber & Thermopile System      : CoolingEmber, Thermopile, BumperWall, EnergyPulse.
 *   7. GameState                             : State, progress & settings.
 *   8. DrawUtils                             : Cartoon/pixel Canvas helpers.
 *   9. Environment Objects                   : Silos, platforms, chutes, belts.
 *  10. EnvironmentScene                      : Multi-layer grain elevator & colliders.
 *  11. Renderer                              : HiDPI canvas scaling & HUD.
 *  12. MenuController                        : Main menu & sub-screen router.
 *  13. Game                                  : requestAnimationFrame() loop.
 */

"use strict";

/* --------------------------------------------------------------------------
   1. Configuration, Art Palette & Constants
   -------------------------------------------------------------------------- */

const CONFIG = Object.freeze({
  GAME_TITLE: "Granary Thermopile",
  SUBTITLE: "Industrial Grain Elevator",
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,
  MAX_DELTA_SECONDS: 0.05,
  COLORS: Object.freeze({
    // Deep industrial atmosphere
    skyTop: "#141013",
    skyMid: "#241916",
    skyHorizon: "#3b2619",
    farSilhouette: "#1a1414",
    midSilhouette: "#231b19",

    // Dark metallic machinery
    metalOutline: "#0d0e11",
    metalDark: "#1f242b",
    metalMid: "#303843",
    metalLight: "#475363",
    metalHighlight: "#67768a",

    // Warm industrial timber
    woodOutline: "#1c1008",
    woodDark: "#462815",
    woodMid: "#693e22",
    woodLight: "#8b5632",
    woodTrim: "#ad7044",

    // Golden grain & warm sunlight
    grainDark: "#9f6c1c",
    grainMid: "#d4982c",
    grainBright: "#f3c556",
    grainGlow: "#ffe28a",

    // Burlap & storage equipment
    sackShadow: "#6e5638",
    sackMid: "#9c7d54",
    sackLight: "#bea073",

    // Glowing orange thermopile energy
    energyDeep: "#a62d08",
    energyCore: "#ff6614",
    energyBright: "#ff9d3b",
    energyHot: "#ffe39c",

    // UI & text
    textPrimary: "#f6ecdc",
    textMuted: "#bea992",
    overlayBg: "rgba(11, 9, 8, 0.64)",
    hudBg: "rgba(18, 14, 12, 0.84)",
    hudBorder: "rgba(243, 197, 86, 0.42)",
  }),
});

const GAME_STATES = Object.freeze({
  TITLE: "title",
  MAIN_MENU: "main_menu",
  LEVEL_SELECTION: "level_selection",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  GAME_OVER: "gameover",
  FINAL_VICTORY: "final_victory",
});

const LEVELS = Object.freeze([
  {
    number: 1,
    name: "THE FIRST SPARK",
    difficulty: "Beginner",
    description: "Tutorial: Explore the room, ignite one Cooling Ember, align a bumper wall, and unlock the exit door.",
    sector: "THE FIRST SPARK • Beginner",
    rewardBadge: "Spark Ignition License",
    spawn: { x: 220, y: 608 },
    doors: [
      { x: 1035, y: 608, label: "EXIT-01", requiredThermopiles: [0] },
    ],
  },
  {
    number: 2,
    name: "THE REBOUND CHALLENGE",
    difficulty: "Beginner",
    description: "Complicated chute storage room: link angled bumper walls along a longer path to charge the Thermopile.",
    sector: "THE REBOUND CHALLENGE • Beginner",
    rewardBadge: "Dual-Rebound Calibration",
    spawn: { x: 110, y: 608 },
    doors: [
      { x: 1165, y: 608, label: "EXIT-02", requiredThermopiles: [0] },
    ],
  },
  {
    number: 3,
    name: "THE SILO PASSAGE",
    difficulty: "Easy",
    description: "Terraced silo passage: climb multi-tier chutes, align multiple bumper walls, and charge dual thermopiles.",
    sector: "THE SILO PASSAGE • Easy",
    rewardBadge: "Silo Passage Clearance",
    spawn: { x: 105, y: 608 },
    doors: [
      { x: 1170, y: 608, label: "EXIT-03", requiredThermopiles: [0, 1] },
    ],
  },
  {
    number: 4,
    name: "THE HOPPER HAZARD",
    difficulty: "Easy",
    description: "Clogged auger sector: avoid jammed hopper machinery, rebound heat pulses cleanly, and charge dual thermopiles.",
    sector: "THE HOPPER HAZARD • Easy",
    rewardBadge: "Auger Hazard Shield",
    spawn: { x: 88, y: 608 },
    doors: [
      { x: 1170, y: 608, label: "EXIT-04", requiredThermopiles: [0, 1] },
    ],
  },
  {
    number: 5,
    name: "THE MOVING MACHINERY",
    difficulty: "Moderate",
    description: "Active auger sector: avoid cycling clogged hoppers, time rebounds past moving barriers, and charge all 3 thermopiles.",
    sector: "THE MOVING MACHINERY • Moderate",
    rewardBadge: "Conveyor Timing Seal",
    spawn: { x: 96, y: 608 },
    doors: [
      { x: 1170, y: 608, label: "EXIT-05", requiredThermopiles: [0, 1, 2] },
    ],
  },
  {
    number: 6,
    name: "THE THERMAL MAZE",
    difficulty: "Moderate",
    description: "Thermal conduit labyrinth: navigate around the central baffle pillar and cycling hoppers, charge arrays sequentially, and solve the 3-bounce vault puzzle.",
    sector: "THE THERMAL MAZE • Moderate",
    rewardBadge: "Thermal Maze Key",
    spawn: { x: 84, y: 608 },
    doors: [
      { x: 1170, y: 608, label: "EXIT-06", requiredThermopiles: [0, 1, 2] },
    ],
  },
  {
    number: 7,
    name: "THE FINAL HARVEST",
    difficulty: "Final Challenge",
    description: "Grand finale: master timed hopper barriers, sequential thermopiles, and multi-bounce vault circuits to unlock the Vault Gate.",
    sector: "THE FINAL HARVEST • Final Challenge",
    rewardBadge: "Granary Master Crown",
    spawn: { x: 86, y: 608 },
    doors: [
      { x: 1152, y: 608, width: 78, height: 118, label: "VAULT-GATE", requiredThermopiles: [0, 1, 2] },
    ],
  },
]);

const STORAGE_KEYS = Object.freeze({
  PROGRESS: "granaryThermopile_progress_v1",
  SETTINGS: "granaryThermopile_settings_v1",
});

/* --------------------------------------------------------------------------
   2. Synthesized Music & Sound Effects Engine (Web Audio API)
   -------------------------------------------------------------------------- */

/**
 * Procedural Web Audio synthesizer delivering background music and full
 * gameplay sound effects (footsteps, jump, ember, rebound, thermopile, door, hopper, completion).
 */
class AudioFeedback {
  constructor(getSettings) {
    this.getSettings = getSettings;
    this.ctx = null;
    this._noiseBuffer = null;
    this._musicMasterGain = null;
    this._musicStep = 0;
    this._musicTimer = 0;
    this.musicActive = false;
    this.userInteracted = false;
    this.sfxLog = [];
  }

  _recordSfx(name) {
    this.sfxLog.push(name);
    if (this.sfxLog.length > 30) {
      this.sfxLog.shift();
    }
  }

  _ensureContext() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this._musicMasterGain) {
      this._musicMasterGain = this.ctx.createGain();
      this._musicMasterGain.gain.value = 0;
      this._musicMasterGain.connect(this.ctx.destination);
    }
    if (this.ctx && !this._noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this._noiseBuffer = buf;
    }
    return this.ctx;
  }

  markUserGesture() {
    this.userInteracted = true;
    this._ensureContext();
  }

  _playTone(freq, duration, type = "triangle", gainMultiplier = 0.08, endFreq = null, delay = 0, filterHz = null) {
    const settings = this.getSettings();
    if (!settings.sfxEnabled || settings.volume <= 0) {
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const volume = (settings.volume / 100) * gainMultiplier;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, volume), startTime + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (filterHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterHz, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  _playNoise(duration, gainMultiplier = 0.04, filterType = "bandpass", filterHz = 900, delay = 0) {
    const settings = this.getSettings();
    if (!settings.sfxEnabled || settings.volume <= 0) {
      return;
    }
    const ctx = this._ensureContext();
    if (!ctx || !this._noiseBuffer) return;

    const startTime = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterHz, startTime);
    filter.Q.setValueAtTime(1.4, startTime);

    const gain = ctx.createGain();
    const volume = (settings.volume / 100) * gainMultiplier;
    gain.gain.setValueAtTime(Math.max(0.0001, volume), startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  /** Updates procedural industrial background music each frame cleanly. */
  updateMusic(dt, state) {
    const settings = this.getSettings();
    const shouldPlay = Boolean(settings.musicEnabled && settings.volume > 0 && this.userInteracted);

    if (!shouldPlay) {
      if (this._musicMasterGain && this.ctx) {
        this._musicMasterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      this.musicActive = false;
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx || !this._musicMasterGain) return;

    const modeScale = state && state.mode === GAME_STATES.PLAYING ? 0.16 : 0.08;
    const targetGain = (settings.volume / 100) * modeScale;
    this._musicMasterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.12);
    this.musicActive = true;

    this._musicTimer -= dt;
    if (this._musicTimer > 0) return;
    this._musicTimer = state && state.currentLevel === 7 ? 0.34 : 0.42;

    const step = this._musicStep % 16;
    this._musicStep += 1;

    const isFinale = state && state.currentLevel === 7;
    const bassSeq = isFinale
      ? [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98]
      : [110, 110, 146.83, 130.81, 98, 98, 130.81, 146.83];
    const leadSeq = isFinale
      ? [440, 523.25, 659.25, 587.33, 440, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 587.33]
      : [220, 261.63, 329.63, 392, 440, 392, 329.63, 293.66, 220, 293.66, 329.63, 440, 392, 329.63, 261.63, 293.66];

    const now = ctx.currentTime;

    // Warm deep bass pulse every 2 beats
    if (step % 2 === 0) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(360, now);
      bassOsc.type = "triangle";
      bassOsc.frequency.setValueAtTime(bassSeq[Math.floor(step / 2) % bassSeq.length], now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      bassOsc.connect(lp);
      lp.connect(bassGain);
      bassGain.connect(this._musicMasterGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.68);
    }

    // Soft glowing thermocouple bell pluck on main notes
    if (step % 2 === 0 || (isFinale && step % 4 === 3)) {
      const bellOsc = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bellOsc.type = "sine";
      bellOsc.frequency.setValueAtTime(leadSeq[step], now);
      bellGain.gain.setValueAtTime(0.0001, now);
      bellGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      bellOsc.connect(bellGain);
      bellGain.connect(this._musicMasterGain);
      bellOsc.start(now);
      bellOsc.stop(now + 0.38);
    }
  }

  playHover() {
    this._recordSfx("hover");
    this._playTone(340, 0.045, "sine", 0.035, 420);
  }

  playClick() {
    this._recordSfx("click");
    this._playTone(260, 0.075, "triangle", 0.09, 170);
  }

  playStart() {
    this._recordSfx("start");
    this._playTone(290, 0.14, "triangle", 0.1, 520);
  }

  playWalkStep(stepIndex = 0, onMetal = false) {
    this._recordSfx("walk");
    const pitchMod = stepIndex % 2 === 0 ? 1.0 : 0.92;
    this._playTone((onMetal ? 145 : 96) * pitchMod, 0.045, "triangle", 0.035, 58, 0, 420);
    this._playNoise(0.04, 0.02, "bandpass", onMetal ? 1400 : 750);
  }

  playUnlock() {
    this._recordSfx("unlock");
    this._playTone(440, 0.16, "triangle", 0.11, 660);
    this._playTone(660, 0.22, "sine", 0.1, 880, 0.095);
  }

  playJump() {
    this._recordSfx("jump");
    this._playTone(205, 0.12, "triangle", 0.068, 430);
    this._playTone(310, 0.09, "sine", 0.035, 560, 0.02);
  }

  playLand() {
    this._recordSfx("land");
    this._playTone(132, 0.08, "sine", 0.06, 62);
    this._playNoise(0.055, 0.028, "lowpass", 650);
  }

  playEmberActivate() {
    this._recordSfx("ember");
    this._playTone(320, 0.16, "triangle", 0.1, 660);
    this._playTone(540, 0.16, "sine", 0.08, 810, 0.045);
    this._playNoise(0.14, 0.045, "bandpass", 1500);
  }

  playBumperHit(reboundCount = 1) {
    this._recordSfx("rebound");
    const base = 520 + Math.min(5, reboundCount - 1) * 85;
    this._playTone(base, 0.1, "sine", 0.085, base + 260);
    this._playTone(base * 1.5, 0.08, "triangle", 0.045, base * 1.8, 0.015);
  }

  playArrayCharge(isFullyCharged = false) {
    this._recordSfx(isFullyCharged ? "thermopile_full" : "thermopile_charge");
    this._playTone(420, 0.18, "triangle", 0.1, 840);
    this._playTone(680, 0.22, "sine", 0.085, 1020, 0.07);
    if (isFullyCharged) {
      this._playTone(523.25, 0.14, "triangle", 0.08, 659.25, 0.12);
      this._playTone(783.99, 0.26, "sine", 0.1, 1046.5, 0.21);
    }
  }

  playDirectReject() {
    this._recordSfx("reject");
    this._playTone(170, 0.14, "sawtooth", 0.06, 110, 0, 720);
  }

  playAlignTick() {
    this._recordSfx("align");
    this._playTone(480, 0.03, "square", 0.024, 520, 0, 1400);
  }

  playDoorUnlock() {
    this._recordSfx("door_unlock");
    this._playNoise(0.16, 0.04, "bandpass", 1100);
    this._playTone(115, 0.14, "triangle", 0.09, 72);
    this._playTone(330, 0.15, "triangle", 0.095, 495, 0.08);
    this._playTone(660, 0.25, "sine", 0.11, 880, 0.18);
  }

  playHopperWarning() {
    this._recordSfx("hopper_warn");
    this._playTone(740, 0.06, "square", 0.03, 620, 0, 1600);
    this._playTone(740, 0.06, "square", 0.03, 620, 0.09, 1600);
  }

  playHopperMove() {
    this._recordSfx("hopper_move");
    this._playTone(135, 0.18, "sawtooth", 0.04, 92, 0, 420);
    this._playNoise(0.14, 0.025, "lowpass", 520);
  }

  playHazardHit() {
    this._recordSfx("hazard");
    this._playTone(150, 0.16, "sawtooth", 0.1, 75, 0, 820);
    this._playTone(115, 0.22, "square", 0.08, 65, 0.075, 700);
  }

  playLevelComplete(isGrandFinale = false) {
    this._recordSfx(isGrandFinale ? "grand_victory" : "level_complete");
    const notes = isGrandFinale
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this._playTone(n, i === notes.length - 1 ? 0.36 : 0.15, "triangle", 0.1, n * 1.02, i * 0.09);
    });
  }
}

/* --------------------------------------------------------------------------
   3. Input Manager (Keyboard & Canvas Pointer)
   -------------------------------------------------------------------------- */

/**
 * Tracks active keyboard keys, single-frame presses, and logical pointer state.
 */
class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.keysPressed = new Set();
    this.canvas = null;
    this.pointer = {
      x: CONFIG.LOGICAL_WIDTH * 0.5,
      y: CONFIG.LOGICAL_HEIGHT * 0.5,
      down: false,
      justPressed: false,
      justReleased: false,
      wheelDelta: 0,
      inside: false,
    };

    this._onKeyDown = (event) => {
      const code = event.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        event.preventDefault();
      }
      if (!this.keysDown.has(code)) {
        this.keysPressed.add(code);
      }
      this.keysDown.add(code);
    };

    this._onKeyUp = (event) => {
      this.keysDown.delete(event.code);
    };

    this._onBlur = () => {
      this.keysDown.clear();
      this.keysPressed.clear();
      this.pointer.down = false;
    };

    this._updatePointerPos = (event) => {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH;
      this.pointer.y = ((event.clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT;
      this.pointer.inside = true;
    };

    this._onMouseMove = (event) => this._updatePointerPos(event);
    this._onMouseDown = (event) => {
      if (event.button !== 0) return;
      this._updatePointerPos(event);
      this.pointer.down = true;
      this.pointer.justPressed = true;
    };
    this._onMouseUp = (event) => {
      if (event.button !== 0) return;
      this._updatePointerPos(event);
      this.pointer.down = false;
      this.pointer.justReleased = true;
    };
    this._onMouseLeave = () => {
      this.pointer.inside = false;
    };
    this._onWheel = (event) => {
      this._updatePointerPos(event);
      this.pointer.wheelDelta += Math.sign(event.deltaY);
      event.preventDefault();
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
    window.addEventListener("mouseup", this._onMouseUp);
  }

  /** Attaches logical pointer listeners to the game canvas element. */
  attachCanvas(canvas) {
    if (this.canvas === canvas) return;
    this.canvas = canvas;
    canvas.addEventListener("mousemove", this._onMouseMove);
    canvas.addEventListener("mousedown", this._onMouseDown);
    canvas.addEventListener("mouseleave", this._onMouseLeave);
    canvas.addEventListener("wheel", this._onWheel, { passive: false });
  }

  /** Returns true while the given key code is held down. */
  isDown(code) {
    return this.keysDown.has(code);
  }

  /** Returns true only on the frame the given key code was pressed. */
  wasPressed(code) {
    return this.keysPressed.has(code);
  }

  /** Clears single-frame pressed keys and pointer triggers at frame end. */
  endFrame() {
    this.keysPressed.clear();
    this.pointer.justPressed = false;
    this.pointer.justReleased = false;
    this.pointer.wheelDelta = 0;
  }

  /** Removes attached event listeners if the game instance is torn down. */
  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    window.removeEventListener("mouseup", this._onMouseUp);
    if (this.canvas) {
      this.canvas.removeEventListener("mousemove", this._onMouseMove);
      this.canvas.removeEventListener("mousedown", this._onMouseDown);
      this.canvas.removeEventListener("mouseleave", this._onMouseLeave);
      this.canvas.removeEventListener("wheel", this._onWheel);
    }
  }
}

/* --------------------------------------------------------------------------
   4. Reusable Platform & Collision Detection System
   -------------------------------------------------------------------------- */

const CollisionUtils = {
  /**
   * Creates a normalized collider rectangle with explicit edge metadata.
   */
  createRect(x, y, width, height, meta = {}) {
    return {
      x,
      y,
      width,
      height,
      left: x,
      right: x + width,
      top: y,
      bottom: y + height,
      ...meta,
    };
  },

  /**
   * Creates a sloped grain-chute collider ordered left-to-right.
   */
  createSlope(x1, y1, x2, y2, meta = {}) {
    const leftToRight = x1 <= x2;
    return {
      x1: leftToRight ? x1 : x2,
      y1: leftToRight ? y1 : y2,
      x2: leftToRight ? x2 : x1,
      y2: leftToRight ? y2 : y1,
      left: Math.min(x1, x2),
      right: Math.max(x1, x2),
      ...meta,
    };
  },

  /**
   * Computes a foot-anchored AABB for the player character.
   */
  getPlayerRect(x, y, halfWidth, height) {
    return {
      x: x - halfWidth,
      y: y - height,
      width: halfWidth * 2,
      height,
      left: x - halfWidth,
      right: x + halfWidth,
      top: y - height,
      bottom: y,
    };
  },

  /**
   * Computes the horizontal span of the player's boots for ledge/platform support.
   */
  getFootSpan(player) {
    const footHalf = player.footHalfWidth ?? player.halfWidth * 0.78;
    return {
      left: player.x - footHalf,
      right: player.x + footHalf,
      width: footHalf * 2,
    };
  },

  /**
   * Standard Axis-Aligned Bounding Box intersection check.
   */
  aabbIntersects(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  },

  /**
   * Resolves horizontal player collisions against solid walls and structures.
   */
  resolveHorizontalSolids(player, solids) {
    let hitLeft = false;
    let hitRight = false;

    for (const box of solids) {
      if (box.kind === "ground") {
        continue;
      }

      const rect = this.getPlayerRect(player.x, player.y, player.halfWidth, player.height);
      if (!this.aabbIntersects(rect, box)) {
        continue;
      }

      const overlapLeft = rect.right - box.left;
      const overlapRight = box.right - rect.left;

      if (overlapLeft < overlapRight) {
        player.x = box.left - player.halfWidth;
        if (player.vx > 0) player.vx = 0;
        hitRight = true;
      } else {
        player.x = box.right + player.halfWidth;
        if (player.vx < 0) player.vx = 0;
        hitLeft = true;
      }
    }

    return { hitLeft, hitRight, hitWall: hitLeft || hitRight };
  },

  /**
   * Resolves vertical player collisions against solid ground, ceilings, and walls.
   */
  resolveVerticalSolids(player, prevY, solids) {
    let landedSurface = null;
    let hitCeiling = false;
    const prevTop = prevY - player.height;

    for (const box of solids) {
      const rect = this.getPlayerRect(player.x, player.y, player.halfWidth, player.height);
      if (!this.aabbIntersects(rect, box)) {
        continue;
      }

      if (player.vy >= 0 && prevY <= box.top + 8) {
        if (!landedSurface || box.top < landedSurface.y) {
          landedSurface = {
            kind: box.kind || "solid",
            label: box.label || "Solid Surface",
            y: box.top,
            left: box.left,
            right: box.right,
            isSlope: false,
          };
        }
      } else if (player.vy < 0 && prevTop >= box.bottom - 8) {
        player.y = box.bottom + player.height;
        player.vy = 0;
        hitCeiling = true;
      } else {
        // Fallback minimum penetration push to prevent tunneling
        const pushUp = rect.bottom - box.top;
        const pushDown = box.bottom - rect.top;
        if (pushUp <= pushDown) {
          if (!landedSurface || box.top < landedSurface.y) {
            landedSurface = {
              kind: box.kind || "solid",
              label: box.label || "Solid Surface",
              y: box.top,
              left: box.left,
              right: box.right,
              isSlope: false,
            };
          }
        } else {
          player.y = box.bottom + player.height;
          if (player.vy < 0) player.vy = 0;
          hitCeiling = true;
        }
      }
    }

    return { landedSurface, hitCeiling };
  },

  /**
   * Resolves top-down landing onto one-way elevated grain platforms & terraced floors.
   */
  resolveOneWaySurfaces(player, prevY, surfaces) {
    if (player.vy < 0) {
      return null;
    }

    const foot = this.getFootSpan(player);
    let best = null;

    for (const s of surfaces) {
      const overlapsX = foot.right > s.left && foot.left < s.right;
      if (!overlapsX) continue;

      if (prevY <= s.top + 6 && player.y >= s.top) {
        if (!best || s.top < best.y) {
          best = {
            kind: s.kind || "platform",
            label: s.label || "Elevated Platform",
            y: s.top,
            left: s.left,
            right: s.right,
            isSlope: false,
          };
        }
      }
    }

    return best;
  },

  /**
   * Computes surface Y at horizontal position x along a sloped grain chute.
   */
  getSlopeYAtX(chute, x) {
    const span = chute.x2 - chute.x1;
    if (span <= 0) return chute.y1;
    const t = Math.max(0, Math.min(1, (x - chute.x1) / span));
    return chute.y1 + (chute.y2 - chute.y1) * t;
  },

  /**
   * Resolves landing and smooth traversal along sloped grain chute structures.
   */
  resolveSlopeChutes(player, prevY, chutes, wasOnSlope) {
    if (player.vy < 0 || !chutes || chutes.length === 0) {
      return null;
    }

    const foot = this.getFootSpan(player);
    let best = null;

    for (const chute of chutes) {
      const overlapsX = foot.right > chute.left && foot.left < chute.right;
      if (!overlapsX) continue;

      const clampedX = Math.max(chute.x1, Math.min(chute.x2, player.x));
      const slopeY = this.getSlopeYAtX(chute, clampedX);
      const stepTolerance = wasOnSlope ? 14 : 8;

      if (prevY <= slopeY + stepTolerance && player.y >= slopeY - (wasOnSlope ? 10 : 0)) {
        if (!best || slopeY < best.y) {
          best = {
            kind: chute.kind || "chute",
            label: chute.label || "Grain Chute",
            y: slopeY,
            left: chute.left,
            right: chute.right,
            isSlope: true,
          };
        }
      }
    }

    return best;
  },

  /**
   * Detects whether the grounded player is near the left or right edge of a platform.
   */
  detectPlatformEdge(player, surface, edgeThreshold = 8) {
    if (!surface) {
      return { onSurface: false, nearLeftEdge: false, nearRightEdge: false, surfaceKind: "air" };
    }

    const foot = this.getFootSpan(player);
    return {
      onSurface: true,
      nearLeftEdge: foot.left - surface.left <= edgeThreshold,
      nearRightEdge: surface.right - foot.right <= edgeThreshold,
      surfaceKind: surface.kind,
      label: surface.label,
    };
  },

  /**
   * Finds the highest surface directly beneath the player for drop-shadow projection.
   */
  findSurfaceBelow(player, colliders, floorY) {
    const foot = this.getFootSpan(player);
    let closestY = floorY;

    const flatSurfaces = [...colliders.solids, ...colliders.oneWayPlatforms];
    for (const s of flatSurfaces) {
      if (s.kind === "wall") continue;
      if (foot.right > s.left && foot.left < s.right && s.top >= player.y - 2 && s.top < closestY) {
        closestY = s.top;
      }
    }

    for (const c of colliders.chutes) {
      if (foot.right > c.left && foot.left < c.right) {
        const clampedX = Math.max(c.x1, Math.min(c.x2, player.x));
        const sy = this.getSlopeYAtX(c, clampedX);
        if (sy >= player.y - 4 && sy < closestY) {
          closestY = sy;
        }
      }
    }

    return closestY;
  },

  /**
   * Final safety guard clamping the player inside the playable hall boundaries.
   */
  clampPlayableBounds(player, bounds) {
    if (player.x - player.halfWidth < bounds.minX) {
      player.x = bounds.minX + player.halfWidth;
      if (player.vx < 0) player.vx = 0;
    } else if (player.x + player.halfWidth > bounds.maxX) {
      player.x = bounds.maxX - player.halfWidth;
      if (player.vx > 0) player.vx = 0;
    }

    if (player.y - player.height < bounds.minY) {
      player.y = bounds.minY + player.height;
      if (player.vy < 0) player.vy = 0;
    }

    if (player.y > bounds.floorY) {
      player.y = bounds.floorY;
      if (player.vy > 0) player.vy = 0;
      player.onGround = true;
    }
  },
};

/* --------------------------------------------------------------------------
   5. Reusable Player Character (Industrial Explorer)
   -------------------------------------------------------------------------- */

/**
 * Side-view 2D industrial explorer wearing a safety helmet, work clothes,
 * sturdy boots, and a small utility backpack, with full platformer physics
 * and idle/walk/jump/land animations.
 */
class Player {
  /**
   * @param {number} x - Initial horizontal center position.
   * @param {number} y - Initial foot baseline Y position.
   */
  constructor(x = CONFIG.LOGICAL_WIDTH * 0.5, y = 608) {
    this.width = 28;
    this.height = 56;
    this.halfWidth = this.width * 0.5;
    this.footHalfWidth = this.halfWidth * 0.78;

    // Physics parameters
    this.maxSpeed = 285;
    this.groundAccel = 2200;
    this.groundFriction = 2600;
    this.airAccel = 1550;
    this.airDrag = 600;
    this.gravity = 1420;
    this.fallGravityScale = 1.24;
    this.maxFallSpeed = 840;
    this.jumpVelocity = -720;

    this.maxLives = 3;
    this.lives = this.maxLives;
    this.lifeLossFlash = 0;
    this.reset(x, y);
  }

  /** Resets position, velocity, collision state, and animation timers. */
  reset(x = CONFIG.LOGICAL_WIDTH * 0.5, y = 608, resetLives = true) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = true;
    this.onSlope = false;
    this.currentSurface = null;
    this.edgeState = { onSurface: true, nearLeftEdge: false, nearRightEdge: false, surfaceKind: "ground" };

    // Responsive jump helpers (coyote time & jump input buffer)
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;

    // Animation state machine ("idle" | "walk" | "jump" | "land")
    this.animState = "idle";
    this.animTime = 0;
    this.walkPhase = 0;
    this.landTimer = 0;
    this.blinkTimer = 2.8;
    this.scaleX = 1;
    this.scaleY = 1;
    this.shadowY = y;

    // Lightweight footstep / jump / landing dust puffs
    this.dustPuffs = [];

    // Hazard damage / respawn feedback timers
    this.damageFlash = 0;
    this.invulnTimer = 0;
    this.damageCount = 0;
    if (resetLives) {
      this.lives = this.maxLives;
    }
    this.lifeLossFlash = 0;
  }

  /** Applies hazard damage flash & brief invulnerability, decrements lives, and optionally respawns to safety. */
  takeHazardDamage(respawnX = null, respawnY = null) {
    this.damageCount += 1;
    this.lives = Math.max(0, (this.lives ?? this.maxLives) - 1);
    this.damageFlash = 1.0;
    this.lifeLossFlash = 1.0;
    this.invulnTimer = 1.1;
    if (respawnX !== null && respawnY !== null) {
      this.x = respawnX;
      this.y = respawnY;
      this.vx = 0;
      this.vy = 0;
      this.onGround = true;
      this.onSlope = false;
      this.currentSurface = null;
      this.scaleX = 1.18;
      this.scaleY = 0.84;
    }
  }

  get centerY() {
    return this.y - this.height * 0.5;
  }

  /**
   * Updates movement, gravity, separated-axis collisions, edge detection, and animations.
   * @param {number} dt
   * @param {InputManager} input
   * @param {{solids:Array, oneWayPlatforms:Array, chutes:Array}} colliders
   * @param {{minX:number,maxX:number,minY:number,floorY:number}} bounds
   * @param {AudioFeedback} [audio]
   */
  update(dt, input, colliders, bounds, audio = null) {
    this.animTime += dt;
    this._updateDust(dt);
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    }
    if (this.lifeLossFlash > 0) {
      this.lifeLossFlash = Math.max(0, this.lifeLossFlash - dt * 1.4);
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Blink countdown
    this.blinkTimer -= dt;
    if (this.blinkTimer <= -0.11) {
      this.blinkTimer = 2.6 + Math.random() * 2.2;
    }

    // Read horizontal input (A / Left, D / Right)
    let moveDir = 0;
    if (input.isDown("KeyA") || input.isDown("ArrowLeft")) moveDir -= 1;
    if (input.isDown("KeyD") || input.isDown("ArrowRight")) moveDir += 1;

    if (moveDir !== 0) {
      this.facing = moveDir;
    }

    // Smooth horizontal acceleration & deceleration
    const accel = this.onGround ? this.groundAccel : this.airAccel;
    const decel = this.onGround ? this.groundFriction : this.airDrag;

    if (moveDir !== 0) {
      this.vx += moveDir * accel * dt;
      this.vx = Math.max(-this.maxSpeed, Math.min(this.maxSpeed, this.vx));
    } else if (this.vx !== 0) {
      const sign = Math.sign(this.vx);
      const nextVx = this.vx - sign * decel * dt;
      this.vx = Math.sign(nextVx) !== sign ? 0 : nextVx;
    }

    // Jump buffering (W / Up Arrow / Spacebar)
    const jumpPressed =
      input.wasPressed("KeyW") || input.wasPressed("ArrowUp") || input.wasPressed("Space");
    const jumpHeld =
      input.isDown("KeyW") || input.isDown("ArrowUp") || input.isDown("Space");

    if (jumpPressed) {
      this.jumpBufferTimer = 0.1;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.onGround) {
      this.coyoteTimer = 0.09;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Drop-through on elevated terraces, platforms, and chutes via S / ArrowDown
    if (this.dropThroughTimer > 0) {
      this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    }
    const dropPressed = input.wasPressed("KeyS") || input.wasPressed("ArrowDown");
    if (dropPressed && this.onGround && this.y < bounds.floorY - 2) {
      this.dropThroughTimer = 0.2;
      this.onGround = false;
      this.onSlope = false;
      this.coyoteTimer = 0;
      this.y += 4;
    }

    // Execute buffered jump if grounded or within coyote window
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = this.jumpVelocity;
      this.onGround = false;
      this.onSlope = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landTimer = 0;
      this.scaleX = 0.84;
      this.scaleY = 1.18;
      this._spawnDust(this.x, this.y, 5);
      if (audio) audio.playJump();
    }

    // Variable jump height when releasing jump early while ascending
    if (!jumpHeld && this.vy < -240) {
      this.vy *= Math.pow(0.25, dt * 8);
    }

    // Apply gravity
    const gravScale = this.vy > 0 ? this.fallGravityScale : 1;
    this.vy = Math.min(this.maxFallSpeed, this.vy + this.gravity * gravScale * dt);

    // 1) Horizontal axis step + solid wall collision resolution
    const prevY = this.y;
    const wasOnGround = this.onGround;
    const wasOnSlope = this.onSlope;

    this.x += this.vx * dt;
    CollisionUtils.resolveHorizontalSolids(this, colliders.solids);

    // 2) Vertical axis step + solid, one-way platform, and sloped chute collisions
    this.y += this.vy * dt;
    const verticalSolid = CollisionUtils.resolveVerticalSolids(this, prevY, colliders.solids);
    let landedSurface = verticalSolid.landedSurface;

    if (this.vy >= 0 && this.dropThroughTimer <= 0) {
      const oneWayHit = CollisionUtils.resolveOneWaySurfaces(this, prevY, colliders.oneWayPlatforms);
      if (oneWayHit && (!landedSurface || oneWayHit.y < landedSurface.y)) {
        landedSurface = oneWayHit;
      }

      const chuteHit = CollisionUtils.resolveSlopeChutes(this, prevY, colliders.chutes, wasOnSlope);
      if (chuteHit && (!landedSurface || chuteHit.y <= landedSurface.y + 4)) {
        landedSurface = chuteHit;
      }
    }

    if (landedSurface !== null) {
      const impactSpeed = this.vy;
      this.y = landedSurface.y;
      this.vy = 0;
      this.onGround = true;
      this.onSlope = Boolean(landedSurface.isSlope);
      this.currentSurface = landedSurface;

      if (!wasOnGround && impactSpeed > 140) {
        this.landTimer = 0.15;
        this.scaleX = 1.24;
        this.scaleY = 0.78;
        this._spawnDust(this.x, this.y, 6);
        if (audio) audio.playLand();
      }
    } else {
      this.onGround = false;
      this.onSlope = false;
      this.currentSurface = null;
    }

    // 4) Final outer playable area boundary guard
    CollisionUtils.clampPlayableBounds(this, bounds);

    // 5) Platform edge detection & shadow projection
    this.edgeState = CollisionUtils.detectPlatformEdge(this, this.currentSurface);
    this.shadowY = CollisionUtils.findSurfaceBelow(this, colliders, bounds.floorY);

    // 6) Animation state & squash-and-stretch recovery + rhythmic footstep audio/dust
    this._updateAnimationState(dt, audio);
  }

  _updateAnimationState(dt, audio = null) {
    const recovery = Math.min(1, dt * 14);
    this.scaleX += (1 - this.scaleX) * recovery;
    this.scaleY += (1 - this.scaleY) * recovery;

    if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    if (!this.onGround) {
      this.animState = "jump";
      return;
    }

    if (this.landTimer > 0) {
      this.animState = "land";
      return;
    }

    if (Math.abs(this.vx) > 18) {
      this.animState = "walk";
      const prevStep = Math.floor(this.walkPhase / Math.PI);
      this.walkPhase += (Math.abs(this.vx) / this.maxSpeed) * dt * 13.5;
      const nextStep = Math.floor(this.walkPhase / Math.PI);
      if (nextStep !== prevStep) {
        this._spawnDust(this.x - this.facing * 5, this.y, 2);
        if (audio) {
          const onMetal = Boolean(
            this.currentSurface &&
            (this.currentSurface.kind === "terrace" || this.currentSurface.kind === "elevated")
          );
          audio.playWalkStep(nextStep, onMetal);
        }
      }
    } else {
      this.animState = "idle";
      this.walkPhase = 0;
    }
  }

  _spawnDust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      this.dustPuffs.push({
        x: x + side * (4 + Math.random() * 6),
        y: y - 2 - Math.random() * 4,
        vx: side * (22 + Math.random() * 38),
        vy: -(12 + Math.random() * 26),
        life: 0.28 + Math.random() * 0.14,
        maxLife: 0.42,
        size: 3 + Math.random() * 3,
      });
    }
  }

  _updateDust(dt) {
    for (let i = this.dustPuffs.length - 1; i >= 0; i -= 1) {
      const d = this.dustPuffs[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 40 * dt;
      d.life -= dt;
      if (d.life <= 0) {
        this.dustPuffs.splice(i, 1);
      }
    }
  }

  /**
   * Renders the industrial explorer character with helmet, work clothes,
   * boots, utility backpack, and state-driven limb animations.
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const C = CONFIG.COLORS;

    // 1. Dust puffs behind/around feet
    if (this.dustPuffs.length > 0) {
      ctx.save();
      for (const d of this.dustPuffs) {
        const alpha = Math.max(0, d.life / d.maxLife) * 0.65;
        ctx.fillStyle = `rgba(243, 197, 86, ${alpha})`;
        ctx.fillRect(Math.round(d.x - d.size * 0.5), Math.round(d.y - d.size * 0.5), Math.ceil(d.size), Math.ceil(d.size));
      }
      ctx.restore();
    }

    // 2. Grounded drop shadow projected onto nearest surface below
    const heightAboveSurface = Math.max(0, this.shadowY - this.y);
    const shadowScale = Math.max(0.35, 1 - heightAboveSurface / 260);
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${0.46 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(this.x, this.shadowY + 1, 15 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Pose calculation per animation state
    let bodyBob = 0;
    let torsoTilt = 0;
    let legSwing = 0;
    let armSwing = 0;
    let kneeBend = 0;
    let packBounce = 0;

    if (this.animState === "idle") {
      bodyBob = Math.sin(this.animTime * 3.1) * 1.3;
      armSwing = Math.sin(this.animTime * 3.1) * 0.06;
      packBounce = Math.sin(this.animTime * 3.1 - 0.5) * 0.8;
    } else if (this.animState === "walk") {
      bodyBob = -Math.abs(Math.sin(this.walkPhase)) * 3.2;
      torsoTilt = 0.06;
      legSwing = Math.sin(this.walkPhase) * 0.52;
      armSwing = -Math.sin(this.walkPhase) * 0.48;
      packBounce = Math.cos(this.walkPhase * 2) * 1.4;
    } else if (this.animState === "jump") {
      if (this.vy < 0) {
        // Ascending jump pose
        torsoTilt = 0.05;
        legSwing = 0.36;
        armSwing = -0.62;
        packBounce = 2;
      } else {
        // Descending fall pose
        torsoTilt = -0.04;
        legSwing = -0.26;
        armSwing = -0.45;
        packBounce = -2.2;
      }
    } else if (this.animState === "land") {
      const t = this.landTimer / 0.15;
      kneeBend = 3.5 * t;
      bodyBob = 3.5 * t;
      armSwing = 0.42 * t;
      packBounce = 2.4 * t;
    }

    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));
    ctx.scale(this.facing * this.scaleX, this.scaleY);

    // Subtle warm visibility rim aura around explorer so character always pops
    const aura = ctx.createRadialGradient(0, -30 + bodyBob, 6, 0, -30 + bodyBob, 38);
    aura.addColorStop(0, "rgba(255, 224, 138, 0.16)");
    aura.addColorStop(1, "rgba(255, 118, 24, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -30 + bodyBob, 38, 0, Math.PI * 2);
    ctx.fill();

    // Back leg & boot
    this._drawLegAndBoot(ctx, -3, -18 + kneeBend, -legSwing, "#2b4257", "#362013");

    // Back arm (shirt sleeve)
    this._drawArm(ctx, 3, -33 + bodyBob, -armSwing * 0.85, "#b35b20");

    // Upper body group (backpack, torso, head, safety helmet)
    ctx.save();
    ctx.translate(0, bodyBob);
    ctx.rotate(torsoTilt);

    // Small utility backpack (strapped behind torso)
    this._drawBackpack(ctx, -15, -38 + packBounce);

    // Work clothes torso (denim coveralls over warm ochre shirt)
    DrawUtils.outlinedRect(ctx, -9, -37, 18, 20, "#385773", C.metalOutline, 2, "#51789c");
    // Shirt collar & undershirt V
    ctx.fillStyle = "#d97832";
    ctx.fillRect(-5, -36, 10, 5);
    // Coverall shoulder straps & brass buttons
    ctx.fillStyle = "#4d7496";
    ctx.fillRect(-7, -36, 3, 10);
    ctx.fillRect(4, -36, 3, 10);
    ctx.fillStyle = C.grainBright;
    ctx.fillRect(-7, -28, 3, 3);
    ctx.fillRect(4, -28, 3, 3);
    // Utility belt
    DrawUtils.outlinedRect(ctx, -10, -21, 20, 5, C.woodDark, C.metalOutline, 1.5);
    ctx.fillStyle = C.grainBright;
    ctx.fillRect(0, -20, 4, 3);

    // Front leg & boot drawn over belt bottom
    ctx.restore();
    this._drawLegAndBoot(ctx, 2, -18 + kneeBend, legSwing, "#3b5b78", "#4d2d1a");

    // Re-enter torso transform for head, helmet, and front arm
    ctx.save();
    ctx.translate(0, bodyBob);
    ctx.rotate(torsoTilt);

    // Head & expressive face
    DrawUtils.outlinedRect(ctx, -7, -50, 15, 13, "#ecc094", C.metalOutline, 2, "#f6d4af");
    // Eyes (blinks cleanly)
    const isBlinking = this.blinkTimer < 0;
    ctx.fillStyle = C.metalOutline;
    if (isBlinking) {
      ctx.fillRect(2, -44, 4, 2);
    } else {
      ctx.fillRect(3, -45, 3, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(4, -45, 1, 1);
    }

    // Safety Helmet (bright amber hard hat + headlamp)
    ctx.beginPath();
    ctx.moveTo(-10, -47);
    ctx.quadraticCurveTo(-9, -60, 1, -60);
    ctx.quadraticCurveTo(10, -60, 10, -47);
    ctx.closePath();
    ctx.fillStyle = C.grainBright;
    ctx.fill();
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Helmet top ridge highlight
    ctx.fillStyle = C.grainGlow;
    ctx.fillRect(-5, -57, 9, 3);

    // Forward helmet brim
    DrawUtils.outlinedRect(ctx, -10, -49, 23, 4, "#d4982c", C.metalOutline, 1.8);

    // Headlamp housing & glowing lens
    DrawUtils.outlinedRect(ctx, 6, -55, 5, 5, C.metalMid, C.metalOutline, 1.5);
    ctx.fillStyle = C.energyHot;
    ctx.fillRect(9, -54, 3, 3);

    // Front arm swinging from shoulder
    this._drawArm(ctx, -2, -33, armSwing, "#d97832");

    ctx.restore();
    ctx.restore();

    // Hazard damage flash & invulnerability blink ring
    if (this.damageFlash > 0 || (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0)) {
      ctx.save();
      ctx.strokeStyle = this.damageFlash > 0
        ? `rgba(255, 92, 64, ${0.45 + this.damageFlash * 0.55})`
        : "rgba(255, 204, 102, 0.65)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        this.x - this.halfWidth - 3,
        this.y - this.height - 3,
        this.width + 6,
        this.height + 6
      );
      ctx.restore();
    }
  }

  _drawBackpack(ctx, x, y) {
    const C = CONFIG.COLORS;
    // Main pack body
    DrawUtils.outlinedRect(ctx, x, y, 9, 17, C.woodMid, C.metalOutline, 2, C.woodTrim);
    // Top flap & brass clasp
    DrawUtils.outlinedRect(ctx, x - 1, y, 10, 6, C.woodDark, C.metalOutline, 1.5);
    ctx.fillStyle = C.grainBright;
    ctx.fillRect(x + 2, y + 4, 3, 3);
    // Small copper utility canister on pack bottom
    DrawUtils.outlinedRect(ctx, x + 1, y + 12, 6, 5, C.accentCopper || "#c76434", C.metalOutline, 1.5);
  }

  _drawLegAndBoot(ctx, hipX, hipY, angle, pantColor, bootColor) {
    const C = CONFIG.COLORS;
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(angle);

    // Work pants leg
    DrawUtils.outlinedRect(ctx, -4, 0, 8, 11, pantColor, C.metalOutline, 2);

    // Sturdy boot with steel toe cap and thick sole
    DrawUtils.outlinedRect(ctx, -4, 10, 11, 7, bootColor, C.metalOutline, 2);
    ctx.fillStyle = C.metalHighlight;
    ctx.fillRect(3, 11, 3, 4);
    ctx.fillStyle = C.metalOutline;
    ctx.fillRect(-4, 16, 12, 2);

    ctx.restore();
  }

  _drawArm(ctx, shoulderX, shoulderY, angle, sleeveColor) {
    const C = CONFIG.COLORS;
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(angle);

    // Rolled work shirt sleeve
    DrawUtils.outlinedRect(ctx, -3, 0, 6, 11, sleeveColor, C.metalOutline, 1.8);
    // Work glove / hand
    DrawUtils.outlinedRect(ctx, -3, 10, 6, 5, "#ecc094", C.metalOutline, 1.5);

    ctx.restore();
  }
}

/**
 * Holds all mutable runtime state for Granary Thermopile.
 */
/* --------------------------------------------------------------------------
   6. Reusable Energy Reflection & Path-Tracing Utilities
   -------------------------------------------------------------------------- */

const ReflectionUtils = {
  /**
   * Reflects velocity vector (vx, vy) across unit normal (nx, ny).
   */
  reflectVector(vx, vy, nx, ny) {
    const dot = vx * nx + vy * ny;
    return {
      vx: vx - 2 * dot * nx,
      vy: vy - 2 * dot * ny,
      dot,
    };
  },

  /** Transforms world point (px, py) into local space of a rectangle rotated by angleRad. */
  worldToLocal(px, py, cx, cy, angleRad) {
    const cos = Math.cos(-angleRad);
    const sin = Math.sin(-angleRad);
    const dx = px - cx;
    const dy = py - cy;
    return {
      x: cos * dx - sin * dy,
      y: sin * dx + cos * dy,
    };
  },

  /** Transforms local point/vector (lx, ly) back into world space. */
  localToWorld(lx, ly, cx, cy, angleRad) {
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    return {
      x: cx + (cos * lx - sin * ly),
      y: cy + (sin * lx + cos * ly),
    };
  },

  /**
   * Tests circle vs rotated OBB (angled BumperWall) and returns world contact + normal.
   */
  circleIntersectsOBB(cx, cy, radius, box) {
    const local = this.worldToLocal(cx, cy, box.cx, box.cy, box.angleRad);
    const hw = box.width * 0.5;
    const hh = box.height * 0.5;

    const closestX = Math.max(-hw, Math.min(hw, local.x));
    const closestY = Math.max(-hh, Math.min(hh, local.y));
    const distX = local.x - closestX;
    const distY = local.y - closestY;
    const dist = Math.hypot(distX, distY);

    if (dist > radius) {
      return { hit: false };
    }

    let lnx = 0;
    let lny = -1;
    if (dist > 0.0001) {
      lnx = distX / dist;
      lny = distY / dist;
    } else {
      const penX = hw - Math.abs(local.x);
      const penY = hh - Math.abs(local.y);
      if (penX < penY) {
        lnx = local.x >= 0 ? 1 : -1;
        lny = 0;
      } else {
        lnx = 0;
        lny = local.y >= 0 ? 1 : -1;
      }
    }

    const wNormal = this.localToWorld(lnx, lny, 0, 0, box.angleRad);
    const wContact = this.localToWorld(closestX, closestY, box.cx, box.cy, box.angleRad);
    return {
      hit: true,
      contactX: wContact.x,
      contactY: wContact.y,
      nx: wNormal.x,
      ny: wNormal.y,
      localClosestX: closestX,
      localClosestY: closestY,
      localNx: lnx,
      localNy: lny,
    };
  },

  /**
   * Reflects a moving circle off a rotated BumperWall using its exact surface angle.
   */
  reflectCircleFromOBB(entity, box) {
    const hitInfo = this.circleIntersectsOBB(entity.x, entity.y, entity.radius, box);
    if (!hitInfo.hit) {
      return { hit: false };
    }

    const dot = entity.vx * hitInfo.nx + entity.vy * hitInfo.ny;
    if (dot < 0) {
      const reflected = this.reflectVector(entity.vx, entity.vy, hitInfo.nx, hitInfo.ny);
      entity.vx = reflected.vx;
      entity.vy = reflected.vy;
    }

    const pushOut = this.localToWorld(
      hitInfo.localClosestX + hitInfo.localNx * (entity.radius + 1),
      hitInfo.localClosestY + hitInfo.localNy * (entity.radius + 1),
      box.cx,
      box.cy,
      box.angleRad
    );
    entity.x = pushOut.x;
    entity.y = pushOut.y;

    return {
      hit: true,
      contactX: hitInfo.contactX,
      contactY: hitInfo.contactY,
      nx: hitInfo.nx,
      ny: hitInfo.ny,
    };
  },

  /**
   * Reflects a moving circle off an axis-aligned solid wall (never passes through).
   */
  reflectCircleFromAABB(entity, prevX, prevY, rect) {
    const cx = Math.max(rect.left, Math.min(rect.right, entity.x));
    const cy = Math.max(rect.top, Math.min(rect.bottom, entity.y));
    if (Math.hypot(entity.x - cx, entity.y - cy) > entity.radius) {
      return false;
    }

    const fromLeft = prevX <= rect.left;
    const fromRight = prevX >= rect.right;
    const fromTop = prevY <= rect.top;
    const fromBottom = prevY >= rect.bottom;

    if (fromLeft || fromRight) {
      entity.vx = fromLeft ? -Math.abs(entity.vx) : Math.abs(entity.vx);
      entity.x = fromLeft ? rect.left - entity.radius : rect.right + entity.radius;
    } else if (fromTop || fromBottom) {
      entity.vy = fromTop ? -Math.abs(entity.vy) : Math.abs(entity.vy);
      entity.y = fromTop ? rect.top - entity.radius : rect.bottom + entity.radius;
    } else {
      const dLeft = Math.abs(entity.x - rect.left);
      const dRight = Math.abs(rect.right - entity.x);
      const dTop = Math.abs(entity.y - rect.top);
      const dBottom = Math.abs(rect.bottom - entity.y);
      const m = Math.min(dLeft, dRight, dTop, dBottom);
      if (m === dLeft || m === dRight) {
        entity.vx *= -1;
      } else {
        entity.vy *= -1;
      }
    }
    return true;
  },

  /**
   * Traces an energy trajectory using exact bumper-wall reflections and solid wall checks
   * to detect valid (>= 1 bumper rebound -> thermopile) vs invalid direct paths.
   */
  traceEnergyPath(originX, originY, dirX, dirY, bumperWalls, thermopiles, wallSolids, bounds, maxBounces = 5, hoppers = []) {
    const mag = Math.hypot(dirX, dirY) || 1;
    const sim = {
      x: originX,
      y: originY,
      vx: (dirX / mag) * 490,
      vy: (dirY / mag) * 490,
      radius: 9,
    };

    const points = [{ x: originX, y: originY }];
    const reboundPoints = [];
    let bounces = 0;
    let angledBounces = 0;
    let hitThermopile = null;
    let status = "miss";

    const stepDt = 1 / 240;
    const maxSteps = 615;

    for (let i = 0; i < maxSteps; i += 1) {
      const prevX = sim.x;
      const prevY = sim.y;
      sim.x += sim.vx * stepDt;
      sim.y += sim.vy * stepDt;

      // Check Thermopile hit
      for (const tp of thermopiles) {
        const cx = Math.max(tp.left, Math.min(tp.right, sim.x));
        const cy = Math.max(tp.top, Math.min(tp.bottom, sim.y));
        if (Math.hypot(sim.x - cx, sim.y - cy) <= sim.radius) {
          points.push({ x: sim.x, y: sim.y });
          hitThermopile = tp;
          if (tp.sequenceLocked) {
            status = "sequence_locked";
          } else {
            status = angledBounces >= 1 ? "valid" : "direct_invalid";
          }
          return {
            points,
            reboundPoints,
            angledBounces,
            hitThermopile,
            isValidPath: status === "valid",
            status,
          };
        }
      }

      // Check Angled BumperWall reflection
      let bounced = false;
      for (const bumper of bumperWalls) {
        const res = this.reflectCircleFromOBB(sim, bumper);
        if (res.hit) {
          bounces += 1;
          angledBounces += 1;
          points.push({ x: res.contactX, y: res.contactY });
          reboundPoints.push({ x: res.contactX, y: res.contactY });
          bounced = true;
          break;
        }
      }

      // Check solid walls
      if (!bounced) {
        for (const wall of wallSolids) {
          if (wall.kind === "ground") continue;
          if (this.reflectCircleFromAABB(sim, prevX, prevY, wall)) {
            bounces += 1;
            points.push({ x: sim.x, y: sim.y });
            bounced = true;
            break;
          }
        }
      }

      // Check moving pulse-blocking hoppers for timed redirection preview
      if (!bounced && hoppers && hoppers.length > 0) {
        for (const hopper of hoppers) {
          if (!hopper.blocksPulses) continue;
          const hb = hopper.getHitbox();
          const hx = Math.max(hb.left, Math.min(hb.right, sim.x));
          const hy = Math.max(hb.top, Math.min(hb.bottom, sim.y));
          if (Math.hypot(sim.x - hx, sim.y - hy) <= sim.radius) {
            points.push({ x: sim.x, y: sim.y });
            return {
              points,
              reboundPoints,
              angledBounces,
              hitThermopile: null,
              blockedByHopper: hopper,
              isValidPath: false,
              status: "hopper_blocked",
            };
          }
        }
      }

      // Check outer hall boundaries
      if (!bounced) {
        let hitEdge = false;
        if (sim.x - sim.radius <= bounds.minX) {
          sim.x = bounds.minX + sim.radius;
          sim.vx = Math.abs(sim.vx);
          hitEdge = true;
        } else if (sim.x + sim.radius >= bounds.maxX) {
          sim.x = bounds.maxX - sim.radius;
          sim.vx = -Math.abs(sim.vx);
          hitEdge = true;
        }
        if (sim.y - sim.radius <= bounds.minY) {
          sim.y = bounds.minY + sim.radius;
          sim.vy = Math.abs(sim.vy);
          hitEdge = true;
        } else if (sim.y + sim.radius >= bounds.floorY) {
          sim.y = bounds.floorY - sim.radius;
          sim.vy = -Math.abs(sim.vy);
          hitEdge = true;
        }
        if (hitEdge) {
          bounces += 1;
          points.push({ x: sim.x, y: sim.y });
        }
      }

      if (bounces > maxBounces) {
        break;
      }
    }

    points.push({ x: sim.x, y: sim.y });
    return {
      points,
      reboundPoints,
      angledBounces,
      hitThermopile,
      isValidPath: false,
      status,
    };
  },
};

/* --------------------------------------------------------------------------
   7. Cooling Ember Energy-Source Mechanic & Pulse Interactions
   -------------------------------------------------------------------------- */

const EMBER_STATES = Object.freeze({
  READY: "ready",
  ACTIVE: "active",
  COOLDOWN: "cooldown",
});

/**
 * Glowing orange Cooling Ember energy source mounted across the granary.
 * Player proximity + [E] triggers activation, releasing an EnergyPulse.
 */
class CoolingEmber {
  /**
   * @param {object} options
   * @param {number} options.x - Pedestal base X.
   * @param {number} options.y - Pedestal base Y (surface top).
   * @param {string} [options.label]
   * @param {number} [options.cooldownDuration]
   * @param {number} [options.aimY] - Vertical aim component (negative = upward).
   */
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.orbOffsetY = -26;
    this.radius = 13;
    this.activationRadius = 72;
    this.label = options.label || "Cooling Ember";
    this.cooldownDuration = options.cooldownDuration ?? 3.5;
    this.aimY = options.aimY ?? -0.66;

    this.phase = options.phase ?? Math.random() * Math.PI * 2;
    this.reset();
  }

  reset() {
    this.state = EMBER_STATES.READY;
    this.activeTimer = 0;
    this.cooldownTimer = 0;
    this.activationCount = 0;
    this.pulseRing = 0;
    this.isPlayerNear = false;
    this.aimDirX = 1;
    this.sparks = [];
  }

  get orbX() {
    return this.x;
  }

  get orbY() {
    return this.y + this.orbOffsetY;
  }

  get visualOrbY() {
    return this.y + this.orbOffsetY + Math.sin(this.phase) * 3.2;
  }

  get statusProgress() {
    if (this.state === EMBER_STATES.READY) return 1;
    if (this.state === EMBER_STATES.ACTIVE) return 1;
    return Math.max(0, Math.min(1, 1 - this.cooldownTimer / this.cooldownDuration));
  }

  /**
   * Updates animated glow, timers, ambient ember sparks, and player proximity.
   */
  update(dt, player) {
    this.phase += dt * 3.4;

    if (this.pulseRing > 0) {
      this.pulseRing = Math.max(0, this.pulseRing - dt * 2.2);
    }

    if (this.state === EMBER_STATES.ACTIVE) {
      this.activeTimer -= dt;
      if (this.activeTimer <= 0) {
        this.state = EMBER_STATES.COOLDOWN;
        this.cooldownTimer = this.cooldownDuration;
      }
    } else if (this.state === EMBER_STATES.COOLDOWN) {
      this.cooldownTimer -= dt;
      if (this.cooldownTimer <= 0) {
        this.cooldownTimer = 0;
        this.state = EMBER_STATES.READY;
      }
    }

    if (player) {
      const dist = Math.hypot(player.x - this.x, player.centerY - (this.y + this.orbOffsetY));
      this.isPlayerNear = dist <= this.activationRadius;
      if (this.isPlayerNear) {
        this.aimDirX = player.facing || 1;
      }
    } else {
      this.isPlayerNear = false;
    }

    // Emit gentle ambient ember sparks while ready or active
    if (this.state !== EMBER_STATES.COOLDOWN && Math.random() < dt * (this.state === EMBER_STATES.ACTIVE ? 26 : 8)) {
      this.sparks.push({
        x: this.orbX + (Math.random() - 0.5) * 14,
        y: this.orbY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 24,
        vy: -(22 + Math.random() * 34),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2 + Math.random() * 2.5,
      });
    }

    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }
  }

  /**
   * Attempts to activate the ember and generate an EnergyPulse.
   * @returns {EnergyPulse|null}
   */
  activate(dirX = null) {
    if (this.state !== EMBER_STATES.READY) {
      return null;
    }

    const launchDirX = dirX !== null ? dirX : this.aimDirX;
    this.state = EMBER_STATES.ACTIVE;
    this.activeTimer = 0.48;
    this.pulseRing = 1;
    this.activationCount += 1;

    // Burst sparks from the ember orb on ignition
    for (let i = 0; i < 14; i += 1) {
      const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.25;
      const spd = 48 + Math.random() * 75;
      this.sparks.push({
        x: this.orbX,
        y: this.orbY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.38 + Math.random() * 0.24,
        maxLife: 0.62,
        size: 2.5 + Math.random() * 2.5,
      });
    }

    const norm = Math.hypot(launchDirX * 0.78, this.aimY) || 1;
    const vx = (launchDirX * 0.78) / norm;
    const vy = this.aimY / norm;

    return new EnergyPulse({
      x: this.orbX,
      y: this.orbY,
      vx,
      vy,
      speed: 490,
    });
  }

  /**
   * Draws the ember cradle, animated glowing orb, status indicator, particles, and prompt.
   */
  draw(ctx, showInteractPrompt = false) {
    const C = CONFIG.COLORS;
    const ox = this.orbX;
    const oy = this.visualOrbY;
    const pulse = 0.75 + 0.25 * Math.sin(this.phase * 1.4);

    ctx.save();

    // 1. Iron & copper brazier pedestal seated on platform
    DrawUtils.outlinedRect(ctx, this.x - 14, this.y - 10, 28, 10, C.metalDark, C.metalOutline, 2, C.metalLight);
    DrawUtils.outlinedRect(ctx, this.x - 9, this.y - 15, 18, 6, C.woodTrim, C.metalOutline, 1.5);

    // 2. Expanding activation shockwave ring
    if (this.pulseRing > 0) {
      const ringR = 16 + (1 - this.pulseRing) * 44;
      ctx.strokeStyle = `rgba(255, 227, 156, ${this.pulseRing * 0.85})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox, oy, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Radial glow aura & outer thermal shimmer wave (intensifies when ready or active)
    const isCooling = this.state === EMBER_STATES.COOLDOWN;
    const auraRadius = this.state === EMBER_STATES.ACTIVE ? 58 : isCooling ? 24 : 42 + pulse * 8;
    const auraAlpha = this.state === EMBER_STATES.ACTIVE ? 0.78 : isCooling ? 0.16 : 0.46 + pulse * 0.16;

    const aura = ctx.createRadialGradient(ox, oy, 3, ox, oy, auraRadius);
    aura.addColorStop(0, `rgba(255, 227, 156, ${auraAlpha})`);
    aura.addColorStop(0.45, `rgba(255, 118, 24, ${auraAlpha * 0.75})`);
    aura.addColorStop(1, "rgba(255, 102, 20, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(ox, oy, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    if (!isCooling) {
      const shimmerR = this.radius + 11 + Math.sin(this.phase * 2.1) * 3.5;
      ctx.strokeStyle = `rgba(255, 185, 92, ${0.18 + pulse * 0.18})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ox, oy, shimmerR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Energy source status indicator ring around ember
    const ringRadius = this.radius + 7;
    ctx.strokeStyle = "rgba(13, 14, 17, 0.78)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ox, oy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle =
      this.state === EMBER_STATES.READY
        ? C.energyBright
        : this.state === EMBER_STATES.ACTIVE
          ? C.energyHot
          : "#c76434";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(
      ox,
      oy,
      ringRadius,
      -Math.PI * 0.5,
      -Math.PI * 0.5 + Math.PI * 2 * this.statusProgress
    );
    ctx.stroke();

    // 5. Glowing orange ember core
    const r = this.state === EMBER_STATES.ACTIVE ? this.radius + 3 : this.radius;
    ctx.fillStyle = isCooling ? "#69381f" : C.energyCore;
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isCooling) {
      ctx.fillStyle = this.state === EMBER_STATES.ACTIVE ? "#ffffff" : C.energyBright;
      ctx.beginPath();
      ctx.arc(ox, oy, r * 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = C.energyHot;
      ctx.beginPath();
      ctx.arc(ox - 2, oy - 2, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Floating ember spark particles
    for (const s of this.sparks) {
      const a = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = `rgba(255, 196, 92, ${a})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.size), Math.ceil(s.size));
    }

    // 7. Aim preview chevron + interactive status prompt when player is nearby
    if (showInteractPrompt && this.isPlayerNear) {
      if (this.state === EMBER_STATES.READY) {
        const norm = Math.hypot(this.aimDirX * 0.78, this.aimY) || 1;
        const ax = ox + ((this.aimDirX * 0.78) / norm) * 34;
        const ay = oy + (this.aimY / norm) * 34;
        ctx.strokeStyle = C.energyHot;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ax, ay);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = C.energyHot;
        ctx.beginPath();
        ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const tagText =
        this.state === EMBER_STATES.READY
          ? "[E] Activate Ember"
          : this.state === EMBER_STATES.ACTIVE
            ? "Pulse Released!"
            : `Recharging ${this.cooldownTimer.toFixed(1)}s`;
      const boxW = tagText.length * 7.2 + 20;
      const boxY = oy - 44;

      DrawUtils.outlinedRect(ctx, ox - boxW * 0.5, boxY, boxW, 22, C.hudBg, C.grainBright, 1.5);
      ctx.fillStyle = this.state === EMBER_STATES.READY ? C.grainBright : C.textMuted;
      ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(tagText, ox, boxY + 15);
    }

    ctx.restore();
  }
}

/**
 * Rotatable angled industrial bumper wall that redirects energy pulses using
 * exact OBB normal reflection, recoil/ripple rebound animations, and drag handles.
 */
class BumperWall {
  constructor(options) {
    this.width = options.width ?? 100;
    this.height = options.height ?? 18;
    // Support both center-based (cx, cy) and top-left (x, y) definitions
    this.cx = options.cx ?? ((options.x ?? 0) + this.width * 0.5);
    this.cy = options.cy ?? ((options.y ?? 0) + this.height * 0.5);
    this.x = this.cx - this.width * 0.5;
    this.y = this.cy - this.height * 0.5;
    this.label = options.label || "Angled Bumper";
    this.defaultAngleDeg = options.angleDeg ?? 0;
    this.setAngle(this.defaultAngleDeg);
    this.reset();
  }

  reset() {
    this.setAngle(this.defaultAngleDeg);
    this.hitFlash = 0;
    this.recoilX = 0;
    this.recoilY = 0;
    this.reboundWaves = [];
    this.isHovered = false;
    this.isSelected = false;
    this.isDragging = false;
  }

  setAngle(deg) {
    let wrapped = ((deg + 180) % 360 + 360) % 360 - 180;
    if (wrapped === -180) wrapped = 180;
    this.angleDeg = wrapped;
    this.angleRad = (this.angleDeg * Math.PI) / 180;
    this.isAngled = true;
  }

  rotateBy(deltaDeg) {
    this.setAngle(this.angleDeg + deltaDeg);
  }

  /** Tests whether a logical pointer coordinate hits the bumper bar or its grab handles. */
  containsPoint(px, py) {
    const local = ReflectionUtils.worldToLocal(px, py, this.cx, this.cy, this.angleRad);
    const padX = this.width * 0.5 + 18;
    const padY = this.height * 0.5 + 16;
    return Math.abs(local.x) <= padX && Math.abs(local.y) <= padY;
  }

  /** Triggers flash, physical recoil kick, and expanding shockwave ripple at contact point. */
  triggerHit(contactX = this.cx, contactY = this.cy, nx = 0, ny = -1) {
    this.hitFlash = 1;
    this.recoilX = -nx * 4.5;
    this.recoilY = -ny * 4.5;
    this.reboundWaves.push({
      x: contactX,
      y: contactY,
      life: 0.36,
      maxLife: 0.36,
    });
  }

  update(dt, pointer = null) {
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 3.2);
    }

    // Spring recoil back smoothly to rest
    const spring = Math.min(1, dt * 18);
    this.recoilX += (0 - this.recoilX) * spring;
    this.recoilY += (0 - this.recoilY) * spring;

    for (let i = this.reboundWaves.length - 1; i >= 0; i -= 1) {
      this.reboundWaves[i].life -= dt;
      if (this.reboundWaves[i].life <= 0) {
        this.reboundWaves.splice(i, 1);
      }
    }

    this.isHovered = pointer && pointer.inside ? this.containsPoint(pointer.x, pointer.y) : false;
  }

  draw(ctx, time, showControls = false) {
    const C = CONFIG.COLORS;
    const glow = 0.5 + 0.5 * Math.sin(time * 4 + this.cx * 0.02);
    const flashBoost = this.hitFlash * 0.55;
    const hw = this.width * 0.5;
    const hh = this.height * 0.5;

    ctx.save();
    ctx.translate(this.cx + this.recoilX, this.cy + this.recoilY);
    ctx.rotate(this.angleRad);

    // Subtle selection/hover outline halo
    if (this.isHovered || this.isSelected || this.isDragging) {
      ctx.strokeStyle = this.isDragging ? C.energyHot : C.grainBright;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(-hw - 7, -hh - 6, this.width + 14, this.height + 12);
      ctx.setLineDash([]);
    }

    // Metallic bumper mounting bracket & riveted body
    DrawUtils.rivetedPlate(ctx, -hw, -hh, this.width, this.height, C.metalMid, C.metalHighlight, C.metalOutline, 24);

    // Glowing orange reflective contact strips
    ctx.fillStyle =
      this.hitFlash > 0.2
        ? C.energyHot
        : `rgba(255, 132, 36, ${Math.min(1, 0.58 + glow * 0.25 + flashBoost)})`;
    ctx.fillRect(-hw + 4, hh - 5, this.width - 8, 3.5);
    ctx.fillRect(-hw + 4, -hh + 1.5, this.width - 8, 3.5);

    // Center brass pivot hub & end rotation handle knobs
    ctx.fillStyle = this.isSelected || this.isDragging ? C.energyHot : C.grainBright;
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    [-hw + 2, hw - 2].forEach((hx) => {
      ctx.beginPath();
      ctx.arc(hx, 0, this.isHovered || this.isDragging ? 5.5 : 4, 0, Math.PI * 2);
      ctx.fillStyle = this.isDragging ? C.energyHot : C.woodTrim;
      ctx.fill();
      ctx.stroke();
    });

    if (this.hitFlash > 0) {
      ctx.strokeStyle = `rgba(255, 227, 156, ${this.hitFlash})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(-hw - 2, -hh - 2, this.width + 4, this.height + 4);
    }

    ctx.restore();

    // Expanding dual rebound shockwave ripples at contact coordinates
    if (this.reboundWaves.length > 0) {
      ctx.save();
      for (const w of this.reboundWaves) {
        const progress = 1 - w.life / w.maxLife;
        const r = 8 + progress * 38;
        const alpha = Math.max(0, w.life / w.maxLife);
        ctx.strokeStyle = `rgba(255, 227, 156, ${alpha * 0.92})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 118, 24, ${alpha * 0.65})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(w.x, w.y, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Angle readout & control hint when hovered, selected, or dragged
    if (showControls && (this.isHovered || this.isSelected || this.isDragging)) {
      const sign = this.angleDeg > 0 ? "+" : "";
      const txt = `${sign}${Math.round(this.angleDeg)}°  [Q]/[E] or Drag`;
      const bw = txt.length * 6.3 + 16;
      const by = this.cy - 34;
      ctx.save();
      DrawUtils.outlinedRect(ctx, this.cx - bw * 0.5, by, bw, 19, C.hudBg, C.grainBright, 1.2);
      ctx.fillStyle = C.grainBright;
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(txt, this.cx, by + 13);
      ctx.restore();
    }
  }
}

const THERMOPILE_STATES = Object.freeze({
  INACTIVE: "inactive",
  CHARGING: "charging",
  FULLY_CHARGED: "fully_charged",
});

/**
 * Reusable Silo-Chute Thermopile array.
 * Supports keyboard/mouse alignment adjustments, individual charge values (0..100%),
 * inactive/charging/fully_charged states, glowing animations, and strict validation
 * requiring pulses to rebound from at least one angled bumper wall first.
 */
class Thermopile {
  /**
   * @param {object} options
   * @param {number} options.x - Center X position.
   * @param {number} options.y - Center Y position.
   * @param {string} [options.label]
   * @param {number} [options.alignmentDeg] - Initial collector intake angle in degrees.
   */
  constructor(options) {
    this.cx = options.cx ?? ((options.x ?? 0) + (options.width ?? 52) * 0.5);
    this.cy = options.cy ?? ((options.y ?? 0) + (options.height ?? 52) * 0.5);
    this.width = options.width ?? 54;
    this.height = options.height ?? 54;
    this.x = this.cx - this.width * 0.5;
    this.y = this.cy - this.height * 0.5;
    this.left = this.x;
    this.right = this.x + this.width;
    this.top = this.y;
    this.bottom = this.y + this.height;
    this.radius = options.radius ?? 29;

    this.label = options.label || "Thermopile";
    this.defaultAlignmentDeg = options.alignmentDeg ?? -90;
    this.interactRadius = options.interactRadius ?? 105;
    this.singleHitCharge = options.singleHitCharge ?? false;
    this.prerequisiteIndex = options.prerequisiteIndex ?? null;

    this.reset();
  }

  reset() {
    this.chargeValue = 0; // Individual stored charge 0..100
    this.displayCharge = 0;
    this.state = THERMOPILE_STATES.INACTIVE;
    this.sequenceLocked = this.prerequisiteIndex !== null;
    this.alignmentDeg = this.defaultAlignmentDeg;
    this.hitFlash = 0;
    this.rejectFlash = 0;
    this.wavePhase = 0;
    this.isHovered = false;
    this.isSelected = false;
    this.isPlayerNear = false;
    this.feedbackPopup = null;
  }

  get alignmentRad() {
    return (this.alignmentDeg * Math.PI) / 180;
  }

  get isCharged() {
    return this.state === THERMOPILE_STATES.FULLY_CHARGED;
  }

  get chargePercent() {
    return Math.round(this.chargeValue);
  }

  /** Adjusts collector alignment angle in degrees (wrapped to [-180, 180]). */
  rotateAlignment(deltaDeg) {
    let next = (this.alignmentDeg + deltaDeg) % 360;
    if (next > 180) next -= 360;
    if (next < -180) next += 360;
    this.alignmentDeg = next;
  }

  /** Points the collector intake directly toward a logical world point (x, y). */
  aimAtPoint(targetX, targetY) {
    const angle = (Math.atan2(targetY - this.cy, targetX - this.cx) * 180) / Math.PI;
    this.alignmentDeg = angle;
  }

  /** Checks whether a logical pointer point falls within the interactive thermopile dial. */
  containsPoint(px, py) {
    return Math.hypot(px - this.cx, py - this.cy) <= this.radius + 16;
  }

  /**
   * Evaluates an incoming EnergyPulse against the angled-bumper rebound rule
   * and collector alignment.
   * @param {EnergyPulse} pulse
   * @returns {{accepted:boolean, reason:string, gain:number}}
   */
  receivePulse(pulse) {
    // Sequential thermopile activation guard (when configured with a prerequisite array)
    if (this.sequenceLocked && this.prerequisiteIndex !== null) {
      this.rejectFlash = 1;
      this.feedbackPopup = {
        text: `STAGE LOCKED — CHARGE TP-${this.prerequisiteIndex + 1} FIRST!`,
        color: "#ff947a",
        timer: 1.6,
        maxTimer: 1.6,
      };
      return { accepted: false, reason: "sequence_locked", gain: 0 };
    }

    // IMPORTANT RULE: A direct pulse from a cooling ember must NEVER activate a thermopile!
    if (!pulse || pulse.angledReboundCount < 1) {
      this.rejectFlash = 1;
      this.feedbackPopup = {
        text: "DIRECT PULSE BLOCKED — BOUNCE OFF ANGLED BUMPER!",
        color: "#ff8c69",
        timer: 1.5,
        maxTimer: 1.5,
      };
      return { accepted: false, reason: "direct_pulse_rejected", gain: 0 };
    }

    // Check alignment between incoming pulse direction and collector intake direction
    const pMag = Math.hypot(pulse.vx, pulse.vy) || 1;
    const incomingDirX = -pulse.vx / pMag;
    const incomingDirY = -pulse.vy / pMag;
    const alignDirX = Math.cos(this.alignmentRad);
    const alignDirY = Math.sin(this.alignmentRad);
    const alignmentDot = incomingDirX * alignDirX + incomingDirY * alignDirY;

    let gain = 25;
    let label = "+25% PARTIAL (Align Intake!)";
    if (this.singleHitCharge && alignmentDot >= 0.0) {
      gain = 100;
      label = "+100% THERMOPILE CHARGED!";
    } else if (alignmentDot >= 0.45) {
      gain = 50;
      label = "+50% ALIGNED HEAT PULSE!";
    } else if (alignmentDot >= 0.0) {
      gain = 35;
      label = "+35% HEAT PULSE!";
    }

    const prevState = this.state;
    this.chargeValue = Math.min(100, this.chargeValue + gain);
    this.hitFlash = 1;

    if (this.chargeValue >= 100) {
      this.state = THERMOPILE_STATES.FULLY_CHARGED;
      if (prevState !== THERMOPILE_STATES.FULLY_CHARGED) {
        label = `${this.label.toUpperCase()} 100% CHARGED!`;
      }
    } else if (this.chargeValue > 0) {
      this.state = THERMOPILE_STATES.CHARGING;
    }

    this.feedbackPopup = {
      text: label,
      color: this.state === THERMOPILE_STATES.FULLY_CHARGED ? "#ffe39c" : "#ff9d3b",
      timer: 1.45,
      maxTimer: 1.45,
    };

    return { accepted: true, reason: "valid_heat_gradient", gain };
  }

  update(dt, player = null, pointer = null) {
    this.wavePhase += dt * (this.state === THERMOPILE_STATES.FULLY_CHARGED ? 5.2 : 3.2);

    // Smooth visual charge interpolation
    const diff = this.chargeValue - this.displayCharge;
    if (Math.abs(diff) > 0.1) {
      this.displayCharge += diff * Math.min(1, dt * 8);
    } else {
      this.displayCharge = this.chargeValue;
    }

    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 2.2);
    }
    if (this.rejectFlash > 0) {
      this.rejectFlash = Math.max(0, this.rejectFlash - dt * 2.5);
    }
    if (this.feedbackPopup) {
      this.feedbackPopup.timer -= dt;
      if (this.feedbackPopup.timer <= 0) {
        this.feedbackPopup = null;
      }
    }

    this.isPlayerNear = player
      ? Math.hypot(player.x - this.cx, player.centerY - this.cy) <= this.interactRadius
      : false;
    this.isHovered = pointer && pointer.inside ? this.containsPoint(pointer.x, pointer.y) : false;
  }

  /**
   * Renders the thermopile housing, rotatable intake dish, glowing charge animation,
   * percentage indicator, state label, and popup feedback.
   */
  draw(ctx, time, showControls = false) {
    const C = CONFIG.COLORS;
    const cx = this.cx;
    const cy = this.cy;
    const chargeRatio = Math.max(0, Math.min(1, this.displayCharge / 100));
    const pulse = 0.65 + 0.35 * Math.sin(this.wavePhase);

    ctx.save();

    // 1. State glow aura (charging & fully charged animations)
    if (this.state !== THERMOPILE_STATES.INACTIVE || this.hitFlash > 0) {
      const auraR =
        this.state === THERMOPILE_STATES.FULLY_CHARGED
          ? 50 + pulse * 8
          : 36 + chargeRatio * 14 + this.hitFlash * 16;
      const alpha =
        this.state === THERMOPILE_STATES.FULLY_CHARGED
          ? 0.42 * pulse + this.hitFlash * 0.35
          : 0.24 * chargeRatio + this.hitFlash * 0.45;

      const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, auraR);
      grad.addColorStop(0, `rgba(255, 227, 156, ${alpha})`);
      grad.addColorStop(0.55, `rgba(255, 118, 24, ${alpha * 0.72})`);
      grad.addColorStop(1, "rgba(255, 102, 20, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting thermal plasma arcs while charging or active
      const arcSpeed = this.state === THERMOPILE_STATES.FULLY_CHARGED ? time * 3.4 : time * 2.1;
      ctx.strokeStyle = this.state === THERMOPILE_STATES.FULLY_CHARGED
        ? `rgba(142, 242, 156, ${0.48 + pulse * 0.25})`
        : `rgba(255, 185, 84, ${0.34 + chargeRatio * 0.25})`;
      ctx.lineWidth = 2;
      for (let a = 0; a < 2; a += 1) {
        const aStart = arcSpeed + a * Math.PI;
        ctx.beginPath();
        ctx.arc(cx, cy, this.radius + 11, aStart, aStart + 0.95);
        ctx.stroke();
      }
    }

    // 2. Rotatable intake sightline cone & collector dish
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.alignmentRad);

    // Subtle directional alignment guide cone
    const coneLen = this.isHovered || this.isSelected || this.isPlayerNear ? 68 : 42;
    const coneAlpha = this.isHovered || this.isSelected || this.isPlayerNear ? 0.24 : 0.1;
    ctx.fillStyle = `rgba(255, 185, 84, ${coneAlpha})`;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(18 + coneLen, -coneLen * 0.44);
    ctx.lineTo(18 + coneLen, coneLen * 0.44);
    ctx.closePath();
    ctx.fill();

    // Copper collector funnel prongs pointing along alignment angle
    DrawUtils.outlinedRect(ctx, 18, -14, 13, 28, C.woodTrim, C.metalOutline, 2, C.grainBright);
    ctx.fillStyle = this.state === THERMOPILE_STATES.FULLY_CHARGED ? C.energyHot : C.energyBright;
    ctx.fillRect(28, -9, 4, 18);
    ctx.restore();

    // 3. Selection / Hover highlight ring
    if (this.isHovered || this.isSelected || this.isPlayerNear) {
      ctx.strokeStyle = this.isSelected ? C.energyHot : C.grainBright;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, this.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 4. Main metallic housing & animated internal heat-gradient charge column
    DrawUtils.rivetedPlate(ctx, this.x, this.y, this.width, this.height, C.metalDark, C.metalLight, C.metalOutline, 22);

    const chamberX = this.x + 11;
    const chamberY = this.y + 9;
    const chamberW = this.width - 22;
    const chamberH = this.height - 18;
    DrawUtils.outlinedRect(ctx, chamberX, chamberY, chamberW, chamberH, "#1a110c", C.metalOutline, 1.5);

    if (chargeRatio > 0) {
      const fillH = Math.max(4, (chamberH - 4) * chargeRatio);
      const fillY = chamberY + chamberH - 2 - fillH;
      const fillGrad = ctx.createLinearGradient(cx, fillY + fillH, cx, fillY);
      fillGrad.addColorStop(0, C.energyCore);
      fillGrad.addColorStop(0.6, C.energyBright);
      fillGrad.addColorStop(1, C.energyHot);
      ctx.fillStyle = fillGrad;
      ctx.fillRect(chamberX + 2, fillY, chamberW - 4, fillH);

      // Animated rising shimmer band inside charging chamber
      if (this.state === THERMOPILE_STATES.CHARGING || this.state === THERMOPILE_STATES.FULLY_CHARGED) {
        const waveY = fillY + ((1 - ((time * 1.4) % 1)) * Math.max(2, fillH - 4));
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.fillRect(chamberX + 2, waveY, chamberW - 4, 3);
      }
    }

    // Copper coil bands across chamber
    ctx.fillStyle = C.woodTrim;
    ctx.fillRect(this.x + 8, this.y + 16, this.width - 16, 3);
    ctx.fillRect(this.x + 8, this.y + this.height - 19, this.width - 16, 3);

    // Reject flash outline if struck by direct non-rebounded pulse
    if (this.rejectFlash > 0) {
      ctx.strokeStyle = `rgba(255, 92, 64, ${this.rejectFlash})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x - 3, this.y - 3, this.width + 6, this.height + 6);
    }

    // Completed vs incomplete / sequence-locked indicator LED dome
    const isComplete = this.state === THERMOPILE_STATES.FULLY_CHARGED;
    const isCharging = this.state === THERMOPILE_STATES.CHARGING;
    DrawUtils.outlinedRect(ctx, this.right - 12, this.y + 3, 9, 9, C.metalDark, C.metalOutline, 1.2);
    ctx.fillStyle = this.sequenceLocked ? "#8d493c" : isComplete ? "#72c97a" : isCharging ? C.energyBright : "#e05d44";
    ctx.fillRect(this.right - 10, this.y + 5, 5, 5);

    // 5. Individual Charging Percentage & Complete/Incomplete State Pill above Thermopile
    const badgeText = this.sequenceLocked && this.prerequisiteIndex !== null
      ? `🔒 NEED TP-${this.prerequisiteIndex + 1}`
      : isComplete
        ? `✓ COMPLETE ${this.chargePercent}%`
        : isCharging
          ? `○ CHARGING ${this.chargePercent}%`
          : `○ INCOMPLETE ${this.chargePercent}%`;
    const badgeW = Math.max(92, badgeText.length * 6.3 + 16);
    const badgeY = this.y - 26;

    DrawUtils.outlinedRect(
      ctx,
      cx - badgeW * 0.5,
      badgeY,
      badgeW,
      19,
      C.hudBg,
      this.sequenceLocked ? "#8d493c" : isComplete ? "#72c97a" : isCharging ? C.energyBright : "#b85a47",
      1.5
    );
    ctx.fillStyle = this.sequenceLocked ? "#ffb3a1" : isComplete ? "#a8f0ae" : isCharging ? C.energyBright : "#ffb3a1";
    ctx.font = "700 10px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(badgeText, cx, badgeY + 13);

    // 6. Alignment control hint when selected, hovered, or player nearby
    if (showControls && (this.isHovered || this.isSelected || this.isPlayerNear)) {
      const hint = "Drag/Wheel or [Z]/[C] Align";
      const hw = hint.length * 6.2 + 16;
      const hy = this.bottom + 8;
      DrawUtils.outlinedRect(ctx, cx - hw * 0.5, hy, hw, 19, C.hudBg, C.grainBright, 1.2);
      ctx.fillStyle = C.grainBright;
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(hint, cx, hy + 13);
    }

    // 7. Floating feedback popup on valid energy or direct pulse rejection
    if (this.feedbackPopup) {
      const t = Math.max(0, this.feedbackPopup.timer / this.feedbackPopup.maxTimer);
      const lift = (1 - t) * 22;
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#0d0e11";
      ctx.fillText(this.feedbackPopup.text, cx + 1, this.y - 34 - lift + 1);
      ctx.fillStyle = this.feedbackPopup.color;
      ctx.fillText(this.feedbackPopup.text, cx, this.y - 34 - lift);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}

/**
 * Energy pulse projectile emitted by a CoolingEmber.
 * Becomes a valid heat-gradient pulse only after rebounding from >= 1 angled BumperWall.
 */
class EnergyPulse {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.speed = options.speed ?? 490;
    this.vx = options.vx * this.speed;
    this.vy = options.vy * this.speed;
    this.radius = options.radius ?? 9;
    this.life = options.life ?? 5.2;
    this.maxLife = this.life;
    this.bounces = 0;
    this.angledReboundCount = 0; // Must reach >= 1 from an angled BumperWall to charge Thermopiles
    this.maxBounces = options.maxBounces ?? 8;
    this.alive = true;

    this.trail = [{ x: this.x, y: this.y }];
    this.reboundNodes = [];
    this.maxTrailLength = 34;
    this.blockedByHopper = false;
  }

  get isValidHeatGradient() {
    return this.angledReboundCount >= 1;
  }

  /**
   * Moves pulse, checks angled BumperWalls, Thermopile arrays, solid walls, and blocking hoppers,
   * and updates trail + particle sparks.
   */
  update(dt, bumperWalls, thermopiles, wallSolids, bounds, audio = null, onParticles = null, hoppers = []) {
    if (!this.alive) return;

    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    const steps = 4;
    const subDt = dt / steps;

    for (let s = 0; s < steps; s += 1) {
      if (!this.alive) break;
      const prevX = this.x;
      const prevY = this.y;
      this.x += this.vx * subDt;
      this.y += this.vy * subDt;

      // 1) Check Thermopile collision (strictly requires angledReboundCount >= 1!)
      for (const tp of thermopiles) {
        if (this._circleIntersectsRect(tp)) {
          const result = tp.receivePulse(this);
          this.hitThermopile = tp;
          this.chargeResult = result;
          this.trail.push({ x: this.x, y: this.y });
          this.alive = false;
          if (result.accepted) {
            if (audio) audio.playArrayCharge(tp.state === THERMOPILE_STATES.FULLY_CHARGED);
            if (onParticles) onParticles(this.x, this.y, 18, true);
          } else {
            if (audio) audio.playDirectReject();
            if (onParticles) onParticles(this.x, this.y, 8, false);
          }
          return;
        }
      }

      // 2) Check angled BumperWall reflections (reusable ReflectionUtils)
      let bounced = false;
      for (const bumper of bumperWalls) {
        const res = ReflectionUtils.reflectCircleFromOBB(this, bumper);
        if (res.hit) {
          bumper.triggerHit(res.contactX, res.contactY, res.nx, res.ny);
          this.bounces += 1;
          this.angledReboundCount += 1;
          this.life = Math.min(this.maxLife, this.life + 0.55);
          this.trail.push({ x: res.contactX, y: res.contactY });
          this.reboundNodes.push({ x: res.contactX, y: res.contactY, life: 0.45 });
          bounced = true;
          if (audio) audio.playBumperHit(this.angledReboundCount);
          if (onParticles) onParticles(res.contactX, res.contactY, 12, true);
          break;
        }
      }

      // 3) Check pulse-blocking cycling hoppers (timed energy redirection)
      if (!bounced && hoppers && hoppers.length > 0) {
        for (const hopper of hoppers) {
          if (!hopper.blocksPulses) continue;
          const hb = hopper.getHitbox();
          const hx = Math.max(hb.left, Math.min(hb.right, this.x));
          const hy = Math.max(hb.top, Math.min(hb.bottom, this.y));
          if (Math.hypot(this.x - hx, this.y - hy) <= this.radius) {
            hopper.hitFlash = 1;
            this.blockedByHopper = true;
            this.trail.push({ x: this.x, y: this.y });
            this.alive = false;
            if (audio) audio.playDirectReject();
            if (onParticles) onParticles(this.x, this.y, 10, false);
            return;
          }
        }
      }

      // 4) Check solid silo walls & outer hall boundaries (pulses never pass through solid walls)
      if (!bounced) {
        for (const wall of wallSolids) {
          if (wall.kind === "ground") continue;
          if (ReflectionUtils.reflectCircleFromAABB(this, prevX, prevY, wall)) {
            this.bounces += 1;
            this.trail.push({ x: this.x, y: this.y });
            bounced = true;
            if (onParticles) onParticles(this.x, this.y, 6, false);
            break;
          }
        }
      }

      if (!bounced) {
        let hitBoundary = false;
        if (this.x - this.radius <= bounds.minX) {
          this.x = bounds.minX + this.radius;
          this.vx = Math.abs(this.vx);
          hitBoundary = true;
        } else if (this.x + this.radius >= bounds.maxX) {
          this.x = bounds.maxX - this.radius;
          this.vx = -Math.abs(this.vx);
          hitBoundary = true;
        }
        if (this.y - this.radius <= bounds.minY) {
          this.y = bounds.minY + this.radius;
          this.vy = Math.abs(this.vy);
          hitBoundary = true;
        } else if (this.y + this.radius >= bounds.floorY) {
          this.y = bounds.floorY - this.radius;
          this.vy = -Math.abs(this.vy);
          hitBoundary = true;
        }
        if (hitBoundary) {
          this.bounces += 1;
          this.trail.push({ x: this.x, y: this.y });
        }
      }

      if (this.bounces > this.maxBounces) {
        this.alive = false;
        if (onParticles) onParticles(this.x, this.y, 8, false);
        break;
      }
    }

    for (let i = this.reboundNodes.length - 1; i >= 0; i -= 1) {
      this.reboundNodes[i].life -= dt;
      if (this.reboundNodes[i].life <= 0) {
        this.reboundNodes.splice(i, 1);
      }
    }

    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > this.maxTrailLength) {
      this.trail.shift();
    }

    if (Math.random() < dt * 45 && onParticles) {
      onParticles(this.x + (Math.random() - 0.5) * 6, this.y + (Math.random() - 0.5) * 6, 1, false);
    }
  }

  _circleIntersectsRect(rect) {
    const cx = Math.max(rect.left, Math.min(rect.right, this.x));
    const cy = Math.max(rect.top, Math.min(rect.bottom, this.y));
    return Math.hypot(this.x - cx, this.y - cy) <= this.radius;
  }

  /**
   * Draws the energy pulse. Visually distinguishes raw direct ember pulses
   * from valid heat-gradient pulses after an angled bumper rebound.
   */
  draw(ctx) {
    const C = CONFIG.COLORS;
    const valid = this.isValidHeatGradient;
    ctx.save();

    if (this.trail.length >= 2) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 1; i < this.trail.length; i += 1) {
        const t = i / this.trail.length;
        const p0 = this.trail[i - 1];
        const p1 = this.trail[i];

        ctx.strokeStyle = valid
          ? `rgba(255, 86, 16, ${t * 0.68})`
          : `rgba(190, 130, 74, ${t * 0.32})`;
        ctx.lineWidth = Math.max(2, t * (valid ? 15 : 8));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = valid
          ? `rgba(255, 232, 164, ${t * 0.92})`
          : `rgba(243, 197, 86, ${t * 0.45})`;
        ctx.lineWidth = Math.max(1, t * (valid ? 5.5 : 2.5));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Rebound flash nodes along the trail
    for (const rn of this.reboundNodes) {
      const a = Math.max(0, rn.life / 0.45);
      ctx.fillStyle = `rgba(255, 244, 200, ${a * 0.9})`;
      ctx.beginPath();
      ctx.arc(rn.x, rn.y, 4 + (1 - a) * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    const haloR = valid ? this.radius * 2.6 : this.radius * 1.7;
    const halo = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, haloR);
    halo.addColorStop(0, valid ? "rgba(255, 244, 200, 0.96)" : "rgba(243, 197, 86, 0.68)");
    halo.addColorStop(0.45, valid ? "rgba(255, 118, 24, 0.78)" : "rgba(199, 100, 52, 0.35)");
    halo.addColorStop(1, "rgba(255, 102, 20, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(this.x, this.y, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = valid ? C.energyHot : C.grainBright;
    ctx.strokeStyle = valid ? C.energyCore : C.woodTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * (valid ? 0.78 : 0.62), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Reusable metallic auxiliary exit door unlocked once its connected
 * Thermopile arrays reach 100% charge.
 */
class AuxiliaryDoor {
  /**
   * @param {object} options
   * @param {number} options.x - Center X coordinate on floor/terrace.
   * @param {number} options.y - Baseline Y coordinate (floor/terrace surface).
   * @param {string} [options.label]
   * @param {number[]} [options.requiredThermopiles] - 0-based indices into scene.thermopiles.
   */
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.width = options.width ?? 54;
    this.height = options.height ?? 84;
    this.label = options.label || "AUX-DOOR";
    this.requiredThermopiles = Array.isArray(options.requiredThermopiles) && options.requiredThermopiles.length > 0
      ? [...options.requiredThermopiles]
      : [0];
    this.reset();
  }

  reset() {
    this.unlocked = false;
    this.openProgress = 0;
    this.unlockFlash = 0;
    this.chargingProgress = 0; // 0..100 average across required thermopiles
    this.isPlayerNear = false;
    this.playerInside = false;
  }

  /** Checks whether the player character overlaps the open doorway interior. */
  isPlayerInside(player) {
    if (!player) return false;
    const withinX = Math.abs(player.x - this.x) <= this.width * 0.42;
    const withinY = player.y >= this.y - this.height + 8 && player.y <= this.y + 8;
    return withinX && withinY;
  }

  /**
   * Evaluates connected thermopiles, triggers unlock animation & sound,
   * and tracks player proximity/entry.
   */
  update(dt, thermopiles, player = null, audio = null, onSparks = null) {
    let totalPct = 0;
    let allCharged = true;

    for (const idx of this.requiredThermopiles) {
      const tp = thermopiles[idx];
      if (!tp) {
        allCharged = false;
        continue;
      }
      totalPct += tp.chargeValue;
      if (!tp.isCharged) {
        allCharged = false;
      }
    }

    this.chargingProgress = this.requiredThermopiles.length > 0
      ? totalPct / this.requiredThermopiles.length
      : 0;

    // Transition from locked -> unlocked when all required thermopiles are 100% charged
    if (!this.unlocked && allCharged) {
      this.unlocked = true;
      this.unlockFlash = 1;
      if (audio) audio.playDoorUnlock();
      if (onSparks) onSparks(this.x, this.y - this.height * 0.5, 22, true);
    }

    // Smooth door-opening animation
    if (this.unlocked && this.openProgress < 1) {
      this.openProgress = Math.min(1, this.openProgress + dt * 1.45);
    }
    if (this.unlockFlash > 0) {
      this.unlockFlash = Math.max(0, this.unlockFlash - dt * 1.8);
    }

    if (player) {
      const dist = Math.hypot(player.x - this.x, player.centerY - (this.y - this.height * 0.5));
      this.isPlayerNear = dist <= 110;
      this.playerInside = this.isPlayerInside(player);
    } else {
      this.isPlayerNear = false;
      this.playerInside = false;
    }
  }

  /**
   * Renders the metallic doorframe, sliding split blast shutters, charging progress,
   * linked thermopile indicator LEDs, and unlocked entry beacon.
   */
  draw(ctx, time, thermopiles, showPrompt = false) {
    const C = CONFIG.COLORS;
    const x = this.x - this.width * 0.5;
    const y = this.y - this.height;
    const w = this.width;
    const h = this.height;
    const easeOpen = 1 - Math.pow(1 - this.openProgress, 3);
    const pulse = 0.65 + 0.35 * Math.sin(time * 4.5 + this.x * 0.02);

    ctx.save();

    // Subtle power link trace toward required thermopiles when player is nearby
    if (showPrompt && this.isPlayerNear && !this.unlocked) {
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -(time * 28);
      ctx.lineWidth = 1.6;
      for (const idx of this.requiredThermopiles) {
        const tp = thermopiles[idx];
        if (!tp) continue;
        ctx.strokeStyle = tp.isCharged
          ? "rgba(255, 227, 156, 0.55)"
          : "rgba(255, 132, 36, 0.32)";
        ctx.beginPath();
        ctx.moveTo(this.x, y + 12);
        ctx.lineTo(tp.cx, tp.cy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1. Unlocked golden aura behind doorframe
    if (this.unlocked) {
      const auraR = 54 + easeOpen * 18 + this.unlockFlash * 22;
      const grad = ctx.createRadialGradient(this.x, this.y - h * 0.5, 6, this.x, this.y - h * 0.5, auraR);
      grad.addColorStop(0, `rgba(255, 232, 160, ${0.42 * pulse + this.unlockFlash * 0.3})`);
      grad.addColorStop(0.6, `rgba(114, 201, 122, ${0.18 * easeOpen})`);
      grad.addColorStop(1, "rgba(255, 157, 59, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y - h * 0.5, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Heavy metallic doorframe
    DrawUtils.rivetedPlate(ctx, x - 5, y - 6, w + 10, h + 6, C.metalDark, C.metalLight, C.metalOutline, 20);

    // Inner doorway chamber
    const innerX = x + 4;
    const innerY = y + 4;
    const innerW = w - 8;
    const innerH = h - 6;

    if (this.unlocked) {
      const portalGrad = ctx.createLinearGradient(this.x, innerY + innerH, this.x, innerY);
      portalGrad.addColorStop(0, "#ff9d3b");
      portalGrad.addColorStop(0.55, "#ffe39c");
      portalGrad.addColorStop(1, "#fff6d6");
      ctx.fillStyle = portalGrad;
      ctx.fillRect(innerX, innerY, innerW, innerH);

      // Rising shimmer bands inside opened doorway portal
      if (easeOpen > 0.15) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.26 * easeOpen})`;
        for (let b = 0; b < 3; b += 1) {
          const sy = innerY + innerH - (((time * 48 + b * 36) % innerH));
          ctx.fillRect(innerX + 3, sy, innerW - 6, 4);
        }
      }
    } else {
      ctx.fillStyle = "#110e0d";
      ctx.fillRect(innerX, innerY, innerW, innerH);
    }

    // 3. Sliding split metallic blast shutters (animated via easeOpen)
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, innerY, innerW, innerH);
    ctx.clip();

    const halfW = innerW * 0.5;
    const slideDist = halfW * easeOpen;

    // Left blast shutter
    DrawUtils.rivetedPlate(
      ctx,
      innerX - slideDist,
      innerY,
      halfW,
      innerH,
      C.metalMid,
      C.metalHighlight,
      C.metalOutline,
      22
    );
    // Right blast shutter
    DrawUtils.rivetedPlate(
      ctx,
      innerX + halfW + slideDist,
      innerY,
      halfW,
      innerH,
      C.metalMid,
      C.metalHighlight,
      C.metalOutline,
      22
    );

    // Center locking seal bar (visible when locked)
    if (easeOpen < 0.25) {
      const lockAlpha = 1 - easeOpen * 4;
      ctx.globalAlpha = lockAlpha;
      DrawUtils.outlinedRect(ctx, this.x - 12, this.y - h * 0.5 - 6, 24, 12, C.woodDark, C.metalOutline, 1.5);
      ctx.fillStyle = this.chargingProgress > 0 ? C.energyBright : "#e05d44";
      ctx.fillRect(this.x - 3, this.y - h * 0.5 - 3, 6, 6);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Inner doorway outline & threshold caution trim
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2;
    ctx.strokeRect(innerX, innerY, innerW, innerH);
    ctx.fillStyle = this.unlocked ? "#72c97a" : C.grainMid;
    ctx.fillRect(x, this.y - 4, w, 4);

    // 4. Unlocked Visual Indicator Beacon on top of doorframe
    const beaconY = y - 15;
    DrawUtils.outlinedRect(ctx, this.x - 10, beaconY, 20, 9, C.metalDark, C.metalOutline, 1.5);
    ctx.fillStyle = this.unlocked ? "#72c97a" : this.chargingProgress > 0 ? C.energyBright : "#e05d44";
    ctx.fillRect(this.x - 6, beaconY + 2, 12, 5);

    // 5. Charging Progress Bar, Linked Thermopile LEDs & Status Plaque
    const pct = Math.round(this.chargingProgress);
    const barW = Math.max(78, w + 26);
    const barX = this.x - barW * 0.5;
    const barY = y - 42;

    DrawUtils.outlinedRect(
      ctx,
      barX,
      barY,
      barW,
      23,
      C.hudBg,
      this.unlocked ? "#72c97a" : C.hudBorder,
      1.5
    );

    // Progress fill bar along bottom of plaque
    ctx.fillStyle = "#241d19";
    ctx.fillRect(barX + 4, barY + 16, barW - 8, 4);
    ctx.fillStyle = this.unlocked ? "#72c97a" : C.energyBright;
    ctx.fillRect(barX + 4, barY + 16, Math.max(0, (barW - 8) * (pct / 100)), 4);

    // Header label + connected thermopile pips
    ctx.fillStyle = this.unlocked ? "#72c97a" : C.grainBright;
    ctx.font = "700 9.5px Consolas, monospace";
    ctx.textAlign = "left";
    const statusTxt = this.unlocked ? "OPEN" : `${pct}%`;
    ctx.fillText(`${this.label} ${statusTxt}`, barX + 5, barY + 12);

    // Individual required thermopile indicator dots on right side of plaque
    const dotCount = this.requiredThermopiles.length;
    this.requiredThermopiles.forEach((tpIdx, i) => {
      const tp = thermopiles[tpIdx];
      const dotX = barX + barW - 8 - (dotCount - 1 - i) * 9;
      const dotY = barY + 8;
      ctx.fillStyle = tp && tp.isCharged ? "#72c97a" : tp && tp.chargeValue > 0 ? C.energyBright : "#e05d44";
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // 6. Entry / Unlock prompt when player approaches
    if (showPrompt && (this.isPlayerNear || this.unlocked)) {
      const promptText = this.unlocked
        ? "UNLOCKED — ENTER DOOR"
        : `LOCKED • CHARGE TP-${this.requiredThermopiles.map((i) => i + 1).join("+")}`;
      const pw = promptText.length * 6.3 + 16;
      const py = barY - 22;
      if (this.unlocked || this.isPlayerNear) {
        DrawUtils.outlinedRect(
          ctx,
          this.x - pw * 0.5,
          py,
          pw,
          18,
          C.hudBg,
          this.unlocked ? "#72c97a" : C.grainBright,
          1.2
        );
        ctx.fillStyle = this.unlocked ? "#a8f0ae" : C.textPrimary;
        ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(promptText, this.x, py + 12);
      }
    }

    ctx.restore();
  }
}

/**
 * Stationary Clogged Auger Hopper obstacle for Level 4+.
 * Renders unmistakable hazard stripes, jammed grain & spiral auger blades,
 * red strobing warning lamp, proximity danger cue, and collision hitbox.
 */
class CloggedHopper {
  /**
   * @param {object} options
   * @param {number} options.x - Initial horizontal anchor on supporting floor/deck.
   * @param {number} options.y - Supporting deck top baseline Y.
   * @param {number} [options.width] - Visual housing width.
   * @param {number} [options.height] - Visual height above supporting surface.
   * @param {string} [options.label]
   * @param {number} [options.patrolMinX] - Left track bound for moving hopper.
   * @param {number} [options.patrolMaxX] - Right track bound for moving hopper.
   * @param {number} [options.moveDuration] - Seconds per smooth rail traverse.
   * @param {number} [options.dwellDuration] - Seconds parked safely before warning.
   * @param {number} [options.warningDuration] - Pre-move warning strobe seconds.
   * @param {number} [options.startDir] - Initial travel direction (1 right, -1 left).
   * @param {boolean} [options.blocksPulses] - Whether housing blocks EnergyPulses.
   */
  constructor(options) {
    this.startX = options.x;
    this.x = options.x;
    this.y = options.y;
    this.width = options.width ?? 54;
    this.height = options.height ?? 42;
    this.label = options.label || "Clogged Auger Hopper";
    this.warnRadius = options.warnRadius ?? 138;
    this.blocksPulses = Boolean(options.blocksPulses);

    // Optional smooth cycling rail configuration (Level 5+)
    this.patrolMinX = options.patrolMinX ?? this.x;
    this.patrolMaxX = options.patrolMaxX ?? this.x;
    this.isMovingType = this.patrolMaxX > this.patrolMinX;
    this.dwellDuration = options.dwellDuration ?? 0.8;
    this.warningDuration = options.warningDuration ?? 0.75;
    this.moveDuration = options.moveDuration ?? 1.25;
    this.startDir = options.startDir ?? 1;

    this.hitFlash = 0;
    this.isPlayerNear = false;
    this.smokePhase = options.smokePhase ?? (this.x * 0.03);
    this.resetCycle();
  }

  /** Resets cycling patrol state cleanly for predictable timing on level start. */
  resetCycle() {
    this.x = this.isMovingType
      ? (this.startDir >= 0 ? this.patrolMinX : this.patrolMaxX)
      : this.startX;
    this.moveDir = this.startDir >= 0 ? 1 : -1;
    this.cycleState = this.isMovingType ? "dwelling" : "stationary"; // "stationary" | "dwelling" | "warning" | "moving"
    this.cycleTimer = 0;
    this.moveFromX = this.x;
    this.moveToX = this.moveDir > 0 ? this.patrolMaxX : this.patrolMinX;
  }

  /** Forgiving inner hazard hitbox so clean platformer leaps feel fair. */
  getHitbox() {
    const padX = 5;
    const padTop = 5;
    return {
      left: this.x - this.width * 0.5 + padX,
      right: this.x + this.width * 0.5 - padX,
      top: this.y - this.height + padTop,
      bottom: this.y - 2,
    };
  }

  /** Tests AABB overlap between the explorer and this jammed hopper hazard. */
  checkCollision(player) {
    if (!player) return false;
    const pRect = CollisionUtils.getPlayerRect(player.x, player.y, player.footHalfWidth, player.height - 4);
    return CollisionUtils.aabbIntersects(pRect, this.getHitbox());
  }

  update(dt, player = null, audio = null) {
    this.smokePhase += dt * 3.8;
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 2.4);
    }

    if (this.isMovingType) {
      this.cycleTimer += dt;
      if (this.cycleState === "dwelling") {
        if (this.cycleTimer >= this.dwellDuration) {
          this.cycleState = "warning";
          this.cycleTimer = 0;
          if (audio && this.isPlayerNear) {
            audio.playHopperWarning();
          }
        }
      } else if (this.cycleState === "warning") {
        if (this.cycleTimer >= this.warningDuration) {
          this.cycleState = "moving";
          this.cycleTimer = 0;
          this.moveFromX = this.x;
          this.moveToX = this.moveDir > 0 ? this.patrolMaxX : this.patrolMinX;
          if (audio) {
            audio.playHopperMove();
          }
        }
      } else if (this.cycleState === "moving") {
        const t = Math.min(1, this.cycleTimer / this.moveDuration);
        const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
        this.x = this.moveFromX + (this.moveToX - this.moveFromX) * eased;
        if (t >= 1) {
          this.x = this.moveToX;
          this.moveDir *= -1;
          this.cycleState = "dwelling";
          this.cycleTimer = 0;
        }
      }
    }

    this.isPlayerNear = player
      ? Math.hypot(player.x - this.x, player.y - this.y) <= this.warnRadius
      : false;
  }

  draw(ctx, time, showWarning = true) {
    const C = CONFIG.COLORS;
    const hw = this.width * 0.5;
    const topY = this.y - this.height;
    const isPreMoveWarning = this.cycleState === "warning";
    const strobeSpeed = isPreMoveWarning ? 18 : 7.2;
    const strobe = 0.5 + 0.5 * Math.sin(time * strobeSpeed + this.x * 0.05);
    const jiggleX = isPreMoveWarning ? Math.sin(time * 42) * 1.8 : 0;

    ctx.save();

    // 0. Guide track rail underneath cycling auger hoppers (with directional pre-move chevrons)
    if (this.isMovingType) {
      const railL = this.patrolMinX - hw + 6;
      const railR = this.patrolMaxX + hw - 6;
      DrawUtils.outlinedRect(ctx, railL, this.y - 5, railR - railL, 5, "#1d1816", C.metalOutline, 1.4);
      DrawUtils.outlinedRect(ctx, railL - 4, this.y - 9, 6, 9, C.metalMid, C.metalOutline, 1.2);
      DrawUtils.outlinedRect(ctx, railR - 2, this.y - 9, 6, 9, C.metalMid, C.metalOutline, 1.2);

      if (isPreMoveWarning || this.cycleState === "moving") {
        ctx.fillStyle = isPreMoveWarning ? (strobe > 0.4 ? "#ff5a3c" : "#ffd257") : "#ff9d3b";
        ctx.font = "700 10px Consolas, monospace";
        ctx.textAlign = "center";
        const arrow = this.moveDir > 0 ? ">>>" : "<<<";
        ctx.fillText(arrow, this.x + this.moveDir * (hw + 16), this.y - 12);
      }
    }

    ctx.translate(jiggleX, 0);

    // 1. Subtle danger glow & floor caution halo
    const auraAlpha =
      isPreMoveWarning || this.isPlayerNear ? 0.36 + strobe * 0.2 : 0.16 + strobe * 0.08;
    const grad = ctx.createRadialGradient(this.x, this.y - this.height * 0.45, 6, this.x, this.y - this.height * 0.45, hw + 22);
    grad.addColorStop(0, `rgba(255, 78, 48, ${auraAlpha + this.hitFlash * 0.35})`);
    grad.addColorStop(1, "rgba(255, 64, 32, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y - this.height * 0.45, hw + 22, 0, Math.PI * 2);
    ctx.fill();

    // 2. Heavy dark crimson-rusted trapezoidal hopper funnel
    ctx.beginPath();
    ctx.moveTo(this.x - hw, topY + 6);
    ctx.lineTo(this.x + hw, topY + 6);
    ctx.lineTo(this.x + hw * 0.72, this.y - 8);
    ctx.lineTo(this.x - hw * 0.72, this.y - 8);
    ctx.closePath();
    ctx.fillStyle = this.hitFlash > 0 || (isPreMoveWarning && strobe > 0.65) ? "#7d291e" : "#4b231e";
    ctx.fill();
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Base flange & yellow/black hazard caution chevrons (+ rolling rail wheels on moving hoppers)
    DrawUtils.outlinedRect(ctx, this.x - hw * 0.78, this.y - 10, this.width * 0.78, 10, "#231a18", C.metalOutline, 1.8);
    if (this.isMovingType) {
      const wheelRot = this.x * 0.12;
      [-hw * 0.45, hw * 0.45].forEach((wxOff) => {
        const wx = this.x + wxOff;
        const wy = this.y - 2;
        ctx.fillStyle = C.metalLight;
        ctx.strokeStyle = C.metalOutline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = C.grainBright;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(wheelRot) * 3.5, wy + Math.sin(wheelRot) * 3.5);
        ctx.lineTo(wx - Math.cos(wheelRot) * 3.5, wy - Math.sin(wheelRot) * 3.5);
        ctx.stroke();
      });
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.x - hw * 0.74, this.y - 9, this.width * 0.74, 8);
    ctx.clip();
    ctx.fillStyle = "#f2b632";
    for (let sx = -hw; sx < hw + 16; sx += 12) {
      ctx.beginPath();
      ctx.moveTo(this.x + sx, this.y - 1);
      ctx.lineTo(this.x + sx + 6, this.y - 1);
      ctx.lineTo(this.x + sx + 10, this.y - 9);
      ctx.lineTo(this.x + sx + 4, this.y - 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Jammed golden grain mound + helical auger screw teeth in throat
    ctx.fillStyle = C.grainDark;
    ctx.beginPath();
    ctx.ellipse(this.x, topY + 9, hw - 4, 8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#c8c2bd";
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 1.6;
    for (let k = -1; k <= 1; k += 1) {
      const bx = this.x + k * 14;
      const rattle = Math.sin(time * (isPreMoveWarning ? 36 : 24) + k * 2.1) * (isPreMoveWarning ? 1.5 : 0.8);
      ctx.beginPath();
      ctx.moveTo(bx - 6, topY + 8);
      ctx.lineTo(bx + rattle, topY - 4);
      ctx.lineTo(bx + 6, topY + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Top hopper steel collar rim
    DrawUtils.outlinedRect(ctx, this.x - hw - 3, topY + 4, this.width + 6, 8, C.metalMid, C.metalOutline, 1.8, C.metalHighlight);

    // 5. Strobing red hazard dome lamp on center plate
    DrawUtils.outlinedRect(ctx, this.x - 8, topY + 17, 16, 12, C.metalDark, C.metalOutline, 1.5);
    ctx.fillStyle = strobe > 0.45 ? "#ff4e32" : "#8f2618";
    ctx.beginPath();
    ctx.arc(this.x, topY + 23, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Wisp of overheating dark steam above jammed auger
    for (let s = 0; s < 2; s += 1) {
      const cycle = (this.smokePhase * 0.25 + s * 0.5) % 1;
      const sx = this.x + Math.sin(cycle * 5 + s) * 6;
      const sy = topY - 4 - cycle * 18;
      ctx.fillStyle = `rgba(92, 74, 66, ${(1 - cycle) * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5 + cycle * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Warning triangle badge & pre-move / proximity danger alert
    if (showWarning) {
      let badgeText = this.isPlayerNear ? "⚠ DANGER • LEAP CLEAR" : "⚠ CLOGGED AUGER";
      if (isPreMoveWarning) {
        badgeText = this.moveDir > 0 ? "⚠ MOVING SOON →" : "⚠ MOVING SOON ←";
      } else if (this.cycleState === "moving" && this.blocksPulses) {
        badgeText = "⚠ CYCLING BARRIER";
      }
      const bw = badgeText.length * 6.2 + 16;
      const by = topY - 29;
      DrawUtils.outlinedRect(
        ctx,
        this.x - bw * 0.5,
        by,
        bw,
        18,
        C.hudBg,
        isPreMoveWarning || this.isPlayerNear ? "#ff5a3c" : "#f2b632",
        1.4
      );
      ctx.fillStyle = isPreMoveWarning || this.isPlayerNear ? "#ff947a" : "#ffd257";
      ctx.font = "700 9.5px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(badgeText, this.x, by + 12.5);
    }

    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   8. Game State Initialization
   -------------------------------------------------------------------------- */

/**
 * Holds all mutable runtime state for Granary Thermopile.
 */
class GameState {
  constructor() {
    this.unlockedLevel = 1;
    this.completedLevels = new Set();
    this.levelScores = {};
    this.levelStars = {};
    this.unlockedRewards = [];
    this.lastEarnedScore = 0;
    this.lastRewardBreakdown = null;
    this.settings = {
      volume: 70,
      musicEnabled: true,
      sfxEnabled: true,
      ambientParticles: true,
      showTelemetry: false,
    };

    this.loadSettings();
    this.loadProgress();
    this.player = new Player(CONFIG.LOGICAL_WIDTH * 0.5, 608);
    this.reset();
  }

  /** Resets session state variables to initial defaults while preserving progression. */
  reset() {
    this.mode = GAME_STATES.TITLE;
    this.menuScreen = "main";
    this.currentLevel = 1;
    this.elapsedTime = 0;
    this.sessionTime = 0;
    this.frameCount = 0;
    this.fps = 0;
    this.showDebug = this.settings.showTelemetry;
    this.lastUnlockMessage = "";
    this.liveScore = 0;
    this.displayScore = this.totalScore;
    this.lastRewardBreakdown = null;

    // Core game resource placeholders
    this.thermopileTemp = 312.4;
    this.granaryReserves = 100;
    this.currentSector = LEVELS[0].sector;

    // Reset reusable explorer character on the central granary deck
    this.player.reset(CONFIG.LOGICAL_WIDTH * 0.5, 608, true);

    // Entity collections
    this.entities = [];
  }

  /** Prepares state for playing a specific unlocked level (1..7). */
  setLevel(levelNumber) {
    const levelInfo = LEVELS[levelNumber - 1] || LEVELS[0];
    const spawn = levelInfo.spawn || { x: CONFIG.LOGICAL_WIDTH * 0.5, y: 608 };
    this.currentLevel = levelInfo.number;
    this.currentSector = levelInfo.sector;
    this.sessionTime = 0;
    this.liveScore = 0;
    this.displayScore = this.totalScore;
    this.lastRewardBreakdown = null;
    this.thermopileTemp = 305 + levelInfo.number * 7.2;
    this.granaryReserves = 100;
    this.player.reset(spawn.x, spawn.y, true);
  }

  get totalScore() {
    return Object.values(this.levelScores).reduce((sum, s) => sum + (Number(s) || 0), 0);
  }

  get activeScore() {
    return this.totalScore + this.liveScore;
  }

  /** Canonical 7-state identifier across Main Menu, Level Selection, Playing, Paused, Level Completed, Game Over, Final Victory. */
  get gameState() {
    if (this.mode === GAME_STATES.TITLE) {
      return this.menuScreen === "levels" ? GAME_STATES.LEVEL_SELECTION : GAME_STATES.MAIN_MENU;
    }
    if (this.mode === GAME_STATES.LEVEL_COMPLETE && this.currentLevel >= LEVELS.length) {
      return GAME_STATES.FINAL_VICTORY;
    }
    return this.mode;
  }

  /** Marks the given level completed, records best score/stars/rewards, and unlocks the next sequential level. */
  completeLevel(levelNumber, earnedScore = 0, stars = 1, rewardBadge = null) {
    this.completedLevels.add(levelNumber);
    const prevBest = this.levelScores[levelNumber] || 0;
    this.lastEarnedScore = Math.max(0, Math.round(earnedScore));
    this.levelScores[levelNumber] = Math.max(prevBest, this.lastEarnedScore);

    const prevStars = this.levelStars[levelNumber] || 0;
    this.levelStars[levelNumber] = Math.max(prevStars, Math.max(1, Math.min(3, stars)));

    const badge = rewardBadge || (LEVELS[levelNumber - 1] && LEVELS[levelNumber - 1].rewardBadge);
    if (badge && !this.unlockedRewards.includes(badge)) {
      this.unlockedRewards.push(badge);
    }

    let newlyUnlocked = null;
    if (levelNumber >= this.unlockedLevel && levelNumber < LEVELS.length) {
      this.unlockedLevel = levelNumber + 1;
      newlyUnlocked = this.unlockedLevel;
    }

    this.liveScore = 0;
    this.displayScore = this.totalScore;
    this.saveProgress();
    return newlyUnlocked;
  }

  /** Resets unlocked level progress back to only Level 1 unlocked. */
  resetProgress() {
    this.unlockedLevel = 1;
    this.completedLevels.clear();
    this.levelScores = {};
    this.levelStars = {};
    this.unlockedRewards = [];
    this.lastEarnedScore = 0;
    this.lastRewardBreakdown = null;
    this.liveScore = 0;
    this.displayScore = 0;
    this.saveProgress();
  }

  saveProgress() {
    try {
      const payload = {
        unlockedLevel: this.unlockedLevel,
        completedLevels: Array.from(this.completedLevels),
        levelScores: this.levelScores,
        levelStars: this.levelStars,
        unlockedRewards: this.unlockedRewards,
      };
      window.localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(payload));
    } catch {
      // Ignore storage errors in restricted browser modes
    }
  }

  loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.PROGRESS);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const maxLevel = LEVELS.length;
      if (typeof parsed.unlockedLevel === "number") {
        this.unlockedLevel = Math.max(1, Math.min(maxLevel, Math.floor(parsed.unlockedLevel)));
      }
      if (Array.isArray(parsed.completedLevels)) {
        this.completedLevels = new Set(
          parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= maxLevel)
        );
      }
      if (parsed.levelScores && typeof parsed.levelScores === "object") {
        this.levelScores = { ...parsed.levelScores };
      }
      if (parsed.levelStars && typeof parsed.levelStars === "object") {
        this.levelStars = { ...parsed.levelStars };
      }
      if (Array.isArray(parsed.unlockedRewards)) {
        this.unlockedRewards = parsed.unlockedRewards.filter((r) => typeof r === "string");
      }
    } catch {
      this.unlockedLevel = 1;
      this.completedLevels = new Set();
      this.levelScores = {};
      this.levelStars = {};
      this.unlockedRewards = [];
    }
  }

  saveSettings() {
    try {
      window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors in restricted browser modes
    }
  }

  loadSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.volume === "number") {
        this.settings.volume = Math.max(0, Math.min(100, parsed.volume));
      }
      if (typeof parsed.musicEnabled === "boolean") {
        this.settings.musicEnabled = parsed.musicEnabled;
      }
      if (typeof parsed.sfxEnabled === "boolean") {
        this.settings.sfxEnabled = parsed.sfxEnabled;
      }
      if (typeof parsed.ambientParticles === "boolean") {
        this.settings.ambientParticles = parsed.ambientParticles;
      }
      if (typeof parsed.showTelemetry === "boolean") {
        this.settings.showTelemetry = parsed.showTelemetry;
      }
    } catch {
      // Keep default settings
    }
  }
}

/* --------------------------------------------------------------------------
   4. Reusable Cartoon & Pixel-Inspired Drawing Utilities
   -------------------------------------------------------------------------- */

const DrawUtils = {
  /**
   * Draws a crisp outlined rectangle with optional stepped top highlight.
   */
  outlinedRect(ctx, x, y, w, h, fill, stroke = CONFIG.COLORS.metalOutline, lineWidth = 2, highlight = null) {
    const px = Math.round(x);
    const py = Math.round(y);
    const pw = Math.round(w);
    const ph = Math.round(h);

    ctx.fillStyle = fill;
    ctx.fillRect(px, py, pw, ph);

    if (highlight) {
      ctx.fillStyle = highlight;
      ctx.fillRect(px + 2, py + 2, Math.max(0, pw - 4), Math.min(4, ph - 4));
    }

    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(px, py, pw, ph);
  },

  /**
   * Draws a metallic plate with corner/edge rivets for industrial crispness.
   */
  rivetedPlate(ctx, x, y, w, h, fill, highlight, stroke = CONFIG.COLORS.metalOutline, rivetStep = 28) {
    this.outlinedRect(ctx, x, y, w, h, fill, stroke, 2, highlight);

    ctx.fillStyle = CONFIG.COLORS.metalHighlight;
    const margin = 6;
    for (let rx = x + margin; rx <= x + w - margin; rx += rivetStep) {
      ctx.fillRect(Math.round(rx) - 1, Math.round(y + margin) - 1, 3, 3);
      if (h > 22) {
        ctx.fillRect(Math.round(rx) - 1, Math.round(y + h - margin) - 2, 3, 3);
      }
    }
  },

  /**
   * Draws a weathered timber beam with subtle pixel-style wood grain notches.
   */
  timberBeam(ctx, x, y, w, h, horizontal = true) {
    const C = CONFIG.COLORS;
    this.outlinedRect(ctx, x, y, w, h, C.woodMid, C.woodOutline, 2, C.woodLight);

    ctx.fillStyle = C.woodDark;
    if (horizontal) {
      for (let gx = x + 14; gx < x + w - 16; gx += 36) {
        ctx.fillRect(Math.round(gx), Math.round(y + h * 0.55), 14, 2);
      }
    } else {
      for (let gy = y + 14; gy < y + h - 16; gy += 32) {
        ctx.fillRect(Math.round(x + w * 0.48), Math.round(gy), 2, 12);
      }
    }
  },

  /**
   * Draws an industrial toothed gear at (cx, cy).
   */
  gear(ctx, cx, cy, outerR, innerR, teeth, angle, fill, rimFill, stroke = CONFIG.COLORS.metalOutline) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;

      const rRoot = outerR - 8;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
      } else {
        ctx.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
      }
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * rRoot, Math.sin(a3) * rRoot);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner rim and spokes
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fillStyle = rimFill;
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    for (let s = 0; s < 4; s += 1) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sa) * innerR, Math.sin(sa) * innerR);
      ctx.stroke();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(5, innerR * 0.3), 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.COLORS.metalHighlight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  },

  /**
   * Draws a diagonal warm golden light shaft from upper skylights.
   */
  lightShaft(ctx, xTop, wTop, xBot, wBot, yTop, yBot, intensity = 0.14) {
    const grad = ctx.createLinearGradient(xTop, yTop, xBot, yBot);
    grad.addColorStop(0, `rgba(255, 224, 138, ${intensity})`);
    grad.addColorStop(0.6, `rgba(243, 197, 86, ${intensity * 0.45})`);
    grad.addColorStop(1, "rgba(243, 197, 86, 0)");

    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(xTop, yTop);
    ctx.lineTo(xTop + wTop, yTop);
    ctx.lineTo(xBot + wBot, yBot);
    ctx.lineTo(xBot, yBot);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};

/* --------------------------------------------------------------------------
   5. Reusable Environment Objects
   -------------------------------------------------------------------------- */

/**
 * Large side-view industrial grain silo with conical hopper, sight-glass,
 * structural banding, ladder, and optional thermopile heating collars.
 */
class GrainSilo {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.width = options.width;
    this.height = options.height;
    this.grainLevel = options.grainLevel ?? 0.72;
    this.hasHeaterBands = options.hasHeaterBands ?? true;
    this.hasLadder = options.hasLadder ?? true;
    this.label = options.label || "";
  }

  draw(ctx, time) {
    const C = CONFIG.COLORS;
    const { x, y, width, height } = this;
    const coneTopH = 34;
    const hopperH = 44;
    const bodyY = y + coneTopH;
    const bodyH = height - coneTopH - hopperH;

    ctx.save();

    // Conical roof cap
    ctx.beginPath();
    ctx.moveTo(x - 6, bodyY);
    ctx.lineTo(x + width * 0.5, y);
    ctx.lineTo(x + width + 6, bodyY);
    ctx.closePath();
    ctx.fillStyle = C.metalMid;
    ctx.fill();
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Roof vent turret
    DrawUtils.outlinedRect(ctx, x + width * 0.5 - 14, y - 14, 28, 16, C.metalDark, C.metalOutline, 2, C.metalLight);

    // Cylindrical silo body with stepped 3-tone shading
    DrawUtils.outlinedRect(ctx, x, bodyY, width, bodyH, C.metalMid, C.metalOutline, 2.5);
    ctx.fillStyle = C.metalLight;
    ctx.fillRect(x + 12, bodyY + 2, Math.floor(width * 0.24), bodyH - 4);
    ctx.fillStyle = C.metalDark;
    ctx.fillRect(x + Math.floor(width * 0.72), bodyY + 2, Math.floor(width * 0.26), bodyH - 4);

    // Horizontal corrugated seam ribs
    ctx.fillStyle = C.metalOutline;
    for (let ry = bodyY + 34; ry < bodyY + bodyH - 12; ry += 34) {
      ctx.fillRect(x + 2, ry, width - 4, 2);
      ctx.fillStyle = C.metalHighlight;
      ctx.fillRect(x + 6, ry + 2, width * 0.35, 1);
      ctx.fillStyle = C.metalOutline;
    }

    // Glowing orange thermopile heater bands around silo waist
    if (this.hasHeaterBands) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 3.1 + x * 0.02);
      [0.32, 0.68].forEach((ratio) => {
        const bandY = bodyY + bodyH * ratio;
        DrawUtils.outlinedRect(ctx, x - 3, bandY, width + 6, 12, C.metalDark, C.metalOutline, 2);
        ctx.fillStyle = `rgba(255, 118, 28, ${0.45 + 0.45 * pulse})`;
        ctx.fillRect(x + 6, bandY + 4, width - 12, 4);
      });
    }

    // Golden grain level sight-glass window
    const glassW = 18;
    const glassH = Math.max(48, bodyH * 0.58);
    const glassX = x + width * 0.5 - glassW * 0.5;
    const glassY = bodyY + (bodyH - glassH) * 0.5;
    DrawUtils.outlinedRect(ctx, glassX, glassY, glassW, glassH, "#120e0b", C.metalOutline, 2);

    const fillH = Math.max(8, (glassH - 6) * this.grainLevel);
    const fillY = glassY + glassH - 3 - fillH;
    ctx.fillStyle = C.grainMid;
    ctx.fillRect(glassX + 3, fillY, glassW - 6, fillH);
    ctx.fillStyle = C.grainBright;
    ctx.fillRect(glassX + 3, fillY, glassW - 6, 5);

    // Conical bottom hopper
    const hopperY = bodyY + bodyH;
    ctx.beginPath();
    ctx.moveTo(x + 2, hopperY);
    ctx.lineTo(x + width - 2, hopperY);
    ctx.lineTo(x + width * 0.65, hopperY + hopperH);
    ctx.lineTo(x + width * 0.35, hopperY + hopperH);
    ctx.closePath();
    ctx.fillStyle = C.metalDark;
    ctx.fill();
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Side access ladder
    if (this.hasLadder) {
      const lx = x + width - 18;
      ctx.strokeStyle = C.woodTrim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx, bodyY + 10);
      ctx.lineTo(lx, bodyY + bodyH - 8);
      ctx.moveTo(lx + 11, bodyY + 10);
      ctx.lineTo(lx + 11, bodyY + bodyH - 8);
      for (let rungY = bodyY + 20; rungY < bodyY + bodyH - 12; rungY += 16) {
        ctx.moveTo(lx, rungY);
        ctx.lineTo(lx + 11, rungY);
      }
      ctx.stroke();
    }

    // Stenciled silo ID badge
    if (this.label) {
      ctx.fillStyle = C.grainBright;
      ctx.font = "700 12px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(this.label, x + width * 0.5, bodyY + 22);
    }

    ctx.restore();
  }
}

/**
 * Walkable terraced wooden-and-metallic grain storage platform.
 * Uses a bright, readable top lip so playable ledges stand out clearly.
 */
class TerracedPlatform {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.width = options.width;
    this.deckHeight = options.deckHeight ?? 20;
    this.supportHeight = options.supportHeight ?? 90;
    this.hasRailing = options.hasRailing ?? true;
    this.style = options.style ?? "hybrid"; // "hybrid" | "wood" | "metal"
  }

  draw(ctx) {
    const C = CONFIG.COLORS;
    const { x, y, width, deckHeight, supportHeight } = this;

    ctx.save();

    // Background support posts & diagonal struts
    const postPositions = [x + 18, x + width - 30];
    if (width > 260) {
      postPositions.splice(1, 0, x + width * 0.5 - 6);
    }

    postPositions.forEach((px) => {
      DrawUtils.timberBeam(ctx, px, y + deckHeight - 2, 12, supportHeight, false);
    });

    // Diagonal iron cross-braces
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 24, y + deckHeight + 4);
    ctx.lineTo(x + 76, y + deckHeight + Math.min(54, supportHeight * 0.65));
    ctx.moveTo(x + width - 24, y + deckHeight + 4);
    ctx.lineTo(x + width - 76, y + deckHeight + Math.min(54, supportHeight * 0.65));
    ctx.stroke();

    ctx.strokeStyle = C.metalMid;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Back safety railing (muted behind gameplay lane)
    if (this.hasRailing) {
      const railY = y - 28;
      ctx.strokeStyle = C.metalOutline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 6, railY);
      ctx.lineTo(x + width - 6, railY);
      ctx.moveTo(x + 6, railY + 14);
      ctx.lineTo(x + width - 6, railY + 14);
      for (let rx = x + 10; rx <= x + width - 10; rx += 56) {
        ctx.moveTo(rx, railY);
        ctx.lineTo(rx, y);
      }
      ctx.stroke();

      ctx.strokeStyle = C.metalLight;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Platform deck surface
    if (this.style === "metal") {
      DrawUtils.rivetedPlate(ctx, x, y, width, deckHeight, C.metalMid, C.grainMid, C.metalOutline, 34);
    } else {
      // Top timber plank + riveted steel under-girder
      const woodH = Math.ceil(deckHeight * 0.58);
      const steelH = deckHeight - woodH;
      DrawUtils.timberBeam(ctx, x, y, width, woodH, true);
      DrawUtils.rivetedPlate(ctx, x + 2, y + woodH, width - 4, steelH + 4, C.metalDark, C.metalLight, C.metalOutline, 32);

      // Sunlit golden rim on top edge to keep playable terrace ultra-clear
      ctx.fillStyle = C.grainBright;
      ctx.fillRect(x + 2, y + 1, width - 4, 2);
    }

    ctx.restore();
  }
}

/**
 * Industrial grain chute with angled metallic trough and animated falling grain.
 */
class GrainChute {
  constructor(options) {
    this.x1 = options.x1;
    this.y1 = options.y1;
    this.x2 = options.x2;
    this.y2 = options.y2;
    this.width = options.width ?? 22;
    this.pourDrop = options.pourDrop ?? 58;
  }

  draw(ctx, time) {
    const C = CONFIG.COLORS;
    const { x1, y1, x2, y2, width, pourDrop } = this;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const length = Math.hypot(x2 - x1, y2 - y1);

    ctx.save();

    // Angled chute trough
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);
    DrawUtils.rivetedPlate(ctx, 0, -width * 0.5, length, width, C.metalMid, C.metalHighlight, C.metalOutline, 30);

    // Animated golden grain pulses sliding inside chute window
    ctx.fillStyle = C.grainBright;
    for (let i = 0; i < 4; i += 1) {
      const progress = ((time * 0.65 + i * 0.25) % 1);
      const gx = 10 + progress * Math.max(12, length - 28);
      ctx.fillRect(gx, -3, 12, 6);
    }
    ctx.restore();

    // Discharge spout collar
    DrawUtils.outlinedRect(ctx, x2 - 12, y2 - 8, 24, 20, C.metalDark, C.metalOutline, 2, C.metalLight);

    // Falling golden grain stream into storage bin/conveyor below
    if (pourDrop > 0) {
      const streamGrad = ctx.createLinearGradient(x2, y2 + 12, x2, y2 + 12 + pourDrop);
      streamGrad.addColorStop(0, C.grainGlow);
      streamGrad.addColorStop(0.7, C.grainBright);
      streamGrad.addColorStop(1, "rgba(212, 152, 44, 0.15)");

      ctx.fillStyle = streamGrad;
      ctx.fillRect(x2 - 4, y2 + 12, 8, pourDrop);

      // Animated falling grain flecks
      ctx.fillStyle = C.grainGlow;
      for (let i = 0; i < 6; i += 1) {
        const t = (time * 1.6 + i * 0.17) % 1;
        const gy = y2 + 12 + t * pourDrop;
        const gx = x2 + Math.sin(i * 2.1 + time * 5) * 4;
        ctx.fillRect(Math.round(gx) - 1, Math.round(gy), 3, 4);
      }
    }

    ctx.restore();
  }
}

/**
 * Industrial belt conveyor with rollers, stanchions, and moving grain mounds.
 */
class ConveyorSystem {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.width = options.width;
    this.height = options.height ?? 18;
    this.legHeight = options.legHeight ?? 48;
    this.direction = options.direction ?? 1; // 1 = right, -1 = left
    this.speed = options.speed ?? 48;
  }

  draw(ctx, time) {
    const C = CONFIG.COLORS;
    const { x, y, width, height, legHeight, direction, speed } = this;
    const r = height * 0.5;

    ctx.save();

    // Support stanchions
    [x + 28, x + width * 0.5, x + width - 28].forEach((lx) => {
      DrawUtils.outlinedRect(ctx, lx - 5, y + height - 2, 10, legHeight, C.metalDark, C.metalOutline, 2);
    });

    // Main belt housing
    DrawUtils.outlinedRect(ctx, x + r, y, width - r * 2, height, C.metalDark, C.metalOutline, 2.5, C.metalMid);

    // Animated belt treads along top & bottom edges
    const offset = ((time * speed * direction) % 24 + 24) % 24;
    ctx.fillStyle = C.metalHighlight;
    for (let tx = x + r + offset; tx < x + width - r - 4; tx += 24) {
      ctx.fillRect(Math.round(tx), y + 2, 8, 3);
    }

    // Moving golden grain mounds riding the belt
    const span = width - 48;
    for (let m = 0; m < 4; m += 1) {
      const raw = (time * speed * direction + m * (span / 4));
      const mx = x + 24 + (((raw % span) + span) % span);
      ctx.beginPath();
      ctx.moveTo(mx - 14, y + 1);
      ctx.quadraticCurveTo(mx, y - 14, mx + 14, y + 1);
      ctx.closePath();
      ctx.fillStyle = C.grainMid;
      ctx.fill();
      ctx.strokeStyle = C.woodOutline;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = C.grainBright;
      ctx.fillRect(Math.round(mx - 5), y - 7, 10, 3);
    }

    // End drive rollers
    [x + r, x + width - r].forEach((cx, idx) => {
      ctx.beginPath();
      ctx.arc(cx, y + r, r + 1, 0, Math.PI * 2);
      ctx.fillStyle = C.metalLight;
      ctx.fill();
      ctx.strokeStyle = C.metalOutline;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rotating spoke dot
      const ang = time * 3.5 * direction + idx;
      ctx.fillStyle = C.energyBright;
      ctx.fillRect(
        Math.round(cx + Math.cos(ang) * (r * 0.45)) - 1,
        Math.round(y + r + Math.sin(ang) * (r * 0.45)) - 1,
        3,
        3
      );
    });

    ctx.restore();
  }
}

/**
 * Reusable cluster of plump burlap grain sacks and storage barrels/crates.
 */
class GrainSackCluster {
  constructor(options) {
    this.x = options.x;
    this.y = options.y; // Baseline Y (floor/platform top)
    this.count = options.count ?? 3;
    this.hasCrate = options.hasCrate ?? false;
  }

  draw(ctx) {
    const C = CONFIG.COLORS;
    const { x, y, count, hasCrate } = this;

    ctx.save();

    if (hasCrate) {
      const cx = x - 34;
      const cy = y - 34;
      DrawUtils.outlinedRect(ctx, cx, cy, 34, 34, C.woodMid, C.woodOutline, 2, C.woodLight);
      ctx.strokeStyle = C.woodDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy + 3);
      ctx.lineTo(cx + 31, cy + 31);
      ctx.stroke();
    }

    // Bottom row sacks + optional stacked top sack
    const positions = [];
    for (let i = 0; i < Math.min(count, 2); i += 1) {
      positions.push({ sx: x + i * 26, sy: y });
    }
    if (count >= 3) {
      positions.push({ sx: x + 13, sy: y - 19 });
    }

    positions.forEach(({ sx, sy }) => {
      // Sack body
      ctx.beginPath();
      ctx.moveTo(sx + 4, sy);
      ctx.quadraticCurveTo(sx - 2, sy - 16, sx + 5, sy - 23);
      ctx.lineTo(sx + 21, sy - 23);
      ctx.quadraticCurveTo(sx + 28, sy - 16, sx + 22, sy);
      ctx.closePath();
      ctx.fillStyle = C.sackMid;
      ctx.fill();
      ctx.strokeStyle = C.woodOutline;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Warm top highlight & tied neck
      ctx.fillStyle = C.sackLight;
      ctx.fillRect(sx + 6, sy - 20, 12, 5);
      DrawUtils.outlinedRect(ctx, sx + 9, sy - 27, 8, 5, C.sackShadow, C.woodOutline, 1.5);

      // Grain emblem stripe
      ctx.fillStyle = C.grainMid;
      ctx.fillRect(sx + 7, sy - 11, 12, 3);
    });

    ctx.restore();
  }
}

/**
 * Glowing orange thermopile energy pipework with elbows, collars, and pulsing core.
 */
class EnergyPipe {
  constructor(points, options = {}) {
    this.points = points;
    this.width = options.width ?? 12;
    this.energized = options.energized ?? true;
    this.phaseOffset = options.phaseOffset ?? 0;
  }

  draw(ctx, time) {
    if (this.points.length < 2) return;
    const C = CONFIG.COLORS;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Outer dark casing outline
    this._trace(ctx);
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = this.width + 4;
    ctx.stroke();

    // Metallic pipe body
    this._trace(ctx);
    ctx.strokeStyle = C.metalMid;
    ctx.lineWidth = this.width;
    ctx.stroke();

    // Glowing orange energy channel along pipe center
    if (this.energized) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 4.2 + this.phaseOffset);
      this._trace(ctx);
      ctx.strokeStyle = `rgba(255, 118, 24, ${0.5 + 0.45 * pulse})`;
      ctx.lineWidth = Math.max(3, this.width * 0.42);
      ctx.stroke();

      this._trace(ctx);
      ctx.strokeStyle = `rgba(255, 227, 156, ${0.45 + 0.4 * pulse})`;
      ctx.lineWidth = Math.max(1.5, this.width * 0.18);
      ctx.stroke();
    }

    // Joint collars at waypoints
    this.points.forEach(([px, py]) => {
      DrawUtils.outlinedRect(
        ctx,
        px - this.width * 0.65,
        py - this.width * 0.65,
        this.width * 1.3,
        this.width * 1.3,
        C.metalDark,
        C.metalOutline,
        2,
        C.metalHighlight
      );
    });

    ctx.restore();
  }

  _trace(ctx) {
    ctx.beginPath();
    ctx.moveTo(this.points[0][0], this.points[0][1]);
    for (let i = 1; i < this.points.length; i += 1) {
      ctx.lineTo(this.points[i][0], this.points[i][1]);
    }
  }
}

/**
 * Ambient golden dust motes & warm thermopile sparks drifting through the hall.
 */
class AtmosphericParticles {
  constructor(count = 48) {
    this.particles = [];
    for (let i = 0; i < count; i += 1) {
      const isSpark = i < 14;
      this.particles.push({
        x: isSpark
          ? CONFIG.LOGICAL_WIDTH * 0.5 + (Math.random() - 0.5) * 180
          : Math.random() * CONFIG.LOGICAL_WIDTH,
        y: isSpark
          ? 280 + Math.random() * 240
          : 60 + Math.random() * (CONFIG.LOGICAL_HEIGHT - 120),
        vx: (Math.random() - 0.5) * (isSpark ? 16 : 12),
        vy: isSpark ? -(18 + Math.random() * 26) : -(4 + Math.random() * 10),
        size: isSpark ? 2 + Math.random() * 2.5 : 1.5 + Math.random() * 2.5,
        alpha: 0.25 + Math.random() * 0.55,
        isSpark,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 2.4;

      if (p.y < 40) {
        p.y = p.isSpark ? 510 : CONFIG.LOGICAL_HEIGHT - 70;
        p.x = p.isSpark
          ? CONFIG.LOGICAL_WIDTH * 0.5 + (Math.random() - 0.5) * 180
          : Math.random() * CONFIG.LOGICAL_WIDTH;
      }
      if (p.x < 0) p.x = CONFIG.LOGICAL_WIDTH;
      if (p.x > CONFIG.LOGICAL_WIDTH) p.x = 0;
    }
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const flicker = 0.7 + 0.3 * Math.sin(p.phase);
      ctx.fillStyle = p.isSpark
        ? `rgba(255, 157, 59, ${p.alpha * flicker})`
        : `rgba(255, 226, 138, ${p.alpha * flicker * 0.75})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.size), Math.ceil(p.size));
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   6. Layered Side-View Grain Elevator Scene
   -------------------------------------------------------------------------- */

/**
 * Composes all background, midground, playable architecture, and foreground
 * atmospheric layers for Granary Thermopile.
 */
class EnvironmentScene {
  constructor() {
    this.particles = new AtmosphericParticles(52);
    this.isTutorialRoom = false;
    this.usesMainHall = true;
    this.activeLevelNumber = 0;
    this.tutorialPhase = 1;
    this.level2Phase = 4;
    this.level3Phase = 7;
    this.level4Phase = 10;
    this.level5Phase = 13;
    this.level6Phase = 16;
    this.level7Phase = 19;
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.selectedBumperIndex = 1;
    this.draggingBumperIndex = -1;
    this.bumperDragOffsetDeg = 0;
    this.selectedThermopileIndex = -1;
    this.draggingThermopileIndex = -1;
    this.energyPulses = [];
    this.fadingTrails = [];
    this.energySparks = [];
    this.worldHints = [];
    this.hoppers = [];
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: 640, y: 608 };
    this.activePathPreview = null;
    this.auxiliaryDoors = [];

    this._setupMainElevatorHall(0);
  }

  /**
   * Builds the full industrial grain elevator hall (used for Title showcase and Levels 5-7).
   */
  _setupMainElevatorHall(levelNumber = 0) {
    this.isTutorialRoom = false;
    this.usesMainHall = true;
    this.activeLevelNumber = levelNumber;
    this.tutorialPhase = 0;
    this.level2Phase = 0;
    this.level3Phase = 0;
    this.level4Phase = 0;
    this.level5Phase = 0;
    this.level6Phase = 0;
    this.level7Phase = 0;
    this.hoppers = [];
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: 640, y: 608 };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 68,
        y: 128,
        width: 152,
        height: 410,
        grainLevel: 0.82,
        hasHeaterBands: true,
        label: "SILO-01",
      }),
      new GrainSilo({
        x: 1054,
        y: 150,
        width: 146,
        height: 365,
        grainLevel: 0.64,
        hasHeaterBands: true,
        label: "SILO-02",
      }),
    ];

    this.platforms = [
      new TerracedPlatform({
        x: 248,
        y: 332,
        width: 245,
        deckHeight: 20,
        supportHeight: 112,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 280,
        y: 454,
        width: 255,
        deckHeight: 20,
        supportHeight: 154,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 785,
        y: 304,
        width: 245,
        deckHeight: 20,
        supportHeight: 138,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 745,
        y: 446,
        width: 270,
        deckHeight: 20,
        supportHeight: 162,
        style: "metal",
      }),
    ];

    this.chutes = [
      new GrainChute({ x1: 185, y1: 248, x2: 312, y2: 314, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 425, y1: 352, x2: 472, y2: 432, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 1110, y1: 512, x2: 1018, y2: 552, width: 22, pourDrop: 38 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 84, y: 570, width: 320, height: 18, legHeight: 40, direction: 1, speed: 46 }),
      new ConveyorSystem({ x: 816, y: 428, width: 192, height: 16, legHeight: 0, direction: -1, speed: 38 }),
    ];

    this.pipes = [
      new EnergyPipe([[640, 290], [640, 224], [470, 224], [470, 260], [220, 260]], { width: 12, phaseOffset: 0.2 }),
      new EnergyPipe([[640, 290], [640, 224], [835, 224], [835, 250], [1054, 250]], { width: 12, phaseOffset: 1.4 }),
      new EnergyPipe([[576, 476], [516, 476], [516, 610]], { width: 10, phaseOffset: 2.1 }),
      new EnergyPipe([[704, 476], [764, 476], [764, 610]], { width: 10, phaseOffset: 2.8 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 274, y: 332, count: 3, hasCrate: true }),
      new GrainSackCluster({ x: 310, y: 454, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 818, y: 304, count: 3, hasCrate: true }),
      new GrainSackCluster({ x: 422, y: 608, count: 3, hasCrate: true }),
      new GrainSackCluster({ x: 938, y: 608, count: 3, hasCrate: false }),
    ];

    this.colliders = this._buildColliders();

    this.embers = [
      new CoolingEmber({ x: 170, y: 570, label: "West Conveyor Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 392, y: 454, label: "Lower Terrace Ember", aimY: -0.62 }),
      new CoolingEmber({ x: 856, y: 608, label: "East Deck Ember", aimY: -0.72 }),
      new CoolingEmber({ x: 924, y: 304, label: "Upper Loft Ember", aimY: -0.54 }),
    ];

    this.bumperWalls = [
      new BumperWall({ cx: 262, cy: 186, width: 102, height: 18, angleDeg: 38, label: "West Silo Bumper" }),
      new BumperWall({ cx: 458, cy: 266, width: 104, height: 18, angleDeg: -32, label: "Mid-Left Bumper" }),
      new BumperWall({ cx: 468, cy: 136, width: 118, height: 18, angleDeg: -18, label: "Ceiling Left Bumper" }),
      new BumperWall({ cx: 640, cy: 168, width: 98, height: 18, angleDeg: 22, label: "Mid-Hall Bumper" }),
      new BumperWall({ cx: 812, cy: 136, width: 118, height: 18, angleDeg: 18, label: "Ceiling Right Bumper" }),
      new BumperWall({ cx: 1012, cy: 204, width: 102, height: 18, angleDeg: -38, label: "East Silo Bumper" }),
    ];

    this.thermopiles = [
      new Thermopile({ cx: 268, cy: 266, label: "Silo-01 Chute Array", alignmentDeg: -95 }),
      new Thermopile({ cx: 640, cy: 312, label: "Central Core Array", alignmentDeg: -90 }),
      new Thermopile({ cx: 1044, cy: 492, label: "Silo-02 Chute Array", alignmentDeg: -130 }),
    ];

    const doorDefs =
      levelNumber >= 1
        ? (LEVELS[levelNumber - 1] && LEVELS[levelNumber - 1].doors) || []
        : [
            { x: 1020, y: 608, label: "AUX-01", requiredThermopiles: [0, 1] },
            { x: 1165, y: 608, label: "AUX-02", requiredThermopiles: [1, 2] },
          ];
    this.auxiliaryDoors = doorDefs.map((d) => new AuxiliaryDoor(d));
    this.resetEnergyMechanics();
  }

  /**
   * Builds Level 1 ("THE FIRST SPARK"): a clean, beginner-friendly tutorial room
   * with platforms, 1 Cooling Ember, 1 Angled Bumper Wall, 1 Thermopile Array,
   * 1 Auxiliary Door, and NO moving auger hoppers or conveyors.
   */
  _setupTutorialRoom() {
    this.isTutorialRoom = true;
    this.usesMainHall = false;
    this.activeLevelNumber = 1;
    this.tutorialPhase = 1;
    this.level2Phase = 0;
    this.level3Phase = 0;
    this.level4Phase = 0;
    this.level5Phase = 0;
    this.level6Phase = 0;
    this.level7Phase = 0;
    this.hoppers = [];
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: 220, y: 608 };
    this.playBounds = { minX: 150, maxX: 1130, minY: 140, floorY: 608 };

    // Simple framing grain silos outside the cozy tutorial room walls
    this.silos = [
      new GrainSilo({
        x: 24,
        y: 148,
        width: 120,
        height: 410,
        grainLevel: 0.78,
        hasHeaterBands: false,
        hasLadder: false,
        label: "SILO-A",
      }),
      new GrainSilo({
        x: 1136,
        y: 148,
        width: 120,
        height: 410,
        grainLevel: 0.78,
        hasHeaterBands: false,
        hasLadder: false,
        label: "SILO-B",
      }),
    ];

    // Two beginner-friendly elevated platforms
    this.platforms = [
      new TerracedPlatform({
        x: 290,
        y: 492,
        width: 220,
        deckHeight: 20,
        supportHeight: 116,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 685,
        y: 418,
        width: 230,
        deckHeight: 20,
        supportHeight: 190,
        style: "hybrid",
      }),
    ];

    // Explicitly NO moving auger hoppers, conveyors, or pouring chutes in Level 1
    this.chutes = [];
    this.conveyors = [];
    this.pipes = [
      new EnergyPipe([[810, 395], [810, 560], [1035, 560], [1035, 580]], { width: 10, phaseOffset: 0.4 }),
    ];
    this.sackClusters = [
      new GrainSackCluster({ x: 184, y: 608, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 710, y: 418, count: 3, hasCrate: false }),
      new GrainSackCluster({ x: 890, y: 608, count: 3, hasCrate: true }),
    ];

    this.colliders = this._buildTutorialColliders();

    // Exactly 1 Cooling Ember, 1 Angled Bumper Wall, 1 Thermopile Array, 1 Auxiliary Door
    this.embers = [
      new CoolingEmber({ x: 395, y: 492, label: "Tutorial Cooling Ember", aimY: -0.68 }),
    ];
    this.bumperWalls = [
      new BumperWall({ cx: 605, cy: 266, width: 128, height: 18, angleDeg: -34, label: "Tutorial Bumper" }),
    ];
    this.thermopiles = [
      new Thermopile({
        cx: 810,
        cy: 368,
        label: "Tutorial Thermopile",
        alignmentDeg: -148,
        singleHitCharge: true,
      }),
    ];

    const level1Cfg = LEVELS[0];
    this.auxiliaryDoors = level1Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.resetEnergyMechanics();
  }

  /** Builds colliders for the Level 1 tutorial room. */
  _buildTutorialColliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Tutorial Room Floor",
      }),
      CollisionUtils.createRect(0, 0, 150, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Room Wall",
      }),
      CollisionUtils.createRect(1130, 0, 150, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Room Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 140, {
        kind: "wall",
        label: "Room Ceiling",
      }),
    ];

    const oneWayPlatforms = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: idx === 0 ? "Ember Platform" : "Thermopile Platform",
      })
    );

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes: [], platformEdges };
  }

  /**
   * Builds Level 2 ("THE REBOUND CHALLENGE"): a multi-chute grain storage room
   * with additional angled bumper walls, a longer 2-rebound puzzle path,
   * Phases 4-6, and clear visual hints for incorrect reflections.
   */
  _setupLevel2Room() {
    this.isTutorialRoom = false;
    this.usesMainHall = false;
    this.activeLevelNumber = 2;
    this.tutorialPhase = 0;
    this.level2Phase = 4;
    this.level3Phase = 0;
    this.level4Phase = 0;
    this.level5Phase = 0;
    this.level6Phase = 0;
    this.level7Phase = 0;
    this.hoppers = [];
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: 110, y: 608 };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 54,
        y: 128,
        width: 130,
        height: 350,
        grainLevel: 0.86,
        hasHeaterBands: true,
        label: "SILO-01",
      }),
      new GrainSilo({
        x: 1096,
        y: 128,
        width: 130,
        height: 350,
        grainLevel: 0.72,
        hasHeaterBands: true,
        label: "SILO-02",
      }),
    ];

    // 3 terraced storage platforms
    this.platforms = [
      new TerracedPlatform({
        x: 145,
        y: 480,
        width: 220,
        deckHeight: 20,
        supportHeight: 128,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 470,
        y: 394,
        width: 250,
        deckHeight: 20,
        supportHeight: 214,
        style: "metal",
      }),
      new TerracedPlatform({
        x: 840,
        y: 472,
        width: 240,
        deckHeight: 20,
        supportHeight: 136,
        style: "hybrid",
      }),
    ];

    // More complicated multi-tier industrial grain chute arrangement
    this.chutes = [
      new GrainChute({ x1: 160, y1: 210, x2: 285, y2: 295, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 285, y1: 295, x2: 510, y2: 375, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 590, y1: 414, x2: 655, y2: 530, width: 20, pourDrop: 38 }),
      new GrainChute({ x1: 1120, y1: 475, x2: 1010, y2: 545, width: 22, pourDrop: 38 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 420, y: 572, width: 320, height: 18, legHeight: 36, direction: 1, speed: 48 }),
    ];

    this.pipes = [
      new EnergyPipe([[960, 448], [960, 560], [1165, 560], [1165, 580]], { width: 10, phaseOffset: 0.6 }),
      new EnergyPipe([[184, 240], [340, 240], [340, 178]], { width: 10, phaseOffset: 1.5 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 300, y: 480, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 500, y: 394, count: 3, hasCrate: true }),
      new GrainSackCluster({ x: 870, y: 472, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 780, y: 608, count: 3, hasCrate: true }),
    ];

    this.colliders = this._buildLevel2Colliders();

    // Primary elevated Cooling Ember + secondary floor Ember
    this.embers = [
      new CoolingEmber({ x: 215, y: 480, label: "West Terrace Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 565, y: 572, label: "Conveyor Ember", aimY: -0.72 }),
    ];

    // 3 rotatable angled bumper walls forming a longer reflection path
    this.bumperWalls = [
      new BumperWall({ cx: 430, cy: 256, width: 114, height: 18, angleDeg: -46, label: "West Redirect Bumper" }),
      new BumperWall({ cx: 840, cy: 208, width: 114, height: 18, angleDeg: 4, label: "East Precision Bumper" }),
      new BumperWall({ cx: 635, cy: 148, width: 108, height: 18, angleDeg: 14, label: "Overhead Deflector" }),
    ];

    // Primary Chute Thermopile requiring 2 aligned indirect pulses (50% each -> 100%)
    this.thermopiles = [
      new Thermopile({
        cx: 960,
        cy: 422,
        label: "East Chute Thermopile",
        alignmentDeg: -120,
        singleHitCharge: false,
      }),
    ];

    const level2Cfg = LEVELS[1];
    this.auxiliaryDoors = level2Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.selectedBumperIndex = 0;
    this.resetEnergyMechanics();
  }

  /** Builds colliders for Level 2 ("THE REBOUND CHALLENGE"). */
  _buildLevel2Colliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Storage Room Floor",
      }),
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Storage Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Storage Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      CollisionUtils.createRect(54, 112, 130, 318, {
        kind: "wall",
        label: "Silo-01 Wall",
      }),
      CollisionUtils.createRect(1096, 112, 130, 318, {
        kind: "wall",
        label: "Silo-02 Wall",
      }),
    ];

    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: ["West Terrace", "Center Bridge", "East Terrace"][idx] || `Terrace ${idx + 1}`,
      })
    );

    const elevated = [
      CollisionUtils.createRect(420, 572, 320, 18, {
        kind: "elevated",
        label: "Central Conveyor",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];
    const chutes = [
      CollisionUtils.createSlope(184, 214, 510, 364, {
        kind: "chute",
        label: "Upper Transfer Chute",
      }),
      CollisionUtils.createSlope(1010, 535, 1120, 465, {
        kind: "chute",
        label: "East Discharge Chute",
      }),
    ];

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  /**
   * Builds Level 3 ("THE SILO PASSAGE"): a larger multi-tiered terraced grain
   * elevator with 5 terraced platforms, 5 grain chute structures, 4 angled
   * bumper walls, 2 Cooling Embers, 2 Thermopile arrays (TP-1 & TP-2), and
   * EXIT-03 unlocked only when both arrays reach 100%.
   */
  _setupLevel3Passage() {
    this.isTutorialRoom = false;
    this.usesMainHall = false;
    this.activeLevelNumber = 3;
    this.tutorialPhase = 0;
    this.level2Phase = 0;
    this.level3Phase = 7;
    this.level4Phase = 0;
    this.level5Phase = 0;
    this.level6Phase = 0;
    this.level7Phase = 0;
    this.hoppers = [];
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: 105, y: 608 };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 44,
        y: 126,
        width: 120,
        height: 300,
        grainLevel: 0.84,
        hasHeaterBands: true,
        label: "SILO-01",
      }),
      new GrainSilo({
        x: 1110,
        y: 126,
        width: 126,
        height: 300,
        grainLevel: 0.78,
        hasHeaterBands: true,
        label: "SILO-02",
      }),
    ];

    // 5 multi-tier terraced storage platforms forming the Silo Passage
    this.platforms = [
      new TerracedPlatform({
        x: 200,
        y: 472,
        width: 245,
        deckHeight: 20,
        supportHeight: 136,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 185,
        y: 342,
        width: 160,
        deckHeight: 20,
        supportHeight: 130,
        style: "wood",
      }),
      new TerracedPlatform({
        x: 525,
        y: 418,
        width: 230,
        deckHeight: 20,
        supportHeight: 190,
        style: "metal",
      }),
      new TerracedPlatform({
        x: 825,
        y: 332,
        width: 150,
        deckHeight: 20,
        supportHeight: 146,
        style: "wood",
      }),
      new TerracedPlatform({
        x: 840,
        y: 478,
        width: 235,
        deckHeight: 20,
        supportHeight: 130,
        style: "hybrid",
      }),
    ];

    // 5 industrial grain chute structures linking silos, terraces, and conveyors
    this.chutes = [
      new GrainChute({ x1: 150, y1: 232, x2: 255, y2: 326, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 330, y1: 352, x2: 540, y2: 428, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 620, y1: 438, x2: 668, y2: 526, width: 20, pourDrop: 18 }),
      new GrainChute({ x1: 735, y1: 428, x2: 845, y2: 342, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 755, y1: 556, x2: 860, y2: 488, width: 20, pourDrop: 0 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 78, y: 562, width: 220, height: 18, legHeight: 46, direction: 1, speed: 46 }),
      new ConveyorSystem({ x: 500, y: 546, width: 280, height: 18, legHeight: 62, direction: 1, speed: 50 }),
    ];

    this.pipes = [
      new EnergyPipe([[585, 412], [585, 578], [1170, 578], [1170, 588]], { width: 10, phaseOffset: 0.4 }),
      new EnergyPipe([[1016, 472], [1016, 560], [1152, 560], [1152, 588]], { width: 10, phaseOffset: 1.4 }),
      new EnergyPipe([[164, 210], [450, 210], [450, 168]], { width: 10, phaseOffset: 2.2 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 295, y: 472, count: 3, hasCrate: true }),
      new GrainSackCluster({ x: 206, y: 342, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 534, y: 418, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 895, y: 332, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 865, y: 478, count: 3, hasCrate: true }),
    ];

    this.colliders = this._buildLevel3Colliders();

    this.embers = [
      new CoolingEmber({ x: 245, y: 472, label: "West Terrace Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 710, y: 418, label: "Bridge Passage Ember", aimY: -0.68 }),
    ];

    // 4 rotatable angled bumper walls split across West & East rebound circuits
    this.bumperWalls = [
      new BumperWall({ cx: 415, cy: 286, width: 126, height: 18, angleDeg: -42, label: "West Silo Bumper" }),
      new BumperWall({ cx: 640, cy: 294, width: 114, height: 18, angleDeg: 38, label: "Central Passage Bumper" }),
      new BumperWall({ cx: 910, cy: 204, width: 122, height: 18, angleDeg: 6, label: "East Loft Bumper" }),
      new BumperWall({ cx: 1044, cy: 240, width: 108, height: 18, angleDeg: 28, label: "Silo-02 Deflector Bumper" }),
    ];

    // Dual thermopile arrays: both must reach 100% to unlock EXIT-03
    this.thermopiles = [
      new Thermopile({
        cx: 578,
        cy: 386,
        label: "West Passage Array",
        alignmentDeg: -60,
        singleHitCharge: false,
      }),
      new Thermopile({
        cx: 1012,
        cy: 446,
        label: "East Silo Array",
        alignmentDeg: -85,
        singleHitCharge: false,
      }),
    ];

    const level3Cfg = LEVELS[2];
    this.auxiliaryDoors = level3Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.selectedBumperIndex = 0;
    this.resetEnergyMechanics();
  }

  /** Builds colliders for Level 3 ("THE SILO PASSAGE"). */
  _buildLevel3Colliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Silo Passage Floor",
      }),
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Passage Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Passage Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      CollisionUtils.createRect(44, 112, 120, 314, {
        kind: "wall",
        label: "Silo-01 Wall",
      }),
      CollisionUtils.createRect(1110, 112, 126, 314, {
        kind: "wall",
        label: "Silo-02 Wall",
      }),
    ];

    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: [
          "West Mid Terrace",
          "West Upper Loft",
          "Center Silo Bridge",
          "East Upper Loft",
          "East Mid Terrace",
        ][idx] || `Terrace ${idx + 1}`,
      })
    );

    const elevated = [
      CollisionUtils.createRect(78, 562, 220, 18, {
        kind: "elevated",
        label: "Lower West Conveyor",
      }),
      CollisionUtils.createRect(500, 546, 280, 18, {
        kind: "elevated",
        label: "Center Floor Conveyor",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];
    const chutes = [
      CollisionUtils.createSlope(150, 222, 255, 316, {
        kind: "chute",
        label: "West Silo Feed Chute",
      }),
      CollisionUtils.createSlope(330, 342, 540, 418, {
        kind: "chute",
        label: "West Passage Ramp Chute",
      }),
      CollisionUtils.createSlope(735, 418, 845, 332, {
        kind: "chute",
        label: "East Passage Ascent Chute",
      }),
      CollisionUtils.createSlope(755, 546, 860, 478, {
        kind: "chute",
        label: "East Conveyor Ramp Chute",
      }),
    ];

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  /**
   * Builds Level 4 ("THE HOPPER HAZARD"): introduces stationary CloggedHopper
   * hazard obstacles, damage & safe respawn collision handling, Phases 10-12,
   * dual Thermopile collection (TP-1 & TP-2), and EXIT-04 exit door.
   */
  _setupLevel4Hazard() {
    this.isTutorialRoom = false;
    this.usesMainHall = false;
    this.activeLevelNumber = 4;
    this.tutorialPhase = 0;
    this.level2Phase = 0;
    this.level3Phase = 0;
    this.level4Phase = 10;
    this.level5Phase = 0;
    this.level6Phase = 0;
    this.level7Phase = 0;
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: LEVELS[3].spawn.x, y: LEVELS[3].spawn.y };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 42,
        y: 126,
        width: 118,
        height: 300,
        grainLevel: 0.88,
        hasHeaterBands: true,
        label: "SILO-01",
      }),
      new GrainSilo({
        x: 1114,
        y: 126,
        width: 124,
        height: 300,
        grainLevel: 0.74,
        hasHeaterBands: true,
        label: "SILO-02",
      }),
    ];

    this.platforms = [
      new TerracedPlatform({
        x: 185,
        y: 486,
        width: 280,
        deckHeight: 20,
        supportHeight: 122,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 515,
        y: 406,
        width: 255,
        deckHeight: 20,
        supportHeight: 202,
        style: "metal",
      }),
      new TerracedPlatform({
        x: 825,
        y: 480,
        width: 260,
        deckHeight: 20,
        supportHeight: 128,
        style: "hybrid",
      }),
    ];

    this.chutes = [
      new GrainChute({ x1: 150, y1: 224, x2: 265, y2: 326, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 435, y1: 496, x2: 535, y2: 416, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 750, y1: 416, x2: 855, y2: 490, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 1120, y1: 496, x2: 1035, y2: 550, width: 22, pourDrop: 38 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 495, y: 544, width: 290, height: 18, legHeight: 64, direction: 1, speed: 46 }),
    ];

    this.pipes = [
      new EnergyPipe([[579, 404], [579, 578], [1170, 578], [1170, 588]], { width: 10, phaseOffset: 0.3 }),
      new EnergyPipe([[1019, 474], [1019, 560], [1152, 560], [1152, 588]], { width: 10, phaseOffset: 1.5 }),
      new EnergyPipe([[160, 210], [440, 210], [440, 168]], { width: 10, phaseOffset: 2.3 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 380, y: 486, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 900, y: 480, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 215, y: 608, count: 2, hasCrate: false }),
    ];

    this.colliders = this._buildLevel4Colliders();

    // 3 Stationary Clogged Auger Hopper obstacles placed in fair, strategic locations
    this.hoppers = [
      new CloggedHopper({ x: 340, y: 608, label: "West Floor Hopper" }),
      new CloggedHopper({ x: 642, y: 406, label: "Bridge Auger Hopper" }),
      new CloggedHopper({ x: 995, y: 608, label: "East Exit Hopper" }),
    ];

    this.embers = [
      new CoolingEmber({ x: 225, y: 486, label: "West Terrace Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 730, y: 406, label: "East Bridge Ember", aimY: -0.68 }),
    ];

    this.bumperWalls = [
      new BumperWall({ cx: 395, cy: 298, width: 126, height: 18, angleDeg: -46, label: "West Funnel Bumper" }),
      new BumperWall({ cx: 640, cy: 292, width: 120, height: 18, angleDeg: 34, label: "Overhead Bridge Bumper" }),
      new BumperWall({ cx: 925, cy: 196, width: 122, height: 18, angleDeg: 8, label: "East Loft Bumper" }),
      new BumperWall({ cx: 1052, cy: 228, width: 112, height: 18, angleDeg: 24, label: "Silo-02 Hazard Bumper" }),
    ];

    this.thermopiles = [
      new Thermopile({
        cx: 579,
        cy: 376,
        label: "West Bridge Array",
        alignmentDeg: -54,
        singleHitCharge: false,
      }),
      new Thermopile({
        cx: 1019,
        cy: 448,
        label: "East Terrace Array",
        alignmentDeg: -85,
        singleHitCharge: false,
      }),
    ];

    const level4Cfg = LEVELS[3];
    this.auxiliaryDoors = level4Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.selectedBumperIndex = 0;
    this.resetEnergyMechanics();
  }

  /** Builds colliders for Level 4 ("THE HOPPER HAZARD"). */
  _buildLevel4Colliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Hopper Sector Floor",
      }),
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Sector Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Sector Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      CollisionUtils.createRect(42, 112, 118, 314, {
        kind: "wall",
        label: "Silo-01 Wall",
      }),
      CollisionUtils.createRect(1114, 112, 124, 314, {
        kind: "wall",
        label: "Silo-02 Wall",
      }),
    ];

    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: ["West Hazard Terrace", "Center Bridge", "East Hazard Terrace"][idx] || `Terrace ${idx + 1}`,
      })
    );

    const elevated = [
      CollisionUtils.createRect(495, 544, 290, 18, {
        kind: "elevated",
        label: "Center Conveyor Deck",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];
    const chutes = [
      CollisionUtils.createSlope(435, 486, 535, 406, {
        kind: "chute",
        label: "West Bridge Chute",
      }),
      CollisionUtils.createSlope(750, 406, 855, 480, {
        kind: "chute",
        label: "East Bridge Chute",
      }),
    ];

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  /**
   * Builds Level 5 ("THE MOVING MACHINERY"): introduces cycling moving
   * CloggedHoppers with pre-move warnings, timing-based energy redirection,
   * 3 Cooling Embers, 6 angled BumperWalls, 3 Thermopiles (TP-1..TP-3), and
   * EXIT-05 unlocked once all 3 arrays reach 100%.
   */
  _setupLevel5Machinery() {
    this.isTutorialRoom = false;
    this.usesMainHall = false;
    this.activeLevelNumber = 5;
    this.tutorialPhase = 0;
    this.level2Phase = 0;
    this.level3Phase = 0;
    this.level4Phase = 0;
    this.level5Phase = 13;
    this.level6Phase = 0;
    this.level7Phase = 0;
    this.mazeDividers = [];
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: LEVELS[4].spawn.x, y: LEVELS[4].spawn.y };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 42,
        y: 126,
        width: 116,
        height: 300,
        grainLevel: 0.9,
        hasHeaterBands: true,
        label: "SILO-01",
      }),
      new GrainSilo({
        x: 1116,
        y: 126,
        width: 122,
        height: 300,
        grainLevel: 0.8,
        hasHeaterBands: true,
        label: "SILO-02",
      }),
    ];

    this.platforms = [
      new TerracedPlatform({
        x: 175,
        y: 454,
        width: 230,
        deckHeight: 20,
        supportHeight: 154,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 470,
        y: 366,
        width: 320,
        deckHeight: 20,
        supportHeight: 242,
        style: "metal",
      }),
      new TerracedPlatform({
        x: 830,
        y: 462,
        width: 270,
        deckHeight: 20,
        supportHeight: 146,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 880,
        y: 298,
        width: 195,
        deckHeight: 20,
        supportHeight: 164,
        style: "wood",
      }),
    ];

    this.chutes = [
      new GrainChute({ x1: 150, y1: 224, x2: 250, y2: 312, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 385, y1: 464, x2: 485, y2: 376, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 775, y1: 376, x2: 865, y2: 472, width: 20, pourDrop: 0 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 245, y: 556, width: 240, height: 18, legHeight: 52, direction: 1, speed: 52 }),
      new ConveyorSystem({ x: 520, y: 544, width: 280, height: 18, legHeight: 64, direction: -1, speed: 52 }),
    ];

    this.pipes = [
      new EnergyPipe([[530, 362], [530, 578], [1170, 578], [1170, 588]], { width: 10, phaseOffset: 0.2 }),
      new EnergyPipe([[970, 576], [1152, 576], [1152, 588]], { width: 10, phaseOffset: 1.3 }),
      new EnergyPipe([[1026, 294], [1096, 294], [1096, 560], [1170, 560]], { width: 10, phaseOffset: 2.4 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 350, y: 454, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 896, y: 298, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 182, y: 608, count: 2, hasCrate: true }),
    ];

    this.colliders = this._buildLevel5Colliders();

    // 3 Moving CloggedHopper hazards with smooth predictable rail cycles & pre-move warnings
    this.hoppers = [
      new CloggedHopper({
        x: 330,
        y: 608,
        width: 54,
        height: 44,
        patrolMinX: 330,
        patrolMaxX: 500,
        dwellDuration: 0.85,
        warningDuration: 0.75,
        moveDuration: 1.25,
        startDir: 1,
        label: "Floor Track Hopper",
      }),
      new CloggedHopper({
        x: 995,
        y: 462,
        width: 58,
        height: 50,
        patrolMinX: 995,
        patrolMaxX: 1068,
        dwellDuration: 1.5,
        warningDuration: 0.75,
        moveDuration: 1.15,
        startDir: 1,
        blocksPulses: true,
        label: "East Corridor Hopper",
      }),
      new CloggedHopper({
        x: 595,
        y: 366,
        width: 52,
        height: 44,
        patrolMinX: 595,
        patrolMaxX: 675,
        dwellDuration: 0.9,
        warningDuration: 0.75,
        moveDuration: 1.15,
        startDir: 1,
        label: "Gantry Track Hopper",
      }),
    ];

    this.embers = [
      new CoolingEmber({ x: 215, y: 454, label: "West Terrace Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 740, y: 544, label: "Center Floor Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 740, y: 366, label: "Gantry East Ember", aimY: -0.68 }),
    ];

    // 6 rotatable angled bumper walls powering TP-1, TP-2 (timed corridor), & TP-3
    this.bumperWalls = [
      new BumperWall({ cx: 415, cy: 248, width: 124, height: 18, angleDeg: -45, label: "West Gantry Bumper" }),
      new BumperWall({ cx: 605, cy: 224, width: 118, height: 18, angleDeg: 32, label: "Gantry Drop Bumper" }),
      new BumperWall({ cx: 925, cy: 342, width: 122, height: 18, angleDeg: -44, label: "East Corridor Bumper" }),
      new BumperWall({ cx: 1025, cy: 352, width: 112, height: 18, angleDeg: 26, label: "Timed Drop Bumper" }),
      new BumperWall({ cx: 910, cy: 178, width: 122, height: 18, angleDeg: -42, label: "Upper Loft Bumper" }),
      new BumperWall({ cx: 1052, cy: 186, width: 112, height: 18, angleDeg: 24, label: "Silo-02 Roof Bumper" }),
    ];

    // 3 Thermopile Arrays (singleHitCharge: false -> 50% + 50% -> 100%)
    this.thermopiles = [
      new Thermopile({
        cx: 530,
        cy: 336,
        label: "Gantry West Array",
        alignmentDeg: -61,
        singleHitCharge: false,
      }),
      new Thermopile({
        cx: 970,
        cy: 576,
        label: "East Floor Array",
        alignmentDeg: -79,
        singleHitCharge: false,
      }),
      new Thermopile({
        cx: 1026,
        cy: 268,
        label: "East Upper Array",
        alignmentDeg: -81,
        singleHitCharge: false,
      }),
    ];

    const level5Cfg = LEVELS[4];
    this.auxiliaryDoors = level5Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.selectedBumperIndex = 0;
    this.resetEnergyMechanics();
  }

  /** Builds colliders for Level 5 ("THE MOVING MACHINERY"). */
  _buildLevel5Colliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Machinery Floor",
      }),
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      CollisionUtils.createRect(42, 112, 116, 314, {
        kind: "wall",
        label: "Silo-01 Wall",
      }),
      CollisionUtils.createRect(1116, 112, 122, 314, {
        kind: "wall",
        label: "Silo-02 Wall",
      }),
    ];

    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: ["West Upper Terrace", "Center High Gantry", "East Mid Terrace", "East Upper Loft"][idx] || `Terrace ${idx + 1}`,
      })
    );

    const elevated = [
      CollisionUtils.createRect(245, 556, 240, 18, {
        kind: "elevated",
        label: "West Lower Conveyor",
      }),
      CollisionUtils.createRect(520, 544, 280, 18, {
        kind: "elevated",
        label: "Center Floor Conveyor",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];
    const chutes = [
      CollisionUtils.createSlope(385, 454, 485, 366, {
        kind: "chute",
        label: "West Gantry Ramp",
      }),
      CollisionUtils.createSlope(775, 366, 865, 462, {
        kind: "chute",
        label: "East Gantry Ramp",
      }),
    ];

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  /**
   * Builds Level 6 ("THE THERMAL MAZE"): a visually distinct copper-slate furnace
   * maze with a central solid baffle pillar, 6 terraced platforms, 4 chutes,
   * 6 copper pipes, 2 moving clogged hoppers, 3 Cooling Embers, 7 angled BumperWalls,
   * 3 sequentially unlocked Thermopile arrays (TP-1 -> TP-2 -> final 3-bounce TP-3),
   * and Phases 16-18.
   */
  _setupLevel6Maze() {
    this.isTutorialRoom = false;
    this.usesMainHall = false;
    this.activeLevelNumber = 6;
    this.tutorialPhase = 0;
    this.level2Phase = 0;
    this.level3Phase = 0;
    this.level4Phase = 0;
    this.level5Phase = 0;
    this.level6Phase = 16;
    this.level7Phase = 0;
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: LEVELS[5].spawn.x, y: LEVELS[5].spawn.y };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 40,
        y: 126,
        width: 108,
        height: 290,
        grainLevel: 0.92,
        hasHeaterBands: true,
        label: "SILO-W",
      }),
      new GrainSilo({
        x: 1122,
        y: 126,
        width: 116,
        height: 290,
        grainLevel: 0.85,
        hasHeaterBands: true,
        label: "SILO-E",
      }),
    ];

    this.mazeDividers = [
      { x: 618, y: 318, width: 32, height: 214, label: "CENTRAL THERMAL BAFFLE" },
    ];

    this.platforms = [
      new TerracedPlatform({
        x: 165,
        y: 500,
        width: 275,
        deckHeight: 20,
        supportHeight: 108,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 175,
        y: 364,
        width: 205,
        deckHeight: 20,
        supportHeight: 136,
        style: "metal",
      }),
      new TerracedPlatform({
        x: 410,
        y: 276,
        width: 190,
        deckHeight: 20,
        supportHeight: 224,
        style: "wood",
      }),
      new TerracedPlatform({
        x: 675,
        y: 288,
        width: 200,
        deckHeight: 20,
        supportHeight: 212,
        style: "wood",
      }),
      new TerracedPlatform({
        x: 845,
        y: 412,
        width: 235,
        deckHeight: 20,
        supportHeight: 196,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 880,
        y: 526,
        width: 215,
        deckHeight: 20,
        supportHeight: 82,
        style: "metal",
      }),
    ];

    this.chutes = [
      new GrainChute({ x1: 140, y1: 240, x2: 230, y2: 354, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 365, y1: 374, x2: 435, y2: 286, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 855, y1: 298, x2: 945, y2: 422, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 1128, y1: 416, x2: 1055, y2: 492, width: 22, pourDrop: 46 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 245, y: 562, width: 195, height: 18, legHeight: 46, direction: 1, speed: 48 }),
      new ConveyorSystem({ x: 685, y: 552, width: 210, height: 18, legHeight: 56, direction: -1, speed: 50 }),
    ];

    this.pipes = [
      new EnergyPipe([[405, 496], [405, 584], [1170, 584], [1170, 590]], { width: 10, phaseOffset: 0.2 }),
      new EnergyPipe([[942, 520], [942, 570], [1156, 570], [1156, 590]], { width: 10, phaseOffset: 1.1 }),
      new EnergyPipe([[732, 384], [732, 558], [1142, 558], [1142, 590]], { width: 10, phaseOffset: 2.0 }),
      new EnergyPipe([[148, 200], [490, 200], [490, 148]], { width: 10, phaseOffset: 2.6 }),
      new EnergyPipe([[634, 152], [634, 318]], { width: 12, phaseOffset: 0.7 }),
      new EnergyPipe([[960, 178], [1122, 178]], { width: 10, phaseOffset: 1.7 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 205, y: 500, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 425, y: 276, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 960, y: 412, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 165, y: 608, count: 2, hasCrate: false }),
    ];

    this.colliders = this._buildLevel6Colliders();

    this.hoppers = [
      new CloggedHopper({
        x: 520,
        y: 608,
        width: 52,
        height: 42,
        patrolMinX: 520,
        patrolMaxX: 735,
        dwellDuration: 0.85,
        warningDuration: 0.75,
        moveDuration: 1.35,
        startDir: 1,
        label: "Maze Underpass Hopper",
      }),
      new CloggedHopper({
        x: 870,
        y: 412,
        width: 52,
        height: 44,
        patrolMinX: 870,
        patrolMaxX: 985,
        dwellDuration: 0.9,
        warningDuration: 0.75,
        moveDuration: 1.2,
        startDir: 1,
        label: "East Maze Hopper",
      }),
    ];

    this.embers = [
      new CoolingEmber({ x: 225, y: 364, label: "West Alcove Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 845, y: 288, label: "Bridge Maze Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 715, y: 552, label: "Conveyor Vault Ember", aimY: -0.68 }),
    ];

    // 7 rotatable bumpers forming 3 sequential multi-bounce puzzle circuits
    this.bumperWalls = [
      new BumperWall({ cx: 365, cy: 198, width: 122, height: 18, angleDeg: -26, label: "West Manifold Bumper" }),
      new BumperWall({ cx: 562, cy: 246, width: 118, height: 18, angleDeg: 16, label: "Baffle Top Bumper" }),
      new BumperWall({ cx: 945, cy: 158, width: 120, height: 18, angleDeg: 22, label: "Upper Vault Bumper" }),
      new BumperWall({ cx: 1062, cy: 204, width: 112, height: 18, angleDeg: -12, label: "East Manifold Bumper" }),
      new BumperWall({ cx: 870, cy: 378, width: 120, height: 18, angleDeg: -46, label: "Final Vault Bumper A" }),
      new BumperWall({ cx: 1062, cy: 376, width: 112, height: 18, angleDeg: -38, label: "Final Vault Bumper B" }),
      new BumperWall({ cx: 755, cy: 228, width: 122, height: 18, angleDeg: 18, label: "Final Maze Deflector C" }),
    ];

    // Sequential Thermopiles: TP-1 -> TP-2 -> Final 3-bounce TP-3 -> EXIT-06
    this.thermopiles = [
      new Thermopile({
        cx: 405,
        cy: 470,
        label: "Stage 1 Intake Array",
        alignmentDeg: -57,
        singleHitCharge: false,
      }),
      new Thermopile({
        cx: 942,
        cy: 496,
        label: "Stage 2 Lower Array",
        alignmentDeg: -111,
        singleHitCharge: false,
        prerequisiteIndex: 0,
      }),
      new Thermopile({
        cx: 732,
        cy: 358,
        label: "Stage 3 Final Vault Array",
        alignmentDeg: -79,
        singleHitCharge: false,
        prerequisiteIndex: 1,
      }),
    ];

    const level6Cfg = LEVELS[5];
    this.auxiliaryDoors = level6Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.selectedBumperIndex = 0;
    this.resetEnergyMechanics();
  }

  /** Builds colliders for Level 6 ("THE THERMAL MAZE"). */
  _buildLevel6Colliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Maze Furnace Floor",
      }),
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      CollisionUtils.createRect(40, 112, 108, 304, {
        kind: "wall",
        label: "Silo-W Wall",
      }),
      CollisionUtils.createRect(1122, 112, 116, 304, {
        kind: "wall",
        label: "Silo-E Wall",
      }),
      CollisionUtils.createRect(618, 318, 32, 214, {
        kind: "wall",
        label: "Central Thermal Baffle",
      }),
    ];

    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: [
          "West Lower Deck",
          "West Upper Alcove",
          "Upper West Bridge",
          "Upper East Bridge",
          "East Mid Terrace",
          "East Lower Alcove",
        ][idx] || `Terrace ${idx + 1}`,
      })
    );

    const elevated = [
      CollisionUtils.createRect(245, 562, 195, 18, {
        kind: "elevated",
        label: "West Conveyor",
      }),
      CollisionUtils.createRect(685, 552, 210, 18, {
        kind: "elevated",
        label: "East Underpass Conveyor",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];
    const chutes = [
      CollisionUtils.createSlope(148, 240, 230, 354, {
        kind: "chute",
        label: "West Silo Feed Chute",
      }),
      CollisionUtils.createSlope(365, 364, 435, 276, {
        kind: "chute",
        label: "West Alcove Ascent Chute",
      }),
      CollisionUtils.createSlope(855, 288, 945, 412, {
        kind: "chute",
        label: "East Descent Chute",
      }),
    ];

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  /**
   * Builds Level 7 ("THE FINAL HARVEST"): combines every mechanic (angled bumpers,
   * cycling moving hoppers + timed pulse barrier, sequential + final 3-bounce
   * thermopile activation, 5 storage platforms, 4 grain chutes, dramatic finale
   * lighting, and the large VAULT-GATE exit door).
   */
  _setupLevel7Finale() {
    this.isTutorialRoom = false;
    this.usesMainHall = false;
    this.activeLevelNumber = 7;
    this.tutorialPhase = 0;
    this.level2Phase = 0;
    this.level3Phase = 0;
    this.level4Phase = 0;
    this.level5Phase = 0;
    this.level6Phase = 0;
    this.level7Phase = 19;
    this.hazardHitCount = 0;
    this.safeRespawnPoint = { x: LEVELS[6].spawn.x, y: LEVELS[6].spawn.y };
    this.playBounds = { minX: 26, maxX: CONFIG.LOGICAL_WIDTH - 26, minY: 112, floorY: 608 };

    this.silos = [
      new GrainSilo({
        x: 38,
        y: 124,
        width: 108,
        height: 292,
        grainLevel: 0.96,
        hasHeaterBands: true,
        label: "SILO-W",
      }),
      new GrainSilo({
        x: 1116,
        y: 124,
        width: 122,
        height: 266,
        grainLevel: 0.94,
        hasHeaterBands: true,
        label: "VAULT-SILO",
      }),
    ];

    this.mazeDividers = [
      { x: 610, y: 332, width: 30, height: 196, label: "HARVESTER CORE BAFFLE" },
    ];

    this.platforms = [
      new TerracedPlatform({
        x: 165,
        y: 492,
        width: 255,
        deckHeight: 20,
        supportHeight: 116,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 170,
        y: 356,
        width: 205,
        deckHeight: 20,
        supportHeight: 136,
        style: "metal",
      }),
      new TerracedPlatform({
        x: 430,
        y: 278,
        width: 425,
        deckHeight: 20,
        supportHeight: 214,
        style: "wood",
      }),
      new TerracedPlatform({
        x: 825,
        y: 448,
        width: 245,
        deckHeight: 20,
        supportHeight: 160,
        style: "hybrid",
      }),
      new TerracedPlatform({
        x: 865,
        y: 528,
        width: 195,
        deckHeight: 20,
        supportHeight: 80,
        style: "metal",
      }),
    ];

    this.chutes = [
      new GrainChute({ x1: 138, y1: 240, x2: 225, y2: 346, width: 22, pourDrop: 0 }),
      new GrainChute({ x1: 355, y1: 366, x2: 445, y2: 288, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 735, y1: 288, x2: 845, y2: 458, width: 20, pourDrop: 0 }),
      new GrainChute({ x1: 1120, y1: 392, x2: 1035, y2: 468, width: 22, pourDrop: 42 }),
    ];

    this.conveyors = [
      new ConveyorSystem({ x: 235, y: 558, width: 190, height: 18, legHeight: 50, direction: 1, speed: 54 }),
      new ConveyorSystem({ x: 665, y: 550, width: 185, height: 18, legHeight: 58, direction: -1, speed: 54 }),
    ];

    this.pipes = [
      new EnergyPipe([[405, 488], [405, 586], [1152, 586], [1152, 592]], { width: 11, phaseOffset: 0.2 }),
      new EnergyPipe([[930, 524], [930, 572], [1136, 572], [1136, 592]], { width: 11, phaseOffset: 1.0 }),
      new EnergyPipe([[732, 384], [732, 560], [1120, 560], [1120, 592]], { width: 11, phaseOffset: 1.9 }),
      new EnergyPipe([[146, 204], [490, 204], [490, 146]], { width: 10, phaseOffset: 2.5 }),
      new EnergyPipe([[625, 146], [625, 332]], { width: 12, phaseOffset: 0.7 }),
    ];

    this.sackClusters = [
      new GrainSackCluster({ x: 200, y: 492, count: 3, hasCrate: true }),
      new GrainSackCluster({ x: 455, y: 278, count: 2, hasCrate: true }),
      new GrainSackCluster({ x: 842, y: 448, count: 2, hasCrate: false }),
      new GrainSackCluster({ x: 162, y: 608, count: 2, hasCrate: true }),
    ];

    this.colliders = this._buildLevel7Colliders();

    this.hoppers = [
      new CloggedHopper({
        x: 465,
        y: 608,
        width: 52,
        height: 42,
        patrolMinX: 465,
        patrolMaxX: 675,
        dwellDuration: 0.85,
        warningDuration: 0.75,
        moveDuration: 1.25,
        startDir: 1,
        label: "Harvest Floor Hopper",
      }),
      new CloggedHopper({
        x: 968,
        y: 448,
        width: 58,
        height: 44,
        patrolMinX: 968,
        patrolMaxX: 1045,
        dwellDuration: 1.45,
        warningDuration: 0.75,
        moveDuration: 1.15,
        startDir: 1,
        blocksPulses: true,
        label: "Vault Timing Hopper",
      }),
      new CloggedHopper({
        x: 920,
        y: 608,
        width: 52,
        height: 42,
        patrolMinX: 920,
        patrolMaxX: 1055,
        dwellDuration: 0.85,
        warningDuration: 0.75,
        moveDuration: 1.2,
        startDir: 1,
        label: "Vault Gate Guard Hopper",
      }),
    ];

    this.embers = [
      new CoolingEmber({ x: 225, y: 356, label: "West Sky Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 830, y: 278, label: "Vault Bridge Ember", aimY: -0.68 }),
      new CoolingEmber({ x: 715, y: 550, label: "Harvester Conveyor Ember", aimY: -0.68 }),
    ];

    this.bumperWalls = [
      new BumperWall({ cx: 365, cy: 192, width: 122, height: 18, angleDeg: -26, label: "West Manifold Bumper" }),
      new BumperWall({ cx: 562, cy: 240, width: 118, height: 18, angleDeg: 16, label: "Core Bridge Bumper" }),
      new BumperWall({ cx: 935, cy: 152, width: 120, height: 18, angleDeg: 20, label: "Upper Harvest Bumper" }),
      new BumperWall({ cx: 1052, cy: 198, width: 112, height: 18, angleDeg: -10, label: "Vault Drop Bumper" }),
      new BumperWall({ cx: 870, cy: 376, width: 120, height: 18, angleDeg: -44, label: "Final Relay Bumper A" }),
      new BumperWall({ cx: 1062, cy: 374, width: 112, height: 18, angleDeg: -38, label: "Final Relay Bumper B" }),
      new BumperWall({ cx: 755, cy: 226, width: 122, height: 18, angleDeg: 18, label: "Final Vault Deflector C" }),
    ];

    this.thermopiles = [
      new Thermopile({
        cx: 405,
        cy: 462,
        label: "Stage 1 Intake Array",
        alignmentDeg: -57,
        singleHitCharge: false,
      }),
      new Thermopile({
        cx: 930,
        cy: 498,
        label: "Stage 2 Timed Vault Array",
        alignmentDeg: -111,
        singleHitCharge: false,
        prerequisiteIndex: 0,
      }),
      new Thermopile({
        cx: 732,
        cy: 356,
        label: "Stage 3 Master Harvest Array",
        alignmentDeg: -79,
        singleHitCharge: false,
        prerequisiteIndex: 1,
      }),
    ];

    const level7Cfg = LEVELS[6];
    this.auxiliaryDoors = level7Cfg.doors.map((d) => new AuxiliaryDoor(d));
    this.selectedBumperIndex = 0;
    this.resetEnergyMechanics();
  }

  /** Builds colliders for Level 7 ("THE FINAL HARVEST"). */
  _buildLevel7Colliders() {
    const solids = [
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Final Harvest Floor",
      }),
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      CollisionUtils.createRect(38, 112, 108, 304, {
        kind: "wall",
        label: "Silo-W Wall",
      }),
      CollisionUtils.createRect(1116, 112, 122, 278, {
        kind: "wall",
        label: "Vault Silo Wall",
      }),
      CollisionUtils.createRect(610, 332, 30, 196, {
        kind: "wall",
        label: "Harvester Core Baffle",
      }),
    ];

    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: [
          "West Intake Terrace",
          "West Sky Alcove",
          "Upper Vault Bridge",
          "East Mid Terrace",
          "East Lower Alcove",
        ][idx] || `Terrace ${idx + 1}`,
      })
    );

    const elevated = [
      CollisionUtils.createRect(235, 558, 190, 18, {
        kind: "elevated",
        label: "West Floor Conveyor",
      }),
      CollisionUtils.createRect(665, 550, 185, 18, {
        kind: "elevated",
        label: "Center East Conveyor",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];
    const chutes = [
      CollisionUtils.createSlope(146, 240, 225, 346, {
        kind: "chute",
        label: "West Silo Feed Chute",
      }),
      CollisionUtils.createSlope(355, 356, 445, 278, {
        kind: "chute",
        label: "West Bridge Ascent Chute",
      }),
      CollisionUtils.createSlope(735, 278, 845, 448, {
        kind: "chute",
        label: "East Vault Descent Chute",
      }),
    ];

    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  /** Configures per-level geometry, energy objects, and AuxiliaryDoors. */
  configureLevel(levelNumber) {
    if (levelNumber === 1) {
      this._setupTutorialRoom();
    } else if (levelNumber === 2) {
      this._setupLevel2Room();
    } else if (levelNumber === 3) {
      this._setupLevel3Passage();
    } else if (levelNumber === 4) {
      this._setupLevel4Hazard();
    } else if (levelNumber === 5) {
      this._setupLevel5Machinery();
    } else if (levelNumber === 6) {
      this._setupLevel6Maze();
    } else if (levelNumber === 7) {
      this._setupLevel7Finale();
    } else {
      this._setupMainElevatorHall(0);
    }
  }

  /** Updates gameplay phase guidance for Levels 1 (1-3), 2 (4-6), 3 (7-9), and 4 (10-12). */
  _updateTutorialPhase(player) {
    if (!player) return;

    const ember = this.embers[0];
    const tp = this.thermopiles[0];
    const door = this.auxiliaryDoors[0];

    if (this.isTutorialRoom) {
      if (door && door.unlocked) {
        this.tutorialPhase = 4;
        return;
      }
      if (this.tutorialPhase === 1 && (player.y <= 505 || (ember && ember.isPlayerNear))) {
        this.tutorialPhase = 2;
      }
      if (this.tutorialPhase === 2 && ((ember && ember.activationCount >= 1) || (tp && tp.chargeValue > 0))) {
        this.tutorialPhase = 3;
      }
      return;
    }

    if (this.activeLevelNumber === 2) {
      if (door && door.unlocked) {
        this.level2Phase = 6;
        return;
      }
      const anyBumperHit = this.bumperWalls.some((b) => b.hitFlash > 0 || b.reboundWaves.length > 0);
      const anyPulseRebounded = this.energyPulses.some((p) => p.angledReboundCount >= 1);
      if (this.level2Phase === 4 && (anyBumperHit || anyPulseRebounded || (tp && tp.chargeValue > 0))) {
        this.level2Phase = 5;
      }
      return;
    }

    if (this.activeLevelNumber === 3) {
      const anyTpCharging = this.thermopiles.some((t) => t.chargeValue > 0);
      const anyEmberFired = this.embers.some((e) => e.activationCount >= 1);
      if ((door && door.unlocked) || anyTpCharging) {
        this.level3Phase = 9;
        return;
      }
      if (this.level3Phase === 7 && (player.y <= 475 || anyEmberFired || this.embers.some((e) => e.isPlayerNear))) {
        this.level3Phase = 8;
      }
      return;
    }

    if (this.activeLevelNumber === 4) {
      const anyTpCharging = this.thermopiles.some((t) => t.chargeValue > 0);
      if ((door && door.unlocked) || anyTpCharging) {
        this.level4Phase = 12;
        return;
      }
      if (
        this.level4Phase === 10 &&
        (player.x >= 325 || player.y <= 500 || this.hazardHitCount > 0 || this.embers.some((e) => e.isPlayerNear))
      ) {
        this.level4Phase = 11;
      }
      return;
    }

    if (this.activeLevelNumber === 5) {
      const anyTpCharging = this.thermopiles.some((t) => t.chargeValue > 0);
      if ((door && door.unlocked) || anyTpCharging) {
        this.level5Phase = 15;
        return;
      }
      if (this.level5Phase === 13 && (player.y <= 470 || this.embers.some((e) => e.isPlayerNear))) {
        this.level5Phase = 14;
      }
      return;
    }

    if (this.activeLevelNumber === 6) {
      const tp1Done = this.thermopiles[0] && this.thermopiles[0].isCharged;
      const tp2Done = this.thermopiles[1] && this.thermopiles[1].isCharged;
      if ((door && door.unlocked) || tp2Done) {
        this.level6Phase = 18;
      } else if (tp1Done) {
        this.level6Phase = 17;
      }
      return;
    }

    if (this.activeLevelNumber === 7) {
      if (door && door.unlocked) {
        this.level7Phase = 20;
      } else {
        this.level7Phase = 19;
      }
    }
  }

  /** Returns concise short instructions matching the active Level 1, 2, or 3 phase. */
  getTutorialBanner() {
    if (this.isTutorialRoom) {
      if (this.tutorialPhase === 1) {
        return {
          tag: "PHASE 1/3 • GRANARY EXPLORATION",
          text: "Move with [A]/[D] or Arrows, and press [W] or [Space] to jump onto the platform.",
        };
      }
      if (this.tutorialPhase === 2) {
        return {
          tag: "PHASE 2/3 • COOLING EMBER DISCOVERY",
          text: "Stand beside the glowing orange Cooling Ember and press [E] to release an energy pulse.",
        };
      }
      if (this.tutorialPhase === 3) {
        return {
          tag: "PHASE 3/3 • BASIC THERMOPILE ALIGNMENT",
          text: "Rotate the Angled Bumper ([Q]/[E] or Mouse Drag) to bounce the pulse into the Thermopile, then press [E]!",
        };
      }
      return {
        tag: "AUXILIARY DOOR UNLOCKED",
        text: "Thermopile charged! Walk into the open EXIT-01 Auxiliary Door on the right to complete THE FIRST SPARK.",
      };
    }

    if (this.activeLevelNumber === 2) {
      if (this.level2Phase === 4) {
        return {
          tag: "PHASE 4 • FIRST ENERGY REBOUND",
          text: "Jump to the West Ember ([E]) and bounce energy across the overhead angled bumper walls!",
        };
      }
      if (this.level2Phase === 5) {
        return {
          tag: "PHASE 5 • PRECISION ALIGNMENT",
          text: "Cycle bumpers ([Tab]) & fine-tune angles ([Q]/[E] or Drag) to charge East Chute Thermopile to 100%!",
        };
      }
      return {
        tag: "PHASE 6 • AUXILIARY DOOR ACTIVATION",
        text: "Thermopile 100% charged! Enter the unlocked EXIT-02 door on the right to complete THE REBOUND CHALLENGE.",
      };
    }

    if (this.activeLevelNumber === 3) {
      const door = this.auxiliaryDoors[0];
      if (this.level3Phase === 7) {
        return {
          tag: "PHASE 7 • TERRACED CHUTE NAVIGATION",
          text: "Climb the terraced decks & sloped grain chutes to reach the West and Bridge Cooling Embers!",
        };
      }
      if (this.level3Phase === 8) {
        return {
          tag: "PHASE 8 • MULTIPLE BUMPER WALLS",
          text: "Align the 4 angled bumpers ([Tab] cycle, [Q]/[E] or Drag) & activate Embers ([E]) to charge TP-1 and TP-2!",
        };
      }
      if (door && door.unlocked) {
        return {
          tag: "PHASE 9 • DUAL THERMOPILE COLLECTION COMPLETE",
          text: "Both TP-1 and TP-2 are 100% COMPLETE! Enter the unlocked EXIT-03 door on the right to clear THE SILO PASSAGE.",
        };
      }
      return {
        tag: "PHASE 9 • DUAL THERMOPILE COLLECTION",
        text: "Charge BOTH Thermopiles (TP-1 & TP-2) to 100% — EXIT-03 unlocks only once both meters are COMPLETE!",
      };
    }

    if (this.activeLevelNumber === 4) {
      const door = this.auxiliaryDoors[0];
      if (this.level4Phase === 10) {
        return {
          tag: "PHASE 10 • CLOGGED AUGER INTRODUCTION",
          text: "Watch out for red-striped Clogged Auger Hoppers! Jump cleanly over them or respawn at start.",
        };
      }
      if (this.level4Phase === 11) {
        return {
          tag: "PHASE 11 • HOPPER AVOIDANCE",
          text: "Avoid jammed hoppers along the bridge & floor while aligning bumpers ([Tab], [Q]/[E]) to bounce Embers!",
        };
      }
      if (door && door.unlocked) {
        return {
          tag: "PHASE 12 • SAFE ENERGY COLLECTION COMPLETE",
          text: "Both Thermopiles charged! Leap clear of the East Floor Hopper into EXIT-04 to clear THE HOPPER HAZARD.",
        };
      }
      return {
        tag: "PHASE 12 • SAFE ENERGY COLLECTION",
        text: "Safely charge BOTH TP-1 and TP-2 to 100% without hitting Clogged Hoppers to unlock EXIT-04!",
      };
    }

    if (this.activeLevelNumber === 5) {
      const door = this.auxiliaryDoors[0];
      if (this.level5Phase === 13) {
        return {
          tag: "PHASE 13 • CYCLING AUGER HOPPERS",
          text: "Watch the pre-move warning strobe & rail arrows before jumping past moving Clogged Hoppers!",
        };
      }
      if (this.level5Phase === 14) {
        return {
          tag: "PHASE 14 • TIMED ENERGY REBOUNDS",
          text: "Align bumpers & time [E] when the East Corridor Hopper slides clear so rebounded pulses charge all arrays!",
        };
      }
      if (door && door.unlocked) {
        return {
          tag: "PHASE 15 • MULTI-POINT ACTIVATION COMPLETE",
          text: "All 3 Thermopiles COMPLETE! Enter the unlocked EXIT-05 door on the right to clear THE MOVING MACHINERY.",
        };
      }
      return {
        tag: "PHASE 15 • MULTI-POINT THERMOPILE ACTIVATION",
        text: "Charge ALL 3 Thermopiles (TP-1, TP-2 & TP-3) to 100% COMPLETE to unlock EXIT-05!",
      };
    }

    if (this.activeLevelNumber === 6) {
      const door = this.auxiliaryDoors[0];
      if (this.level6Phase === 16) {
        return {
          tag: "PHASE 16 • COMPLEX BUMPER ARRANGEMENTS",
          text: "Sequential Stage 1: Align upper-west bumpers & fire West Alcove Ember ([E]) to charge TP-1!",
        };
      }
      if (this.level6Phase === 17) {
        return {
          tag: "PHASE 17 • MULTIPLE COOLING EMBERS",
          text: "TP-1 COMPLETE! Ignite Bridge Ember ([E]) across upper vault bumpers to unlock & charge Stage 2 TP-2!",
        };
      }
      if (door && door.unlocked) {
        return {
          tag: "PHASE 18 • PRECISION DOOR UNLOCKED",
          text: "Final 3-bounce Thermal Maze puzzle solved! Cross past the underpass hopper into EXIT-06!",
        };
      }
      return {
        tag: "PHASE 18 • PRECISION DOOR UNLOCKING",
        text: "Final Energy Puzzle unlocked! Route Conveyor Ember through all 3 East Maze bumpers into TP-3 to open EXIT-06!",
      };
    }

    if (this.activeLevelNumber === 7) {
      const door = this.auxiliaryDoors[0];
      if (this.level7Phase === 20 || (door && door.unlocked)) {
        return {
          tag: "PHASE 20 • FINAL AUXILIARY DOOR",
          text: "VAULT-GATE UNLOCKED! Leap past the Vault Gate Guard Hopper and enter VAULT-GATE for the Final Harvest Victory!",
        };
      }
      return {
        tag: "PHASE 19 • ULTIMATE THERMOPILE CHALLENGE",
        text: "Charge TP-1 → Timed TP-2 (wait for Vault Timing Hopper) → 3-Bounce TP-3 to unlock the grand VAULT-GATE!",
      };
    }

    return null;
  }

  /** Resets interactive energy objects and door states for a fresh level run. */
  resetEnergyMechanics() {
    this.embers.forEach((e) => e.reset());
    this.bumperWalls.forEach((b) => b.reset());
    this.thermopiles.forEach((t) => t.reset());
    if (this.hoppers) {
      this.hoppers.forEach((h) => h.resetCycle());
    }
    if (this.auxiliaryDoors) {
      this.auxiliaryDoors.forEach((d) => d.reset());
    }
    this.selectedBumperIndex = this.usesMainHall ? 1 : 0;
    this.draggingBumperIndex = -1;
    this.selectedThermopileIndex = -1;
    this.draggingThermopileIndex = -1;
    this.energyPulses = [];
    this.fadingTrails = [];
    this.energySparks = [];
    this.worldHints = [];
    this.activePathPreview = null;

    // Live HUD score, energy progress & animation states
    this.levelScore = 0;
    this.scorePopups = [];
    this.hudScoreFlash = 0;
    this.energyGainFlash = 0;
    this.displayTotalEnergyPct = 0;
    this._awardedTpIndices = new Set();
    this._awardedDoorLabels = new Set();
  }

  /** Records live score gain & triggers HUD animated score popup. */
  awardLiveScore(points, label = "SCORE") {
    const pts = Math.max(0, Math.round(points));
    if (pts <= 0) return;
    this.levelScore += pts;
    this.hudScoreFlash = 1.0;
    this.scorePopups.push({
      text: `+${pts} ${label}`,
      life: 1.5,
      maxLife: 1.5,
    });
    if (this.scorePopups.length > 4) {
      this.scorePopups.shift();
    }
  }

  /** Returns normalized active gameplay phase info across all 7 levels. */
  getCurrentPhaseInfo() {
    const banner = this.getTutorialBanner();
    let phaseNumber = 1;
    let phaseTitle = "Exploration";

    if (this.isTutorialRoom) {
      phaseNumber = Math.min(3, Math.max(1, this.tutorialPhase || 1));
      phaseTitle = this.tutorialPhase >= 4
        ? "Exit Door Ready"
        : ["Granary Exploration", "Cooling Ember Discovery", "Basic Thermopile Alignment"][phaseNumber - 1];
    } else if (this.activeLevelNumber === 2) {
      phaseNumber = this.level2Phase || 4;
      phaseTitle = ["First Energy Rebound", "Precision Alignment", "Auxiliary Door Activation"][phaseNumber - 4] || "Rebound Challenge";
    } else if (this.activeLevelNumber === 3) {
      phaseNumber = this.level3Phase || 7;
      phaseTitle = ["Terraced Chute Navigation", "Multiple Bumper Walls", "Dual Thermopile Collection"][phaseNumber - 7] || "Silo Passage";
    } else if (this.activeLevelNumber === 4) {
      phaseNumber = this.level4Phase || 10;
      phaseTitle = ["Clogged Auger Introduction", "Hopper Avoidance", "Safe Energy Collection"][phaseNumber - 10] || "Hopper Hazard";
    } else if (this.activeLevelNumber === 5) {
      phaseNumber = this.level5Phase || 13;
      phaseTitle = ["Cycling Auger Hoppers", "Timed Energy Rebounds", "Multi-Point Activation"][phaseNumber - 13] || "Moving Machinery";
    } else if (this.activeLevelNumber === 6) {
      phaseNumber = this.level6Phase || 16;
      phaseTitle = ["Complex Bumper Arrangements", "Multiple Cooling Embers", "Precision Door Unlocking"][phaseNumber - 16] || "Thermal Maze";
    } else if (this.activeLevelNumber === 7) {
      phaseNumber = this.level7Phase || 19;
      phaseTitle = phaseNumber >= 20 ? "Final Auxiliary Door" : "Ultimate Thermopile Challenge";
    } else {
      phaseTitle = "Elevator Sector Core";
    }

    return {
      phaseNumber,
      totalPhases: 20,
      phaseTitle,
      tag: banner ? banner.tag : `PHASE ${phaseNumber} • ${phaseTitle.toUpperCase()}`,
      text: banner ? banner.text : "Align bumpers & charge all Thermopile arrays to 100%.",
    };
  }

  /** Returns the unlocked open AuxiliaryDoor the player has entered, or null. */
  checkDoorEntry(player) {
    if (!player) return null;
    for (const door of this.auxiliaryDoors) {
      if (door.unlocked && door.openProgress >= 0.5 && door.isPlayerInside(player)) {
        return door;
      }
    }
    return null;
  }

  /** Spawns orange spark particles when pulses bounce or charge thermopiles. */
  spawnEnergySparks(x, y, count, bigBurst = false) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = bigBurst ? 70 + Math.random() * 140 : 28 + Math.random() * 72;
      this.energySparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: bigBurst ? 0.45 + Math.random() * 0.25 : 0.24 + Math.random() * 0.2,
        maxLife: bigBurst ? 0.7 : 0.44,
        size: bigBurst ? 3 + Math.random() * 3 : 2 + Math.random() * 2,
      });
    }
  }

  /**
   * Handles mouse dragging & keyboard Q/E rotation for BumperWalls,
   * plus mouse/keyboard alignment for Thermopile arrays.
   */
  handleEnergyControls(dt, input, player, bounds, audio = null) {
    const ptr = input.pointer;

    // 1) Mouse press: prioritize rotatable BumperWalls, then Thermopile intake dials
    if (ptr.justPressed) {
      let bumperIdx = -1;
      for (let i = 0; i < this.bumperWalls.length; i += 1) {
        if (this.bumperWalls[i].containsPoint(ptr.x, ptr.y)) {
          bumperIdx = i;
          break;
        }
      }

      if (bumperIdx !== -1) {
        const b = this.bumperWalls[bumperIdx];
        this.selectedBumperIndex = bumperIdx;
        this.draggingBumperIndex = bumperIdx;
        b.isDragging = true;
        const grabAngleDeg = (Math.atan2(ptr.y - b.cy, ptr.x - b.cx) * 180) / Math.PI;
        this.bumperDragOffsetDeg = b.angleDeg - grabAngleDeg;
        if (audio) audio.playAlignTick();
      } else {
        let tpIdx = -1;
        for (let i = 0; i < this.thermopiles.length; i += 1) {
          if (this.thermopiles[i].containsPoint(ptr.x, ptr.y)) {
            tpIdx = i;
            break;
          }
        }
        if (tpIdx !== -1) {
          this.selectedThermopileIndex = tpIdx;
          this.draggingThermopileIndex = tpIdx;
          this.thermopiles[tpIdx].aimAtPoint(ptr.x, ptr.y);
          if (audio) audio.playAlignTick();
        } else {
          this.draggingThermopileIndex = -1;
        }
      }
    }

    // Active mouse dragging updates bumper angle smoothly without 180-deg flip
    if (ptr.down && this.draggingBumperIndex !== -1) {
      const b = this.bumperWalls[this.draggingBumperIndex];
      const pointerDeg = (Math.atan2(ptr.y - b.cy, ptr.x - b.cx) * 180) / Math.PI;
      b.setAngle(pointerDeg + this.bumperDragOffsetDeg);
    } else if (ptr.down && this.draggingThermopileIndex !== -1) {
      this.thermopiles[this.draggingThermopileIndex].aimAtPoint(ptr.x, ptr.y);
    }

    if (ptr.justReleased) {
      if (this.draggingBumperIndex !== -1) {
        this.bumperWalls[this.draggingBumperIndex].isDragging = false;
      }
      this.draggingBumperIndex = -1;
      this.draggingThermopileIndex = -1;
    }

    // Mouse wheel rotation on hovered bumper wall or thermopile
    if (ptr.wheelDelta !== 0) {
      const hoverBumper = this.bumperWalls.findIndex((b) => b.containsPoint(ptr.x, ptr.y));
      if (hoverBumper !== -1) {
        this.selectedBumperIndex = hoverBumper;
        this.bumperWalls[hoverBumper].rotateBy(ptr.wheelDelta * 6);
        if (audio) audio.playAlignTick();
      } else {
        const hoverTp = this.thermopiles.findIndex((t) => t.containsPoint(ptr.x, ptr.y));
        const targetTp = hoverTp !== -1 ? hoverTp : this.selectedThermopileIndex;
        if (targetTp !== -1) {
          this.selectedThermopileIndex = targetTp;
          this.thermopiles[targetTp].rotateAlignment(ptr.wheelDelta * 10);
          if (audio) audio.playAlignTick();
        }
      }
    }

    // 2) Keyboard selection: Tab cycles BumperWalls; 1-3 selects Thermopiles
    if (input.wasPressed("Tab") && this.bumperWalls.length > 0) {
      this.selectedBumperIndex = (this.selectedBumperIndex + 1) % this.bumperWalls.length;
      if (audio) audio.playAlignTick();
    }
    if (input.wasPressed("Digit1") && this.thermopiles[0]) this.selectedThermopileIndex = 0;
    if (input.wasPressed("Digit2") && this.thermopiles[1]) this.selectedThermopileIndex = 1;
    if (input.wasPressed("Digit3") && this.thermopiles[2]) this.selectedThermopileIndex = 2;

    // Sync selection highlights
    this.bumperWalls.forEach((b, idx) => {
      b.isSelected = idx === this.selectedBumperIndex;
    });

    // Keyboard BumperWall rotation: Q (CCW) and E (CW when not activating a nearby CoolingEmber)
    const nearEmber = this.embers.some((e) => e.isPlayerNear);
    if (this.selectedBumperIndex >= 0 && this.selectedBumperIndex < this.bumperWalls.length) {
      const rotSpeed = 110;
      let bumperRot = 0;
      if (input.isDown("KeyQ")) bumperRot -= 1;
      if (input.isDown("KeyE") && !nearEmber) bumperRot += 1;
      if (bumperRot !== 0) {
        this.bumperWalls[this.selectedBumperIndex].rotateBy(bumperRot * rotSpeed * dt);
      }
    }

    // Keyboard Thermopile alignment: [Z]/[BracketLeft] CCW, [C]/[BracketRight] CW
    let activeTpIdx = -1;
    let bestDist = Infinity;
    if (player) {
      for (let i = 0; i < this.thermopiles.length; i += 1) {
        const tp = this.thermopiles[i];
        const d = Math.hypot(player.x - tp.cx, player.centerY - tp.cy);
        if (d <= tp.interactRadius && d < bestDist) {
          bestDist = d;
          activeTpIdx = i;
        }
      }
    }
    if (activeTpIdx === -1) {
      activeTpIdx = this.selectedThermopileIndex;
    }

    this.thermopiles.forEach((tp, idx) => {
      tp.isSelected = idx === activeTpIdx;
    });

    if (activeTpIdx !== -1) {
      const rotSpeed = 125;
      let tpRot = 0;
      if (input.isDown("KeyZ") || input.isDown("BracketLeft")) tpRot -= 1;
      if (input.isDown("KeyC") || input.isDown("BracketRight")) tpRot += 1;
      if (tpRot !== 0) {
        this.thermopiles[activeTpIdx].rotateAlignment(tpRot * rotSpeed * dt);
      }
    }

    // 3) Compute live energy path preview when near a ready CoolingEmber or adjusting a BumperWall
    const previewEmber =
      this.embers.find((e) => e.isPlayerNear && e.state === EMBER_STATES.READY) ||
      (this.draggingBumperIndex !== -1 || input.isDown("KeyQ") || (input.isDown("KeyE") && !nearEmber)
        ? this.embers[0]
        : null);

    if (previewEmber && bounds) {
      const dirX = previewEmber.aimDirX * 0.78;
      const dirY = previewEmber.aimY;
      this.activePathPreview = ReflectionUtils.traceEnergyPath(
        previewEmber.orbX,
        previewEmber.orbY,
        dirX,
        dirY,
        this.bumperWalls,
        this.thermopiles,
        this.colliders.solids,
        bounds,
        5,
        this.hoppers
      );
    } else {
      this.activePathPreview = null;
    }
  }

  /** Attempts to activate the nearest ready CoolingEmber within player reach. */
  tryActivateNearbyEmber(player, audio = null) {
    let best = null;
    let bestDist = Infinity;

    for (const ember of this.embers) {
      const dist = Math.hypot(player.x - ember.x, player.centerY - (ember.y + ember.orbOffsetY));
      if (dist <= ember.activationRadius && dist < bestDist) {
        best = ember;
        bestDist = dist;
      }
    }

    if (!best) {
      return null;
    }

    const pulse = best.activate(player.facing || 1);
    if (pulse) {
      this.energyPulses.push(pulse);
      if (audio) audio.playEmberActivate();
    }
    return { ember: best, pulse };
  }

  getEnergyStatus() {
    const readyEmbers = this.embers.filter((e) => e.state === EMBER_STATES.READY).length;
    const chargedArrays = this.thermopiles.filter((t) => t.isCharged).length;
    const openDoors = this.auxiliaryDoors.filter((d) => d.unlocked).length;
    const energyCollected = Math.round(
      this.thermopiles.reduce((sum, tp) => sum + tp.chargeValue, 0)
    );
    const maxEnergy = Math.max(100, this.thermopiles.length * 100);
    const energyPercent = this.thermopiles.length > 0
      ? Math.min(100, Math.round((energyCollected / maxEnergy) * 100))
      : 100;
    return {
      readyEmbers,
      totalEmbers: this.embers.length,
      chargedArrays,
      totalArrays: this.thermopiles.length,
      openDoors,
      totalDoors: this.auxiliaryDoors.length,
      activePulses: this.energyPulses.length,
      energyCollected,
      maxEnergy,
      energyPercent,
    };
  }

  /**
   * Builds reusable collision definitions for ground, industrial walls,
   * terraced storage floors, elevated platforms, grain chutes, and edges.
   */
  _buildColliders() {
    const solids = [
      // Solid ground floor
      CollisionUtils.createRect(0, 608, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "ground",
        label: "Main Granary Floor",
      }),
      // Outer industrial framing walls & ceiling truss
      CollisionUtils.createRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "West Elevator Wall",
      }),
      CollisionUtils.createRect(CONFIG.LOGICAL_WIDTH - 26, 0, 26, CONFIG.LOGICAL_HEIGHT, {
        kind: "wall",
        label: "East Elevator Wall",
      }),
      CollisionUtils.createRect(0, 0, CONFIG.LOGICAL_WIDTH, 112, {
        kind: "wall",
        label: "Ceiling Truss",
      }),
      // Upper steel silo walls (walkway underneath remains open)
      CollisionUtils.createRect(68, 112, 152, 382, {
        kind: "wall",
        label: "Silo-01 Wall",
      }),
      CollisionUtils.createRect(1054, 112, 146, 334, {
        kind: "wall",
        label: "Silo-02 Wall",
      }),
    ];

    // Terraced storage floors (derived directly from rendered TerracedPlatform objects)
    const terraceLabels = [
      "Upper-Left Terrace",
      "Lower-Left Terrace",
      "Upper-Right Terrace",
      "Lower-Right Terrace",
    ];
    const terraces = this.platforms.map((p, idx) =>
      CollisionUtils.createRect(p.x, p.y, p.width, p.deckHeight, {
        kind: "terrace",
        label: terraceLabels[idx] || `Terrace ${idx + 1}`,
      })
    );

    // Elevated grain platforms (conveyor decks, central thermopile pedestal, weighing station)
    const elevated = [
      CollisionUtils.createRect(84, 570, 320, 18, {
        kind: "elevated",
        label: "Lower Conveyor Deck",
      }),
      CollisionUtils.createRect(572, 466, 136, 46, {
        kind: "elevated",
        label: "Thermopile Pedestal",
      }),
      CollisionUtils.createRect(816, 428, 192, 16, {
        kind: "elevated",
        label: "Upper Conveyor Deck",
      }),
      CollisionUtils.createRect(696, 570, 42, 38, {
        kind: "elevated",
        label: "Weighing Hopper",
      }),
    ];

    const oneWayPlatforms = [...terraces, ...elevated];

    // Walkable sloped grain chute structures
    const chutes = [
      CollisionUtils.createSlope(220, 256, 312, 304, {
        kind: "chute",
        label: "Silo-01 Feed Chute",
      }),
      CollisionUtils.createSlope(1018, 541, 1110, 501, {
        kind: "chute",
        label: "Silo-02 Discharge Chute",
      }),
    ];

    // Explicit platform edge descriptors for edge detection & navigation checks
    const platformEdges = oneWayPlatforms.flatMap((p) => [
      { x: p.left, y: p.top, side: "left", label: p.label },
      { x: p.right, y: p.top, side: "right", label: p.label },
    ]);

    return { solids, oneWayPlatforms, chutes, platformEdges };
  }

  getColliders() {
    return this.colliders;
  }

  update(dt, player = null, bounds = null, audio = null, pointer = null) {
    this.particles.update(dt);

    // Update cooling embers, angled bumper walls, thermopiles, auxiliary doors, pulses & sparks
    this.embers.forEach((ember) => ember.update(dt, player));
    this.bumperWalls.forEach((bumper) => bumper.update(dt, pointer));
    this.thermopiles.forEach((tp) => {
      tp.sequenceLocked =
        tp.prerequisiteIndex !== null &&
        (!this.thermopiles[tp.prerequisiteIndex] || !this.thermopiles[tp.prerequisiteIndex].isCharged);
      tp.update(dt, player, pointer);
    });
    this.hoppers.forEach((hopper) => {
      hopper.update(dt, player, audio);
      if (player && player.invulnTimer <= 0 && hopper.checkCollision(player)) {
        hopper.hitFlash = 1;
        this.hazardHitCount += 1;
        this.spawnEnergySparks(player.x, player.centerY, 14, true);
        if (audio) audio.playHazardHit();
        player.takeHazardDamage(this.safeRespawnPoint.x, this.safeRespawnPoint.y);
        this.worldHints.push({
          x: Math.max(150, Math.min(CONFIG.LOGICAL_WIDTH - 150, hopper.x)),
          y: Math.max(145, hopper.y - 54),
          text: "⚠ CLOGGED AUGER HIT — RESPAWNED!",
          life: 1.8,
          maxLife: 1.8,
        });
      }
    });
    this.auxiliaryDoors.forEach((door) => {
      const wasUnlocked = door.unlocked;
      door.update(
        dt,
        this.thermopiles,
        player,
        audio,
        (sx, sy, count, burst) => this.spawnEnergySparks(sx, sy, count, burst)
      );
      if (!wasUnlocked && door.unlocked && !this._awardedDoorLabels.has(door.label)) {
        this._awardedDoorLabels.add(door.label);
        this.awardLiveScore(200, "DOOR OPEN");
      }
    });

    if (bounds) {
      for (let i = this.energyPulses.length - 1; i >= 0; i -= 1) {
        const pulse = this.energyPulses[i];
        pulse.update(
          dt,
          this.bumperWalls,
          this.thermopiles,
          this.colliders.solids,
          bounds,
          audio,
          (sx, sy, count, burst) => this.spawnEnergySparks(sx, sy, count, burst),
          this.hoppers
        );
        if (!pulse.alive) {
          if (pulse.trail.length >= 2) {
            this.fadingTrails.push({
              points: pulse.trail,
              life: 0.42,
              maxLife: 0.42,
              valid: pulse.isValidHeatGradient,
            });
          }

          if (pulse.hitThermopile && pulse.chargeResult && pulse.chargeResult.accepted) {
            const gain = pulse.chargeResult.gain || 0;
            const bounceBonus = Math.min(3, Math.max(0, pulse.angledReboundCount - 1)) * 75;
            const pulsePts = gain * 3 + bounceBonus;
            this.energyGainFlash = 1.0;
            this.awardLiveScore(pulsePts, "ENERGY");
            const tpIdx = this.thermopiles.indexOf(pulse.hitThermopile);
            if (pulse.hitThermopile.isCharged && tpIdx !== -1 && !this._awardedTpIndices.has(tpIdx)) {
              this._awardedTpIndices.add(tpIdx);
              this.awardLiveScore(250, `TP-${tpIdx + 1} ACTIVE`);
            }
          }

          // Show visual hint if a fired pulse dissipated/missed without charging any thermopile
          const hitAnyTp = this.thermopiles.some((tp) => tp.hitFlash > 0.9 || tp.rejectFlash > 0.9);
          if (!hitAnyTp) {
            this.worldHints.push({
              x: Math.max(120, Math.min(CONFIG.LOGICAL_WIDTH - 120, pulse.x)),
              y: Math.max(135, Math.min(560, pulse.y)),
              text: pulse.blockedByHopper
                ? "⚠ BLOCKED BY MOVING HOPPER — TIME YOUR SHOT!"
                : pulse.angledReboundCount >= 1
                  ? "REFLECTION MISSED — ADJUST BUMPER ANGLE [Q]/[E]"
                  : "NO BUMPER REBOUND — AIM TOWARD ANGLED BUMPER",
              life: 1.7,
              maxLife: 1.7,
            });
          }
          this.energyPulses.splice(i, 1);
        }
      }
    }

    for (let i = this.fadingTrails.length - 1; i >= 0; i -= 1) {
      this.fadingTrails[i].life -= dt;
      if (this.fadingTrails[i].life <= 0) {
        this.fadingTrails.splice(i, 1);
      }
    }

    for (let i = this.energySparks.length - 1; i >= 0; i -= 1) {
      const s = this.energySparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 120 * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.energySparks.splice(i, 1);
      }
    }

    for (let i = this.worldHints.length - 1; i >= 0; i -= 1) {
      this.worldHints[i].life -= dt;
      if (this.worldHints[i].life <= 0) {
        this.worldHints.splice(i, 1);
      }
    }

    // Smooth animated HUD energy bar & score popup decay
    const targetPct = this.getEnergyStatus().energyPercent;
    this.displayTotalEnergyPct += (targetPct - this.displayTotalEnergyPct) * Math.min(1, dt * 6.5);
    if (this.hudScoreFlash > 0) {
      this.hudScoreFlash = Math.max(0, this.hudScoreFlash - dt * 1.8);
    }
    if (this.energyGainFlash > 0) {
      this.energyGainFlash = Math.max(0, this.energyGainFlash - dt * 1.6);
    }
    for (let i = this.scorePopups.length - 1; i >= 0; i -= 1) {
      this.scorePopups[i].life -= dt;
      if (this.scorePopups[i].life <= 0) {
        this.scorePopups.splice(i, 1);
      }
    }

    this._updateTutorialPhase(player);
  }

  /**
   * Renders all environment layers with subtle camera parallax driven by player position.
   */
  draw(ctx, state) {
    const time = state.elapsedTime;
    const parallaxNorm = (state.player.x - CONFIG.LOGICAL_WIDTH * 0.5) / (CONFIG.LOGICAL_WIDTH * 0.5);

    this._drawBackdropAndSkylights(ctx, time, parallaxNorm * -8);
    this._drawFarSilhouettes(ctx, time, parallaxNorm * -18);
    this._drawMidgroundMachinery(ctx, time, parallaxNorm * -30);

    // Main foreground architecture & gameplay deck
    this._drawMainStructure(ctx, time);

    // Auxiliary exit doors (drawn behind player so explorer can enter open portal)
    this.auxiliaryDoors.forEach((door) =>
      door.draw(ctx, time, this.thermopiles, state.mode === GAME_STATES.PLAYING)
    );

    // Live valid/invalid path preview, Bumper walls, Thermopiles, Embers & Pulses
    if (state.mode === GAME_STATES.PLAYING && this.activePathPreview) {
      this._drawPathPreview(ctx, this.activePathPreview, time);
    }
    this.bumperWalls.forEach((bumper) => bumper.draw(ctx, time, state.mode === GAME_STATES.PLAYING));
    this.thermopiles.forEach((tp) => tp.draw(ctx, time, state.mode === GAME_STATES.PLAYING));
    this.hoppers.forEach((hopper) => hopper.draw(ctx, time, state.mode === GAME_STATES.PLAYING));
    this.embers.forEach((ember) => ember.draw(ctx, state.mode === GAME_STATES.PLAYING));
    this._drawFadingTrails(ctx);
    this.energyPulses.forEach((pulse) => pulse.draw(ctx));
    this._drawEnergySparks(ctx);
    this._drawWorldHints(ctx);

    // Atmospheric golden dust & sparks (respects Settings toggle)
    if (state.settings.ambientParticles) {
      this.particles.draw(ctx);
    }

    // Subtle foreground girder corners framing the elevator hall
    this._drawForegroundFrame(ctx);
  }

  /** Renders live valid vs invalid energy path preview with rebound node markers. */
  _drawPathPreview(ctx, preview, time) {
    const pts = preview.points;
    if (!pts || pts.length < 2) return;

    const isValid = preview.isValidPath;
    const isDirectInvalid = preview.status === "direct_invalid";
    const strokeColor = isValid
      ? "rgba(255, 224, 130, 0.72)"
      : isDirectInvalid
        ? "rgba(255, 96, 72, 0.78)"
        : "rgba(255, 165, 72, 0.34)";

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = isValid || isDirectInvalid ? 2.4 : 1.6;
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -(time * 55);

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Rebound markers at each angled bumper bounce
    preview.reboundPoints.forEach((rp) => {
      ctx.fillStyle = isValid ? "#ffe39c" : "#ff9d3b";
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Clear path status tag at endpoint (including incorrect reflection guidance)
    const end = pts[pts.length - 1];
    if (isValid || isDirectInvalid) {
      const msg = isValid
        ? `VALID PATH (${preview.angledBounces}x REBOUND)`
        : "INVALID DIRECT PATH — NEEDS BUMPER REBOUND";
      const w = msg.length * 6.3 + 16;
      const ty = Math.max(120, end.y - 48);
      DrawUtils.outlinedRect(ctx, end.x - w * 0.5, ty, w, 19, CONFIG.COLORS.hudBg, strokeColor, 1.3);
      ctx.fillStyle = isValid ? "#ffe39c" : "#ff8c69";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(msg, end.x, ty + 13);
    } else if (preview.status === "sequence_locked") {
      const reqIdx = preview.hitThermopile ? preview.hitThermopile.prerequisiteIndex + 1 : 1;
      const msg = `SEQUENCE LOCKED — CHARGE TP-${reqIdx} FIRST`;
      const w = msg.length * 6.3 + 16;
      const hx = Math.max(w * 0.5 + 32, Math.min(CONFIG.LOGICAL_WIDTH - w * 0.5 - 32, end.x));
      const hy = Math.max(122, Math.min(550, end.y - 34));
      DrawUtils.outlinedRect(ctx, hx - w * 0.5, hy, w, 19, CONFIG.COLORS.hudBg, "#ff6b52", 1.3);
      ctx.fillStyle = "#ff9c88";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(msg, hx, hy + 13);
    } else if (preview.status === "hopper_blocked") {
      const msg = "WAIT FOR HOPPER CLEARANCE";
      const w = msg.length * 6.3 + 16;
      const hx = Math.max(w * 0.5 + 32, Math.min(CONFIG.LOGICAL_WIDTH - w * 0.5 - 32, end.x));
      const hy = Math.max(122, Math.min(550, end.y - 30));
      DrawUtils.outlinedRect(ctx, hx - w * 0.5, hy, w, 19, CONFIG.COLORS.hudBg, "#ff5a3c", 1.3);
      ctx.fillStyle = "#ff947a";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(msg, hx, hy + 13);
    } else if (preview.angledBounces >= 1) {
      // Visual hint when angled reflection misses the Thermopile
      ctx.strokeStyle = "rgba(255, 130, 82, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(end.x - 6, end.y - 6);
      ctx.lineTo(end.x + 6, end.y + 6);
      ctx.moveTo(end.x + 6, end.y - 6);
      ctx.lineTo(end.x - 6, end.y + 6);
      ctx.stroke();

      const hint = "INCORRECT REFLECTION — ADJUST BUMPER ANGLE [Q]/[E]";
      const hw = hint.length * 6.2 + 16;
      const hx = Math.max(hw * 0.5 + 32, Math.min(CONFIG.LOGICAL_WIDTH - hw * 0.5 - 32, end.x));
      const hy = Math.max(122, Math.min(550, end.y - 28));
      DrawUtils.outlinedRect(ctx, hx - hw * 0.5, hy, hw, 19, CONFIG.COLORS.hudBg, "#ff9d3b", 1.2);
      ctx.fillStyle = "#ffb870";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(hint, hx, hy + 13);
    }

    ctx.restore();
  }

  _drawWorldHints(ctx) {
    if (this.worldHints.length === 0) return;
    ctx.save();
    for (const h of this.worldHints) {
      const a = Math.max(0, h.life / h.maxLife);
      const lift = (1 - a) * 16;
      const w = h.text.length * 6.2 + 18;
      const hx = Math.max(w * 0.5 + 32, Math.min(CONFIG.LOGICAL_WIDTH - w * 0.5 - 32, h.x));
      const hy = h.y - 26 - lift;
      ctx.globalAlpha = Math.min(1, a * 1.3);
      DrawUtils.outlinedRect(ctx, hx - w * 0.5, hy, w, 20, CONFIG.COLORS.hudBg, "#ff8c69", 1.2);
      ctx.fillStyle = "#ffb088";
      ctx.font = "700 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(h.text, hx, hy + 14);
    }
    ctx.restore();
  }

  _drawFadingTrails(ctx) {
    if (this.fadingTrails.length === 0) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const trail of this.fadingTrails) {
      const fade = Math.max(0, trail.life / trail.maxLife);
      const pts = trail.points;
      for (let i = 1; i < pts.length; i += 1) {
        const t = (i / pts.length) * fade;
        ctx.strokeStyle = `rgba(255, 118, 24, ${t * 0.5})`;
        ctx.lineWidth = Math.max(2, t * 10);
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawEnergySparks(ctx) {
    if (this.energySparks.length === 0) return;
    ctx.save();
    for (const s of this.energySparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = `rgba(255, 224, 138, ${alpha})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.size), Math.ceil(s.size));
    }
    ctx.restore();
  }

  /** Layer 0: Warm industrial hall walls, roof trusses & golden skylights (custom furnace-slate theme on Level 6). */
  _drawBackdropAndSkylights(ctx, time, pxOffset) {
    const C = CONFIG.COLORS;
    const W = CONFIG.LOGICAL_WIDTH;
    const H = CONFIG.LOGICAL_HEIGHT;

    const isThermalMaze = this.activeLevelNumber === 6;
    const isFinalHarvest = this.activeLevelNumber === 7;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (isThermalMaze) {
      skyGrad.addColorStop(0, "#121824");
      skyGrad.addColorStop(0.52, "#1f222e");
      skyGrad.addColorStop(1, "#3b231b");
    } else if (isFinalHarvest) {
      skyGrad.addColorStop(0, "#190c14");
      skyGrad.addColorStop(0.48, "#38181a");
      skyGrad.addColorStop(1, "#6b3319");
    } else {
      skyGrad.addColorStop(0, C.skyTop);
      skyGrad.addColorStop(0.55, C.skyMid);
      skyGrad.addColorStop(1, C.skyHorizon);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(pxOffset, 0);

    // Upper clerestory skylights (arched amber furnace bays on Level 6; radiant sunset cathedral bays on Level 7)
    const windowXs = isThermalMaze ? [110, 345, 580, 815, 1050] : [190, 440, 740, 990];
    windowXs.forEach((wx) => {
      if (isThermalMaze) {
        DrawUtils.outlinedRect(ctx, wx, 26, 94, 58, "#d97a34", C.metalOutline, 2.8);
        ctx.fillStyle = "rgba(255, 198, 122, 0.56)";
        ctx.fillRect(wx + 6, 32, 82, 46);
        ctx.fillStyle = C.metalDark;
        ctx.fillRect(wx + 45, 26, 4, 58);
        ctx.fillRect(wx, 53, 94, 4);
      } else if (isFinalHarvest) {
        DrawUtils.outlinedRect(ctx, wx, 20, 124, 68, "#ff9d3b", C.metalOutline, 3);
        ctx.fillStyle = "rgba(255, 232, 160, 0.85)";
        ctx.fillRect(wx + 6, 26, 112, 56);
        ctx.fillStyle = C.metalDark;
        ctx.fillRect(wx + 60, 20, 4, 68);
        ctx.fillRect(wx, 52, 124, 4);
      } else {
        DrawUtils.outlinedRect(ctx, wx, 24, 118, 62, "#f3c556", C.metalOutline, 3);
        ctx.fillStyle = "rgba(255, 240, 186, 0.72)";
        ctx.fillRect(wx + 6, 30, 106, 50);

        // Mullion grid inside window
        ctx.fillStyle = C.metalDark;
        ctx.fillRect(wx + 57, 24, 4, 62);
        ctx.fillRect(wx, 53, 118, 4);
      }
    });

    // Overhead pitched steel roof trusses
    ctx.strokeStyle = isThermalMaze ? "#282e3d" : isFinalHarvest ? "#2b1614" : C.metalOutline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-40, 108);
    ctx.lineTo(W + 40, 108);
    for (let tx = 0; tx <= W + 60; tx += 120) {
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, 108);
      ctx.moveTo(tx, 108);
      ctx.lineTo(tx + 60, 18);
      ctx.lineTo(tx + 120, 108);
    }
    ctx.stroke();

    // Diagonal sunbeams / harvest cathedral shafts (extra bright + vault spotlight on Level 7)
    const shimmer = 0.018 * Math.sin(time * 1.1);
    const beamBase = isFinalHarvest ? 0.19 : isThermalMaze ? 0.09 : 0.13;
    DrawUtils.lightShaft(ctx, 195, 108, 330, 210, 86, 620, beamBase + shimmer);
    DrawUtils.lightShaft(ctx, 445, 108, 560, 220, 86, 620, beamBase + 0.03 + shimmer);
    DrawUtils.lightShaft(ctx, 745, 108, 650, 220, 86, 620, beamBase + 0.01 - shimmer);
    DrawUtils.lightShaft(ctx, 995, 108, 1110, 200, 110, 620, (isFinalHarvest ? 0.24 : beamBase) + shimmer);

    if (isFinalHarvest) {
      // Dramatic warm pulse horizon glow behind the Final Harvest chamber
      const finaleGlow = ctx.createRadialGradient(1152, 540, 18, 1152, 540, 260);
      finaleGlow.addColorStop(0, `rgba(255, 185, 84, ${0.22 + 0.08 * Math.sin(time * 3)})`);
      finaleGlow.addColorStop(1, "rgba(255, 118, 24, 0)");
      ctx.fillStyle = finaleGlow;
      ctx.fillRect(880, 260, 400, 360);
    }

    ctx.restore();
  }

  /** Layer 1: Distant hazy silhouettes of towering elevator legs & silos. */
  _drawFarSilhouettes(ctx, time, pxOffset) {
    const C = CONFIG.COLORS;
    ctx.save();
    ctx.translate(pxOffset, 0);

    if (this.activeLevelNumber === 6) {
      // Twin horizontal manifold boilers & furnace ducts for Level 6
      ctx.fillStyle = "#191e2b";
      ctx.fillRect(210, 175, 860, 32);
      ctx.fillRect(320, 128, 120, 472);
      ctx.fillRect(840, 128, 120, 472);
      ctx.fillRect(500, 260, 280, 340);
      [380, 900].forEach((tx, idx) => {
        DrawUtils.gear(ctx, tx, 152, 26, 14, 10, time * 0.65 + idx, "#202738", "#191e2b", "#10141c");
      });
    } else {
      ctx.fillStyle = C.farSilhouette;
      // Tall background grain elevator towers & bridge
      ctx.fillRect(280, 130, 74, 470);
      ctx.fillRect(380, 175, 92, 425);
      ctx.fillRect(830, 150, 84, 450);
      ctx.fillRect(940, 190, 68, 410);
      ctx.fillRect(260, 150, 760, 24);

      // Distant rotating rooftop ventilator turbines
      [317, 872].forEach((tx, idx) => {
        DrawUtils.gear(ctx, tx, 118, 22, 12, 8, time * 0.5 + idx, "#261c1a", C.farSilhouette, "#120d0d");
      });
    }

    ctx.restore();
  }

  /** Layer 2: Midground dark metallic machinery, interlocking gears & boilers. */
  _drawMidgroundMachinery(ctx, time, pxOffset) {
    const C = CONFIG.COLORS;
    ctx.save();
    ctx.translate(pxOffset, 0);

    // Midground interlocking gears & bucket elevator (omitted in calm Tutorial Room)
    if (!this.isTutorialRoom) {
      if (this.activeLevelNumber === 6) {
        // Distinct Level 6 Thermal Maze heat-exchanger drums & dual copper valve flywheels
        DrawUtils.gear(ctx, 290, 246, 48, 28, 12, time * 0.55, "#2a3140", "#1b202b");
        DrawUtils.gear(ctx, 990, 236, 48, 28, 12, -time * 0.55, "#2a3140", "#1b202b");
        DrawUtils.outlinedRect(ctx, 435, 396, 98, 54, "#242836", C.metalOutline, 2, "#394154");
        DrawUtils.outlinedRect(ctx, 735, 404, 98, 54, "#242836", C.metalOutline, 2, "#394154");
        // Glowing copper manifold pressure meters on background drums
        ctx.fillStyle = "rgba(255, 146, 56, 0.55)";
        ctx.fillRect(452, 414, 64, 8);
        ctx.fillRect(752, 422, 64, 8);
      } else {
        DrawUtils.gear(ctx, 420, 240, 56, 36, 14, time * 0.45, C.metalDark, C.midSilhouette);
        DrawUtils.gear(ctx, 498, 286, 38, 22, 10, -time * 0.63 + 0.25, C.metalDark, C.midSilhouette);

        DrawUtils.gear(ctx, 855, 228, 52, 32, 12, -time * 0.42, C.metalDark, C.midSilhouette);
        DrawUtils.gear(ctx, 784, 274, 34, 20, 10, time * 0.65, C.metalDark, C.midSilhouette);

        // Midground vertical bucket-elevator shaft behind central thermopile
        DrawUtils.outlinedRect(ctx, 568, 110, 144, 498, "#1b1615", C.metalOutline, 2);
        ctx.fillStyle = "#261f1d";
        ctx.fillRect(584, 118, 112, 480);

        // Moving bucket elevator cups inside central shaft
        ctx.fillStyle = C.metalMid;
        for (let i = 0; i < 6; i += 1) {
          const by = 140 + ((i * 75 + time * 42) % 440);
          ctx.fillRect(592, by, 18, 10);
          ctx.fillStyle = C.grainMid;
          ctx.fillRect(594, by - 3, 14, 4);
          ctx.fillStyle = C.metalMid;
        }
      }
    }

    ctx.restore();
  }

  /** Layer 3: Main playable granary structures, silos, terraces & thermopile core. */
  _drawMainStructure(ctx, time) {
    // Energy pipes first so they sit cleanly against machinery behind platforms
    this.pipes.forEach((pipe) => pipe.draw(ctx, time));

    // Primary silos
    this.silos.forEach((silo) => silo.draw(ctx, time));

    // Solid internal maze baffle dividers (Level 6)
    if (this.mazeDividers && this.mazeDividers.length > 0) {
      this.mazeDividers.forEach((div) => {
        DrawUtils.rivetedPlate(ctx, div.x, div.y, div.width, div.height, "#2a313f", "#455166", CONFIG.COLORS.metalOutline, 24);
        ctx.fillStyle = CONFIG.COLORS.energyBright;
        ctx.fillRect(div.x + 5, div.y + 8, div.width - 10, 4);
        ctx.fillRect(div.x + 5, div.y + div.height - 12, div.width - 10, 4);
      });
    }

    if (this.isTutorialRoom) {
      // Clean tutorial room framing walls & overhead lintel
      DrawUtils.rivetedPlate(ctx, 134, 130, 16, 478, CONFIG.COLORS.metalDark, CONFIG.COLORS.metalMid, CONFIG.COLORS.metalOutline, 36);
      DrawUtils.rivetedPlate(ctx, 1130, 130, 16, 478, CONFIG.COLORS.metalDark, CONFIG.COLORS.metalMid, CONFIG.COLORS.metalOutline, 36);
      DrawUtils.rivetedPlate(ctx, 134, 122, 1012, 18, CONFIG.COLORS.metalDark, CONFIG.COLORS.metalLight, CONFIG.COLORS.metalOutline, 48);
    } else if (this.usesMainHall) {
      // Central Granary Thermopile Core
      this._drawCentralThermopile(ctx, time);
    }

    // Grain chutes & terraced platforms
    this.chutes.forEach((chute) => chute.draw(ctx, time));
    this.platforms.forEach((platform) => platform.draw(ctx));

    // Main heavy timber & steel granary floor
    this._drawMainFloor(ctx, time);

    // Conveyors & storage equipment
    this.conveyors.forEach((conveyor) => conveyor.draw(ctx, time));
    this.sackClusters.forEach((cluster) => cluster.draw(ctx));
    if (this.usesMainHall) {
      this._drawWeighingStation(ctx, 696, 608);
    }
  }

  /** Draws the centerpiece Granary Thermopile reactor assembly. */
  _drawCentralThermopile(ctx, time) {
    const C = CONFIG.COLORS;
    const cx = CONFIG.LOGICAL_WIDTH * 0.5;
    const cy = 398;
    const pulse = 0.72 + 0.28 * Math.sin(time * 3.4);

    ctx.save();

    // Ambient warm orange radial aura behind core
    const aura = ctx.createRadialGradient(cx, cy, 16, cx, cy, 136);
    aura.addColorStop(0, `rgba(255, 118, 24, ${0.42 * pulse})`);
    aura.addColorStop(0.55, `rgba(212, 102, 24, ${0.18 * pulse})`);
    aura.addColorStop(1, "rgba(212, 102, 24, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 136, 0, Math.PI * 2);
    ctx.fill();

    // Heavy iron pedestal base (leaves center floor walkable in front)
    DrawUtils.rivetedPlate(ctx, cx - 68, 466, 136, 46, C.metalDark, C.metalLight, C.metalOutline, 28);
    DrawUtils.outlinedRect(ctx, cx - 52, 512, 104, 96, "#181515", C.metalOutline, 2);

    // Core housing frame
    DrawUtils.rivetedPlate(ctx, cx - 54, cy - 110, 108, 178, C.metalMid, C.metalHighlight, C.metalOutline, 26);

    // Glowing orange thermal core chamber
    DrawUtils.outlinedRect(ctx, cx - 32, cy - 86, 64, 130, "#1d0903", C.metalOutline, 2.5);

    const coreGrad = ctx.createLinearGradient(cx, cy - 84, cx, cy + 42);
    coreGrad.addColorStop(0, C.energyBright);
    coreGrad.addColorStop(0.5, C.energyHot);
    coreGrad.addColorStop(1, C.energyCore);
    ctx.fillStyle = coreGrad;
    ctx.globalAlpha = 0.8 + 0.2 * pulse;
    ctx.fillRect(cx - 26, cy - 80, 52, 118);
    ctx.globalAlpha = 1;

    // Copper heat-exchanger coil fins across the glowing core
    for (let fy = cy - 68; fy <= cy + 28; fy += 24) {
      DrawUtils.outlinedRect(ctx, cx - 40, fy, 80, 9, C.woodTrim, C.metalOutline, 2, C.grainBright);
    }

    // Top pressure dome & analog gauge
    DrawUtils.outlinedRect(ctx, cx - 38, cy - 132, 76, 24, C.metalDark, C.metalOutline, 2, C.metalLight);
    ctx.beginPath();
    ctx.arc(cx, cy - 120, 12, 0, Math.PI * 2);
    ctx.fillStyle = C.textPrimary;
    ctx.fill();
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Oscillating gauge needle
    const needleAngle = -Math.PI * 0.75 + (Math.sin(time * 2.1) * 0.35 + 0.45) * Math.PI;
    ctx.strokeStyle = C.energyDeep;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 120);
    ctx.lineTo(cx + Math.cos(needleAngle) * 8, cy - 120 + Math.sin(needleAngle) * 8);
    ctx.stroke();

    ctx.restore();
  }

  /** Draws a small industrial grain-weighing hopper & control lever on the floor. */
  _drawWeighingStation(ctx, x, y) {
    const C = CONFIG.COLORS;
    ctx.save();
    DrawUtils.outlinedRect(ctx, x, y - 38, 42, 38, C.metalMid, C.metalOutline, 2, C.metalHighlight);
    DrawUtils.outlinedRect(ctx, x + 8, y - 54, 26, 16, C.woodMid, C.woodOutline, 2);
    // Glowing orange status lamp
    ctx.fillStyle = C.energyBright;
    ctx.fillRect(x + 17, y - 28, 8, 8);
    ctx.strokeStyle = C.metalOutline;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 17, y - 28, 8, 8);
    ctx.restore();
  }

  /** Draws the main playable floor spanning the bottom of the elevator hall. */
  _drawMainFloor(ctx, time) {
    const C = CONFIG.COLORS;
    const W = CONFIG.LOGICAL_WIDTH;
    const floorY = 608;

    // Top walkable timber & steel deck
    DrawUtils.timberBeam(ctx, 0, floorY, W, 16, true);
    ctx.fillStyle = C.grainBright;
    ctx.fillRect(0, floorY + 1, W, 2);

    // Heavy riveted girder apron
    DrawUtils.rivetedPlate(ctx, 0, floorY + 16, W, 34, C.metalDark, C.metalLight, C.metalOutline, 48);

    // Sub-floor foundation & glowing orange thermal vents
    ctx.fillStyle = "#100d0c";
    ctx.fillRect(0, floorY + 50, W, CONFIG.LOGICAL_HEIGHT - (floorY + 50));

    const pulse = 0.6 + 0.4 * Math.sin(time * 3.0);
    for (let vx = 160; vx <= W - 200; vx += 280) {
      DrawUtils.outlinedRect(ctx, vx, floorY + 24, 68, 18, "#160a05", C.metalOutline, 2);
      ctx.fillStyle = `rgba(255, 112, 24, ${0.45 + 0.45 * pulse})`;
      for (let slot = 6; slot < 60; slot += 12) {
        ctx.fillRect(vx + slot, floorY + 28, 6, 10);
      }
    }
  }

  /** Layer 4: Extreme-edge dark girders to frame the side-view scene cleanly. */
  _drawForegroundFrame(ctx) {
    const C = CONFIG.COLORS;
    const W = CONFIG.LOGICAL_WIDTH;

    ctx.save();
    ctx.fillStyle = "#0e0c0d";
    ctx.fillRect(0, 0, 26, CONFIG.LOGICAL_HEIGHT);
    ctx.fillRect(W - 26, 0, 26, CONFIG.LOGICAL_HEIGHT);

    // Diagonal top corner gusset brackets
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(102, 0);
    ctx.lineTo(26, 76);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(W - 26, 0);
    ctx.lineTo(W - 102, 0);
    ctx.lineTo(W - 26, 76);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   7. Rendering System
   -------------------------------------------------------------------------- */

/**
 * Manages responsive HiDPI canvas sizing and draws the current game state.
 */
class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} container
   * @param {EnvironmentScene} scene
   */
  constructor(canvas, container, scene) {
    this.canvas = canvas;
    this.container = container;
    this.scene = scene;
    this.ctx = canvas.getContext("2d");
    this.dpr = 1;
    this.scale = 1;
    this.displayWidth = CONFIG.LOGICAL_WIDTH;
    this.displayHeight = CONFIG.LOGICAL_HEIGHT;

    if (!this.ctx) {
      throw new Error("Unable to initialize 2D rendering context.");
    }

    this.resize();
  }

  /**
   * Resizes the canvas backing store to match container dimensions and devicePixelRatio
   * while keeping a consistent logical coordinate space (1280x720).
   */
  resize() {
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.displayWidth = width;
    this.displayHeight = height;

    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.scale = (width * this.dpr) / CONFIG.LOGICAL_WIDTH;
  }

  /**
   * Renders one complete frame using the logical coordinate system.
   * @param {GameState} state
   */
  render(state) {
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);

    // Layered industrial grain elevator world
    this.scene.draw(ctx, state);

    // Update canvas cursor when hovering interactive bumper walls or thermopiles
    if (state.mode === GAME_STATES.PLAYING) {
      const hovering =
        this.scene.bumperWalls.some((b) => b.isHovered || b.isDragging) ||
        this.scene.thermopiles.some((t) => t.isHovered);
      this.canvas.style.cursor = hovering ? "pointer" : "default";
    } else {
      this.canvas.style.cursor = "default";
    }

    // Player character, interaction hints & HUD
    if (state.mode !== GAME_STATES.TITLE) {
      state.player.draw(ctx);
    }
    this._drawCoreInteractionPrompt(ctx, state);
    this._drawHUD(ctx, state);

    if (state.showDebug && state.mode !== GAME_STATES.TITLE) {
      this._drawDebugInfo(ctx, state);
    }

    ctx.restore();
  }

  /** Shows an in-world prompt when the explorer stands near the Thermopile Core. */
  _drawCoreInteractionPrompt(ctx, state) {
    if (state.mode !== GAME_STATES.PLAYING || !this.scene.usesMainHall) {
      return;
    }

    // Hide core prompt if player is directly interacting with a nearby Cooling Ember or Thermopile
    if (this.scene.embers.some((e) => e.isPlayerNear) || this.scene.thermopiles.some((t) => t.isPlayerNear)) {
      return;
    }

    const dist = Math.hypot(state.player.x - 640, state.player.centerY - 460);
    if (dist > 140) {
      return;
    }

    const C = CONFIG.COLORS;
    const status = this.scene.getEnergyStatus();
    const label =
      status.chargedArrays === status.totalArrays
        ? "All Thermopiles 100% Charged! Press [F] to Complete Level"
        : "Press [F] to Stabilize Core & Complete Level";
    const boxW = label.length * 7.2 + 28;

    ctx.save();
    ctx.textAlign = "center";
    DrawUtils.outlinedRect(ctx, 640 - boxW * 0.5, 232, boxW, 34, C.hudBg, C.grainBright, 1.5);
    ctx.fillStyle = C.grainBright;
    ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(label, 640, 254);
    ctx.restore();
  }

  /**
   * Draws a readable, non-overlapping Heads-Up Display inside the top ceiling truss (y: 8..102)
   * and bottom floor concrete apron (y: 656..704), leaving all gameplay decks & puzzles clear.
   */
  _drawHUD(ctx, state) {
    if (state.mode === GAME_STATES.TITLE) {
      return;
    }

    const C = CONFIG.COLORS;
    const t = state.elapsedTime;
    const levelInfo = LEVELS[state.currentLevel - 1] || LEVELS[0];
    const energy = this.scene.getEnergyStatus();
    const phaseInfo = this.scene.getCurrentPhaseInfo();
    const door = this.scene.auxiliaryDoors[0];
    const allDoorsOpen = energy.totalDoors > 0 && energy.openDoors === energy.totalDoors;
    const isLevelClearedPreviously = state.completedLevels.has(state.currentLevel);

    ctx.save();

    // Helper for rounded industrial HUD card frame
    const drawCard = (x, y, w, h, borderColor = C.hudBorder) => {
      ctx.fillStyle = "rgba(15, 12, 11, 0.9)";
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      // Top bevel highlight
      ctx.fillStyle = "rgba(255, 226, 138, 0.08)";
      ctx.fillRect(x + 1, y + 1, w - 2, 3);
    };

    // =========================================================================
    // MODULE 1 (LEFT, x: 34..338, y: 8..102): LEVEL, LIVES & COMPLETION STATUS
    // =========================================================================
    drawCard(34, 8, 304, 94);

    // Current Level badge & name
    ctx.fillStyle = C.grainBright;
    ctx.font = "800 13.5px 'Segoe UI', system-ui, sans-serif";
    const lvlStr = `LVL 0${state.currentLevel}/${LEVELS.length} • ${levelInfo.name}`;
    ctx.fillText(lvlStr, 46, 27);

    // Clear 7-sector progress pips + difficulty tag
    for (let i = 1; i <= LEVELS.length; i += 1) {
      const px = 46 + (i - 1) * 16;
      const py = 35;
      const done = state.completedLevels.has(i);
      const curr = i === state.currentLevel;
      const locked = i > state.unlockedLevel;
      ctx.fillStyle = done
        ? "#6fd47a"
        : curr
          ? C.energyBright
          : locked
            ? "#241d1a"
            : "#54473d";
      ctx.fillRect(px, py, 12, 8);
      ctx.strokeStyle = curr ? "#ffe39c" : C.metalOutline;
      ctx.lineWidth = curr ? 1.4 : 1;
      ctx.strokeRect(px, py, 12, 8);
    }

    ctx.fillStyle = C.textMuted;
    ctx.font = "700 10.5px Consolas, monospace";
    ctx.fillText(levelInfo.difficulty.toUpperCase(), 166, 43);

    // Player Lives (3 stylized core-heart indicators)
    const maxLives = state.player.maxLives || 3;
    const lives = Math.max(0, state.player.lives ?? maxLives);
    const lowLifePulse = lives === 1 ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
    const lifeFlash = Math.max(state.player.lifeLossFlash || 0, lowLifePulse);

    ctx.fillStyle = lifeFlash > 0.2 ? "#ff9885" : C.textPrimary;
    ctx.font = "700 11px Consolas, monospace";
    ctx.fillText("LIVES:", 46, 70);

    for (let i = 0; i < maxLives; i += 1) {
      const lx = 97 + i * 20;
      const ly = 65;
      const alive = i < lives;
      ctx.fillStyle = alive
        ? (lives === 1 && lifeFlash > 0.3 ? "#ff4d3b" : "#ef6042")
        : "#2a201d";
      ctx.strokeStyle = alive ? "#ffd194" : "#55423a";
      ctx.lineWidth = 1.4;
      // Heart/shield glyph
      ctx.beginPath();
      ctx.moveTo(lx, ly + 5);
      ctx.lineTo(lx - 6.5, ly - 1.5);
      ctx.arc(lx - 3.2, ly - 3.5, 3.6, Math.PI, 0, false);
      ctx.arc(lx + 3.2, ly - 3.5, 3.6, Math.PI, 0, false);
      ctx.lineTo(lx + 6.5, ly - 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Level Completion Status Pill
    const statusX = 46;
    const statusY = 78;
    const statusW = 280;
    const statusH = 18;
    const openPulse = allDoorsOpen ? 0.65 + 0.35 * Math.sin(t * 6) : 0;
    ctx.fillStyle = allDoorsOpen
      ? `rgba(42, 128, 58, ${0.72 + openPulse * 0.25})`
      : isLevelClearedPreviously
        ? "rgba(88, 66, 28, 0.72)"
        : "rgba(38, 28, 23, 0.85)";
    ctx.strokeStyle = allDoorsOpen ? "#9af2a5" : isLevelClearedPreviously ? C.grainBright : C.metalHighlight;
    ctx.lineWidth = 1.2;
    ctx.fillRect(statusX, statusY, statusW, statusH);
    ctx.strokeRect(statusX, statusY, statusW, statusH);

    ctx.fillStyle = allDoorsOpen ? "#e6ffea" : C.textPrimary;
    ctx.font = "700 10.5px Consolas, monospace";
    const statusLabel = allDoorsOpen
      ? `STATUS: UNLOCKED ✓ ENTER ${door ? door.label : "EXIT"}`
      : `STATUS: LOCKED • ARRAYS ${energy.chargedArrays}/${energy.totalArrays}${isLevelClearedPreviously ? " (★ CLEARED)" : ""}`;
    ctx.fillText(statusLabel, statusX + 8, statusY + 12.5);

    // =========================================================================
    // MODULE 2 (CENTER-LEFT, x: 348..710, y: 8..102): ENERGY & THERMOPILES
    // =========================================================================
    const gainGlow = this.scene.energyGainFlash || 0;
    drawCard(
      348,
      8,
      362,
      94,
      gainGlow > 0.1 ? `rgba(255, 227, 156, ${0.5 + gainGlow * 0.5})` : C.hudBorder
    );

    ctx.fillStyle = C.textPrimary;
    ctx.font = "800 11.5px Consolas, monospace";
    ctx.fillText("ENERGY COLLECTED", 362, 24);

    ctx.textAlign = "right";
    ctx.fillStyle = energy.energyPercent >= 100
      ? "#8ef09a"
      : gainGlow > 0.1
        ? C.energyHot
        : C.grainBright;
    ctx.fillText(`${energy.energyPercent}%  •  ${energy.energyCollected}/${energy.maxEnergy} kJ`, 696, 24);
    ctx.textAlign = "left";

    // Animated Total Energy Progress Bar (width: 334, height: 15)
    const eBarX = 362;
    const eBarY = 30;
    const eBarW = 334;
    const eBarH = 15;
    const dispPct = Math.max(0, Math.min(100, this.scene.displayTotalEnergyPct || 0));
    const fillW = Math.max(0, (eBarW - 2) * (dispPct / 100));

    ctx.fillStyle = "#1f1815";
    ctx.fillRect(eBarX, eBarY, eBarW, eBarH);

    if (fillW > 0) {
      const grad = ctx.createLinearGradient(eBarX, 0, eBarX + eBarW, 0);
      if (energy.energyPercent >= 100) {
        grad.addColorStop(0, "#3b9c4a");
        grad.addColorStop(1, "#8bf598");
      } else {
        grad.addColorStop(0, C.energyCore);
        grad.addColorStop(0.65, C.energyBright);
        grad.addColorStop(1, C.energyHot);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(eBarX + 1, eBarY + 1, fillW, eBarH - 2);

      // Animated scrolling shimmer wave across filled bar
      ctx.save();
      ctx.beginPath();
      ctx.rect(eBarX + 1, eBarY + 1, fillW, eBarH - 2);
      ctx.clip();
      ctx.fillStyle = `rgba(255, 250, 224, ${0.18 + gainGlow * 0.35})`;
      const offset = (t * 64) % 24;
      for (let sx = eBarX - 24 + offset; sx < eBarX + fillW + 24; sx += 24) {
        ctx.beginPath();
        ctx.moveTo(sx, eBarY + eBarH);
        ctx.lineTo(sx + 8, eBarY);
        ctx.lineTo(sx + 16, eBarY);
        ctx.lineTo(sx + 8, eBarY + eBarH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.strokeStyle = energy.energyPercent >= 100 ? "#9cf5a6" : C.grainBright;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(eBarX, eBarY, eBarW, eBarH);

    // Individual Thermopile Animated Meters + Activation Indicators
    const tpCount = Math.max(1, this.scene.thermopiles.length);
    const tpGap = 8;
    const tpW = Math.floor((334 - (tpCount - 1) * tpGap) / tpCount);
    this.scene.thermopiles.forEach((tp, idx) => {
      const px = 362 + idx * (tpW + tpGap);
      const py = 53;
      const isComplete = tp.state === THERMOPILE_STATES.FULLY_CHARGED;
      const isCharging = tp.state === THERMOPILE_STATES.CHARGING;
      const isLockedSeq = tp.sequenceLocked && tp.prerequisiteIndex !== null;

      // Slot background
      ctx.fillStyle = isComplete
        ? "rgba(38, 86, 44, 0.45)"
        : isCharging
          ? "rgba(86, 48, 22, 0.45)"
          : "rgba(26, 21, 18, 0.72)";
      ctx.fillRect(px, py, tpW, 41);
      ctx.strokeStyle = isComplete ? "#8df29b" : isCharging ? C.energyBright : "#4a3d33";
      ctx.lineWidth = isComplete || isCharging ? 1.4 : 1;
      ctx.strokeRect(px, py, tpW, 41);

      // Percentage label & Activation State Indicator LED + Tag
      ctx.fillStyle = isComplete ? "#c9ffd0" : C.textPrimary;
      ctx.font = "700 10.5px Consolas, monospace";
      const pctText = isLockedSeq
        ? `TP-${idx + 1}: 🔒${tp.prerequisiteIndex + 1}`
        : `TP-${idx + 1}: ${tp.chargePercent}%`;
      ctx.fillText(pctText, px + 6, py + 14);

      const ledPulse = isCharging ? 0.55 + 0.45 * Math.sin(t * 8 + idx) : 1;
      const stateTag = isLockedSeq ? "WAIT" : isComplete ? "ON ✓" : isCharging ? "CHG⚡" : "IDLE";
      ctx.fillStyle = isComplete
        ? "#8ef29c"
        : isCharging
          ? `rgba(255, 198, 92, ${ledPulse})`
          : isLockedSeq
            ? "#d4982c"
            : "#9c8b7c";
      ctx.textAlign = "right";
      ctx.font = "800 9.5px Consolas, monospace";
      ctx.fillText(stateTag, px + tpW - 14, py + 13.5);
      ctx.textAlign = "left";

      // Indicator LED dot
      ctx.fillStyle = isComplete
        ? "#5cf06e"
        : isCharging
          ? `rgba(255, 152, 42, ${ledPulse})`
          : isLockedSeq
            ? "#d4982c"
            : "#6b5a4d";
      ctx.beginPath();
      ctx.arc(px + tpW - 7.5, py + 10.5, 3.3, 0, Math.PI * 2);
      ctx.fill();

      // Animated individual Thermopile bar
      const barX = px + 5;
      const barY = py + 22;
      const barW = tpW - 10;
      const barH = 12;
      ctx.fillStyle = "#191311";
      ctx.fillRect(barX, barY, barW, barH);
      const tFill = Math.max(0, (barW - 2) * (tp.displayCharge / 100));
      if (tFill > 0) {
        ctx.fillStyle = isComplete ? "#66d174" : C.energyBright;
        ctx.fillRect(barX + 1, barY + 1, tFill, barH - 2);
        if (isCharging || isComplete) {
          ctx.fillStyle = "rgba(255, 245, 200, 0.28)";
          const shineX = barX + 1 + (((t * 48) % Math.max(12, tFill + 10)) % Math.max(2, tFill));
          ctx.fillRect(shineX, barY + 1, Math.min(8, barX + 1 + tFill - shineX), barH - 2);
        }
      }
      ctx.strokeStyle = isComplete ? "#a8f0ae" : C.metalOutline;
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);
    });

    // =========================================================================
    // MODULE 3 (CENTER-RIGHT, x: 720..986, y: 8..102): SCORE, UPDATES & PHASE
    // =========================================================================
    const scoreGlow = this.scene.hudScoreFlash || 0;
    drawCard(
      720,
      8,
      266,
      94,
      scoreGlow > 0.1 ? `rgba(255, 224, 130, ${0.5 + scoreGlow * 0.5})` : C.hudBorder
    );

    ctx.fillStyle = C.textMuted;
    ctx.font = "800 10.5px Consolas, monospace";
    ctx.fillText("PLAYER SCORE", 732, 23);

    const runScore = this.scene.levelScore || 0;
    ctx.fillStyle = scoreGlow > 0.1 ? C.energyHot : "#ffe28a";
    ctx.font = "800 18px Consolas, monospace";
    const shownScore = Math.round(state.displayScore ?? (state.totalScore + runScore));
    ctx.fillText(`${shownScore.toLocaleString()}`, 732, 43);

    // Live run delta & Star/Time forecast
    ctx.textAlign = "right";
    ctx.fillStyle = runScore > 0 ? "#8ef29c" : C.textMuted;
    ctx.font = "700 11px Consolas, monospace";
    ctx.fillText(`RUN +${runScore}`, 974, 23);

    const mins = String(Math.floor(state.sessionTime / 60)).padStart(2, "0");
    const secs = String(Math.floor(state.sessionTime % 60)).padStart(2, "0");
    const estStars = this._estimateLiveStars(state);
    const starText = "★".repeat(estStars) + "☆".repeat(3 - estStars);
    ctx.fillStyle = C.grainBright;
    ctx.fillText(`${starText}  ${mins}:${secs}`, 974, 42);
    ctx.textAlign = "left";

    // Active Gameplay Phase box inside Score Card
    ctx.fillStyle = "rgba(32, 25, 21, 0.85)";
    ctx.fillRect(732, 52, 242, 41);
    ctx.strokeStyle = "#4d3e32";
    ctx.lineWidth = 1;
    ctx.strokeRect(732, 52, 242, 41);

    ctx.fillStyle = C.energyBright;
    ctx.font = "800 10px Consolas, monospace";
    ctx.fillText(`PHASE ${phaseInfo.phaseNumber}/${phaseInfo.totalPhases}`, 740, 67);

    ctx.fillStyle = C.textPrimary;
    ctx.font = "700 11.5px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(phaseInfo.phaseTitle, 740, 85);

    // Animated floating Score Update popups directly beneath Card 3 (never covers gameplay)
    this.scene.scorePopups.forEach((p, idx) => {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      const py = 109 + idx * 17 - (1 - alpha) * 6;
      ctx.fillStyle = `rgba(18, 14, 12, ${alpha * 0.88})`;
      ctx.fillRect(732, py - 11, 188, 15);
      ctx.fillStyle = `rgba(142, 242, 156, ${alpha})`;
      ctx.font = "800 10.5px Consolas, monospace";
      ctx.fillText(p.text, 738, py);
    });

    // =========================================================================
    // MODULE 4 (RIGHT, x: 996..1246, y: 8..102): PAUSE & RESTART CONTROLS HOUSING
    // =========================================================================
    drawCard(996, 8, 250, 94);
    // HTML #btn-hud-restart & #btn-hud-pause sit crisply inside y: 14..52 of this housing.
    ctx.fillStyle = C.textMuted;
    ctx.font = "700 10px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText("[E] Ember • [Tab] Bumper • [Q/E] Tilt", 1121, 74);
    ctx.fillText("[P] Pause  •  [R] Restart Level", 1121, 90);
    ctx.textAlign = "left";

    // =========================================================================
    // BOTTOM PHASE & OBJECTIVE STRIP (y: 656..704 inside bottom floor concrete)
    // =========================================================================
    if (phaseInfo && state.mode === GAME_STATES.PLAYING) {
      const bw = state.showDebug ? 820 : 940;
      const bh = 44;
      const bx = state.showDebug ? 36 : (CONFIG.LOGICAL_WIDTH - bw) * 0.5;
      const by = 656;
      DrawUtils.outlinedRect(ctx, bx, by, bw, bh, "rgba(18, 14, 12, 0.94)", C.grainBright, 1.5);

      // Subtle phase progress bar along bottom edge of banner
      const phaseProg = Math.max(0.05, Math.min(1, phaseInfo.phaseNumber / phaseInfo.totalPhases));
      ctx.fillStyle = "rgba(255, 157, 59, 0.25)";
      ctx.fillRect(bx + 2, by + bh - 4, bw - 4, 2);
      ctx.fillStyle = C.energyBright;
      ctx.fillRect(bx + 2, by + bh - 4, (bw - 4) * phaseProg, 2);

      ctx.fillStyle = C.energyBright;
      ctx.font = "800 11px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(phaseInfo.tag, bx + bw * 0.5, by + 16);

      ctx.fillStyle = C.textPrimary;
      ctx.font = "600 12.5px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(phaseInfo.text, bx + bw * 0.5, by + 34);
    }

    ctx.restore();
  }

  /** Estimates live star rating (1..3) based on lives remaining and time. */
  _estimateLiveStars(state) {
    const lives = state.player ? state.player.lives : 3;
    const hits = this.scene ? this.scene.hazardHitCount : 0;
    if (lives >= 3 && hits === 0 && (state.sessionTime || 0) <= 110) return 3;
    if (lives >= 2) return 2;
    return 1;
  }

  /** Draws diagnostic telemetry cleanly in the bottom-right foundation apron (toggle with Backquote). */
  _drawDebugInfo(ctx, state) {
    ctx.save();
    ctx.textAlign = "right";
    ctx.font = "11px Consolas, 'Courier New', monospace";
    ctx.fillStyle = CONFIG.COLORS.textMuted;

    const surfaceLabel = state.player.currentSurface
      ? `${state.player.currentSurface.label}${state.player.edgeState.nearLeftEdge ? " [L]" : ""}${state.player.edgeState.nearRightEdge ? " [R]" : ""}`
      : "AIRBORNE";

    const lines = [
      `${state.mode.toUpperCase()} | FPS ${state.fps} | DPR ${this.dpr.toFixed(1)}`,
      `POS (${Math.round(state.player.x)}, ${Math.round(state.player.y)}) [${state.player.animState.toUpperCase()}]`,
      `SURF ${surfaceLabel}`,
    ];

    lines.forEach((line, index) => {
      ctx.fillText(line, CONFIG.LOGICAL_WIDTH - 36, 666 + index * 14);
    });
    ctx.restore();
  }
}

/* --------------------------------------------------------------------------
   9. Menu & Screen Navigation Controller
   -------------------------------------------------------------------------- */

/**
 * Manages the Main Menu, Level Selection (7 levels), How to Play, Settings,
 * Credits, Pause modal, and Level Complete modal over the live Canvas.
 */
class MenuController {
  /**
   * @param {Game} game
   * @param {AudioFeedback} audio
   */
  constructor(game, audio) {
    this.game = game;
    this.audio = audio;

    this.uiLayer = document.getElementById("ui-layer");
    this.screens = {
      main: document.getElementById("screen-main"),
      levels: document.getElementById("screen-levels"),
      howto: document.getElementById("screen-howto"),
      settings: document.getElementById("screen-settings"),
      credits: document.getElementById("screen-credits"),
      pause: document.getElementById("screen-pause"),
      gameover: document.getElementById("screen-gameover"),
      complete: document.getElementById("screen-complete"),
    };

    this.levelGrid = document.getElementById("level-grid");
    this.unlockedBadge = document.getElementById("levels-unlocked-badge");
    this.menuProgressTag = document.getElementById("menu-progress-tag");
    this.hudPauseBtn = document.getElementById("btn-hud-pause");
    this.hudRestartBtn = document.getElementById("btn-hud-restart");

    this.pauseLevelLabel = document.getElementById("pause-level-label");
    this.gameoverSummary = document.getElementById("gameover-summary");
    this.completeSummary = document.getElementById("complete-summary");
    this.completeEyebrow = document.getElementById("complete-eyebrow");
    this.completeTitle = document.getElementById("complete-title");
    this.completeCard = document.getElementById("complete-card");
    this.completeRewards = document.getElementById("complete-rewards");
    this.completeStats = document.getElementById("complete-stats");
    this.completeUnlockNote = document.getElementById("complete-unlock-note");
    this.btnNextLevel = document.getElementById("btn-next-level");

    this.volumeSlider = document.getElementById("setting-volume");
    this.volumeValue = document.getElementById("setting-volume-value");
    this.musicToggle = document.getElementById("setting-music");
    this.sfxToggle = document.getElementById("setting-sfx");
    this.particlesToggle = document.getElementById("setting-particles");
    this.telemetryToggle = document.getElementById("setting-telemetry");
    this.resetStatus = document.getElementById("reset-progress-status");
    this.transitionOverlay = document.getElementById("screen-transition");

    this._bindEvents();
    this.syncSettingsUI();
    this.renderLevelCards();
    this.sync();
  }

  /** Plays a crisp, non-blocking screen fade/glow wipe on major transitions. */
  triggerScreenTransition() {
    if (!this.transitionOverlay) return;
    this.transitionOverlay.classList.remove("is-active");
    void this.transitionOverlay.offsetWidth;
    this.transitionOverlay.classList.add("is-active");
  }

  _bindEvents() {
    // Primary main menu buttons
    document.getElementById("btn-play").addEventListener("click", () => {
      this.audio.playStart();
      this.game.startLevel(1);
    });
    document.getElementById("btn-levels").addEventListener("click", () => {
      this.audio.playClick();
      this.showMenuScreen("levels");
    });
    document.getElementById("btn-howto").addEventListener("click", () => {
      this.audio.playClick();
      this.showMenuScreen("howto");
    });
    document.getElementById("btn-settings").addEventListener("click", () => {
      this.audio.playClick();
      this.showMenuScreen("settings");
    });
    document.getElementById("btn-credits").addEventListener("click", () => {
      this.audio.playClick();
      this.showMenuScreen("credits");
    });

    // Back to Main Menu buttons across sub-screens
    document.querySelectorAll("[data-nav='main']").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.audio.playClick();
        this.showMenuScreen("main");
      });
    });

    // Hover sound feedback across menu buttons
    document.querySelectorAll(".menu-btn, .hud-action-btn").forEach((btn) => {
      btn.addEventListener("mouseenter", () => this.audio.playHover());
    });

    // In-game quick HUD Pause & Restart buttons
    if (this.hudPauseBtn) {
      this.hudPauseBtn.addEventListener("click", () => {
        this.audio.playClick();
        this.game.togglePause();
      });
    }
    if (this.hudRestartBtn) {
      this.hudRestartBtn.addEventListener("click", () => {
        this.audio.playStart();
        this.game.restartCurrentLevel();
      });
    }

    // Out-of-lives modal actions
    const btnRetryLevel = document.getElementById("btn-retry-level");
    if (btnRetryLevel) {
      btnRetryLevel.addEventListener("click", () => {
        this.audio.playStart();
        this.game.restartCurrentLevel();
      });
    }
    const btnGameoverLevels = document.getElementById("btn-gameover-levels");
    if (btnGameoverLevels) {
      btnGameoverLevels.addEventListener("click", () => {
        this.audio.playClick();
        this.game.returnToMenu("levels");
      });
    }
    const btnGameoverMenu = document.getElementById("btn-gameover-menu");
    if (btnGameoverMenu) {
      btnGameoverMenu.addEventListener("click", () => {
        this.audio.playClick();
        this.game.returnToMenu("main");
      });
    }

    // Pause screen actions
    document.getElementById("btn-resume").addEventListener("click", () => {
      this.audio.playClick();
      this.game.togglePause();
    });
    document.getElementById("btn-complete-level").addEventListener("click", () => {
      this.game.completeCurrentLevel();
    });
    document.getElementById("btn-restart-level").addEventListener("click", () => {
      this.audio.playStart();
      this.game.restartCurrentLevel();
    });
    document.getElementById("btn-pause-levels").addEventListener("click", () => {
      this.audio.playClick();
      this.game.returnToMenu("levels");
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      this.audio.playClick();
      this.game.returnToMenu("main");
    });

    // Level complete actions
    this.btnNextLevel.addEventListener("click", () => {
      const next = Math.min(LEVELS.length, this.game.state.currentLevel + 1);
      this.audio.playStart();
      this.game.startLevel(next);
    });
    document.getElementById("btn-complete-levels").addEventListener("click", () => {
      this.audio.playClick();
      this.game.returnToMenu("levels");
    });
    document.getElementById("btn-complete-menu").addEventListener("click", () => {
      this.audio.playClick();
      this.game.returnToMenu("main");
    });

    // Settings controls
    this.volumeSlider.addEventListener("input", () => {
      this.game.state.settings.volume = Number(this.volumeSlider.value);
      this.game.state.saveSettings();
      this.syncSettingsUI();
    });

    if (this.musicToggle) {
      this.musicToggle.addEventListener("click", () => {
        this.audio.markUserGesture();
        this.game.state.settings.musicEnabled = !this.game.state.settings.musicEnabled;
        this.game.state.saveSettings();
        this.syncSettingsUI();
        this.audio.playClick();
        this.audio.updateMusic(0.016, this.game.state);
      });
    }

    this.sfxToggle.addEventListener("click", () => {
      this.game.state.settings.sfxEnabled = !this.game.state.settings.sfxEnabled;
      this.game.state.saveSettings();
      this.syncSettingsUI();
      if (this.game.state.settings.sfxEnabled) {
        this.audio.playClick();
      }
    });

    this.particlesToggle.addEventListener("click", () => {
      this.audio.playClick();
      this.game.state.settings.ambientParticles = !this.game.state.settings.ambientParticles;
      this.game.state.saveSettings();
      this.syncSettingsUI();
    });

    this.telemetryToggle.addEventListener("click", () => {
      this.audio.playClick();
      const next = !this.game.state.settings.showTelemetry;
      this.game.state.settings.showTelemetry = next;
      this.game.state.showDebug = next;
      this.game.state.saveSettings();
      this.syncSettingsUI();
    });

    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      this.audio.playClick();
      this.game.state.resetProgress();
      this.renderLevelCards();
      this.resetStatus.textContent = "Progress reset: only Level 1 is unlocked.";
      setTimeout(() => {
        this.resetStatus.textContent = "Reset unlocked sectors back to Level 1";
      }, 2600);
    });
  }

  /** Switches active menu sub-screen while staying in TITLE mode. */
  showMenuScreen(screenName) {
    this.game.state.menuScreen = screenName;
    if (screenName === "levels") {
      this.renderLevelCards();
    }
    this.triggerScreenTransition();
    this.sync();
  }

  /** Renders all seven level cards with explicit locked, unlocked, and completed states. */
  renderLevelCards() {
    const state = this.game.state;
    this.levelGrid.innerHTML = "";

    LEVELS.forEach((level) => {
      const isCompleted = state.completedLevels.has(level.number);
      const isUnlocked = level.number <= state.unlockedLevel;

      const card = document.createElement("button");
      card.type = "button";
      card.setAttribute("role", "listitem");
      card.className = "level-card";

      if (isCompleted) {
        card.classList.add("is-completed");
      } else if (!isUnlocked) {
        card.classList.add("is-locked");
      }

      card.disabled = !isUnlocked;

      let badgeClass = "level-badge--locked";
      let badgeText = "LOCKED";
      let footerText = `Complete Level ${level.number - 1} to unlock`;

      if (isCompleted) {
        badgeClass = "level-badge--completed";
        badgeText = "CLEARED";
        footerText = "Replay Sector →";
      } else if (isUnlocked) {
        badgeClass = "level-badge--unlocked";
        badgeText = "UNLOCKED";
        footerText = "Enter Sector →";
      }

      const bestScore = state.levelScores[level.number] || 0;
      const stars = state.levelStars[level.number] || 0;
      const starStr = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "";

      card.innerHTML = `
        <div>
          <div class="level-card-top">
            <span class="level-number">LEVEL 0${level.number}${level.difficulty ? " • " + level.difficulty.toUpperCase() : ""}</span>
            <span class="level-badge ${badgeClass}">${badgeText}</span>
          </div>
          <h3 class="level-name">${level.name}</h3>
          <p class="level-desc">${level.description}</p>
          ${isCompleted ? `<div class="level-card-meta"><span>${starStr} • Best: ${bestScore.toLocaleString()} pts</span><span>${level.rewardBadge || ""}</span></div>` : ""}
        </div>
        <span class="level-cta">${footerText}</span>
      `;

      if (isUnlocked) {
        card.addEventListener("mouseenter", () => this.audio.playHover());
        card.addEventListener("click", () => {
          this.audio.playStart();
          this.game.startLevel(level.number);
        });
      }

      this.levelGrid.appendChild(card);
    });

    const unlockedCount = state.unlockedLevel;
    this.unlockedBadge.textContent = `${unlockedCount} / ${LEVELS.length} Unlocked`;
    this.menuProgressTag.textContent = `${unlockedCount} / ${LEVELS.length}`;
  }

  /** Syncs Settings DOM controls with GameState.settings. */
  syncSettingsUI() {
    const s = this.game.state.settings;
    this.volumeSlider.value = String(s.volume);
    this.volumeValue.textContent = `${s.volume}%`;

    if (this.musicToggle) {
      this._setToggleButton(this.musicToggle, s.musicEnabled !== false);
    }
    this._setToggleButton(this.sfxToggle, s.sfxEnabled);
    this._setToggleButton(this.particlesToggle, s.ambientParticles);
    this._setToggleButton(this.telemetryToggle, this.game.state.showDebug);
  }

  _setToggleButton(btn, isOn) {
    btn.setAttribute("aria-pressed", String(isOn));
    btn.textContent = isOn ? "ON" : "OFF";
  }

  /** Shows and hides screens to match GameState.mode and GameState.menuScreen. */
  sync() {
    const state = this.game.state;
    Object.values(this.screens).forEach((el) => {
      if (el) el.hidden = true;
    });

    this.uiLayer.classList.remove("is-subscreen", "is-playing");
    if (this.hudPauseBtn) {
      this.hudPauseBtn.hidden = state.mode !== GAME_STATES.PLAYING;
    }
    if (this.hudRestartBtn) {
      this.hudRestartBtn.hidden = state.mode !== GAME_STATES.PLAYING;
    }

    if (state.mode === GAME_STATES.TITLE) {
      const target = this.screens[state.menuScreen] || this.screens.main;
      target.hidden = false;
      if (state.menuScreen !== "main") {
        this.uiLayer.classList.add("is-subscreen");
      }
      this.menuProgressTag.textContent = `${state.unlockedLevel} / ${LEVELS.length}`;
      return;
    }

    if (state.mode === GAME_STATES.PLAYING) {
      this.uiLayer.classList.add("is-playing");
      return;
    }

    if (state.mode === GAME_STATES.PAUSED) {
      this.uiLayer.classList.add("is-subscreen");
      const info = LEVELS[state.currentLevel - 1] || LEVELS[0];
      this.pauseLevelLabel.textContent = `Level ${info.number} — ${info.name}`;
      this.screens.pause.hidden = false;
      return;
    }

    if (state.mode === GAME_STATES.GAME_OVER && this.screens.gameover) {
      this.uiLayer.classList.add("is-subscreen");
      const info = LEVELS[state.currentLevel - 1] || LEVELS[0];
      if (this.gameoverSummary) {
        this.gameoverSummary.textContent = `Level ${info.number}: ${info.name} — Out of protective lives (0 / 3). Retry sector?`;
      }
      this.screens.gameover.hidden = false;
      return;
    }

    if (state.mode === GAME_STATES.LEVEL_COMPLETE) {
      this.uiLayer.classList.add("is-subscreen");
      const info = LEVELS[state.currentLevel - 1] || LEVELS[0];
      const isFinalVictory = state.currentLevel >= LEVELS.length;
      const rb = state.lastRewardBreakdown;

      if (this.completeCard) {
        this.completeCard.classList.toggle("is-grand-victory", isFinalVictory);
      }
      if (isFinalVictory) {
        if (this.completeEyebrow) this.completeEyebrow.textContent = "ULTIMATE HARVEST SECURED";
        if (this.completeTitle) this.completeTitle.textContent = "GRANARY MASTER!";
        this.completeSummary.textContent = `Congratulations! Level ${info.number}: ${info.name} Cleared!`;
      } else {
        if (this.completeEyebrow) this.completeEyebrow.textContent = "SECTOR STABILIZED";
        if (this.completeTitle) this.completeTitle.textContent = "LEVEL COMPLETE";
        this.completeSummary.textContent = `Level ${info.number}: ${info.name} Cleared!`;
      }
      if (this.completeRewards && rb) {
        this.completeRewards.hidden = false;
        const starsDisplay = "★".repeat(rb.stars) + "☆".repeat(3 - rb.stars);
        this.completeRewards.innerHTML = `
          <div class="reward-rank-row">
            <span>RANK: ${starsDisplay}</span>
            <span>LEVEL EARNED: +${rb.totalEarned.toLocaleString()} PTS</span>
          </div>
          <div class="reward-grid">
            <span>Sector Clear: +${rb.baseReward}</span>
            <span>Energy &amp; Rebounds: +${rb.energyBonus}</span>
            <span>Lives (${rb.livesLeft}/${rb.maxLives}): +${rb.livesBonus}</span>
            <span>Speed Bonus: +${rb.speedBonus}</span>
          </div>
          <div class="reward-badge-line">Reward Unlocked: ${rb.rewardBadge}</div>
        `;
      }
      if (this.completeStats) {
        this.completeStats.hidden = false;
        this.completeStats.textContent = `Total Score: ${state.totalScore.toLocaleString()} pts  •  Completed Levels: ${state.completedLevels.size} / ${LEVELS.length}`;
      }
      this.completeUnlockNote.textContent = state.lastUnlockMessage;
      this.btnNextLevel.hidden = isFinalVictory;
      this.screens.complete.hidden = false;
    }
  }
}

/* --------------------------------------------------------------------------
   10. Main Game Controller & Loop
   -------------------------------------------------------------------------- */

/**
 * Coordinates the requestAnimationFrame loop, state transitions, and subsystems.
 */
class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} container
   */
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.input = new InputManager();
    this.input.attachCanvas(canvas);
    this.state = new GameState();
    this.audio = new AudioFeedback(() => this.state.settings);
    this.scene = new EnvironmentScene();
    this.renderer = new Renderer(canvas, container, this.scene);
    this.menu = new MenuController(this, this.audio);

    this._rafId = null;
    this._lastTimestamp = 0;
    this._fpsTimer = 0;
    this._fpsFrames = 0;

    this._onResize = () => this.renderer.resize();
    this._onUserGesture = () => this.audio.markUserGesture();
    window.addEventListener("resize", this._onResize);
    window.addEventListener("pointerdown", this._onUserGesture, { passive: true });
    window.addEventListener("keydown", this._onUserGesture, { passive: true });
  }

  /** Starts a specific unlocked level (1..7). */
  startLevel(levelNumber) {
    if (levelNumber > this.state.unlockedLevel) {
      return;
    }
    this.audio.markUserGesture();
    this.state.setLevel(levelNumber);
    this.scene.configureLevel(levelNumber);
    this.state.mode = GAME_STATES.PLAYING;
    this.menu.triggerScreenTransition();
    this.menu.sync();
  }

  /** Restarts the active level cleanly with full lives and reset puzzle state. */
  restartCurrentLevel() {
    const lvl = this.state.currentLevel || 1;
    this.startLevel(lvl);
  }

  /** Toggles between PLAYING and PAUSED states. */
  togglePause() {
    if (this.state.mode === GAME_STATES.PLAYING) {
      this.state.mode = GAME_STATES.PAUSED;
    } else if (this.state.mode === GAME_STATES.PAUSED) {
      this.state.mode = GAME_STATES.PLAYING;
    }
    this.menu.sync();
  }

  /** Completes the current level, awards score & rewards, unlocks the next sequential level, and shows summary/victory. */
  completeCurrentLevel() {
    const completed = this.state.currentLevel;
    const levelInfo = LEVELS[completed - 1] || LEVELS[0];
    const totalChargePct = this.scene.thermopiles.reduce((sum, tp) => sum + tp.chargeValue, 0);
    const baseReward = completed * 1000;
    const speedBonus = Math.max(100, Math.round(1200 - this.state.sessionTime * 8));
    const energyBonus = (this.scene.levelScore || 0) + Math.round(totalChargePct * 2);
    const maxLives = this.state.player.maxLives || 3;
    const livesLeft = Math.max(0, this.state.player.lives ?? maxLives);
    const livesBonus = livesLeft * 250;
    const earnedScore = baseReward + speedBonus + energyBonus + livesBonus;
    const stars = livesLeft >= 3 && this.scene.hazardHitCount === 0 && this.state.sessionTime <= 110
      ? 3
      : livesLeft >= 2
        ? 2
        : 1;
    const rewardBadge = levelInfo.rewardBadge || `Sector ${completed} Seal`;

    this.state.lastRewardBreakdown = {
      baseReward,
      speedBonus,
      energyBonus,
      livesLeft,
      maxLives,
      livesBonus,
      totalEarned: earnedScore,
      stars,
      rewardBadge,
    };

    const newlyUnlocked = this.state.completeLevel(completed, earnedScore, stars, rewardBadge);
    const isGrandFinale = completed >= LEVELS.length;

    if (newlyUnlocked) {
      this.state.lastUnlockMessage = `+${earnedScore.toLocaleString()} pts • Level ${newlyUnlocked} (${LEVELS[newlyUnlocked - 1].name}) Unlocked & Saved!`;
    } else if (isGrandFinale) {
      this.state.lastUnlockMessage = `Harvest Mastery Achieved (+${earnedScore.toLocaleString()} pts)! All ${this.state.completedLevels.size}/${LEVELS.length} granary levels conquered — the harvest power core shines forever!`;
    } else {
      this.state.lastUnlockMessage = `Sector ${completed} Re-stabilized (+${earnedScore.toLocaleString()} pts).`;
    }

    this.audio.playLevelComplete(isGrandFinale);
    this.state.mode = GAME_STATES.LEVEL_COMPLETE;
    this.menu.renderLevelCards();
    this.menu.triggerScreenTransition();
    this.menu.sync();
  }

  /** Returns from gameplay/pause to a menu screen ("main" or "levels"). */
  returnToMenu(screenName = "main") {
    this.scene.configureLevel(0);
    this.state.mode = GAME_STATES.TITLE;
    this.state.menuScreen = screenName;
    if (screenName === "levels") {
      this.menu.renderLevelCards();
    }
    this.menu.triggerScreenTransition();
    this.menu.sync();
  }

  /** Starts the main requestAnimationFrame loop. */
  start() {
    if (this._rafId !== null) {
      return;
    }

    this._lastTimestamp = performance.now();
    const tick = (timestamp) => {
      const rawDelta = (timestamp - this._lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDelta, 0), CONFIG.MAX_DELTA_SECONDS);
      this._lastTimestamp = timestamp;

      this._trackFps(rawDelta);
      this.update(dt);
      this.renderer.render(this.state);
      this.input.endFrame();

      this._rafId = window.requestAnimationFrame(tick);
    };

    this._rafId = window.requestAnimationFrame(tick);
  }

  /** Stops the main loop and removes event listeners. */
  stop() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("pointerdown", this._onUserGesture);
    window.removeEventListener("keydown", this._onUserGesture);
    this.input.destroy();
  }

  /**
   * Updates game state for the current frame.
   * @param {number} dt - Clamped delta time in seconds.
   */
  update(dt) {
    this.state.elapsedTime += dt;
    this.state.frameCount += 1;
    this.audio.updateMusic(dt, this.state);

    const playBounds = this.scene.playBounds || {
      minX: 26,
      maxX: CONFIG.LOGICAL_WIDTH - 26,
      minY: 112,
      floorY: 608,
    };

    // Keep atmospheric dust, embers, thermopiles, and energy pulses animated
    if (this.state.mode !== GAME_STATES.PAUSED) {
      this.scene.update(
        dt,
        this.state.mode === GAME_STATES.PLAYING ? this.state.player : null,
        playBounds,
        this.audio,
        this.input.pointer
      );
    }

    if (this.input.wasPressed("Backquote")) {
      this.state.showDebug = !this.state.showDebug;
      this.state.settings.showTelemetry = this.state.showDebug;
      this.state.saveSettings();
      this.menu.syncSettingsUI();
    }

    if (this.state.mode === GAME_STATES.TITLE) {
      if (this.state.menuScreen !== "main" && this.input.wasPressed("Escape")) {
        this.audio.playClick();
        this.menu.showMenuScreen("main");
      }
      return;
    }

    if (this.state.mode === GAME_STATES.LEVEL_COMPLETE) {
      if (this.input.wasPressed("Escape")) {
        this.returnToMenu("main");
      }
      return;
    }

    if (this.state.mode === GAME_STATES.GAME_OVER) {
      if (this.input.wasPressed("KeyR") || this.input.wasPressed("Enter")) {
        this.restartCurrentLevel();
      } else if (this.input.wasPressed("Escape")) {
        this.returnToMenu("main");
      }
      return;
    }

    if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
      this.togglePause();
      return;
    }

    if (this.state.mode === GAME_STATES.PAUSED) {
      if (this.input.wasPressed("KeyR")) {
        this.returnToMenu("main");
      }
      return;
    }

    if (this.input.wasPressed("KeyR")) {
      this.audio.playStart();
      this.restartCurrentLevel();
      return;
    }

    this.state.sessionTime += dt;
    this.state.liveScore = this.scene.levelScore || 0;
    const targetScore = this.state.totalScore + this.state.liveScore;
    this.state.displayScore += (targetScore - this.state.displayScore) * Math.min(1, dt * 8.5);

    this.state.player.update(
      dt,
      this.input,
      this.scene.getColliders(),
      playBounds,
      this.audio
    );

    if (this.state.player.lives <= 0) {
      this.state.mode = GAME_STATES.GAME_OVER;
      this.menu.sync();
      return;
    }

    // Mouse drag & keyboard Q/E bumper-wall rotation + thermopile alignment
    this.scene.handleEnergyControls(dt, this.input, this.state.player, playBounds, this.audio);

    // Check if player entered an unlocked auxiliary door -> trigger level completion
    if (this.scene.checkDoorEntry(this.state.player)) {
      this.completeCurrentLevel();
      return;
    }

    // Interactive [E]: Activate nearby Cooling Ember; [F]: Stabilize Central Core
    if (this.input.wasPressed("KeyE")) {
      this.scene.tryActivateNearbyEmber(this.state.player, this.audio);
    }
    if (this.input.wasPressed("KeyF") && this.scene.usesMainHall) {
      const distToCore = Math.hypot(this.state.player.x - 640, this.state.player.centerY - 460);
      if (distToCore <= 140) {
        this.completeCurrentLevel();
      }
    }

    // Reflect individual thermopile charges in Thermopile temperature readout
    const totalChargePct = this.scene.thermopiles.reduce((sum, tp) => sum + tp.chargeValue, 0);
    this.state.thermopileTemp = 305 + this.state.currentLevel * 7.2 + totalChargePct * 0.45;
  }

  /** Samples frames per second once every 0.5 seconds. */
  _trackFps(rawDelta) {
    this._fpsFrames += 1;
    this._fpsTimer += rawDelta;

    if (this._fpsTimer >= 0.5) {
      this.state.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }
  }
}

/* --------------------------------------------------------------------------
   11. Application Bootstrap
   -------------------------------------------------------------------------- */

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const container = document.getElementById("canvas-container");

  if (!(canvas instanceof HTMLCanvasElement) || !container) {
    console.error("Granary Thermopile failed to find required DOM elements.");
    return;
  }

  const game = new Game(canvas, container);
  window.granaryThermopile = game;
  game.start();
});

/**
 * ResonanceSystem
 * Manages acoustic frequency tuning (200-800 Hz), real acoustic wave propagation
 * through connected strings and soundboards, path attenuation, and target activation.
 * Conceptually separate from ViaductSystem laser raycasting and AudioContext.
 */

const MIN_FREQ = 200;
const MAX_FREQ = 800;
const DEFAULT_STEP = 5;
const LOCK_DURATION = 0.6; // seconds above threshold required to activate

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class ResonanceSystem {
  constructor(level = {}) {
    this.minFrequency = MIN_FREQ;
    this.maxFrequency = MAX_FREQ;
    this.defaultStep = DEFAULT_STEP;
    this.lockDuration = LOCK_DURATION;
    this.reset(level);
  }

  /**
   * Resets frequency, target states, and acoustic path state from level config.
   * @param {object} level
   */
  reset(level = {}) {
    const rawInit = Number(level.initialFrequency);
    this.frequency = Number.isFinite(rawInit)
      ? clamp(rawInit, this.minFrequency, this.maxFrequency)
      : 320;

    const rawTargets = Array.isArray(level.nodes) ? level.nodes : [];
    this.targets = new Map();

    for (let i = 0; i < rawTargets.length; i++) {
      const cfg = rawTargets[i] || {};
      const id = cfg.id ?? `target-${i + 1}`;
      const rawTargetFreq = Number(cfg.targetFrequency);
      const targetFrequency = Number.isFinite(rawTargetFreq)
        ? clamp(rawTargetFreq, this.minFrequency, this.maxFrequency)
        : 440;

      const rawTol = Number(cfg.tolerance);
      const tolerance = Number.isFinite(rawTol) && rawTol > 0 ? rawTol : 20;

      const rawThresh = Number(cfg.activationThreshold);
      const activationThreshold = Number.isFinite(rawThresh)
        ? clamp(rawThresh, 0.05, 1)
        : 0.85;

      this.targets.set(id, {
        id,
        targetFrequency,
        tolerance,
        activationThreshold,
        pathValid: false,
        pathAttenuation: 0,
        mismatch: Math.abs(this.frequency - targetFrequency),
        frequencyMatch: 0,
        resonanceStrength: 0,
        lockProgress: 0,
        isResonating: false,
        isActivated: false,
      });
    }

    this.acousticLinks = [];
    this.soundboardSignals = new Map();
  }

  /**
   * Adjusts frequency by a number of tuning steps (default step = 5 Hz).
   * @param {number} steps
   * @param {number} [stepSize]
   */
  tune(steps, stepSize = this.defaultStep) {
    const delta = Number(steps) * Number(stepSize);
    if (!Number.isFinite(delta)) return this.frequency;
    return this.setFrequency(this.frequency + delta);
  }

  /**
   * Smoothly adjusts frequency by deltaHz, clamped to [200, 800] Hz.
   * @param {number} deltaHz
   */
  tuneSmooth(deltaHz) {
    const delta = Number(deltaHz);
    if (!Number.isFinite(delta)) return this.frequency;
    return this.setFrequency(this.frequency + delta);
  }

  /**
   * Sets frequency directly, clamped to [200, 800] Hz.
   * @param {number} freq
   */
  setFrequency(freq) {
    const num = Number(freq);
    if (!Number.isFinite(num)) return this.frequency;
    this.frequency = clamp(num, this.minFrequency, this.maxFrequency);
    return this.frequency;
  }

  /**
   * Computes string transmission factor [0..1] from tension state.
   * Calm (<=45%): 1.0 | Warning (45-70%): 1.0 -> 0.65 | Critical (>70%): 0.25 | Snapped: 0
   */
  getStringTransmission(tensionPercent, isSnapped, baseAttenuation = 1) {
    if (isSnapped) return 0;
    const t = clamp(Number(tensionPercent) || 0, 0, 100);
    const base = clamp(Number(baseAttenuation) || 1, 0, 1);

    let tensionFactor = 1;
    if (t > 70) {
      tensionFactor = 0.25;
    } else if (t > 45) {
      tensionFactor = 1 - ((t - 45) / 25) * 0.35;
    }

    return clamp(base * tensionFactor, 0, 1);
  }

  /**
   * Resolves real acoustic wave propagation through connected strings and soundboards,
   * respecting live moving target positions and mechanical obstacles.
   * @param {object} level
   * @param {boolean} viaductLocked
   * @param {import('./tension.js').TensionSystem|null} tensionSystem
   * @param {number} [dt=0]
   * @param {import('./obstacles.js').ObstacleSystem|null} [obstacleSystem=null]
   */
  evaluateNetwork(level, viaductLocked, tensionSystem = null, dt = 0, obstacleSystem = null) {
    const strings = tensionSystem?.strings || level.strings || [];
    const soundboards = level.soundboards || [];
    const nodes = obstacleSystem ? obstacleSystem.nodes : (level.nodes || []);
    const tensionPct = tensionSystem ? tensionSystem.tension : 0;

    // Build lookup for component coordinates & adjacency
    const sbMap = new Map(soundboards.map((sb) => [sb.id, sb]));
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const bestSignal = new Map();

    const getComponentPos = (id) => {
      if (id === 'emitter' && level.theodolite) {
        return { x: level.theodolite.x, y: level.theodolite.y };
      }
      if (sbMap.has(id)) {
        const sb = sbMap.get(id);
        return { x: sb.x + sb.width / 2, y: sb.y + sb.height / 2 };
      }
      if (nodeMap.has(id)) {
        const n = nodeMap.get(id);
        return { x: n.x, y: n.y };
      }
      return null;
    };

    // Build directed acoustic edges from strings and soundboard outputs
    const edges = [];

    for (const s of strings) {
      if (!s.from || !s.to) continue;
      const fromBoard = sbMap.get(s.from);
      if (fromBoard && fromBoard.enabled === false) continue;
      const boardGain = fromBoard ? clamp(fromBoard.gain ?? 0.95, 0, 1) : 1;
      const blockedByObstacle = obstacleSystem
        ? obstacleSystem.isSegmentBlocked(s.x1, s.y1, s.x2, s.y2)
        : false;
      const transmission = blockedByObstacle
        ? 0
        : this.getStringTransmission(
            tensionPct,
            Boolean(s.isSnapped),
            s.baseAttenuation ?? 1
          ) * boardGain;
      edges.push({
        kind: 'string',
        id: s.id,
        from: s.from,
        to: s.to,
        x1: s.x1,
        y1: s.y1,
        x2: s.x2,
        y2: s.y2,
        transmission,
        isSnapped: Boolean(s.isSnapped),
        blockedByObstacle,
      });
    }

    for (const sb of soundboards) {
      const gain = sb.enabled === false ? 0 : clamp(sb.gain ?? 0.95, 0, 1);
      const outputs = Array.isArray(sb.outputs) ? sb.outputs : [];
      for (const outId of outputs) {
        const fromPos = getComponentPos(sb.id);
        const toPos = getComponentPos(outId);
        if (!fromPos || !toPos) continue;
        const blockedByObstacle = obstacleSystem
          ? obstacleSystem.isSegmentBlocked(fromPos.x, fromPos.y, toPos.x, toPos.y)
          : false;
        edges.push({
          kind: 'soundboard',
          id: `${sb.id}->${outId}`,
          from: sb.id,
          to: outId,
          x1: fromPos.x,
          y1: fromPos.y,
          x2: toPos.x,
          y2: toPos.y,
          transmission: blockedByObstacle ? 0 : gain,
          isSnapped: false,
          blockedByObstacle,
        });
      }
    }

    // Propagate signal from 'emitter' only when structural viaduct is locked
    if (viaductLocked) {
      bestSignal.set('emitter', 1);
      const queue = ['emitter'];
      let iterations = 0;

      while (queue.length > 0 && iterations < 64) {
        iterations++;
        const current = queue.shift();
        const curSig = bestSignal.get(current) || 0;
        if (curSig <= 0) continue;

        for (const edge of edges) {
          if (edge.from !== current || edge.transmission <= 0) continue;
          const nextSig = curSig * edge.transmission;
          const prevBest = bestSignal.get(edge.to) || 0;
          if (nextSig > prevBest) {
            bestSignal.set(edge.to, nextSig);
            queue.push(edge.to);
          }
        }
      }
    }

    // Record live acoustic links for rendering (matches gameplay calculation 1:1)
    this.acousticLinks = edges.map((edge) => {
      const upstream = bestSignal.get(edge.from) || 0;
      const transmitted = viaductLocked ? upstream * edge.transmission : 0;
      return {
        ...edge,
        signal: transmitted,
        active: transmitted > 0,
      };
    });

    this.soundboardSignals = new Map();
    for (const sb of soundboards) {
      this.soundboardSignals.set(sb.id, bestSignal.get(sb.id) || 0);
    }

    // Evaluate each target using the resolved acoustic signal
    const pathStates = {};
    for (const node of nodes) {
      const sig = bestSignal.get(node.id) || 0;
      pathStates[node.id] = {
        valid: sig > 0,
        attenuation: sig,
      };
    }

    this.update(pathStates, dt);
    return pathStates;
  }

  /**
   * Evaluates a single target's resonance and sustained lock-in progress.
   * @param {string} targetId
   * @param {boolean} pathValid
   * @param {number} [pathAttenuation=1]
   * @param {number} [dt=0]
   */
  evaluateTarget(targetId, pathValid, pathAttenuation = 1, dt = 0) {
    const target = this.targets.get(targetId);
    if (!target) return null;

    const valid = Boolean(pathValid);
    const attenNum = Number(pathAttenuation);
    const attenuation = Number.isFinite(attenNum) ? clamp(attenNum, 0, 1) : 0;

    // Linear falloff within tolerance; 0 outside tolerance
    const mismatch = Math.abs(this.frequency - target.targetFrequency);
    const frequencyMatch =
      mismatch <= target.tolerance ? 1 - mismatch / target.tolerance : 0;

    // Final resonance combines frequency match and acoustic path attenuation
    const resonanceStrength = valid ? frequencyMatch * attenuation : 0;

    const dtNum = Number(dt);
    const safeDt = Number.isFinite(dtNum) && dtNum > 0 ? dtNum : 0;
    const meetsThreshold = valid && resonanceStrength >= target.activationThreshold;

    if (meetsThreshold) {
      target.lockProgress = clamp(
        target.lockProgress + safeDt / this.lockDuration,
        0,
        1
      );
    } else {
      target.lockProgress = 0;
    }

    target.pathValid = valid;
    target.pathAttenuation = attenuation;
    target.mismatch = mismatch;
    target.frequencyMatch = frequencyMatch;
    target.resonanceStrength = resonanceStrength;
    target.isResonating = valid && resonanceStrength > 0;
    target.isActivated = valid && target.lockProgress >= 1;

    return { ...target };
  }

  /**
   * Updates all targets from a map/object of { [targetId]: { valid, attenuation } }.
   * @param {Record<string, { valid: boolean, attenuation?: number }>} [pathStates={}]
   * @param {number} [dt=0]
   */
  update(pathStates = {}, dt = 0) {
    for (const [id] of this.targets) {
      const path = pathStates[id] || { valid: false, attenuation: 0 };
      this.evaluateTarget(id, path.valid, path.attenuation ?? 1, dt);
    }
  }

  getTargetState(targetId) {
    const target = this.targets.get(targetId);
    return target ? { ...target } : null;
  }

  getAllTargetStates() {
    return Array.from(this.targets.values()).map((t) => ({ ...t }));
  }

  areAllTargetsActivated() {
    if (this.targets.size === 0) return false;
    for (const target of this.targets.values()) {
      if (!target.isActivated) return false;
    }
    return true;
  }
}

/**
 * ResonanceSystem
 * Manages interactive acoustic tuning stations (200-800 Hz), real wave propagation
 * through strings (including repairable broken strings) and soundboards,
 * and mechanism activation (doors, bridges, hazard brakes).
 */

const MIN_FREQ = 200;
const MAX_FREQ = 800;
const DEFAULT_STEP = 5;
const LOCK_DURATION = 0.5; // seconds at threshold required to latch mechanism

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

  reset(level = {}) {
    const rawInit = Number(level.initialFrequency);
    this.frequency = Number.isFinite(rawInit)
      ? clamp(rawInit, this.minFrequency, this.maxFrequency)
      : 320;

    // Interactive tuning stations in the workshop
    const rawStations = Array.isArray(level.tuningStations) ? level.tuningStations : [];
    this.stations = rawStations.map((st, idx) => ({
      id: st.id || `station-${idx + 1}`,
      x: st.x,
      y: st.y,
      width: st.width ?? 46,
      height: st.height ?? 56,
      emitterId: st.emitterId || st.id || 'emitter',
      frequency: Number.isFinite(Number(st.initialFrequency))
        ? clamp(Number(st.initialFrequency), this.minFrequency, this.maxFrequency)
        : this.frequency,
      targetFrequency: Number.isFinite(Number(st.targetFrequency))
        ? clamp(Number(st.targetFrequency), this.minFrequency, this.maxFrequency)
        : 440,
      tolerance: Number(st.tolerance) > 0 ? Number(st.tolerance) : 18,
      activationThreshold: Number.isFinite(Number(st.activationThreshold))
        ? clamp(Number(st.activationThreshold), 0.05, 1)
        : 0.82,
      linkedMechanismId: st.linkedMechanismId || 'node-1',
      label: st.label || 'Harmonic Tuner',
    }));

    this.activeStationId = null;

    // Repairable broken strings & acoustic links state
    this.strings = (level.strings || []).map((s, idx) => ({
      ...s,
      id: s.id || `string-${idx + 1}`,
      isBroken: Boolean(s.broken),
      requiresPartId: s.requiresPartId || null,
      isSnapped: false,
    }));

    // Mechanisms / target nodes driven by acoustic routes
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
      const tolerance = Number.isFinite(rawTol) && rawTol > 0 ? rawTol : 18;
      const rawThresh = Number(cfg.activationThreshold);
      const activationThreshold = Number.isFinite(rawThresh)
        ? clamp(rawThresh, 0.05, 1)
        : 0.82;

      this.targets.set(id, {
        id,
        sourceStationId: cfg.sourceStationId || (this.stations[0]?.id ?? null),
        targetFrequency,
        tolerance,
        activationThreshold,
        latch: cfg.latch !== false,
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

    this.activatedMechanisms = new Set();
    this.acousticLinks = [];
    this.soundboardSignals = new Map();
  }

  openStation(stationId) {
    const st = this.stations.find((s) => s.id === stationId);
    if (!st) return null;
    this.activeStationId = st.id;
    this.frequency = st.frequency;
    return st;
  }

  closeStation() {
    this.activeStationId = null;
  }

  getActiveStation() {
    if (!this.activeStationId) return null;
    return this.stations.find((s) => s.id === this.activeStationId) || null;
  }

  repairString(stringId) {
    const str = this.strings.find((s) => s.id === stringId);
    if (!str || !str.isBroken) return false;
    str.isBroken = false;
    return true;
  }

  tune(steps, stepSize = this.defaultStep) {
    const delta = Number(steps) * Number(stepSize);
    if (!Number.isFinite(delta)) return this.frequency;
    return this.setFrequency(this.frequency + delta);
  }

  tuneSmooth(deltaHz) {
    const delta = Number(deltaHz);
    if (!Number.isFinite(delta)) return this.frequency;
    return this.setFrequency(this.frequency + delta);
  }

  setFrequency(freq) {
    const num = Number(freq);
    if (!Number.isFinite(num)) return this.frequency;
    this.frequency = clamp(num, this.minFrequency, this.maxFrequency);
    const active = this.getActiveStation();
    if (active) {
      active.frequency = this.frequency;
    } else if (this.stations.length === 1) {
      this.stations[0].frequency = this.frequency;
    }
    return this.frequency;
  }

  getStringTransmission(tensionPercent, isSnapped, baseAttenuation = 1, isBroken = false) {
    if (isSnapped || isBroken) return 0;
    const t = clamp(Number(tensionPercent) || 0, 0, 100);
    const base = clamp(Number(baseAttenuation) || 1, 0, 1);
    let tensionFactor = 1;
    if (t > 70) tensionFactor = 0.25;
    else if (t > 45) tensionFactor = 1 - ((t - 45) / 25) * 0.35;
    return clamp(base * tensionFactor, 0, 1);
  }

  /**
   * Propagates acoustic waves from stations/emitters through unbroken strings and
   * enabled soundboards toward mechanism nodes, updating lock progress.
   */
  evaluateNetwork(level, signalEnabled = true, tensionSystem = null, dt = 0, obstacleSystem = null) {
    const soundboards = level.soundboards || [];
    const nodes = obstacleSystem ? obstacleSystem.nodes : (level.nodes || []);
    const tensionPct = tensionSystem ? tensionSystem.tension : 0;

    const sbMap = new Map(soundboards.map((sb) => [sb.id, sb]));
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    const stationMap = new Map(this.stations.map((st) => [st.id, st]));

    const getComponentPos = (id) => {
      if (stationMap.has(id)) {
        const st = stationMap.get(id);
        return { x: st.x + st.width / 2, y: st.y + st.height / 2 };
      }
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

    const edges = [];
    for (const s of this.strings) {
      if (!s.from || !s.to) continue;
      const fromBoard = sbMap.get(s.from);
      if (fromBoard && fromBoard.enabled === false) continue;
      const boardGain = fromBoard ? clamp(fromBoard.gain ?? 0.96, 0, 1) : 1;
      const blockedByObstacle = obstacleSystem
        ? obstacleSystem.isSegmentBlocked(s.x1, s.y1, s.x2, s.y2)
        : false;
      const transmission = blockedByObstacle
        ? 0
        : this.getStringTransmission(tensionPct, Boolean(s.isSnapped), s.baseAttenuation ?? 1, s.isBroken) *
          boardGain;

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
        isBroken: Boolean(s.isBroken),
        isSnapped: Boolean(s.isSnapped),
        blockedByObstacle,
      });
    }

    for (const sb of soundboards) {
      const gain = sb.enabled === false ? 0 : clamp(sb.gain ?? 0.96, 0, 1);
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
          isBroken: false,
          isSnapped: false,
          blockedByObstacle,
        });
      }
    }

    const bestSignal = new Map();
    if (signalEnabled) {
      const queue = [];
      for (const st of this.stations) {
        bestSignal.set(st.id, 1);
        queue.push(st.id);
      }
      if (this.stations.length === 0 || edges.some((e) => e.from === 'emitter')) {
        bestSignal.set('emitter', 1);
        queue.push('emitter');
      }

      let iterations = 0;
      while (queue.length > 0 && iterations < 128) {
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

    this.acousticLinks = edges.map((edge) => {
      const upstream = bestSignal.get(edge.from) || 0;
      const transmitted = signalEnabled ? upstream * edge.transmission : 0;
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

  evaluateTarget(targetId, pathValid, pathAttenuation = 1, dt = 0) {
    const target = this.targets.get(targetId);
    if (!target) return null;

    const valid = Boolean(pathValid);
    const attenNum = Number(pathAttenuation);
    const attenuation = Number.isFinite(attenNum) ? clamp(attenNum, 0, 1) : 0;

    const sourceStation = target.sourceStationId
      ? this.stations.find((s) => s.id === target.sourceStationId)
      : null;
    const freqUsed = sourceStation ? sourceStation.frequency : this.frequency;

    const mismatch = Math.abs(freqUsed - target.targetFrequency);
    const frequencyMatch =
      mismatch <= target.tolerance ? 1 - mismatch / target.tolerance : 0;
    const resonanceStrength = valid ? frequencyMatch * attenuation : 0;

    const dtNum = Number(dt);
    const safeDt = Number.isFinite(dtNum) && dtNum > 0 ? dtNum : 0;
    const meetsThreshold = valid && resonanceStrength >= target.activationThreshold;

    if (target.isActivated && target.latch) {
      target.lockProgress = 1;
    } else if (meetsThreshold) {
      target.lockProgress = clamp(target.lockProgress + safeDt / this.lockDuration, 0, 1);
      if (target.lockProgress >= 1) {
        target.isActivated = true;
        this.activatedMechanisms.add(target.id);
      }
    } else {
      target.lockProgress = 0;
    }

    target.pathValid = valid;
    target.pathAttenuation = attenuation;
    target.mismatch = mismatch;
    target.frequencyMatch = frequencyMatch;
    target.resonanceStrength = resonanceStrength;
    target.isResonating = valid && resonanceStrength > 0;

    return { ...target };
  }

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
    if (this.targets.size === 0) return true;
    for (const target of this.targets.values()) {
      if (!target.isActivated) return false;
    }
    return true;
  }
}

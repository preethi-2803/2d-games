/**
 * ProgressionSystem (Scoring, 3-Star Ratings & Achievements)
 * Calculates level completion scores from actual gameplay metrics,
 * persists best scores, star ratings, and unlocked achievements separately
 * from level-unlock progression.
 */

const SCORE_STORAGE_KEY = 'g1465_luthier_scores';
const ACHIEVEMENT_STORAGE_KEY = 'g1465_luthier_achievements';

export const DEFAULT_SCORING_WEIGHTS = {
  baseCompletion: 500,
  timeBonusPerSec: 10,
  shotBonusPerShot: 120,
  tuningAccuracyMax: 300,
  signalStrengthMax: 200,
  pressureManagementMax: 200,
  tensionManagementMax: 150,
  obstacleMasteryBonus: 250,
};

export const ACHIEVEMENTS = [
  {
    id: 'first_resonance',
    title: 'First Resonance',
    description: 'Complete your first acoustic viaduct puzzle.',
  },
  {
    id: 'perfect_tuning',
    title: 'Perfect Tuning',
    description: 'Activate targets within 2 Hz of exact resonance.',
  },
  {
    id: 'pressure_engineer',
    title: 'Pressure Engineer',
    description: 'Complete a level without entering critical redline.',
  },
  {
    id: 'resource_saver',
    title: 'Resource Saver',
    description: 'Complete a level with at least 2 shots remaining.',
  },
  {
    id: 'mechanical_master',
    title: 'Mechanical Master',
    description: 'Solve a level with moving targets or obstacles.',
  },
  {
    id: 'three_star_engineer',
    title: 'Three-Star Engineer',
    description: 'Earn a 3-star rating on any workshop bench.',
  },
];

const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class ProgressionSystem {
  constructor() {
    this.records = this._loadScores();
    this.unlockedAchievements = this._loadAchievements();
  }

  _loadScores() {
    try {
      const raw = localStorage.getItem(SCORE_STORAGE_KEY);
      if (typeof raw !== 'string') return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {};
      }
      const clean = {};
      for (const [key, val] of Object.entries(parsed)) {
        if (!val || typeof val !== 'object') continue;
        const bestScore = Number(val.bestScore);
        const bestStars = Number(val.bestStars);
        if (
          Number.isFinite(bestScore) &&
          bestScore >= 0 &&
          Number.isInteger(bestStars) &&
          bestStars >= 0 &&
          bestStars <= 3
        ) {
          clean[key] = { bestScore: Math.round(bestScore), bestStars };
        }
      }
      return clean;
    } catch {
      return {};
    }
  }

  _saveScores() {
    try {
      localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(this.records));
    } catch {
      // Ignore storage errors
    }
  }

  _loadAchievements() {
    try {
      const raw = localStorage.getItem(ACHIEVEMENT_STORAGE_KEY);
      if (typeof raw !== 'string') return new Set();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      return new Set(
        parsed.filter((id) => typeof id === 'string' && VALID_ACHIEVEMENT_IDS.has(id))
      );
    } catch {
      return new Set();
    }
  }

  _saveAchievements() {
    try {
      localStorage.setItem(
        ACHIEVEMENT_STORAGE_KEY,
        JSON.stringify(Array.from(this.unlockedAchievements))
      );
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Computes score from actual gameplay performance metrics.
   * Always returns a non-negative integer.
   */
  calculateScore(level, metrics) {
    const w = { ...DEFAULT_SCORING_WEIGHTS, ...(level.scoring || {}) };
    const timeRem = Math.max(0, Number(metrics.timeRemaining) || 0);
    const shotsRem = Math.max(0, Number(metrics.shotsRemaining) || 0);
    const avgMatch = clamp(Number(metrics.avgFrequencyMatch) || 0, 0, 1);
    const avgSignal = clamp(Number(metrics.avgSignalStrength) || 0, 0, 1);
    const peakPressure = clamp(Number(metrics.peakPressure) || 0, 0, 100);
    const peakTension = clamp(Number(metrics.peakTension) || 0, 0, 100);
    const hasObstacle = Boolean(metrics.hasMechanicalChallenge);

    const raw =
      w.baseCompletion +
      timeRem * w.timeBonusPerSec +
      shotsRem * w.shotBonusPerShot +
      avgMatch * w.tuningAccuracyMax +
      avgSignal * w.signalStrengthMax +
      (1 - peakPressure / 100) * w.pressureManagementMax +
      (1 - peakTension / 100) * w.tensionManagementMax +
      (hasObstacle ? w.obstacleMasteryBonus : 0);

    return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  }

  calculateStars(level, score) {
    const thresholds = Array.isArray(level.starThresholds) && level.starThresholds.length === 3
      ? level.starThresholds
      : [600, 1200, 1700];

    if (score >= thresholds[2]) return 3;
    if (score >= thresholds[1]) return 2;
    if (score >= thresholds[0]) return 1;
    return 0;
  }

  /**
   * Evaluates and persists score, best star rating, and achievements
   * exactly once per legitimate level completion.
   */
  recordCompletion(level, metrics) {
    const score = this.calculateScore(level, metrics);
    const stars = this.calculateStars(level, score);
    const levelKey = String(level.id);

    const prev = this.records[levelKey] || { bestScore: 0, bestStars: 0 };
    const bestScore = Math.max(prev.bestScore, score);
    const bestStars = Math.max(prev.bestStars, stars);

    if (bestScore !== prev.bestScore || bestStars !== prev.bestStars || !this.records[levelKey]) {
      this.records[levelKey] = { bestScore, bestStars };
      this._saveScores();
    }

    const newlyUnlocked = [];
    const tryUnlock = (id, condition) => {
      if (condition && !this.unlockedAchievements.has(id)) {
        this.unlockedAchievements.add(id);
        const def = ACHIEVEMENTS.find((a) => a.id === id);
        if (def) newlyUnlocked.push(def);
      }
    };

    const redline = Number(metrics.redlineThreshold ?? 85);
    tryUnlock('first_resonance', true);
    tryUnlock('perfect_tuning', Number(metrics.avgMismatch) <= 2);
    tryUnlock('pressure_engineer', Number(metrics.peakPressure) < redline);
    tryUnlock('resource_saver', Number(metrics.shotsRemaining) >= 2);
    tryUnlock('mechanical_master', Boolean(metrics.hasMechanicalChallenge));
    tryUnlock('three_star_engineer', stars === 3);

    if (newlyUnlocked.length > 0) {
      this._saveAchievements();
    }

    return {
      score,
      stars,
      bestScore,
      bestStars,
      newlyUnlockedAchievements: newlyUnlocked,
    };
  }

  getLevelRecord(levelId) {
    return this.records[String(levelId)] || { bestScore: 0, bestStars: 0 };
  }

  getAchievementsStatus() {
    return ACHIEVEMENTS.map((a) => ({
      ...a,
      unlocked: this.unlockedAchievements.has(a.id),
    }));
  }

  /**
   * Clears in-memory scores, stars, and achievements and removes their storage keys.
   * @returns {{ storageCleared: boolean }}
   */
  resetAllProgress() {
    this.records = {};
    this.unlockedAchievements = new Set();

    let storageCleared = true;
    try {
      localStorage.removeItem(SCORE_STORAGE_KEY);
    } catch {
      storageCleared = false;
    }
    try {
      localStorage.removeItem(ACHIEVEMENT_STORAGE_KEY);
    } catch {
      storageCleared = false;
    }

    return { storageCleared };
  }
}

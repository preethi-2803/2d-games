/**
 * ProgressionSystem (Scoring, Collectibles, 3-Star Ratings & Achievements)
 * Preserves existing localStorage keys and achievement IDs while supporting
 * adventure-platformer collectible tracking and scoring.
 */

const SCORE_STORAGE_KEY = 'g1465_luthier_platformer_scores';
const ACHIEVEMENT_STORAGE_KEY = 'g1465_luthier_platformer_achievements';

export const DEFAULT_SCORING_WEIGHTS = {
  baseCompletion: 500,
  timeBonusPerSec: 8,
  noteBonus: 90,
  secretBonus: 200,
  mechanismBonus: 150,
  healthBonusPerHeart: 140,
  tuningAccuracyMax: 250,
};

export const ACHIEVEMENTS = [
  {
    id: 'first_resonance',
    title: 'First Awakening',
    description: 'Complete your first workshop bench level.',
  },
  {
    id: 'perfect_tuning',
    title: 'Perfect Tuning',
    description: 'Synchronize an acoustic tuning station within 2 Hz.',
  },
  {
    id: 'pressure_engineer',
    title: 'Unbroken Engineer',
    description: 'Clear a workshop level without taking any damage.',
  },
  {
    id: 'resource_saver',
    title: 'Note Collector',
    description: 'Collect every musical note in any workshop level.',
  },
  {
    id: 'mechanical_master',
    title: 'Clockwork Survivor',
    description: 'Clear a level featuring mechanical gears, shutters, or traps.',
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
          clean[key] = {
            bestScore: Math.round(bestScore),
            bestStars,
            bestNotes: Number.isInteger(val.bestNotes) && val.bestNotes >= 0 ? val.bestNotes : 0,
            totalNotes: Number.isInteger(val.totalNotes) && val.totalNotes >= 0 ? val.totalNotes : 0,
            bestSecrets: Number.isInteger(val.bestSecrets) && val.bestSecrets >= 0 ? val.bestSecrets : 0,
            totalSecrets: Number.isInteger(val.totalSecrets) && val.totalSecrets >= 0 ? val.totalSecrets : 0,
          };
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

  calculateScore(level, metrics) {
    const w = { ...DEFAULT_SCORING_WEIGHTS, ...(level.scoring || {}) };
    const timeRem = Math.max(0, Number(metrics.timeRemaining) || 0);
    const notes = Math.max(0, Number(metrics.notesCollected) || 0);
    const secrets = Math.max(0, Number(metrics.secretsCollected) || 0);
    const mechanisms = Math.max(0, Number(metrics.mechanismsActivated) || 0);
    const healthRem = Math.max(0, Number(metrics.healthRemaining) || 0);
    const avgMatch = clamp(Number(metrics.avgFrequencyMatch) ?? 1, 0, 1);

    const raw =
      w.baseCompletion +
      timeRem * w.timeBonusPerSec +
      notes * w.noteBonus +
      secrets * w.secretBonus +
      mechanisms * w.mechanismBonus +
      healthRem * w.healthBonusPerHeart +
      avgMatch * w.tuningAccuracyMax;

    return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
  }

  calculateStars(level, score) {
    const thresholds = Array.isArray(level.starThresholds) && level.starThresholds.length === 3
      ? level.starThresholds
      : [800, 1400, 1950];

    if (score >= thresholds[2]) return 3;
    if (score >= thresholds[1]) return 2;
    if (score >= thresholds[0]) return 1;
    return 0;
  }

  recordCompletion(level, metrics) {
    const score = this.calculateScore(level, metrics);
    const stars = this.calculateStars(level, score);
    const levelKey = String(level.id);

    const prev = this.records[levelKey] || {
      bestScore: 0,
      bestStars: 0,
      bestNotes: 0,
      totalNotes: 0,
      bestSecrets: 0,
      totalSecrets: 0,
    };

    const notesCollected = Math.max(0, Number(metrics.notesCollected) || 0);
    const totalNotes = Math.max(0, Number(metrics.totalNotes) || 0);
    const secretsCollected = Math.max(0, Number(metrics.secretsCollected) || 0);
    const totalSecrets = Math.max(0, Number(metrics.totalSecrets) || 0);

    const bestScore = Math.max(prev.bestScore, score);
    const bestStars = Math.max(prev.bestStars, stars);
    const bestNotes = Math.max(prev.bestNotes || 0, notesCollected);
    const bestSecrets = Math.max(prev.bestSecrets || 0, secretsCollected);

    if (
      bestScore !== prev.bestScore ||
      bestStars !== prev.bestStars ||
      bestNotes !== prev.bestNotes ||
      bestSecrets !== prev.bestSecrets ||
      !this.records[levelKey]
    ) {
      this.records[levelKey] = {
        bestScore,
        bestStars,
        bestNotes,
        totalNotes,
        bestSecrets,
        totalSecrets,
      };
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

    tryUnlock('first_resonance', true);
    tryUnlock('perfect_tuning', Number(metrics.avgMismatch ?? 99) <= 2);
    tryUnlock('pressure_engineer', Boolean(metrics.noDamage));
    tryUnlock('resource_saver', totalNotes > 0 && notesCollected >= totalNotes);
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
      notesCollected,
      totalNotes,
      secretsCollected,
      totalSecrets,
      newlyUnlockedAchievements: newlyUnlocked,
    };
  }

  getLevelRecord(levelId) {
    return (
      this.records[String(levelId)] || {
        bestScore: 0,
        bestStars: 0,
        bestNotes: 0,
        totalNotes: 0,
        bestSecrets: 0,
        totalSecrets: 0,
      }
    );
  }

  getAchievementsStatus() {
    return ACHIEVEMENTS.map((a) => ({
      ...a,
      unlocked: this.unlockedAchievements.has(a.id),
    }));
  }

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

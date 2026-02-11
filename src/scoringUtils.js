/**
 * Sap Score Algorithm for RNR Farms Sugaring Forecaster
 *
 * Ideal sap flow: freezing nights (< 28°F) followed by thawing days (40-45°F).
 * Species differences affect buddy sap risk thresholds.
 */

const LABELS = [
  { min: 0, max: 1, label: 'Poor', color: '#D32F2F' },
  { min: 1, max: 3, label: 'Below Avg', color: '#E64A19' },
  { min: 3, max: 5, label: 'Fair', color: '#F57C00' },
  { min: 5, max: 7, label: 'Good', color: '#FFC107' },
  { min: 7, max: 8.5, label: 'Great', color: '#8BC34A' },
  { min: 8.5, max: 10, label: 'Excellent', color: '#2E7D32' },
];

/**
 * @param {object} dayData - { minTemp, maxTemp, hourlyTemps } (all in °F)
 * @param {'sugar' | 'red_silver'} species
 * @returns {{ score: number, label: string, color: string, context: string, buddySapRisk: boolean }}
 */
export function calculateSapScore(dayData, species = 'sugar') {
  const { minTemp, maxTemp, hourlyTemps } = dayData;
  let score = 0;
  let context = '';
  let buddySapRisk = false;

  // --- Night freeze scoring (0-4 points) ---
  if (minTemp <= 20) {
    // Too cold — deep freeze slows thaw
    score += 2.0;
    context = 'Deep freeze overnight. ';
  } else if (minTemp <= 25) {
    // Solid freeze
    score += 3.5;
    context = 'Strong freeze overnight. ';
  } else if (minTemp <= 28) {
    // Ideal freeze
    score += 4.0;
    context = 'Ideal freeze overnight. ';
  } else if (minTemp <= 32) {
    // Marginal freeze
    score += 2.0;
    context = 'Light freeze overnight. ';
  } else {
    // No freeze at all
    score += 0;
    context = 'No freeze overnight. ';
  }

  // --- Day thaw scoring (0-4 points) ---
  if (maxTemp >= 38 && maxTemp <= 45) {
    // Ideal thaw range
    score += 4.0;
    context += 'Perfect thaw temps.';
  } else if (maxTemp >= 34 && maxTemp < 38) {
    // Cool thaw
    score += 2.5;
    context += 'Cool daytime, slow flow.';
  } else if (maxTemp > 45 && maxTemp <= 55) {
    // Warm but still productive
    score += 2.5;
    context += 'Warm day, moderate flow.';
  } else if (maxTemp > 55 && maxTemp <= 65) {
    // Getting warm
    score += 1.0;
    context += 'Warm day, declining flow.';
  } else if (maxTemp > 65) {
    score += 0;
    context += 'Too warm for sap flow.';
  } else {
    // Below freezing all day
    score += 0.5;
    context += 'Below freezing all day.';
  }

  // --- Freeze/thaw cycle bonus (0-2 points) ---
  // Count hours crossing the 32°F threshold
  if (hourlyTemps && hourlyTemps.length > 0) {
    const freezeHours = hourlyTemps.filter((t) => t <= 32).length;
    const thawHours = hourlyTemps.filter((t) => t > 32).length;

    if (freezeHours >= 8 && thawHours >= 6) {
      score += 2.0; // Strong cycle
    } else if (freezeHours >= 5 && thawHours >= 4) {
      score += 1.0; // Decent cycle
    }
  }

  // --- Buddy Sap Risk (species-dependent) ---
  const buddyThreshold = species === 'red_silver' ? 60 : 70;
  if (maxTemp > buddyThreshold) {
    buddySapRisk = true;
    score = Math.max(0, score - 3);
    context = `Buddy sap risk! Max ${maxTemp}°F exceeds ${buddyThreshold}°F threshold.`;
  }

  // Clamp score
  score = Math.round(Math.min(10, Math.max(0, score)) * 10) / 10;

  const labelData = LABELS.find((l) => score >= l.min && score <= l.max) || LABELS[0];

  return {
    score,
    label: labelData.label,
    color: labelData.color,
    context,
    buddySapRisk,
  };
}

/**
 * Returns the color for the gauge arc based on score
 */
export function getScoreGradient(score) {
  if (score <= 2) return ['#D32F2F', '#E64A19'];
  if (score <= 4) return ['#E64A19', '#F57C00'];
  if (score <= 6) return ['#F57C00', '#FFC107'];
  if (score <= 8) return ['#FFC107', '#8BC34A'];
  return ['#8BC34A', '#2E7D32'];
}

/**
 * Export LABELS for legend display
 */
export { LABELS as SCORE_LABELS };

// ─── Yield Calculation Utilities ────────────────────────────────────────────

const RULE_OF_86 = 86;

/**
 * Species parameters based on university extension research
 * (Penn State, Ohio State, UMaine, UVM Proctor Research Center)
 */
export const SPECIES_DATA = {
  sugar: {
    name: 'Sugar Maple',
    sugarPct: 2.0,
    sapPerTapSeason: 10.0,
  },
  red_silver: {
    name: 'Red / Silver Maple',
    sugarPct: 1.5,
    sapPerTapSeason: 7.5, // average of red (8) and silver (7)
  },
};

/**
 * Determine max taps for a tree based on DBH (diameter at breast height).
 * Conservative model per UVM Proctor Maple Research Center guidelines.
 *
 * @param {number} dbhInches
 * @returns {number} 0-3 taps
 */
export function tapsForTree(dbhInches) {
  if (dbhInches < 10) return 0;
  if (dbhInches < 18) return 1;
  if (dbhInches < 25) return 2;
  return 3;
}

/**
 * Rule of 86 (Jones Rule, UVM): gallons of sap needed per gallon of syrup.
 * @param {number} sugarPct - sap sugar content percentage
 */
export function sapToSyrupRatio(sugarPct) {
  return RULE_OF_86 / sugarPct;
}

/**
 * Estimate daily sap flow in gallons per tap based on weather.
 * Model derived from OSU, Penn State, and UMaine extension data.
 *
 * @param {number} nightLow - overnight low °F
 * @param {number} dayHigh - daytime high °F
 * @returns {number} estimated gallons per tap for the day
 */
export function estimateDailyFlow(nightLow, dayHigh) {
  if (nightLow >= 32 || dayHigh <= 32) return 0;

  const freezeDepth = 32 - nightLow;
  const thawStrength = dayHigh - 32;

  if (freezeDepth >= 7 && thawStrength >= 13) return 1.0;
  if (freezeDepth >= 4 && thawStrength >= 8) return 0.5;
  if (freezeDepth >= 1 && thawStrength >= 3) return 0.2;
  return 0.05;
}

/**
 * Calculate full yield estimate for the 10-day forecast window.
 *
 * @param {Array} days - forecast day objects with { minTemp, maxTemp }
 * @param {'sugar' | 'red_silver'} species
 * @param {number} treeCount - number of trees
 * @param {number} avgDbh - average DBH in inches
 * @param {number|null} tapOverride - manual tap count override (null = auto-calculate)
 * @returns {object} yield estimates
 */
export function calculateYield(days, species, treeCount, avgDbh, tapOverride = null) {
  const sp = SPECIES_DATA[species] || SPECIES_DATA.sugar;
  const tapsPerTree = tapsForTree(avgDbh);
  const totalTaps = tapOverride != null ? tapOverride : treeCount * tapsPerTree;
  const ratio = sapToSyrupRatio(sp.sugarPct);

  // Daily flow for the forecast window
  const dailyFlows = days.map((d) => ({
    date: d.date,
    flowPerTap: estimateDailyFlow(d.minTemp, d.maxTemp),
  }));

  const forecastSapPerTap = dailyFlows.reduce((sum, d) => sum + d.flowPerTap, 0);
  const forecastTotalSap = forecastSapPerTap * totalTaps;
  const forecastSyrup = forecastTotalSap / ratio;

  // Season estimates (full ~25 flow-day season)
  const seasonSapPerTap = sp.sapPerTapSeason;
  const seasonTotalSap = seasonSapPerTap * totalTaps;
  const seasonSyrup = seasonTotalSap / ratio;

  return {
    tapsPerTree,
    totalTaps,
    sugarPct: sp.sugarPct,
    sapToSyrupRatio: Math.round(ratio * 10) / 10,

    // 10-day forecast window
    dailyFlows,
    forecastSapPerTap: Math.round(forecastSapPerTap * 100) / 100,
    forecastTotalSap: Math.round(forecastTotalSap * 10) / 10,
    forecastSyrup: Math.round(forecastSyrup * 100) / 100,

    // Full season
    seasonSapPerTap,
    seasonTotalSap: Math.round(seasonTotalSap * 10) / 10,
    seasonSyrup: Math.round(seasonSyrup * 100) / 100,
    seasonSyrupQuarts: Math.round(seasonSyrup * 4 * 100) / 100,
  };
}

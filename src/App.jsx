import { useState, useEffect, useMemo } from 'react';
import { useWeather } from './useWeather';
import {
  calculateSapScore,
  getScoreGradient,
  SCORE_LABELS,
  SPECIES_DATA,
  tapsForTree,
  calculateYield,
  estimateDailyFlow,
} from './scoringUtils';
import { WeatherIcon, getWeatherInfo } from './weatherIcons';

// --- Wind direction helper ---
function windDirLabel(deg) {
  if (deg == null) return '';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

// --- Gauge Component (SVG arc) ---
function SapGauge({ score, label, color }) {
  const percentage = score / 10;
  const [from, to] = getScoreGradient(score);

  // SVG arc parameters
  const cx = 104, cy = 100, r = 80;
  const strokeW = 14;
  // Semicircle arc length = pi * r
  const arcLen = Math.PI * r;
  const filledLen = arcLen * percentage;
  // Needle angle: 0% = -180deg (left), 100% = 0deg (right)
  const needleAngle = -180 + percentage * 180;
  const needleRad = (needleAngle * Math.PI) / 180;
  const needleLen = r - 8;
  const nx = cx + needleLen * Math.cos(needleRad);
  const ny = cy + needleLen * Math.sin(needleRad);
  const gradId = 'gaugeGrad';

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 208 115" className="w-52 h-auto" overflow="visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        {/* Background arc */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeW}
          strokeLinecap="round"
        />
        {/* Filled arc */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeDasharray={`${filledLen} ${arcLen}`}
          style={{ transition: 'stroke-dasharray 0.7s ease-out' }}
        />
        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ transition: 'x2 0.7s ease-out, y2 0.7s ease-out' }}
        />
        {/* Center dot */}
        <circle cx={cx} cy={cy} r="5" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color}80)` }} />
      </svg>
      <div className="mt-3 text-center">
        <span className="text-5xl font-extrabold" style={{ color }}>
          {score}
        </span>
        <span className="text-lg text-white/60 ml-1">/10</span>
      </div>
      <span
        className="text-sm font-semibold tracking-wider uppercase mt-1 px-3 py-1 rounded-full"
        style={{ backgroundColor: `${color}20`, color }}
      >
        {label}
      </span>
    </div>
  );
}

// --- Current Conditions ---
function CurrentConditions({ current, station, gridPoint }) {
  if (!current) return null;

  const weatherInfo = getWeatherInfo(current.weatherCode);
  const time = new Date(current.time);
  const timeStr = time.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div
      className="rounded-2xl border border-white/10 backdrop-blur-sm overflow-hidden"
      style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
    >
      <div className="px-4 py-3">
        <div className="flex items-center justify-between mb-3">
          <span className="text-white/70 text-sm font-medium">Current Conditions</span>
          <span className="text-white/30 text-xs">{timeStr}</span>
        </div>

        {/* Main current weather row */}
        <div className="flex items-center gap-4 mb-3">
          <WeatherIcon code={current.weatherCode} className="w-14 h-14 shrink-0" />
          <div className="flex-1">
            <div className="text-3xl font-bold text-white">
              {Math.round(current.temperature)}°F
            </div>
            <div className="text-white/50 text-sm">{weatherInfo.label}</div>
          </div>
          <div className="text-right space-y-0.5">
            <div className="text-white/60 text-xs">
              Feels like <span className="text-white/80 font-medium">{Math.round(current.feelsLike)}°</span>
            </div>
            <div className="text-white/60 text-xs">
              Humidity <span className="text-white/80 font-medium">{current.humidity}%</span>
            </div>
          </div>
        </div>

        {/* Detail row */}
        <div className="flex items-center gap-3 py-2 px-3 rounded-lg bg-white/5 text-xs">
          {/* Wind */}
          <div className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M14 5l-1.5 1.5M9.5 8.5L8 10m6-5l2.5 2.5M8 10l-3 3m11-8l3 3M5 13l-2 2m14-8l1 1M3 15l1 1" strokeLinecap="round" />
            </svg>
            <span className="text-white/70">
              {windDirLabel(current.windDirection)} {Math.round(current.windSpeed)} mph
            </span>
          </div>
          {/* Gusts */}
          {current.windGusts > 0 && (
            <>
              <span className="text-white/20">|</span>
              <span className="text-white/50">Gusts {Math.round(current.windGusts)} mph</span>
            </>
          )}
          {/* Cloud cover */}
          <span className="text-white/20">|</span>
          <div className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
            </svg>
            <span className="text-white/70">{current.cloudCover}%</span>
          </div>
          {/* Precipitation */}
          {current.precipitation > 0 && (
            <>
              <span className="text-white/20">|</span>
              <span className="text-blue-300">{Math.round(current.precipitation * 100) / 100}" precip</span>
            </>
          )}
        </div>

        {/* Station info */}
        {station && (
          <div className="mt-3 flex items-start gap-2 py-2 px-3 rounded-lg bg-white/5">
            <svg className="w-3.5 h-3.5 text-white/30 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
            <div className="text-xs text-white/40 leading-relaxed">
              <span className="text-white/60 font-medium">{station.name}</span>
              {' '}({station.id}) &bull; {station.distanceMi} mi from farm
              {gridPoint && (
                <span className="block text-white/25 mt-0.5">
                  Model grid point: {gridPoint.lat.toFixed(3)}°, {gridPoint.lon.toFixed(3)}° &bull; Elev {Math.round(gridPoint.elevation * 3.281)} ft
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Score Legend ---
function ScoreLegend({ species }) {
  const [open, setOpen] = useState(false);
  const buddyThreshold = species === 'red_silver' ? 60 : 70;

  return (
    <div
      className="rounded-2xl border border-white/10 backdrop-blur-sm overflow-hidden"
      style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <span className="text-white/70 text-sm font-medium">How Scoring Works</span>
        <svg
          className={`w-4 h-4 text-white/40 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          {/* Color scale */}
          <div>
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Score Scale</p>
            <div className="space-y-1.5">
              {SCORE_LABELS.map((l) => (
                <div key={l.label} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: l.color }} />
                  <span className="text-white/80 text-sm font-medium w-20">{l.label}</span>
                  <span className="text-white/40 text-xs">{l.min} &ndash; {l.max}</span>
                </div>
              ))}
            </div>
          </div>

          {/* How it's calculated */}
          <div>
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Score Breakdown</p>
            <div className="space-y-2 text-xs text-white/60 leading-relaxed">
              <div className="flex gap-2">
                <span className="text-blue-300 font-semibold shrink-0 w-16">Night (4pt)</span>
                <span>Ideal freeze: 25-28°F. Deep freeze (&lt;20°F) or no freeze (&gt;32°F) scores lower.</span>
              </div>
              <div className="flex gap-2">
                <span className="text-orange-300 font-semibold shrink-0 w-16">Day (4pt)</span>
                <span>Ideal thaw: 38-45°F. Too warm (&gt;55°F) or stays frozen both reduce score.</span>
              </div>
              <div className="flex gap-2">
                <span className="text-green-300 font-semibold shrink-0 w-16">Cycle (2pt)</span>
                <span>Bonus for strong freeze/thaw cycle: 8+ freeze hours and 6+ thaw hours.</span>
              </div>
            </div>
          </div>

          {/* Ideal conditions */}
          <div className="bg-forest/10 border border-forest/20 rounded-xl p-3">
            <p className="text-forest-light text-xs font-semibold mb-1">Ideal Sugaring Day</p>
            <p className="text-white/50 text-xs leading-relaxed">
              Night drops to 25-28°F, day warms to 40-45°F with sunshine.
              This freeze/thaw pressure cycle drives sap flow through the taps.
            </p>
          </div>

          {/* Buddy sap */}
          <div className="bg-farm-red/10 border border-farm-red/20 rounded-xl p-3">
            <p className="text-farm-red-light text-xs font-semibold mb-1">Buddy Sap Risk</p>
            <p className="text-white/50 text-xs leading-relaxed">
              When temps exceed {buddyThreshold}°F ({species === 'red_silver' ? 'Red/Silver' : 'Sugar'} Maples),
              buds begin to swell. Sap develops an off-flavor ("buddy sap") — the season is ending.
              Score drops by 3 points when this threshold is hit.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Yield Calculator ---
function YieldCalculator({ days, species }) {
  const [treeCount, setTreeCount] = useState(
    () => parseInt(localStorage.getItem('rnr_trees') || '5', 10)
  );
  const [avgDbh, setAvgDbh] = useState(
    () => parseInt(localStorage.getItem('rnr_dbh') || '18', 10)
  );
  const [tapOverride, setTapOverride] = useState(
    () => localStorage.getItem('rnr_tap_override') || ''
  );
  const [open, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('rnr_trees', String(treeCount));
  }, [treeCount]);
  useEffect(() => {
    localStorage.setItem('rnr_dbh', String(avgDbh));
  }, [avgDbh]);
  useEffect(() => {
    localStorage.setItem('rnr_tap_override', tapOverride);
  }, [tapOverride]);

  const tapOverrideNum = tapOverride !== '' ? parseInt(tapOverride, 10) : null;
  const yieldData = useMemo(
    () => calculateYield(days, species, treeCount, avgDbh, tapOverrideNum),
    [days, species, treeCount, avgDbh, tapOverrideNum]
  );

  const sp = SPECIES_DATA[species] || SPECIES_DATA.sugar;

  return (
    <div
      className="rounded-2xl border border-white/10 backdrop-blur-sm overflow-hidden"
      style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <span className="text-white/70 text-sm font-medium">Sap &amp; Syrup Yield Calculator</span>
        <svg
          className={`w-4 h-4 text-white/40 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          {/* Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-white/40 text-xs mb-1">Number of Trees</label>
              <input
                type="number"
                min={1}
                max={500}
                value={treeCount}
                onChange={(e) => setTreeCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-forest-light"
              />
            </div>
            <div>
              <label className="block text-white/40 text-xs mb-1">Avg Diameter (inches)</label>
              <input
                type="number"
                min={6}
                max={60}
                value={avgDbh}
                onChange={(e) => setAvgDbh(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-forest-light"
              />
            </div>
          </div>

          <div>
            <label className="block text-white/40 text-xs mb-1">
              Override Total Taps <span className="text-white/20">(optional)</span>
            </label>
            <input
              type="number"
              min={0}
              max={999}
              value={tapOverride}
              onChange={(e) => setTapOverride(e.target.value)}
              placeholder={`Auto: ${treeCount} trees × ${yieldData.tapsPerTree} taps = ${treeCount * yieldData.tapsPerTree}`}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm placeholder-white/20 focus:outline-none focus:border-forest-light"
            />
          </div>

          {/* Tapping guide */}
          {avgDbh < 10 && (
            <div className="bg-farm-red/10 border border-farm-red/20 rounded-xl p-3">
              <p className="text-farm-red-light text-xs font-semibold">Trees too small to tap</p>
              <p className="text-white/50 text-xs">Minimum 10" DBH required. Tapping smaller trees causes damage.</p>
            </div>
          )}
          {avgDbh >= 10 && (
            <div className="bg-white/5 rounded-xl p-3">
              <p className="text-white/40 text-xs uppercase tracking-wider mb-1.5">Tapping Guide</p>
              <div className="grid grid-cols-3 gap-2 text-xs text-white/60">
                <div className={avgDbh < 18 ? 'text-forest-light font-semibold' : ''}>
                  10-17": 1 tap
                </div>
                <div className={avgDbh >= 18 && avgDbh < 25 ? 'text-forest-light font-semibold' : ''}>
                  18-24": 2 taps
                </div>
                <div className={avgDbh >= 25 ? 'text-forest-light font-semibold' : ''}>
                  25"+: 3 taps
                </div>
              </div>
            </div>
          )}

          {/* Results — 10-day forecast */}
          <div>
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">10-Day Forecast Yield</p>
            <div className="grid grid-cols-3 gap-2">
              <StatCard label="Total Taps" value={yieldData.totalTaps} />
              <StatCard label="Sap (gal)" value={yieldData.forecastTotalSap} />
              <StatCard label="Syrup (gal)" value={yieldData.forecastSyrup} highlight />
            </div>
            {/* Daily flow breakdown */}
            <div className="mt-2 flex gap-1 items-end h-12">
              {yieldData.dailyFlows.map((d) => {
                const pct = Math.max(4, (d.flowPerTap / 1.0) * 100);
                const dateObj = new Date(d.date + 'T12:00:00');
                const dayLetter = dateObj.toLocaleDateString('en-US', { weekday: 'narrow' });
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-0.5">
                    <div
                      className="w-full rounded-sm transition-all"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: d.flowPerTap >= 0.5 ? '#2E7D32' : d.flowPerTap >= 0.2 ? '#FFC107' : '#D32F2F',
                        opacity: d.flowPerTap === 0 ? 0.2 : 0.8,
                      }}
                    />
                    <span className="text-[9px] text-white/30">{dayLetter}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Results — Full season */}
          <div>
            <p className="text-white/40 text-xs uppercase tracking-wider mb-2">Full Season Estimate</p>
            <div className="grid grid-cols-3 gap-2">
              <StatCard label="Sap (gal)" value={yieldData.seasonTotalSap} />
              <StatCard label="Syrup (gal)" value={yieldData.seasonSyrup} highlight />
              <StatCard label="Syrup (qt)" value={yieldData.seasonSyrupQuarts} />
            </div>
          </div>

          {/* Conversion info */}
          <div className="bg-white/5 rounded-xl p-3 space-y-1.5">
            <p className="text-white/40 text-xs uppercase tracking-wider">Rule of 86 (Jones Rule)</p>
            <p className="text-white/50 text-xs leading-relaxed">
              {sp.name} sap averages <strong className="text-white/80">{sp.sugarPct}% sugar</strong>.
              It takes <strong className="text-white/80">{yieldData.sapToSyrupRatio} gallons of sap</strong> to
              produce 1 gallon of syrup (86 ÷ {sp.sugarPct} = {yieldData.sapToSyrupRatio}).
            </p>
            <p className="text-white/50 text-xs leading-relaxed">
              Each tap averages ~{sp.sapPerTapSeason} gal sap/season
              ≈ <strong className="text-white/80">{Math.round((sp.sapPerTapSeason / yieldData.sapToSyrupRatio) * 4 * 10) / 10} quarts syrup</strong> per tap.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, highlight }) {
  return (
    <div className="bg-white/5 rounded-lg p-2.5 text-center">
      <div className={`text-lg font-bold ${highlight ? 'text-gold' : 'text-white'}`}>
        {value}
      </div>
      <div className="text-white/40 text-[10px] uppercase tracking-wider">{label}</div>
    </div>
  );
}

// --- Forecast Card ---
function ForecastCard({ dayData, species, sapPerTap, showWeather }) {
  const result = calculateSapScore(dayData, species);
  const dateObj = new Date(dayData.date + 'T12:00:00');
  const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
  const monthDay = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const weatherInfo = getWeatherInfo(dayData.weatherCode);

  return (
    <div
      className="rounded-2xl p-4 backdrop-blur-sm border border-white/10 transition-all duration-200 hover:border-white/20 hover:scale-[1.02]"
      style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          {showWeather && (
            <WeatherIcon code={dayData.weatherCode} className="w-9 h-9 shrink-0" />
          )}
          <div>
            <div className="text-white font-semibold">{dayName}</div>
            <div className="text-white/50 text-sm">{monthDay}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {sapPerTap > 0 && (
            <div className="text-right">
              <div className="text-xs text-white/40">gal/tap</div>
              <div className="text-sm font-medium text-blue-300">{sapPerTap}</div>
            </div>
          )}
          <div className="text-right">
            <div
              className="text-2xl font-bold"
              style={{ color: result.color }}
            >
              {result.score}
            </div>
            <div
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: result.color }}
            >
              {result.label}
            </div>
          </div>
        </div>
      </div>

      {/* Weather overlay */}
      {showWeather && (
        <div className="flex items-center gap-3 mb-2 py-2 px-3 rounded-lg bg-white/5">
          <span className="text-white/70 text-xs font-medium">{weatherInfo.label}</span>
          <span className="text-white/20">|</span>
          <div className="flex items-center gap-1">
            <svg className="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 2a1 1 0 011 1v1.323a8.002 8.002 0 010 11.354V17a1 1 0 11-2 0v-1.323A8.002 8.002 0 019 4.323V3a1 1 0 011-1zm0 4a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
            <span className="text-blue-300 text-xs">{dayData.precipProb ?? 0}%</span>
          </div>
          {dayData.precipSum > 0 && (
            <>
              <span className="text-white/20">|</span>
              <span className="text-blue-300 text-xs">{Math.round(dayData.precipSum * 100) / 100}" precip</span>
            </>
          )}
          <span className="text-white/20">|</span>
          <div className="flex items-center gap-1">
            <svg className="w-3 h-3 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M14 5l-1.5 1.5M9.5 8.5L8 10m6-5l2.5 2.5M8 10l-3 3m11-8l3 3M5 13l-2 2m14-8l1 1M3 15l1 1" strokeLinecap="round" />
            </svg>
            <span className="text-white/50 text-xs">{Math.round(dayData.windMax)} mph</span>
          </div>
        </div>
      )}

      {/* Temp bar */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-blue-300 text-sm font-medium w-10 text-right">
          {Math.round(dayData.minTemp)}°
        </span>
        <div className="flex-1 h-2 rounded-full bg-white/10 relative overflow-hidden">
          <div
            className="absolute inset-y-0 rounded-full"
            style={{
              left: `${Math.max(0, ((dayData.minTemp + 10) / 90) * 100)}%`,
              right: `${Math.max(0, 100 - ((dayData.maxTemp + 10) / 90) * 100)}%`,
              background: `linear-gradient(90deg, #60A5FA, ${dayData.maxTemp > 50 ? '#FCA5A5' : '#86EFAC'})`,
            }}
          />
        </div>
        <span className="text-orange-300 text-sm font-medium w-10">
          {Math.round(dayData.maxTemp)}°
        </span>
      </div>

      {/* Context */}
      <p className="text-white/50 text-xs leading-relaxed">{result.context}</p>

      {/* Buddy sap warning */}
      {result.buddySapRisk && (
        <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-400 bg-red-400/10 rounded-lg px-2.5 py-1.5">
          <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.345 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
              clipRule="evenodd"
            />
          </svg>
          Buddy Sap Risk — Season may be ending
        </div>
      )}
    </div>
  );
}

// --- Settings Panel ---
function SettingsPanel({ zip, setZip, species, setSpecies, onSubmit }) {
  const [inputZip, setInputZip] = useState(zip);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputZip.trim()) {
      onSubmit(inputZip.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-white/60 text-sm font-medium mb-1.5">
          Zip Code
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={inputZip}
            onChange={(e) => setInputZip(e.target.value)}
            placeholder="08502"
            maxLength={5}
            className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-forest-light focus:ring-1 focus:ring-forest-light text-lg font-medium"
          />
          <button
            type="submit"
            className="bg-forest hover:bg-forest-light text-white font-semibold px-5 py-3 rounded-xl transition-colors active:scale-95"
          >
            Go
          </button>
        </div>
      </div>

      <div>
        <label className="block text-white/60 text-sm font-medium mb-1.5">
          Tree Species
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSpecies('sugar')}
            className={`py-3 px-4 rounded-xl font-medium text-sm transition-all ${
              species === 'sugar'
                ? 'bg-forest text-white shadow-lg shadow-forest/30'
                : 'bg-white/10 text-white/60 hover:bg-white/15'
            }`}
          >
            Sugar Maples
          </button>
          <button
            type="button"
            onClick={() => setSpecies('red_silver')}
            className={`py-3 px-4 rounded-xl font-medium text-sm transition-all ${
              species === 'red_silver'
                ? 'bg-forest text-white shadow-lg shadow-forest/30'
                : 'bg-white/10 text-white/60 hover:bg-white/15'
            }`}
          >
            Red / Silver Maples
          </button>
        </div>
      </div>
    </form>
  );
}

// --- Maple Leaf SVG ---
function MapleLeaf({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="currentColor">
      <path d="M50 5 L55 25 L75 15 L65 35 L85 35 L70 45 L90 55 L65 55 L75 75 L55 60 L50 95 L45 60 L25 75 L35 55 L10 55 L30 45 L15 35 L35 35 L25 15 L45 25 Z" />
    </svg>
  );
}

// --- Main App ---
export default function App() {
  const [zip, setZip] = useState(() => localStorage.getItem('rnr_zip') || '08502');
  const [species, setSpecies] = useState(
    () => localStorage.getItem('rnr_species') || 'sugar'
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showWeather, setShowWeather] = useState(
    () => localStorage.getItem('rnr_weather') !== 'false'
  );

  const { days, location, currentWeather, station, gridPoint, loading, error, refetch } = useWeather(zip);

  useEffect(() => {
    localStorage.setItem('rnr_zip', zip);
  }, [zip]);

  useEffect(() => {
    localStorage.setItem('rnr_species', species);
  }, [species]);

  useEffect(() => {
    localStorage.setItem('rnr_weather', String(showWeather));
  }, [showWeather]);

  const todayResult = useMemo(() => {
    if (days.length === 0) return null;
    return calculateSapScore(days[0], species);
  }, [days, species]);

  // Build daily flow lookup for forecast cards
  const dailyFlowMap = useMemo(() => {
    const map = {};
    days.forEach((d) => {
      map[d.date] = estimateDailyFlow(d.minTemp, d.maxTemp);
    });
    return map;
  }, [days]);

  const handleZipSubmit = (newZip) => {
    setZip(newZip);
    setSettingsOpen(false);
  };

  return (
    <div className="min-h-screen pb-8">
      {/* Header */}
      <header className="pt-6 pb-4 px-4 text-center relative">
        <div className="flex items-center justify-center gap-2 mb-1">
          <MapleLeaf className="w-7 h-7 text-gold" />
          <h1 className="text-2xl font-bold text-white">
            RNR Farms
          </h1>
          <MapleLeaf className="w-7 h-7 text-farm-red" />
        </div>
        <p className="text-white/50 text-sm tracking-wide uppercase">
          Sugaring Forecaster
        </p>

        <button
          onClick={() => setSettingsOpen(!settingsOpen)}
          className="absolute top-6 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
          aria-label="Settings"
        >
          <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </header>

      {/* Location pill */}
      {location && (
        <div className="flex justify-center mb-4">
          <span className="text-xs text-white/40 bg-white/5 rounded-full px-3 py-1">
            {location.name}{location.admin1 ? `, ${location.admin1}` : ''} &bull;{' '}
            {species === 'sugar' ? 'Sugar Maples' : 'Red/Silver Maples'}
          </span>
        </div>
      )}

      <div className="max-w-lg mx-auto px-4">
        {/* Settings panel (collapsible) */}
        {settingsOpen && (
          <div className="mb-6 rounded-2xl p-5 border border-white/10 backdrop-blur-sm" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
            <SettingsPanel
              zip={zip}
              setZip={setZip}
              species={species}
              setSpecies={setSpecies}
              onSubmit={handleZipSubmit}
            />
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-16">
            <MapleLeaf className="w-12 h-12 text-gold mx-auto animate-spin" />
            <p className="text-white/50 mt-4">Checking sap conditions...</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="text-center py-12">
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 mb-4">
              <p className="text-red-400 font-medium">{error}</p>
            </div>
            <button
              onClick={refetch}
              className="bg-forest hover:bg-forest-light text-white font-semibold px-6 py-3 rounded-xl transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Main content */}
        {!loading && !error && todayResult && (
          <>
            {/* Hero — Today's Score */}
            <section className="text-center mb-6">
              <h2 className="text-white/40 text-xs uppercase tracking-widest mb-4">
                Today&apos;s Sap Run Score
              </h2>
              <SapGauge
                score={todayResult.score}
                label={todayResult.label}
                color={todayResult.color}
              />
              {showWeather && days[0] && (
                <div className="flex items-center justify-center gap-2 mt-3">
                  <WeatherIcon code={days[0].weatherCode} className="w-10 h-10" />
                  <div className="text-left">
                    <p className="text-white/70 text-sm font-medium">
                      {getWeatherInfo(days[0].weatherCode).label}
                    </p>
                    <p className="text-white/40 text-xs">
                      {days[0].precipProb ?? 0}% precip
                      {days[0].precipSum > 0 ? ` / ${Math.round(days[0].precipSum * 100) / 100}"` : ''}
                      {' / '}Wind {Math.round(days[0].windMax)} mph
                    </p>
                  </div>
                </div>
              )}
              <p className="text-white/50 text-sm mt-3 max-w-xs mx-auto leading-relaxed">
                {todayResult.context}
              </p>
              {todayResult.buddySapRisk && (
                <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-red-400 bg-red-400/10 rounded-full px-4 py-2">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.345 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Buddy Sap Risk
                </div>
              )}
            </section>

            {/* Current Conditions */}
            <div className="mb-6">
              <CurrentConditions current={currentWeather} station={station} gridPoint={gridPoint} />
            </div>

            {/* Legend + Yield Calculator */}
            <div className="space-y-3 mb-6">
              <ScoreLegend species={species} />
              <YieldCalculator days={days} species={species} />
            </div>

            {/* Divider + Weather toggle */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-white/30 text-xs uppercase tracking-widest">
                9-Day Forecast
              </span>
              <div className="flex-1 h-px bg-white/10" />
            </div>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setShowWeather(!showWeather)}
                className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-all ${
                  showWeather
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : 'bg-white/5 text-white/40 border border-white/10'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
                Weather {showWeather ? 'On' : 'Off'}
              </button>
            </div>

            {/* Forecast Cards */}
            <div className="space-y-3">
              {days.slice(1, 10).map((day) => (
                <ForecastCard
                  key={day.date}
                  dayData={day}
                  species={species}
                  sapPerTap={dailyFlowMap[day.date] || 0}
                  showWeather={showWeather}
                />
              ))}
            </div>

            {/* Footer */}
            <footer className="text-center mt-8 text-white/20 text-xs">
              <p>Data from Open-Meteo &bull; Yield formulas from UVM, Penn State, OSU Extensions</p>
              <p className="mt-1">RNR Farms Sugaring Forecaster</p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

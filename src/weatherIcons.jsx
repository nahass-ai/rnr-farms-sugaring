/**
 * WMO Weather Interpretation Codes mapped to SVG icons and labels.
 * https://open-meteo.com/en/docs#weathervariables
 */

const WMO_CODES = {
  0: { label: 'Clear Sky', icon: 'sun' },
  1: { label: 'Mainly Clear', icon: 'sun' },
  2: { label: 'Partly Cloudy', icon: 'partcloud' },
  3: { label: 'Overcast', icon: 'cloud' },
  45: { label: 'Fog', icon: 'fog' },
  48: { label: 'Rime Fog', icon: 'fog' },
  51: { label: 'Light Drizzle', icon: 'drizzle' },
  53: { label: 'Drizzle', icon: 'drizzle' },
  55: { label: 'Heavy Drizzle', icon: 'drizzle' },
  56: { label: 'Freezing Drizzle', icon: 'sleet' },
  57: { label: 'Freezing Drizzle', icon: 'sleet' },
  61: { label: 'Light Rain', icon: 'rain' },
  63: { label: 'Rain', icon: 'rain' },
  65: { label: 'Heavy Rain', icon: 'heavyrain' },
  66: { label: 'Freezing Rain', icon: 'sleet' },
  67: { label: 'Heavy Freezing Rain', icon: 'sleet' },
  71: { label: 'Light Snow', icon: 'snow' },
  73: { label: 'Snow', icon: 'snow' },
  75: { label: 'Heavy Snow', icon: 'heavysnow' },
  77: { label: 'Snow Grains', icon: 'snow' },
  80: { label: 'Light Showers', icon: 'rain' },
  81: { label: 'Showers', icon: 'heavyrain' },
  82: { label: 'Heavy Showers', icon: 'heavyrain' },
  85: { label: 'Snow Showers', icon: 'snow' },
  86: { label: 'Heavy Snow Showers', icon: 'heavysnow' },
  95: { label: 'Thunderstorm', icon: 'thunder' },
  96: { label: 'Thunderstorm + Hail', icon: 'thunder' },
  99: { label: 'Thunderstorm + Hail', icon: 'thunder' },
};

export function getWeatherInfo(code) {
  return WMO_CODES[code] || { label: 'Unknown', icon: 'cloud' };
}

// --- SVG Icon Components ---

function Sun({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="4" fill="#FFD700" stroke="#FFA000" />
      <path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M16.95 16.95l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M16.95 7.05l1.42-1.42" stroke="#FFA000" />
    </svg>
  );
}

function PartCloud({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <circle cx="9" cy="8" r="3" fill="#FFD700" stroke="#FFA000" />
      <path d="M6 8V6M12 8V6M9 5V3M5.5 6.5L4 5M12.5 6.5L14 5" stroke="#FFA000" strokeWidth="1" />
      <path d="M8 14a4 4 0 014-4 3.5 3.5 0 013.5 3.5A2.5 2.5 0 0118 16H7a3 3 0 01-3-3 3 3 0 014 1" fill="#B0BEC5" stroke="#78909C" strokeWidth="1.5" />
    </svg>
  );
}

function Cloud({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 16a4 4 0 01-.5-7.97A6 6 0 0117.5 10 4 4 0 0118 16H6z" fill="#B0BEC5" stroke="#78909C" />
    </svg>
  );
}

function Fog({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="#90A4AE" strokeWidth="1.5" strokeLinecap="round">
      <path d="M3 10h18M5 13h14M7 16h10M4 19h16" />
    </svg>
  );
}

function Drizzle({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 12a4 4 0 01-.5-7.97A6 6 0 0117.5 6 4 4 0 0118 12H6z" fill="#B0BEC5" stroke="#78909C" />
      <path d="M9 15v1M12 14v1M15 15v1M10 18v1M13 17v1" stroke="#64B5F6" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Rain({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 12a4 4 0 01-.5-7.97A6 6 0 0117.5 6 4 4 0 0118 12H6z" fill="#90A4AE" stroke="#607D8B" />
      <path d="M9 15l-1 3M12 14l-1 3M15 15l-1 3M10.5 19l-1 2" stroke="#42A5F5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function HeavyRain({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 11a4 4 0 01-.5-7.97A6 6 0 0117.5 5 4 4 0 0118 11H6z" fill="#78909C" stroke="#546E7A" />
      <path d="M8 14l-2 4M11 13l-2 4M14 14l-2 4M17 13l-2 4M9.5 19l-1 2M12.5 19l-1 2" stroke="#1E88E5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function Snow({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 12a4 4 0 01-.5-7.97A6 6 0 0117.5 6 4 4 0 0118 12H6z" fill="#B0BEC5" stroke="#78909C" />
      <circle cx="9" cy="16" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="13" cy="15" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="11" cy="19" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="15" cy="18" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="7" cy="19" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
    </svg>
  );
}

function HeavySnow({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 10a4 4 0 01-.5-7.97A6 6 0 0117.5 4 4 4 0 0118 10H6z" fill="#78909C" stroke="#546E7A" />
      <circle cx="8" cy="14" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="12" cy="13" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="16" cy="14" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="10" cy="17" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="14" cy="17" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="8" cy="20" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="12" cy="20" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="16" cy="20" r="1.2" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
    </svg>
  );
}

function Sleet({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 11a4 4 0 01-.5-7.97A6 6 0 0117.5 5 4 4 0 0118 11H6z" fill="#90A4AE" stroke="#607D8B" />
      <path d="M9 14l-1 3M14 14l-1 3" stroke="#42A5F5" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="11" cy="17" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="16" cy="18" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
      <circle cx="8" cy="20" r="1" fill="#E3F2FD" stroke="#90CAF9" strokeWidth="0.5" />
    </svg>
  );
}

function Thunder({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" strokeWidth="1.5">
      <path d="M6 10a4 4 0 01-.5-7.97A6 6 0 0117.5 4 4 4 0 0118 10H6z" fill="#607D8B" stroke="#455A64" />
      <path d="M13 11l-3 5h4l-3 5" stroke="#FFD54F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M8 13l-1 3M16 13l-1 3" stroke="#42A5F5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const ICON_MAP = {
  sun: Sun,
  partcloud: PartCloud,
  cloud: Cloud,
  fog: Fog,
  drizzle: Drizzle,
  rain: Rain,
  heavyrain: HeavyRain,
  snow: Snow,
  heavysnow: HeavySnow,
  sleet: Sleet,
  thunder: Thunder,
};

export function WeatherIcon({ code, className = 'w-8 h-8' }) {
  const info = getWeatherInfo(code);
  const IconComp = ICON_MAP[info.icon] || Cloud;
  return <IconComp className={className} />;
}

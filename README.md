# RNR Farms Sugaring Forecaster

A mobile-first web app that helps identify the best days for maple sugaring based on weather patterns. Scores each day 0-10 for sap flow potential, shows real-time conditions, and estimates sap and syrup yield.

**Live:** [rnr-farms-sugaring](https://rnr-farms-sugaring-1038026600293.us-east1.run.app)

## Features

- **Sap Score (0-10)** - Daily rating based on overnight freeze depth, daytime thaw strength, and freeze/thaw cycle duration
- **Current Conditions** - Real-time temperature, wind, humidity, cloud cover, and precipitation with nearest NWS observation station and distance
- **10-Day Forecast** - Scored forecast cards with optional weather overlay (icons, precip %, wind speed)
- **Species Toggle** - Sugar Maples vs Red/Silver Maples with species-specific buddy sap risk thresholds (70F vs 60F)
- **Yield Calculator** - Estimate sap and syrup output from tree count, average DBH, and tap count using the Rule of 86 (Jones Rule)
- **Persistent Settings** - Zip code, species, tree/tap config, and weather toggle saved to localStorage

## Scoring Algorithm

| Component | Points | Ideal Range |
|-----------|--------|-------------|
| Night Freeze | 0-4 | 25-28F |
| Day Thaw | 0-4 | 38-45F |
| Cycle Bonus | 0-2 | 8+ freeze hrs, 6+ thaw hrs |

Buddy sap penalty of -3 points when max temp exceeds species threshold. Score labels: Poor (0-1), Below Avg (1-3), Fair (3-5), Good (5-7), Great (7-8.5), Excellent (8.5-10).

## Yield Formulas

Based on research from UVM Proctor Maple Research Center, Penn State, and Ohio State extensions:

- **Taps per tree:** <10" DBH = 0, 10-17" = 1, 18-24" = 2, 25"+ = 3
- **Rule of 86:** gallons sap per gallon syrup = 86 / sugar%
- **Sugar content:** Sugar Maple 2.0% (43:1), Red/Silver 1.5% (57:1)
- **Season averages:** Sugar Maple ~10 gal sap/tap, Red/Silver ~7.5 gal/tap

## Tech Stack

- React 19 + Vite 7
- Tailwind CSS v4
- [Open-Meteo API](https://open-meteo.com/) - Geocoding, forecast, and current weather (free, no auth)
- [NWS API](https://www.weather.gov/documentation/services-web-api) - Nearest observation station metadata (free, no auth)
- Google Cloud Run (nginx serving static build)
- Cloud Build auto-deploy on push to `main`

## Local Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs to dist/
```

## Deployment

Pushes to `main` automatically trigger a Cloud Build pipeline that builds a Docker image and deploys to Cloud Run.

Manual deploy:
```bash
gcloud run deploy rnr-farms-sugaring \
  --source . \
  --project hospital-throughput \
  --region us-east1 \
  --port 8080
```

## Data Sources

- Weather forecasts and current conditions from [Open-Meteo](https://open-meteo.com/)
- Observation station data from [NOAA/NWS](https://www.weather.gov/)
- Yield formulas from UVM, Penn State, and OSU extension publications

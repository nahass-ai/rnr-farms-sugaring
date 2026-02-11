# RNR Farms Sugaring Forecaster - Project Context

## Overview
A mobile-first React (Vite) web app that helps the RNR Farms family identify the best days for maple sugaring based on weather patterns. Scores each day 0-10 for sap flow potential and estimates sap/syrup yield.

## Tech Stack
- **Frontend:** React 19 + Vite 7 + Tailwind CSS v4 (`@tailwindcss/vite`)
- **API:** Open-Meteo (free, no auth) for geocoding and 10-day forecast
- **Hosting:** Google Cloud Run (nginx serving static build)
- **CI/CD:** Cloud Build trigger from GitHub (in progress)

## Local Development
```bash
cd C:\Users\tnahass\development\rnr-farms-sugaring
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs to dist/
```

## File Structure
```
src/
├── App.jsx           # Main UI: hero gauge, settings, legend, yield calculator, forecast cards, weather toggle
├── index.css         # Tailwind v4 imports + custom theme colors
├── main.jsx          # React entry point
├── scoringUtils.js   # Sap score algorithm + yield calculation utilities
├── useWeather.js     # Custom hook: geocode zip → fetch 10-day forecast from Open-Meteo
├── weatherIcons.jsx  # SVG weather icons mapped from WMO codes
Dockerfile            # Multi-stage: node build → nginx:alpine serve
nginx.conf            # nginx config for SPA (try_files, gzip, cache headers)
cloudbuild.yaml       # Cloud Build pipeline: docker build → push → gcloud run deploy
.firebaserc           # Firebase project config (attempted Firebase Hosting, abandoned due to org policy)
firebase.json         # Firebase Hosting config (not actively used)
```

## Design System
- **Colors:** Forest Green (#2E7D32), Gold (#FFD700), Farm Red (#D32F2F)
- **Font:** Inter (Google Fonts)
- **Layout:** Mobile-first, max-width 512px centered
- **Custom Tailwind theme tokens:** `forest`, `forest-dark`, `forest-light`, `gold`, `gold-dark`, `farm-red`, `farm-red-light`, `sap-poor` through `sap-excellent`

## Key Features
1. **Sap Score (0-10):** Based on night freeze (4pt), day thaw (4pt), freeze/thaw cycle bonus (2pt). Species-specific buddy sap risk.
2. **Species Toggle:** Sugar Maples vs Red/Silver Maples (different buddy sap thresholds: 70°F vs 60°F)
3. **Yield Calculator:** Tree count, avg DBH, tap count → sap and syrup estimates using Rule of 86 (Jones Rule)
4. **Weather Overlay:** Toggle to show WMO weather icons, precip %, precipitation amount, wind speed on forecast cards
5. **localStorage Persistence:** Zip (default 08502), species, tree count, DBH, tap override, weather toggle

## Scoring Algorithm (`scoringUtils.js`)
- **Night freeze (0-4pt):** Ideal 25-28°F (4pt), strong 20-25°F (3.5pt), deep <20°F or marginal 28-32°F (2pt), none >32°F (0pt)
- **Day thaw (0-4pt):** Ideal 38-45°F (4pt), cool 34-38°F or warm 45-55°F (2.5pt), warm 55-65°F (1pt), hot >65°F (0pt)
- **Cycle bonus (0-2pt):** 8+ freeze hours + 6+ thaw hours = 2pt
- **Buddy sap penalty:** -3 points if max temp exceeds species threshold
- **Labels:** Poor (0-1), Below Avg (1-3), Fair (3-5), Good (5-7), Great (7-8.5), Excellent (8.5-10)

## Yield Formulas (from UVM, Penn State, OSU Extensions)
- **Taps per tree:** <10" DBH = 0, 10-17" = 1, 18-24" = 2, 25"+ = 3
- **Rule of 86:** gallons_sap_per_gallon_syrup = 86 / sugar_pct
- **Sugar content:** Sugar Maple 2.0% (43:1 ratio), Red/Silver 1.5% (57:1 ratio)
- **Season averages:** Sugar Maple ~10 gal sap/tap, Red/Silver ~7.5 gal/tap, ~25 flow days
- **Daily flow model:** Excellent (1.0 gal/tap), Good (0.5), Fair (0.2), Poor (0.05), None (0)

## GCP Infrastructure

### Project Details
- **GCP Project ID:** `hospital-throughput`
- **Project Number:** `1038026600293`
- **Project Name:** `nahass-ai`
- **Organization ID:** `484370654529`
- **Owner Account:** `tom@nahass.ai`

### Cloud Run Service
- **Service Name:** `rnr-farms-sugaring`
- **Region:** `us-east1`
- **Service URL:** `https://rnr-farms-sugaring-1038026600293.us-east1.run.app`
- **Alt URL:** `https://rnr-farms-sugaring-ovrqvzeiha-ue.a.run.app`
- **Port:** 8080
- **Min instances:** 0 (scale to zero)
- **Max instances:** 2
- **Memory:** 128Mi
- **CPU:** 1
- **Auth:** Unauthenticated (set via console due to org policy blocking `allUsers` IAM via CLI)

### Artifact Registry
- **Repository:** `cloud-run-source-deploy` (Docker format)
- **Location:** `us-east1`
- **Image path:** `us-east1-docker.pkg.dev/hospital-throughput/cloud-run-source-deploy/rnr-farms-sugaring`

### Custom Domain (Pending)
- **Target:** `syrup.nahass.ai`
- **DNS Provider:** Cloudflare
- **Setup:** CNAME record: `syrup` → `rnr-farms-sugaring-ovrqvzeiha-ue.a.run.app` (proxied)

## GitHub Repository
- **URL:** https://github.com/nahata5/rnr-farms-sugaring
- **Branch:** `main`
- **GitHub account:** `nahata5`

## CI/CD Setup (In Progress)

### What's Done
1. GitHub repo created and code pushed
2. `cloudbuild.yaml` in repo root (docker build → push to Artifact Registry → gcloud run deploy)
3. Cloud Build GitHub connection created: `nahata5-github` in `us-east1`
4. Secret Manager permissions granted to Cloud Build P4SA
5. Service account `github-deploy-sugaring@hospital-throughput.iam.gserviceaccount.com` created with roles: `run.admin`, `iam.serviceAccountUser`, `cloudbuild.builds.builder`, `storage.admin`
6. Cloud Build default SA (`1038026600293@cloudbuild.gserviceaccount.com`) has `run.admin` and `iam.serviceAccountUser` roles

### What Remains
1. **Authorize GitHub connection:** User needs to open the OAuth link to connect their GitHub account to Cloud Build (link was provided, user hasn't done it yet)
2. **Link the repository to the connection:**
   ```bash
   gcloud builds repositories create rnr-farms-sugaring-repo \
     --remote-uri=https://github.com/nahata5/rnr-farms-sugaring.git \
     --connection=nahata5-github \
     --region=us-east1 \
     --project=hospital-throughput
   ```
3. **Create the Cloud Build trigger:**
   ```bash
   gcloud builds triggers create github \
     --name=deploy-rnr-farms-sugaring \
     --region=us-east1 \
     --repo-name=rnr-farms-sugaring \
     --repo-owner=nahata5 \
     --branch-pattern="^main$" \
     --build-config=cloudbuild.yaml \
     --project=hospital-throughput
   ```
   Or use 2nd gen trigger:
   ```bash
   gcloud alpha builds triggers create developer-connect \
     --name=deploy-rnr-farms-sugaring \
     --region=us-east1 \
     --git-repository-link=projects/hospital-throughput/locations/us-east1/connections/nahata5-github/gitRepositoryLinks/rnr-farms-sugaring-repo \
     --branch-pattern="^main$" \
     --build-config=cloudbuild.yaml \
     --project=hospital-throughput
   ```
4. **Test:** Push a change to `main` and verify Cloud Build triggers and deploys to Cloud Run
5. **Cloudflare DNS:** Add CNAME `syrup` → `rnr-farms-sugaring-ovrqvzeiha-ue.a.run.app` (proxied)

## Org Policy Constraints (Important)
- **`iam.disableServiceAccountKeyCreation`:** Cannot create SA keys — use Workload Identity Federation if GitHub Actions needed
- **`iam.allowedPolicyMemberDomains`:** Cannot add `allUsers` IAM binding via CLI — must set unauthenticated access via GCP Console
- **Firebase:** `projects:addfirebase` fails with 403 even with `firebase.admin` role — likely org-level constraint. Firebase Hosting was abandoned in favor of Cloud Run.

## Manual Deploy (if CI/CD not working)
```bash
cd C:\Users\tnahass\development\rnr-farms-sugaring
gcloud run deploy rnr-farms-sugaring \
  --source . \
  --project hospital-throughput \
  --region us-east1 \
  --port 8080 \
  --min-instances 0 \
  --max-instances 2 \
  --memory 128Mi \
  --cpu 1
```

## Tools Installed
- **GitHub CLI:** `C:\Users\tnahass\gh-cli\bin\gh.exe` (v2.63.2)
- **Firebase CLI:** Global npm install (`firebase` command)
- **gcloud CLI:** Available in PATH
- **npm strict-ssl:** Set to `false` (corporate network has self-signed cert in chain)

// The eight project worlds. Every claim here was checked against source code or a local run;
// see PROJECT_DISCOVERY.md for the evidence behind each one.

export type Evidence = "run" | "code" | "partial";

export type PlanetStyle =
  | "terra"    // continents with spreading city lights
  | "verdant"  // green civic world with clean cloud bands
  | "harvest"  // warm banded world with macro-coloured ring
  | "paper"    // pale world with thin scan rings
  | "banded"   // gas giant with sentiment bands
  | "transit"  // dusk world with a route moon
  | "beacon"   // coral world with pulsing beacons
  | "lunar";   // cratered moon with orbiting debris

export type Treatment = "ml" | "product" | "mobile" | "research" | "code" | "game";

export type ProjectWorld = {
  slug: string;
  folder: string;
  name: string;
  subtitle: string;
  tagline: string;
  period: string;
  context: string;
  treatment: Treatment;
  status: { level: "running" | "partial" | "not-run"; label: string; detail: string };
  summary: string;
  problem: string;
  audience: string;
  features: { title: string; detail: string; evidence: Evidence }[];
  stack: { group: string; items: string[] }[];
  architecture: { flow: { label: string; detail: string }[]; notes: string[] };
  metrics?: { value: string; label: string; context: string }[];
  metricsSource?: string;
  gallery: { src: string; alt: string; caption: string; frame: "desktop" | "mobile" | "figure" | "asset"; width: number; height: number }[];
  challenges: { title: string; detail: string }[];
  role: string;
  limitations: string[];
  repoUrl?: string;
  planet: {
    style: PlanetStyle;
    colors: [string, string, string];
    atmosphere: string;
    radius: number;
    orbit: number;
    tilt: number;
    phase: number;
  };
};

const A = (slug: string, file: string) => `/assets/projects/${slug}/${file}`;

export const projects: ProjectWorld[] = [
  {
    slug: "urban-sprawl-prediction",
    folder: "Kathmandu",
    name: "Urban Sprawl Prediction",
    subtitle: "UrbanScope Pro",
    tagline: "U-Net segmentation and ConvLSTM forecasting of built-up land from Sentinel-2 imagery.",
    period: "Final year · 2025–26",
    context: "Final-year group project, team of three",
    treatment: "ml",
    status: {
      level: "running",
      label: "Ran locally",
      detail: "The Streamlit app, U-Net evaluation and ConvLSTM 2026–2030 forecast all ran on this machine's CPU."
    },
    summary:
      "A Streamlit application that classifies built-up versus non-built-up land in Sentinel-2 imagery with a U-Net (TensorFlow/Keras), then feeds yearly masks into a ConvLSTM (PyTorch) to forecast built-up area up to 2030. Regions are discovered from the data folder; Kathmandu and Pokhara are set up locally, and the code also supports a four-class Hyderabad model.",
    problem:
      "The Kathmandu valley has been growing fast with little planning. Seeing where built-up land appeared between 2019 and 2025, and where it is likely to appear next, is a first step for anyone studying that growth.",
    audience: "Urban-planning students and researchers, and the project's examiners.",
    features: [
      { title: "Land-cover analyzer", detail: "Shows a Sentinel-2 RGB composite, its built-up mask and an adjustable overlay for any year from 2019 to 2025.", evidence: "run" },
      { title: "Urban change detection", detail: "Compares two years pixel by pixel and reports expansion, loss and urban coverage as percentages and pixel counts.", evidence: "run" },
      { title: "Draw-a-region forecasting", detail: "Draw a rectangle on a Folium map; the ConvLSTM predicts yearly probability maps and binary masks for 2026–2030 with new built-up area in km².", evidence: "run" },
      { title: "Evaluation dashboard", detail: "Computes IoU, accuracy, precision, recall and F1 per year with confusion matrices, and exports the table as CSV.", evidence: "run" },
      { title: "Region auto-discovery", detail: "Detects images, masks and model checkpoints per region from file names, and separates historical masks from predicted ones.", evidence: "code" },
      { title: "Multiclass Hyderabad model", detail: "Separate pages handle a four-class model (urban, forest, water, barren) with 10-band input. That region's data isn't in the local copy, so these pages weren't run.", evidence: "partial" }
    ],
    stack: [
      { group: "Models", items: ["TensorFlow / Keras (U-Net)", "PyTorch (ConvLSTM)", "scikit-learn metrics"] },
      { group: "Geospatial", items: ["Sentinel-2 GeoTIFFs", "rasterio", "OpenCV", "Folium"] },
      { group: "App", items: ["Python 3.12", "Streamlit", "streamlit-folium", "Matplotlib", "pandas", "NumPy"] }
    ],
    architecture: {
      flow: [
        { label: "Sentinel-2 stacks", detail: "Yearly multi-band GeoTIFFs, 2019–2025" },
        { label: "U-Net", detail: "256×256 tiles, 26 input channels → built-up probability" },
        { label: "Yearly masks", detail: "Binary built-up masks per year" },
        { label: "ConvLSTM", detail: "Five consecutive masks → next year; 121,281 parameters" },
        { label: "Forecasts", detail: "Probability maps, masks and km² growth to 2030" }
      ],
      notes: [
        "Model checkpoints are loaded once and cached with st.cache_resource.",
        "The ConvLSTM loader inspects state-dict keys to pick the matching architecture for each region's checkpoint.",
        "A per-region last-historical-year setting keeps ground-truth masks apart from predicted ones."
      ]
    },
    metrics: [
      { value: "84–87%", label: "U-Net pixel accuracy", context: "Kathmandu, 2021–2025, 256×256, threshold 0.5. IoU 0.38–0.59, F1 0.55–0.74." },
      { value: "0.87", label: "ConvLSTM F1, 2024", context: "Predicted from 2019–2023 masks. Accuracy 94.9%, precision 0.90." },
      { value: "0.90", label: "ConvLSTM F1, 2025", context: "Predicted from 2020–2024 masks. Accuracy 95.3%, precision 0.91." }
    ],
    metricsSource:
      "Measured on 16 Dec 2026 with the app's own evaluation page. The repository doesn't record which years were used for training, so these scores may include years the models were trained on.",
    gallery: [
      { src: A("urban-sprawl-prediction", "landcover-2019-vs-2025.webp"), alt: "Sentinel-2 RGB images of Kathmandu for 2019 and 2025 next to their built-up masks", caption: "Urban Change view: Sentinel-2 RGB and land-cover masks for 2019 and 2025 (red = built-up).", frame: "figure", width: 1600, height: 475 },
      { src: A("urban-sprawl-prediction", "convlstm-region-selection.webp"), alt: "Satellite map of Kathmandu with a drawn rectangle selecting the prediction area", caption: "ConvLSTM Future page: the prediction area is drawn directly on the map.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("urban-sprawl-prediction", "forecast-urban-area-2026-2030.webp"), alt: "Line chart of forecast urban area rising from 67.6 to 68.1 square kilometres between 2026 and 2030", caption: "Forecast built-up area for the selected region, 2026–2030.", frame: "figure", width: 1225, height: 679 },
      { src: A("urban-sprawl-prediction", "urban-change-2019-2025.webp"), alt: "Change map with green expansion and red loss pixels across the Kathmandu valley", caption: "Expansion (green) and loss (red) between 2019 and 2025.", frame: "figure", width: 1225, height: 1050 },
      { src: A("urban-sprawl-prediction", "land-cover-analyzer.webp"), alt: "Kathmandu Land Cover Analyzer page showing RGB, mask and overlay images", caption: "Land Cover Analyzer for 2025: RGB, classification and overlay.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("urban-sprawl-prediction", "unet-evaluation-metrics.webp"), alt: "Table of U-Net IoU, accuracy, precision, recall and F1 for 2021 to 2025", caption: "U-Net metrics per year from the evaluation dashboard.", frame: "figure", width: 1225, height: 266 },
      { src: A("urban-sprawl-prediction", "convlstm-evaluation-2024-2025.webp"), alt: "Line chart of ConvLSTM metrics for predicted 2024 and 2025 masks", caption: "ConvLSTM next-year prediction scores for 2024 and 2025.", frame: "figure", width: 1225, height: 609 }
    ],
    challenges: [
      { title: "Two frameworks, one app", detail: "The U-Net is a Keras .h5 model and the ConvLSTM is a PyTorch state dict. A shared loader module hides that difference from the pages." },
      { title: "Regions that differ", detail: "Kathmandu and Pokhara use binary models with 11-band imagery; Hyderabad uses a four-class model with 10 bands. Per-region specs drive band counts, class names and colours." },
      { title: "Running on a CPU", detail: "Full scenes are 3,005 × 3,364 px. Evaluation resizes to 256×256 so it runs on a laptop CPU, and forecasting works on a user-selected window." }
    ],
    role:
      "Built as a three-person final-year project. My part was the Kathmandu region: I collected the Sentinel-2 satellite images and trained the model on Kaggle to predict how the valley grows up to 2030. I also maintain the repository and the Streamlit application on my GitHub.",
    limitations: [
      "Training notebooks and data splits aren't in the repository, so the reported metrics can't be separated into training and held-out years.",
      "Hyderabad data isn't in the local copy, so the multiclass pages weren't run."
    ],
    repoUrl: "https://github.com/PawanSths/UrbanSprawlPrediction",
    planet: { style: "terra", colors: ["#2f5d3a", "#8a6a43", "#ff8a4c"], atmosphere: "#8fc3ff", radius: 0.95, orbit: 4.2, tilt: 0.41, phase: 0.3 }
  },
  {
    slug: "cleancity",
    folder: "cleanNepal",
    name: "CleanCity",
    subtitle: "Civic issue reporting",
    tagline: "Citizens report sanitation and road problems with a photo and GPS; municipal staff triage and resolve them.",
    period: "May–Aug 2026",
    context: "Personal project",
    treatment: "product",
    status: {
      level: "partial",
      label: "Ran in demo mode",
      detail: "Built and served in the app's own demo mode with its bundled sample complaints. The live Supabase project and Gemini key weren't used, so no production data was touched."
    },
    summary:
      "A Next.js App Router application for reporting civic problems. A citizen uploads a photo, the location is captured, and a Gemini vision model suggests a category, severity, summary, confidence and spam score. Reports appear on a public map and feed; municipality staff filter, assign and update them from a protected dashboard.",
    problem:
      "Garbage piles, potholes and blocked drains are usually reported by phone or social media, with no shared record of location, status or who is handling them.",
    audience: "Residents, and municipal or ward staff who dispatch crews.",
    features: [
      { title: "Photo + GPS reporting", detail: "Report form with image upload, category, severity, area and live GPS coordinates, with optional anonymous submission.", evidence: "run" },
      { title: "Public map and feed", detail: "Leaflet map on OpenStreetMap tiles with markers per report, plus a card feed of recent complaints.", evidence: "run" },
      { title: "Complaint tracking", detail: "Detail page with a Pending → In Progress → Resolved tracker, AI summary, location map and upvotes.", evidence: "run" },
      { title: "Municipality dashboard", detail: "Totals, resolution rate, average response time, top hotspot and filters, plus status and assignment controls that save only when Supabase is configured.", evidence: "run" },
      { title: "AI triage", detail: "/api/analyze sends the image to Gemini, then clamps and validates the JSON response, with specific fallbacks for quota, auth and model errors.", evidence: "code" },
      { title: "Row-level security", detail: "Postgres policies let anyone file anonymous reports, citizens edit only their pending reports, and only admin/staff manage complaints.", evidence: "code" }
    ],
    stack: [
      { group: "Frontend", items: ["Next.js 15 App Router", "React 19", "TypeScript", "Tailwind CSS v4", "Leaflet + OpenStreetMap"] },
      { group: "Backend", items: ["Server actions & route handlers", "Supabase Auth (magic link, Google OAuth)", "PostgreSQL with RLS", "Supabase Storage & Realtime"] },
      { group: "AI & ops", items: ["Google Gemini vision", "Zod validation", "Rate limiting", "Vercel"] }
    ],
    architecture: {
      flow: [
        { label: "Report page", detail: "Photo, GPS and form fields" },
        { label: "/api/analyze", detail: "Gemini suggests category, severity and summary" },
        { label: "Server action", detail: "Zod validation, image upload to Storage" },
        { label: "PostgreSQL", detail: "complaints, profiles, upvotes, events (RLS)" },
        { label: "Dashboard", detail: "Realtime updates, assignment and status changes" }
      ],
      notes: [
        "Middleware refreshes Supabase sessions and protects /admin by profile role.",
        "Without Supabase environment variables the data layer falls back to bundled sample data, which is how the screenshots here were taken.",
        "The first account to sign in becomes admin when no admin or staff profile exists."
      ]
    },
    gallery: [
      { src: A("cleancity", "home-map.webp"), alt: "CleanCity home page with a report call-to-action and a map of Kathmandu with complaint markers", caption: "Home: report call-to-action, live counts and the complaint map.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("cleancity", "municipality-dashboard.webp"), alt: "Municipality dashboard with totals, filters and a table of reports with assign controls", caption: "Municipality dashboard: triage, assignment and status updates.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("cleancity", "complaint-tracking.webp"), alt: "Complaint detail page with status tracker, AI summary and map", caption: "Complaint detail with status tracker, AI summary and location.", frame: "desktop", width: 1800, height: 1175 },
      { src: A("cleancity", "report-form.webp"), alt: "Report an issue form with photo upload, category, severity and GPS coordinates", caption: "The reporting form, with GPS captured in the browser.", frame: "desktop", width: 1800, height: 1351 }
    ],
    challenges: [
      { title: "Trusting model output", detail: "Model replies are free text. The analyzer extracts the JSON object, clamps confidence and spam scores to 0–1, and falls back to safe defaults rather than failing the report." },
      { title: "Anonymous but safe", detail: "Anonymous reports needed their own insert policy and storage policy, separate from signed-in citizens." }
    ],
    role: "Designed and built solo: data model, RLS policies, server actions, AI triage and both interfaces.",
    limitations: [
      "The architecture document mentions OpenAI Vision, but the code uses Gemini.",
      "The screenshots use the app's bundled sample complaints, not real reports."
    ],
    repoUrl: "https://github.com/PawanSths/Cleancity",
    planet: { style: "verdant", colors: ["#1f6b55", "#4fae7b", "#e8f3ea"], atmosphere: "#9be7c4", radius: 0.72, orbit: 5.9, tilt: 0.2, phase: 2.1 }
  },
  {
    slug: "nearbeat",
    folder: "Newapp",
    name: "NearBeat",
    subtitle: "Nearby events, live chat",
    tagline: "Find spontaneous events near you on a map, join them and chat with the people going.",
    period: "Jul 2026",
    context: "Personal project",
    treatment: "product",
    status: {
      level: "running",
      label: "Ran locally",
      detail: "Ran against a fresh PostgreSQL database after one migration fix. Login, nearby search, live chat, notifications and the admin dashboard were exercised, and the 13 server tests pass."
    },
    summary:
      "A full-stack event discovery app. An Express 5 API with Prisma and PostgreSQL serves events, profiles, notifications, reports and blocks; Socket.IO handles per-event chat rooms. The React client shows nearby events on a Leaflet map, filtered by category and distance.",
    problem: "Small, spontaneous meetups — a group run, a coffee chat — rarely get posted anywhere people nearby would see them in time.",
    audience: "People looking for something to do nearby, and the organisers of small events.",
    features: [
      { title: "Nearby discovery", detail: "Uses browser geolocation and the Haversine formula to list events within a chosen radius, with a category filter and map markers.", evidence: "run" },
      { title: "Join and leave", detail: "Joining notifies the organiser; participant counts respect each event's maximum.", evidence: "code" },
      { title: "Real-time event chat", detail: "JWT-authenticated Socket.IO rooms per event, with chat history on join and a profanity filter on new messages.", evidence: "run" },
      { title: "Notifications", detail: "In-app notifications for joins, cancellations and deletions, with mark-as-read.", evidence: "run" },
      { title: "Safety and moderation", detail: "Report users or events, block users, and an admin dashboard to suspend users and review reports. The dashboard was opened; reporting and blocking weren't exercised.", evidence: "partial" },
      { title: "Validated API", detail: "Zod validators on every route; bcrypt password hashing; role-checked admin routes.", evidence: "code" }
    ],
    stack: [
      { group: "Frontend", items: ["React 19", "Vite", "TypeScript", "Material UI", "TanStack Query", "Zustand", "React Router", "Leaflet"] },
      { group: "Backend", items: ["Node.js", "Express 5", "Prisma 5", "PostgreSQL", "Socket.IO", "JWT", "bcrypt", "Zod"] },
      { group: "Quality", items: ["Vitest (13 server tests)", "ESLint"] }
    ],
    architecture: {
      flow: [
        { label: "React client", detail: "Map, events, chat, admin" },
        { label: "Express API", detail: "Auth, events, notifications, reports, blocks" },
        { label: "Socket.IO", detail: "Per-event rooms, JWT handshake" },
        { label: "Prisma", detail: "Typed queries and migrations" },
        { label: "PostgreSQL", detail: "7 models, Haversine distance in the service layer" }
      ],
      notes: [
        "The Vite dev server proxies /api; the socket connects to the API origin, which CORS allows.",
        "Nearby search uses Haversine distance in application code rather than PostGIS."
      ]
    },
    gallery: [
      { src: A("nearbeat", "nearby-map.webp"), alt: "NearBeat map of San Francisco with event markers and a list of nearby events with distances", caption: "Nearby events on the map, with distance and attendance (seed data in San Francisco).", frame: "desktop", width: 1800, height: 1125 },
      { src: A("nearbeat", "event-chat.webp"), alt: "Event chat showing messages from two attendees", caption: "Live event chat over Socket.IO; the last message was sent during testing.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("nearbeat", "events.webp"), alt: "Grid of event cards with categories and start times", caption: "All active events.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("nearbeat", "admin-dashboard.webp"), alt: "Admin dashboard listing users with suspend and delete actions", caption: "Admin dashboard: users, events and reports.", frame: "desktop", width: 1800, height: 1125 }
    ],
    challenges: [
      { title: "Authenticated sockets", detail: "Chat connections pass the JWT in the Socket.IO handshake so the server knows who is speaking before joining a room." },
      { title: "A migration that couldn't apply", detail: "The committed initial migration started with a UTF-8 byte-order mark, which PostgreSQL rejects as a syntax error. Removing the BOM made fresh setups work." }
    ],
    role: "Designed and built solo, from the Prisma schema and API to the React client.",
    limitations: ["Seed data is located in San Francisco, so the demo map shows events there."],
    repoUrl: "https://github.com/PawanSths/NearShare",
    planet: { style: "beacon", colors: ["#7a2e36", "#ff6b6b", "#ffd2c2"], atmosphere: "#ff9f8f", radius: 0.66, orbit: 7.5, tilt: 0.3, phase: 4.0 }
  },
  {
    slug: "transit-tracker",
    folder: "TransitTrackerLatest-main",
    name: "Transit Tracker",
    subtitle: ".NET MAUI · Android",
    tagline: "Drivers share live bus locations; riders see them on a map and follow the bus they're waiting for.",
    period: "Jul 2026",
    context: "Personal project",
    treatment: "mobile",
    status: {
      level: "not-run",
      label: "Not run",
      detail: "Needs the .NET 8 SDK, the MAUI workload and an Android emulator, none of which are installed here. A prebuilt Windows binary needs MSIX registration and the Windows App SDK runtime. Everything below was verified by reading the code."
    },
    summary:
      "A cross-platform .NET MAUI app targeting Android. Drivers start a foreground location service that writes their position to Cloud Firestore; riders see every shared bus on a Mapsui (OpenStreetMap) map, follow one bus, and save favourite routes. Admin pages verify drivers and manage users and vehicles.",
    problem: "Riders on informal bus routes usually can't tell where the next bus is or whether it's coming at all.",
    audience: "Bus riders and drivers on local routes, plus an operator who verifies drivers.",
    features: [
      { title: "Live bus map", detail: "Mapsui map with bus markers; shared locations refresh every 30 seconds and the driver's own position is sent every 20 seconds.", evidence: "code" },
      { title: "Follow a bus", detail: "Centres and zooms on one driver and tracks the distance as the bus moves.", evidence: "code" },
      { title: "Favourite route alerts", detail: "A Firestore snapshot listener raises a local notification when someone starts sharing a route the rider has favourited.", evidence: "code" },
      { title: "Route recording", detail: "Drivers can record a route as a list of points and save it as JSON.", evidence: "code" },
      { title: "Driver verification", detail: "Admin pages toggle a driver's verification status and manage users and vehicles.", evidence: "code" },
      { title: "Roles at sign-in", detail: "Firebase Auth REST sign-in, then a Firestore lookup routes users to the rider, driver or admin experience.", evidence: "code" }
    ],
    stack: [
      { group: "App", items: [".NET 8 MAUI", "C#", "XAML", "CommunityToolkit.Maui", "Mapsui", "SkiaSharp"] },
      { group: "Backend", items: ["Cloud Firestore", "Firebase Authentication", "Android foreground location service"] }
    ],
    architecture: {
      flow: [
        { label: "Driver app", detail: "Foreground location service" },
        { label: "Cloud Firestore", detail: "drivers, locations, routes, vehicles" },
        { label: "Snapshot listener", detail: "Pushes shared-route changes" },
        { label: "Rider map", detail: "Mapsui markers, follow mode, alerts" }
      ],
      notes: [
        "Platform-specific code (Android notifications and permissions) sits behind #if ANDROID blocks.",
        "The Firestore client is built from a service account embedded as an app resource."
      ]
    },
    gallery: [
      { src: A("transit-tracker", "live-location-mobile.webp"), alt: "Transit Tracker home screen on Android: an OpenStreetMap map with the user's live position and share buttons", caption: "Home: your live position on the map, with buttons to share or stop sharing it.", frame: "mobile", width: 540, height: 1110 },
      { src: A("transit-tracker", "routes-map-mobile.webp"), alt: "Routes screen on Android with a red bus marker over Kathmandu and Add Route, End Route and My Routes buttons", caption: "Routes: a shared bus on the Kathmandu map, with controls to record a route.", frame: "mobile", width: 540, height: 1110 },
      { src: A("transit-tracker", "saved-routes-mobile.webp"), alt: "Saved Routes screen listing two routes with their number of locations and delete buttons", caption: "Saved routes, each a list of recorded locations.", frame: "mobile", width: 540, height: 1110 },
      { src: A("transit-tracker", "register-mobile.webp"), alt: "Create Your Account screen with username, email, password fields and a role picker", caption: "Sign-up, where users choose their role.", frame: "mobile", width: 540, height: 1110 }
    ],
    challenges: [
      { title: "Background location on Android", detail: "Sharing has to continue with the screen off, so location updates run in an Android foreground service." },
      { title: "Keeping the map current", detail: "Two timers and a Firestore listener update markers without rebuilding the map layer every time." }
    ],
    role: "Designed and built solo.",
    limitations: [
      "Credential handling and database rules need hardening before any public release."
    ],
    repoUrl: "https://github.com/PawanSths/transistTracker",
    planet: { style: "transit", colors: ["#1b2a4a", "#3d6fb6", "#f2c14e"], atmosphere: "#7fa8ff", radius: 0.6, orbit: 9.0, tilt: 0.15, phase: 5.4 }
  },
  {
    slug: "dietapp",
    folder: "dietapp",
    name: "DietApp",
    subtitle: "Macro tracking for Nepali food",
    tagline: "A diet and macro tracker with USDA data, Nepali dishes and a PWA client, built to run on free-tier services.",
    period: "Nov 2026 · in progress",
    context: "Personal project, built with an AI coding assistant",
    treatment: "mobile",
    status: {
      level: "running",
      label: "Ran locally",
      detail: "Ran in its documented no-Redis mode against a temporary PostgreSQL database: all 9 migrations, the USDA import, 49 Nepali dishes and a demo account with 151 logs. 126 server unit tests pass."
    },
    summary:
      "A Fastify + TypeScript API on PostgreSQL with an optional Redis layer, and a React 19 PWA client. It imports USDA FoodData Central, adds Nepali dishes whose nutrition is computed from USDA ingredients, and gives each user a daily view of calories, macros, fibre, sodium and water.",
    problem: "Mainstream calorie trackers barely know dal bhat or momo, so people eating Nepali food can't log meals accurately.",
    audience: "People in Nepal tracking what they eat.",
    features: [
      { title: "Today dashboard", detail: "Calories left, protein/carb/fat rings, fibre and sodium against limits, water, and meals grouped by time of day.", evidence: "run" },
      { title: "Hybrid food search", detail: "Trigram similarity plus full-text search across 13,358 USDA foods and 49 Nepali dishes; 'dal bhat' returns the Nepali sets first.", evidence: "run" },
      { title: "Week and progress", detail: "Weekly calories by day from pre-aggregated summaries, and a progress check-in with weight trend and target suggestion.", evidence: "run" },
      { title: "Caching that survives races", detail: "Redis cache fills record a generation counter before reading Postgres and only store results if no write happened in between; one instance fills a key while others wait.", evidence: "code" },
      { title: "Partitioned meal logs", detail: "meal_logs is partitioned by month and a worker keeps future partitions created.", evidence: "run" },
      { title: "AI chat, diet plans, payments", detail: "Gemini chat and diet plans plus eSewa/Khalti premium payments exist in code. No API keys were used, so these weren't run.", evidence: "partial" }
    ],
    stack: [
      { group: "API", items: ["Node.js 22+", "TypeScript", "Fastify 5", "Kysely", "Zod", "argon2", "jose (JWT)"] },
      { group: "Data", items: ["PostgreSQL 16 (pg_trgm, FTS, partitions)", "Redis 7 + BullMQ (optional)", "PgBouncer", "USDA FoodData Central"] },
      { group: "Client", items: ["React 19", "Vite", "PWA service worker", "Playwright + axe", "Vitest", "Docker Compose", "k6"] }
    ],
    architecture: {
      flow: [
        { label: "PWA client", detail: "Served by the API, same origin for the refresh cookie" },
        { label: "Fastify API", detail: "Rate limits, auth, logs, analytics" },
        { label: "Redis (optional)", detail: "Search cache, day totals, locks, queue" },
        { label: "PostgreSQL", detail: "Hybrid search, partitioned meal_logs" },
        { label: "Summary worker", detail: "Recomputes daily and weekly summaries" }
      ],
      notes: [
        "With Redis unset and QUEUE_DRIVER=inline, caching is off and jobs run inside the API process. That's the free-hosting mode and the one used here.",
        "The refresh token lives in an httpOnly cookie; access tokens are short-lived JWTs."
      ]
    },
    metrics: [
      { value: "13,358", label: "USDA foods imported", context: "Foundation, SR Legacy and FNDDS datasets" },
      { value: "49", label: "Nepali dishes", context: "Nutrition computed from USDA ingredients" },
      { value: "126", label: "Server unit tests passing", context: "vitest, run 16 Dec 2026" }
    ],
    metricsSource: "Counts from the local import and test run on 16 Dec 2026.",
    gallery: [
      { src: A("dietapp", "today-mobile.webp"), alt: "DietApp Today screen on a phone with calories left, macro rings and water tracker", caption: "Today: calories left, macros, fibre, sodium and water.", frame: "mobile", width: 780, height: 1688 },
      { src: A("dietapp", "food-search-desktop.webp"), alt: "Add to Dinner dialog listing Nepali dishes matching dal bhat", caption: "Searching 'dal bhat' surfaces the Nepali dishes.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("dietapp", "week-mobile.webp"), alt: "Week view with daily calorie bars against a target line", caption: "Week view from pre-aggregated summaries.", frame: "mobile", width: 780, height: 1688 },
      { src: A("dietapp", "progress-mobile.webp"), alt: "Progress view with a weekly summary and target check-in", caption: "Progress check-in with a target suggestion.", frame: "mobile", width: 780, height: 1688 },
      { src: A("dietapp", "diet-plan-mobile.webp"), alt: "Diet plan form asking for district, lifestyle and budget", caption: "Diet-plan intake form.", frame: "mobile", width: 780, height: 1688 }
    ],
    challenges: [
      { title: "Free-tier limits", detail: "BullMQ's defaults would have used about ten times Upstash's free command budget at idle, so the worker was tuned for metered Redis and an inline queue mode was added." },
      { title: "Food data that fits", detail: "USDA data is large; the importer keeps only the needed nutrients and portions so the database stays within a 0.5 GB budget." }
    ],
    role: "Designed and directed the build, pairing with Claude Code.",
    limitations: [
      "Gemini chat, diet plans and payments weren't exercised without keys."
    ],
    repoUrl: "https://github.com/PawanSths/Diet_App",
    planet: { style: "harvest", colors: ["#7a4a12", "#e0a03a", "#fff1d6"], atmosphere: "#ffd38a", radius: 0.78, orbit: 10.6, tilt: 0.35, phase: 1.2 }
  },
  {
    slug: "docuflow",
    folder: "Docuflow",
    name: "DocuFlow",
    subtitle: "Local-first invoice extraction",
    tagline: "Upload an invoice; every extracted value is tied to the text it came from, checked and reviewed before export.",
    period: "Nov 2026",
    context: "Personal project, built with an AI coding assistant",
    treatment: "product",
    status: {
      level: "running",
      label: "Ran locally",
      detail: "The three bundled sample invoices, including a scanned PNG via OCR, went through the full pipeline in a separate demo database. 123 backend tests pass and the benchmark reproduced the documented numbers."
    },
    summary:
      "A FastAPI + React application that reads PDF and image invoices (PyMuPDF text with positions, pdfplumber tables, RapidOCR for scans), extracts fields and line items through a pluggable provider, finds each value's quote on the page, validates the arithmetic, and gives a reviewer a page view with evidence boxes before export.",
    problem: "Copying invoice data by hand is slow, and AI extraction you can't check is risky: a confident wrong total is worse than a blank one.",
    audience: "Small teams handling supplier invoices who can't send documents to a cloud service.",
    features: [
      { title: "Evidence for every value", detail: "Each value must come with a quote; DocuFlow finds it on the page (exact, then fuzzy ≥ 85) and flags values it can't find. Missing fields stay empty.", evidence: "run" },
      { title: "Parse, OCR, tables", detail: "Digital PDFs give text with word positions; OCR runs only on pages with almost no real text. The scanned sample took a few seconds.", evidence: "run" },
      { title: "Validation, not auto-correction", detail: "Checks line totals, subtotal, tax and grand total, plus date order, and shows problems as chips without changing values.", evidence: "run" },
      { title: "Review and export", detail: "Zoomable page, editable fields, approve/reject, correction history, and JSON/CSV export with formula-injection protection.", evidence: "code" },
      { title: "Safe uploads", detail: "PDF/PNG/JPG only, 10 MB cap, magic-byte checks, SHA-256 duplicate detection and random storage names.", evidence: "code" },
      { title: "Local LLM option", detail: "An Ollama provider uses JSON-schema-constrained output at temperature 0; Gemini is opt-in twice. Neither was run here.", evidence: "partial" }
    ],
    stack: [
      { group: "Backend", items: ["Python 3.12", "FastAPI", "Pydantic v2", "SQLAlchemy 2", "Alembic", "SQLite", "pytest (123 tests)"] },
      { group: "Documents", items: ["PyMuPDF", "pdfplumber", "RapidOCR (ONNX Runtime)", "RapidFuzz"] },
      { group: "Frontend", items: ["React 19", "TypeScript", "Vite", "Tailwind CSS v4", "TanStack Query", "React Hook Form + Zod", "Recharts"] },
      { group: "Providers", items: ["Built-in rules", "Ollama (local)", "Gemini (opt-in)"] }
    ],
    architecture: {
      flow: [
        { label: "Upload", detail: "Type, size, magic bytes, SHA-256" },
        { label: "Parse", detail: "Text + positions, tables, OCR fallback" },
        { label: "Extract", detail: "Provider returns fields and quotes" },
        { label: "Evidence", detail: "Quotes located on the page" },
        { label: "Validate", detail: "Arithmetic and date rules" },
        { label: "Review & export", detail: "Corrections logged; JSON/CSV" }
      ],
      notes: [
        "Processing runs in a one-at-a-time background worker; the UI polls each stage.",
        "The extractor's original answer is never overwritten; edits go to a correction history."
      ]
    },
    metrics: [
      { value: "93.3%", label: "Field exact match", context: "444 of 476 fields, built-in rules provider" },
      { value: "98.1%", label: "Line-item F1", context: "Precision 100%, recall 96.3%" },
      { value: "100%", label: "Amounts within ±0.01", context: "Dates 87.0%, text fields 91.3%" }
    ],
    metricsSource:
      "Re-run on 16 Dec 2026 on the project's own 30 synthetic invoices (24 digital, 6 scanned). The rules were written against these layouts, so this says little about unseen invoices.",
    gallery: [
      { src: A("docuflow", "review-evidence.webp"), alt: "Review screen with the invoice on the left, evidence boxes highlighted, and extracted fields on the right", caption: "Review screen: every highlighted box is the text a field came from.", frame: "desktop", width: 2000, height: 1250 },
      { src: A("docuflow", "dashboard.webp"), alt: "DocuFlow dashboard with document counts and a recent documents table", caption: "Dashboard after processing the three sample invoices.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("docuflow", "review-scanned-ocr.webp"), alt: "Review screen for a scanned invoice image processed with OCR", caption: "A scanned invoice, read with OCR.", frame: "desktop", width: 2000, height: 1250 },
      { src: A("docuflow", "analytics.webp"), alt: "Analytics page with benchmark accuracy per field", caption: "Analytics: benchmark accuracy per field.", frame: "desktop", width: 1800, height: 1125 }
    ],
    challenges: [
      { title: "Catching made-up values", detail: "Quote matching turns hallucinations into visible UNSUPPORTED_VALUE flags before a person approves anything." },
      { title: "CPU-only LLMs", detail: "Ollama's default 4k context is too small on CPU, so the context size is set explicitly and documents that don't fit are refused rather than truncated." }
    ],
    role: "Planned the product and pipeline, then built it phase by phase with an AI coding assistant, keeping learning notes for each phase.",
    limitations: [
      "The built-in rules mistake the buyer for the supplier on the 'modern' layout. The review screen catches it, but it's a real error."
    ],
    repoUrl: "https://github.com/PawanSths/DocuFlow",
    planet: { style: "paper", colors: ["#d9dee6", "#9fb4cc", "#38bdf8"], atmosphere: "#bfe6ff", radius: 0.7, orbit: 12.1, tilt: 0.25, phase: 3.3 }
  },
  {
    slug: "financial-text-intelligence",
    folder: "Financial-text-intelligence",
    name: "Financial Text Intelligence",
    subtitle: "Sentiment models + market dashboard",
    tagline: "From a TF-IDF baseline to a fine-tuned DistilRoBERTa, plus a dashboard that puts model sentiment next to NVIDIA's price.",
    period: "Nov 2026",
    context: "Personal project, built with an AI coding assistant",
    treatment: "research",
    status: {
      level: "running",
      label: "Ran locally",
      detail: "The Streamlit dashboard ran, and the fine-tuned model was re-scored here: 87.44% / macro-F1 0.8456 on the 2,388-row test set, exactly as documented."
    },
    summary:
      "A three-class (bearish, bullish, neutral) sentiment classifier for financial tweets, built up from a majority-class baseline through TF-IDF logistic regression and zero-shot FinBERT to a fine-tuned DistilRoBERTa. The model then scored 3,124 NVIDIA analyst-rating headlines, shown in a Streamlit dashboard against split-adjusted prices from 2011 to 2020.",
    problem: "Is an off-the-shelf 'finance BERT' good enough for short, messy financial tweets, or does in-domain fine-tuning matter?",
    audience: "Anyone evaluating NLP models for financial text, and recruiters reading the method.",
    features: [
      { title: "Honest baselines", detail: "A majority-class baseline (64.7% accuracy) shows why macro-F1 is the metric that matters with 65% neutral data.", evidence: "code" },
      { title: "Why FinBERT lost", detail: "Zero-shot FinBERT scored below TF-IDF + LR; scoring raw text ruled out preprocessing as the cause, pointing to domain mismatch.", evidence: "code" },
      { title: "Pinned evaluation split", detail: "The exact 1,432 validation rows are saved as row IDs, so comparisons don't depend on library versions.", evidence: "run" },
      { title: "Market dashboard", detail: "Five tabs: price vs sentiment, sentiment mix, headline activity, daily data and method, with date and minimum-headline filters.", evidence: "run" },
      { title: "Missing isn't zero", detail: "Days without headlines stay blank instead of being filled as neutral, and averages skip them.", evidence: "run" }
    ],
    stack: [
      { group: "Modelling", items: ["Python", "PyTorch", "Hugging Face Transformers", "DistilRoBERTa", "FinBERT (benchmark)", "scikit-learn", "ftfy", "Jupyter notebooks"] },
      { group: "Dashboard", items: ["Streamlit", "Plotly", "pandas"] },
      { group: "Data", items: ["Twitter financial news sentiment (HF)", "Yahoo Finance (yfinance)", "Analyst-rating headlines"] }
    ],
    architecture: {
      flow: [
        { label: "Tweets", detail: "9,543 train / 2,388 test rows" },
        { label: "Cleaning", detail: "URL/USER tokens, mojibake repair" },
        { label: "Models", detail: "Baselines → FinBERT → DistilRoBERTa" },
        { label: "Headline scoring", detail: "P(bullish) − P(bearish) per headline" },
        { label: "Dashboard", detail: "Joined to the next NYSE session close" }
      ],
      notes: [
        "Headlines are aligned to the first NYSE session close at or after publication.",
        "The dashboard reads one pre-aggregated CSV and loads no model at runtime."
      ]
    },
    metrics: [
      { value: "0.846", label: "Macro-F1, DistilRoBERTa", context: "87.44% accuracy on the 2,388-row held-out test set" },
      { value: "0.828", label: "Macro-F1 on the pinned split", context: "86.17% accuracy; same 1,432 rows as the baselines" },
      { value: "0.738", label: "Best baseline macro-F1", context: "TF-IDF + logistic regression, balanced weights" }
    ],
    metricsSource:
      "Fine-tuned model re-scored locally on 16 Dec 2026. Baseline and FinBERT figures come from the results CSVs in the repository.",
    gallery: [
      { src: A("financial-text-intelligence", "dashboard-overview.webp"), alt: "Financial Market Intelligence dashboard with headline counts and NVDA price against daily sentiment", caption: "Dashboard overview: NVDA price against daily mean sentiment.", frame: "desktop", width: 1800, height: 1125 },
      { src: A("financial-text-intelligence", "confusion-matrices-baselines.webp"), alt: "Confusion matrices for the baseline models", caption: "Baseline confusion matrices from the repository's results.", frame: "figure", width: 1800, height: 588 },
      { src: A("financial-text-intelligence", "sentiment-share-over-time.webp"), alt: "Stacked area of monthly sentiment share and scatter of daily mean sentiment", caption: "Sentiment mix over time.", frame: "figure", width: 720, height: 701 },
      { src: A("financial-text-intelligence", "method-tab.webp"), alt: "Method tab with model selection and evaluation tables", caption: "The dashboard's own method notes.", frame: "desktop", width: 1800, height: 1125 }
    ],
    challenges: [
      { title: "The obvious model wasn't best", detail: "FinBERT was trained on analyst prose, and this data is tweets. It labelled 250 of 927 neutral rows as bearish or bullish." },
      { title: "Messy text", detail: "18% of rows are truncated tweets and some have double-encoded UTF-8. ftfy fixes most of it; orphaned bytes are removed." }
    ],
    role: "Ran the analysis and modelling, and built the dashboard, with Claude Code as a pair programmer (some commits are co-authored).",
    limitations: [
      "The scores are for tweets. Sentiment on the analyst headlines in the dashboard has no labels, so its accuracy is unmeasured.",
      "The main README's comparison table mixes the 1,432-row validation set with the 2,388-row test set for the transformer row."
    ],
    repoUrl: "https://github.com/PawanSths/financial-market-intelligence",
    planet: { style: "banded", colors: ["#3a4a5c", "#c75b5b", "#3fbf8f"], atmosphere: "#9fb7d6", radius: 1.0, orbit: 13.8, tilt: 0.5, phase: 0.8 }
  },
  {
    slug: "crash-lab",
    folder: "Robloxgames",
    name: "Crash Lab",
    subtitle: "Roblox · Build, Launch, Survive",
    tagline: "A multiplayer physics game: bolt parts onto a chassis in 60 seconds, then launch it into a random challenge.",
    period: "Dec 2026",
    context: "Personal project, built with an AI coding assistant",
    treatment: "game",
    status: {
      level: "partial",
      label: "Built and tested",
      detail: "Rojo build, strict Luau type analysis and all 46 unit tests pass here. Roblox Studio needed an update that failed to relaunch, so it couldn't be playtested this time; the images are the project's own in-game captures."
    },
    summary:
      "A Roblox game written in strictly typed Luau and synced with Rojo. Up to eight players build machines on a grid around a ragdoll crash-test dummy, then everything launches with real physics into one of five challenges under a random lab condition. The server validates every build request, scores runs and pays rewards.",
    problem: "A short, replayable round loop where creativity and physics matter more than grinding or paid power.",
    audience: "Roblox players, especially groups of friends.",
    features: [
      { title: "Five challenges", detail: "Longshot, Bullseye, Gauntlet (with checkpoints), Crash Test and Hoops, shuffled each round.", evidence: "code" },
      { title: "Lab conditions", detail: "Five random conditions such as low gravity, hurricane and Moon Base.", evidence: "code" },
      { title: "Server-authoritative building", detail: "The same BuildRules module validates placement on the server and draws the client ghost; requests are rate-limited.", evidence: "code" },
      { title: "Progression without pressure", detail: "Lab Rank 1–50, cosmetic unlocks, daily missions, round awards and saved machines. No paid random rewards or paid power.", evidence: "code" },
      { title: "Social loop", detail: "Funniest-crash vote with replay, friend rooms with codes, weekly and all-time leaderboards.", evidence: "code" },
      { title: "Generated world", detail: "The lobby, plots, arenas and lighting are all built by code at server start, with no toolbox models.", evidence: "code" }
    ],
    stack: [
      { group: "Game", items: ["Luau (strict)", "Roblox engine physics", "DataStore (separate dev stores)"] },
      { group: "Tooling", items: ["Rojo 7.7", "Rokit", "luau-lsp", "Lune (46 unit tests)"] }
    ],
    architecture: {
      flow: [
        { label: "Bootstrap", detail: "Starts services in order" },
        { label: "Round service", detail: "Intermission → build → launch → results" },
        { label: "Build & Launch", detail: "Validated placement, physics launch" },
        { label: "Challenge & Scoring", detail: "Per-challenge contracts, server scoring" },
        { label: "Data & Rewards", detail: "Profiles, ranks, leaderboards" }
      ],
      notes: [
        "Shared modules (config, build rules, machine stats) run on both server and client.",
        "19 RemoteEvents are declared in the Rojo project file, so the network surface is listed in one place."
      ]
    },
    metrics: [
      { value: "46/46", label: "Unit tests passing", context: "Lune, run 16 Dec 2026" },
      { value: "~10k", label: "Lines of Luau", context: "src/ only" },
      { value: "8", label: "Players per server", context: "Each with their own build plot" }
    ],
    metricsSource: "Test run and line count from the local repository on 16 Dec 2026.",
    gallery: [
      { src: A("crash-lab", "thumbnail-in-game.webp"), alt: "Crash Lab thumbnail: machines with crash-test dummies flying over the lab deck at night", caption: "Listing thumbnail made from an in-game capture (title text added).", frame: "figure", width: 1920, height: 1080 },
      { src: A("crash-lab", "icon-in-game.webp"), alt: "Crash Lab game icon", caption: "Game icon from an in-game capture.", frame: "asset", width: 512, height: 512 }
    ],
    challenges: [
      { title: "Never trust the client", detail: "Placement, aiming and votes are requests the server validates and rate-limits; the client only shows a ghost preview." },
      { title: "Testing a physics game", detail: "Pure logic is unit-tested in Lune against the real modules; physics was tested in Studio across every challenge-and-condition combination and with 2 and 4 clients." }
    ],
    role: "Designed the game and directed the build with Claude Code (commits are co-authored), including Studio test runs.",
    limitations: [
      "Not published yet; mobile, saving, rooms and 8 real clients still need a private test.",
      "No public repository."
    ],
    planet: { style: "lunar", colors: ["#2b2f45", "#8d93a8", "#ffd23f"], atmosphere: "#c9d1ff", radius: 0.5, orbit: 15.4, tilt: 0.1, phase: 2.7 }
  }
];

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export const evidenceLabel: Record<Evidence, string> = {
  run: "Seen running",
  code: "Verified in code",
  partial: "In code, not run"
};

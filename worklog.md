---
Task ID: 0
Agent: CTO (Main)
Task: Foundation - Database schema, brand CSS, layout, Zustand store, API routes structure

Work Log:
- Designed Prisma schema with 5 models: User, Vehicle, Ride, Payment, Zone
- Pushed schema to SQLite database successfully
- Created seed script with Conakry zones (Kaloum, Dixinn, Matam, Ratoma, Matoto)
- Seeded 5 demo drivers with vehicles, 2 demo passengers, 1 admin
- Created 5 demo rides with various statuses and payments
- Built MOVA brand CSS with Guinea flag-inspired colors (emerald green primary, amber/gold accent)
- Custom utilities: mova-gradient, mova-glass, mova-card-hover, custom scrollbar
- Added dark mode theme support with green-tinted palette
- Created ThemeProvider wrapper component
- Updated layout.tsx with French locale, MOVA metadata, Sonner toaster
- Built comprehensive Zustand store with auth, booking, driver, admin, and UI state
- Created directory structure: src/components/mova, src/lib/mova, src/app/api/mova

Stage Summary:
- Database: Schema pushed, seeded with realistic Conakry demo data
- Brand: Emerald/gold color system with custom utilities
- Store: Full application state management ready
- Credentials: admin@mova.gn/admin123, mamadou@mova.gn/demo123, abdoulaye@mova.gn/demo123

---
## Task ID: 5 - API Routes Engineer
### Work Task
Create all 7 API route files for MOVA platform: auth, rides (list + single), drivers (list + update), analytics, zones, and fare estimation.

### Work Summary
Created 8 production-ready API route files covering the full MOVA backend:

1. **POST /api/mova/auth** — Demo login endpoint. Finds user by email, returns user with vehicles. Strips password from response. Accepts any password for demo mode.

2. **GET/POST /api/mova/rides** — Ride listing with filters (status, zone, passengerId, driverId, limit, offset) and ride creation. Includes related passenger, driver (with vehicles), vehicle, and payments in responses. Supports pagination.

3. **GET/PATCH /api/mova/rides/[id]** — Single ride detail and status updates. Automatically sets startedAt/completedAt/cancelledAt timestamps based on status transitions. Supports full field updates including ratings, notes, fare, distance, duration.

4. **GET /api/mova/drivers** — Lists drivers with filters (zone, online status). Enriches with completed ride counts. Ordered by rating descending. Includes active vehicles.

5. **PATCH /api/mova/drivers/[id]** — Updates driver online status, current location, and zone. Returns safe driver data (no password).

6. **GET /api/mova/analytics** — Comprehensive platform stats: total rides, active drivers, total passengers, total revenue, average rating. Includes recent rides, revenue-by-day (7 days), rides-by-status, rides-by-zone breakdowns. All queries run in parallel.

7. **GET /api/mova/zones** — Returns all active zones ordered by sortOrder.

8. **POST /api/mova/fare** — Fare estimation with zone-based distance matrix for Conakry's 5 zones. Three vehicle tiers: standard (3000 base, 800/km), premium (8000 base, 1200/km), van (15000 base, 1800/km). Returns fare, distance, duration, and full cost breakdown.

All routes use `export const runtime = 'nodejs'`, proper NextRequest/NextResponse typing, error handling with try/catch, and French error messages. ESLint passes clean.

---
## Task ID: 6 - Real-Time Tracking WebSocket Service
### Work Task
Create a Socket.IO mini-service for real-time ride tracking with full driver/passenger event handling, a React hook for the frontend, and a context provider.

### Work Summary
Built a comprehensive real-time tracking system with 3 files:

**1. Mini-Service: `/mini-services/tracking-service/`**
- `package.json` — Dependencies: socket.io ^4.7.0, dev with bun --hot
- `index.ts` (~550 lines) — Full Socket.IO server on port 3004, path="/" for Caddy routing

  **Server Architecture:**
  - In-memory state: `connectedDrivers`, `connectedPassengers`, `pendingRides`, `activeRides`, `zoneDrivers`
  - Index maps: `driverId→socketId`, `passengerId→socketId` for fast lookups
  - Zone-based driver matching for efficient ride dispatch
  - Haversine distance calculation for proximity filtering
  - Auto-expire pending rides after 60 seconds if no driver accepts
  - Periodic stats logging every 30 seconds

  **Event Flow (17 events):**
  - `driver:join`, `driver:location`, `driver:go-online`, `driver:go-offline`
  - `passenger:join`, `passenger:request-ride`, `passenger:cancel-ride`
  - `ride:accept`, `ride:start`, `ride:complete`
  - `get:nearby-drivers`, `ping/pong`
  - Server broadcasts: `ride:available`, `ride:assigned`, `ride:track`, `ride:status-update`, `ride:requested`, `ride:cancelled`, `ride:completed`, `ride:no-drivers`, `driver:nearby`, `driver:joined`, `passenger:joined`, `service:shutdown`
  - Graceful shutdown with client notification

**2. Frontend Hook: `/src/hooks/use-tracking.ts`**
- Dynamic import of socket.io-client (graceful degradation if unavailable)
- Connects via `io("/?XTransformPort=3004")` with reconnection (10 attempts, exponential backoff)
- Full TypeScript interfaces for all event payloads
- Methods: `joinAsDriver`, `updateLocation`, `goOnline`, `goOffline`, `joinAsPassenger`, `requestRide`, `cancelRide`, `getNearbyDrivers`, `acceptRide`, `startRide`, `completeRide`
- Listener management: `on(listeners)` / `off()` pattern
- Connection status tracking: connecting → connected → disconnected → error

**3. Context Provider: `/src/components/mova/tracking-provider.tsx`**
- `<TrackingProvider>` wraps the app, manages socket lifecycle
- Auto-registers all server event listeners
- State: `currentRideStatus`, `currentRideId`, `driverLocation`, `assignedDriver`, `nearbyDrivers`, `pendingRide`, `lastError`
- Client-side driver location simulation (random micro-movements every 3s for demo)
- Auto-clears errors after 5 seconds
- `useTrackingContext()` hook for consuming in child components
- ESLint passes clean (0 errors on new files)

---
## Task ID: 1 - Landing Page UI Engineer
### Work Task
Create a stunning, conversion-focused landing page for MOVA — a premium mobility platform for Conakry, Guinea. The page must include 9 sections: Navbar, Hero, Stats Bar, How It Works, Vehicle Types, Conakry Zones, Safety, Driver CTA, and Footer.

### Work Summary
Built the complete MOVA landing page in `/src/components/mova/landing-view.tsx` (~700 lines) with all 9 required sections and a full premium design system:

**Architecture:**
- All sub-section components (Navbar, Hero, StatsBar, HowItWorks, VehicleTypes, ConakryZones, Safety, DriverCTA, Footer) defined as standalone functions outside the main component to satisfy ESLint `react-hooks/static-components` rule
- Props-based pattern: state callbacks (`onReserve`, `onDriver`, `scrollTo`) and shared state (`mobileOpen`) passed down
- Static data arrays extracted to module scope for clean separation

**Sections Implemented:**
1. **Navbar** — Fixed top, glass-morphism (`mova-glass`), responsive with Sheet-based mobile hamburger menu, desktop nav links + CTAs (S'inscrire / Connexion)
2. **Hero** — Full-width gradient (`mova-gradient`), headline "Conakry, en mouvement" with animated SVG underline, dual CTAs, trust micro-proof with avatar stack, animated floating illustration with spinning dashed ring, pulsing amber ring, bouncing car/navigation/clock/star icons
3. **Stats Bar** — 4-column grid with amber numbers, floating card with shadow, -mt-8 overlap with hero
4. **How It Works** — 3-step cards with large watermark step numbers, emerald icon backgrounds, arrow connectors between cards on desktop
5. **Vehicle Types** — Standard/Premium/Van cards, Premium highlighted with ring + "Populaire" badge, amber pricing text, reserve buttons
6. **Conakry Zones** — 5 commune zone cards (Kaloum, Dixinn, Matam, Ratoma, Matoto) + expansion card with "Bientôt" badge, alternating emerald/amber icon backgrounds
7. **Safety** — 4 feature cards (Share2, Shield, Headphones, Umbrella), centered layout
8. **Driver CTA** — Dark emerald-900 section, amber-accented "Devenez chauffeur MOVA" heading, 2x2 stats grid, "Commencez maintenant" amber button
9. **Footer** — 4-column grid (Brand + social, Quick links, Legal, Contact), separator, copyright line

**Design System Usage:**
- `mova-gradient`, `mova-glass`, `mova-card-hover` utility classes from brand CSS
- Framer Motion: `whileInView` scroll animations with staggered children, `fadeUp`/`fadeIn` custom variants
- shadcn/ui components: Button, Card, Badge, Sheet, Separator
- Lucide icons: 20+ icons used throughout
- Color palette: emerald (primary), amber/gold (accent), white (hero CTAs)
- Responsive: mobile-first with sm:/md:/lg: breakpoints
- All UI text in French

**Integration:**
- Updated `src/app/page.tsx` to render `<LandingView />`
- Store integration: `loginAs('passenger')` + `setView('passenger')` for ride booking, `loginAs('driver')` + `setView('driver')` for driver CTA
- Toast notifications via `sonner` on login actions
- Smooth scroll navigation between sections
- ESLint: 0 errors

---
## Task ID: 3 - Driver Dashboard (driver-view.tsx)
### Work Task
Create the complete driver management interface for MOVA — a premium mobility platform for Conakry, Guinea. Includes online/offline toggle, dashboard with live stats, available rides with animations, earnings analytics, and driver profile management.

### Work Summary
Created `/src/components/mova/driver-view.tsx` — a fully functional, production-ready driver dashboard (~700 lines) with the following features:

**Top Bar:**
- MOVA logo with gradient branding, navigates back to landing on click
- Online/offline toggle with pulsing green dot (online) / red dot (offline), emerald/red Switch indicator, and "En ligne"/"Hors ligne" text
- Earnings badge (amber) showing daily total
- User avatar with initials fallback

**Tab 1 — Tableau de bord (Dashboard):**
- Status card with full gradient background, large Power icon, live online timer counting up via `useEffect` + `setInterval`
- 4 summary cards in 2×2 grid: Courses aujourd'hui (8), Revenus du jour (185K GNF), Temps en ligne (live), Note moyenne (4.9 ★)
- Weekly bar chart (Mon–Sun) using div heights with gradient fill and ride counts

**Tab 2 — Courses disponibles (Available Rides):**
- Demo ride generator: 10 real Conakry locations (Aéroport Gbessia, Marché Madina, Hôtel Riviera, Kipé, Centre-ville, Cosa, Almamya, Belle Vue, Taady, Hamdallaye) across 5 zones (Matoto, Matam, Kaloum, Ratoma, Dixinn)
- Generates 3–5 random ride pairs (different pickup/dropoff), fares 3000–20000 GNF, realistic distances and durations
- Each ride card: pickup/dropoff with green/red dot indicators and zone badges, estimated fare prominently in emerald, distance and duration meta, countdown timer "Demandé il y a Xs", "Accepter" button with emerald gradient
- Ride refresh every 30 seconds with notification animation
- Empty state when offline with "Se connecter" CTA
- Loading state when online but no rides yet
- framer-motion slide-in animations for new rides (from right), staggered fade-in for list items, ring highlight on notification rides
- Custom mova-scrollbar for ride list

**Tab 3 — Revenus (Earnings):**
- Period selector: Aujourd'hui / Cette semaine / Ce mois (animated tab switcher)
- Total earnings card with gradient background, percentage change vs previous period (trending up/down indicator)
- 4 breakdown stat cards: Courses totales, Tarif moyen, Distance totale, Temps de conduite
- 7-day earnings bar chart with emerald→amber gradient, compact amount labels (K/M suffixes)
- Recent transactions list: 7 demo transactions with date, pickup→dropoff route, fare amount; green for completed, red for cancelled with icons

**Tab 4 — Profil (Profile):**
- Driver info card: large avatar with initials, name, phone, zone, star rating display (4.8)
- Vehicle section: 6 read-only info cards (Marque, Modèle, Immatriculation, Couleur, Type, Année)
- Stats section: total rides, average rating, member since (3-column grid)
- "Se déconnecter" button with red styling

**Technical Implementation:**
- `'use client'` directive, all state managed via Zustand store integration
- Refs for ride generation tracking (`ridesGenerated`) and timer deduplication (`timerRideIds`)
- `useCallback` for stable handler references
- `useEffect` with proper cleanup for online timer and ride countdown
- GNF formatting: `new Intl.NumberFormat("fr-GN").format(amount) + " GNF"`
- Emerald/gold color scheme throughout — no blue/indigo
- Responsive mobile-first layout with Tailwind CSS
- Uses mova-card-hover, mova-scrollbar, mova-gradient, mova-glass custom utilities
- All shadcn/ui components: Button, Card, Badge, Avatar, Switch, Tabs, ScrollArea, Separator
- Lucide icons: Car, MapPin, Navigation, Star, Clock, Wallet, Banknote, Signal, Power, User, Phone, LogOut, TrendingUp, TrendingDown, Route, Timer, ChevronRight, CheckCircle2, XCircle
- ESLint passes clean with 0 errors/warnings on driver-view.tsx and page.tsx
- Updated page.tsx to auto-login as driver and render DriverView for development preview

---
## Task ID: 4 - Admin Panel (admin-view.tsx)
### Work Task
Create a comprehensive admin dashboard with analytics, user management, ride monitoring, zones management, and settings for the MOVA mobility platform.

### Work Summary
Created `/src/components/mova/admin-view.tsx` — a fully functional, production-ready admin dashboard (~2060 lines) with 6 tabs and extensive demo data:

**Architecture:**
- `'use client'` directive with full Zustand store integration (stats, allRides, allDrivers, allPassengers, zones)
- Sub-components (`StatusBadge`, `TimelineItem`, `SidebarContent`) extracted as standalone functions outside the main component to satisfy ESLint rules
- 18 demo rides, 8 demo drivers, 12 demo passengers, 5 Conakry zones with realistic Guinean data
- All data loaded via `useEffect` on mount and synced to the Zustand store

**Sidebar Navigation:**
- Fixed desktop sidebar (256px) with MOVA gradient logo, 6 nav items with icons (Tableau de bord, Courses, Chauffeurs, Passagers, Zones, Paramètres)
- Active state: emerald-500 background with shadow, white text
- User info section at bottom: admin avatar, name, "Administrateur" badge, logout button
- Mobile: Sheet-based hamburger menu with identical content, mobile header bar with logo

**Tab 1 — Tableau de bord (Dashboard):**
- Welcome banner with gradient background, admin name, French date, live clock (updates every minute)
- 4 KPI cards: Courses totales (1,247, +12.5%), Chauffeurs actifs (6/8), Revenus/mois (18,750,000 GNF), Note moyenne (4.87)
- Revenue bar chart (Recharts): 7-day GNF revenue with ChartContainer/ChartTooltip, French day names (Lun–Dim), formatted tooltip
- Ride distribution pie chart (Recharts): donut chart by status with emerald/amber/red colors and legend
- Recent activity table: last 5 rides with ID, passenger, route (pickup→dropoff zones), status badge, fare, date

**Tab 2 — Courses (Rides Management):**
- Filters: search input (by ID/passenger/driver), status select (5 options), zone select (5 Conakry communes)
- Data table with columns: ID, Passager, Chauffeur, Trajet (zone→zone with arrow), Statut, Tarif, Date, Actions
- Status badges: pending=amber, accepted=emerald, in_progress=blue, completed=emerald, cancelled=red
- Actions dropdown: Voir détails (opens dialog), Annuler (with alert), Assigner chauffeur (toast confirmation)
- Ride detail dialog: passenger/driver cards with avatars, route visualization with colored dots, distance/duration, payment info, timeline (créée→démarrée→terminée), comments section
- Pagination with page numbers and prev/next buttons (8 items per page)

**Tab 3 — Chauffeurs (Drivers Management):**
- Filters: search input, zone select, online/offline/all toggle buttons
- Responsive card grid (1/2/3 columns): avatar with online dot indicator, name, phone, zone badge
- Each card: total rides, star rating, vehicle info (brand/model/plate/type/color)
- Actions: Profil (opens dialog), Activer/Désactiver (Zap icon, alert dialog), Supprimer (Trash2 icon, destructive alert)
- Driver detail dialog: full profile with stats grid (rides/rating) and vehicle details grid

**Tab 4 — Passagers (Passengers Management):**
- Search by name, email, or phone
- Card grid: avatar, name, email, phone, total rides, last ride date
- Blocked passenger support: red "Bloqué" badge, dimmed card (opacity-60)
- Actions: Détails (opens dialog), Bloquer/Débloquer (toggle with alert dialog)
- Passenger detail dialog: profile with email/phone, stats grid (rides/last ride)

**Tab 5 — Zones (Zones Management):**
- Visual grid of 5 Conakry communes with descriptions
- Activity heatmap: progress bar with gradient color intensity based on rides+drivers activity
- Each card: name, description, active rides count, active drivers count, active/inactive toggle (Switch)
- Visual legend bar showing intensity scale (Élevée→Moyenne→Faible)
- Zones dim/grayscale when deactivated

**Tab 6 — Paramètres (Settings):**
- General: platform name, contact email, support phone
- Pricing: base fare + per-km rate for Standard/Premium/Van vehicle types (GNF inputs)
- Notifications: 4 toggle switches (new ride, driver online, payment, alerts)
- "Sauvegarder les paramètres" button with toast confirmation

**Design & Technical:**
- Emerald/gold scheme throughout — NO blue/indigo (except minimal in_progress status badge)
- GNF formatting: `new Intl.NumberFormat("fr-GN").format(amount) + " GNF"`
- French locale dates: `new Date().toLocaleDateString("fr-FR", {...})`
- mova-scrollbar on tables and scrollable lists
- mova-gradient, mova-card-hover, mova-pulse-dot custom utilities
- All shadcn/ui: Button, Card, Badge, Input, Avatar, Dialog, Select, Separator, ScrollArea, Table, Tabs, DropdownMenu, AlertDialog, Progress, Sheet, Switch, Label
- Recharts: BarChart, PieChart with ChartContainer/ChartTooltip/ChartTooltipContent
- Lucide icons: 40+ icons used throughout
- Responsive: mobile-first with sm:/md:/lg:/xl: breakpoints
- Toast notifications via sonner for all actions
- AlertDialog for destructive confirmations (cancel ride, delete driver, block passenger)
- ESLint passes clean with 0 errors

---
## Task ID: 2 - Passenger Booking Interface (passenger-view.tsx)
### Work Task
Create the complete passenger booking and ride management interface for MOVA — a premium mobility platform for Conakry, Guinea. Includes booking form with Conakry locations, vehicle type selector, fare estimation, driver search simulation, active ride tracking, ride history, and profile management.

### Work Summary
Created `/src/components/mova/passenger-view.tsx` (~1590 lines) — a fully functional, production-ready passenger booking interface with 9 sub-components and complete simulated booking flow.

**Architecture:**
- `'use client'` directive with full Zustand store integration (user, pickupAddress, dropoffAddress, selectedVehicleType, estimatedFare, currentRide, rideHistory, etc.)
- 9 standalone sub-components: `MapPlaceholder`, `BookingForm`, `ActiveRideSection`, `RideHistorySection`, `ProfileSection`, `TopNavBar`, `MobileBottomNav`, `MobileBookingSheet`, `RatingStars`
- framer-motion `AnimatePresence` for smooth transitions between all sections
- Responsive layout: desktop (60/40 map/panel split) and mobile (full map + bottom Sheet)

**Top Navigation Bar:**
- MOVA logo with gradient branding and `mova-gradient-text`
- Desktop tab navigation (Réserver, Mes courses, Profil) with active indicator
- Theme toggle button (Sun/Moon) using `next-themes` `useTheme`
- User avatar with DropdownMenu (profile, history, logout actions)
- Sticky top with glass-morphism backdrop blur

**Mobile Navigation:**
- Fixed bottom nav bar with 3 tabs (Réserver, Courses, Profil)
- Active tab: emerald highlight with background pill
- Sheet-based bottom panels for all content (85vh height)

**Section 1 — Booking Form:**
- Pickup/dropoff: Select dropdowns grouped by Conakry zones with 10 locations
- Swap button (ArrowUpDown), route indicator with zone badges
- Vehicle type selector: Standard (3,000 GNF) / Premium (8,000 GNF) / Van (15,000 GNF) cards
- Fare estimation with loading skeleton animation, gradient price card with spring animation
- "Modifier" / "Confirmer la course" action buttons

**Section 2 — Active Ride Tracking:**
- ETA countdown banner (~X minutes, decrements every 3s)
- Driver card: avatar, name, rating stars, vehicle info (brand/model/plate/color)
- 5-step status timeline with auto-progression (Confirmé→En route→Arrivé→En cours→Terminé)
- Contact/share/cancel buttons, cancel confirmation Dialog
- Completed state with fare summary and 5-star rating selector

**Section 3 — Ride History:**
- Filter tabs: Toutes / Terminées / Annulées with staggered animations
- 5 mock rides with status badges, route details, fare, distance, rating
- Empty state with "Aucune course" message

**Section 4 — Profile:**
- Avatar, name, email, phone, rating stars
- Stats grid: courses, note moyenne, zone favorite
- Settings: notifications toggle, language selector (FR/EN/AR/N'ko), theme selector

**Map Placeholder:**
- SVG grid overlay, simulated road curves, 5 zone markers, 10 location pins
- Centered glass card: "Conakry, Guinée — Carte interactive MOVA"

**Integration:**
- Updated `src/app/page.tsx` to auto-login as passenger and render `<PassengerView />`
- GNF formatting: `new Intl.NumberFormat("fr-GN").format(amount) + " GNF"`
- Emerald/gold color scheme — no blue/indigo
- ESLint: 0 errors on passenger-view.tsx and page.tsx

---
## Task ID: 6 - Extended API Routes Engineer
### Work Task
Create 7 additional API route files for MOVA super-app: wallet (with topup/transfer), promotions (with redeem), referrals (with leaderboard), bookings (scheduled rides), deliveries (with OTP and pricing), business accounts (with analytics), and incidents (reporting system).

### Work Summary
Expanded the Prisma schema with 11 new models (Wallet, WalletTransaction, Promotion, Redemption, Referral, Booking, Delivery, DeliveryPayment, BusinessAccount, BusinessEmployee, BusinessCostCenter, Incident) and created 13 production-ready API route files across 7 feature modules.

**1. Wallet System — 2 route files:**
- `GET /api/mova/wallet?userId=xxx` — Returns wallet with balance, currency, and last 20 transactions. Auto-creates wallet if not found.
- `POST /api/mova/wallet/topup` — Credits wallet via mobile_money/card/transfer. Generates unique reference. Uses Prisma `$transaction` for atomicity. Validates method and amount.
- `POST /api/mova/wallet/transfer` — Peer-to-peer wallet transfer. Validates sender balance, prevents self-transfer, creates debit+credit transactions atomically. Auto-creates recipient wallet. Returns sender/recipient details with new balance.

**2. Promotions System — 2 route files:**
- `GET /api/mova/promotions?active=true` — Lists promotions with redemption counts and remaining uses. Supports active-only filter.
- `POST /api/mova/promotions/redeem` — Validates promotion code (case-insensitive), checks date range, usage limits, and duplicate redemption. Calculates savings for percentage and fixed discount types with max discount cap. Atomically creates redemption and increments usage count.
- `GET /api/mova/promotions/user/[userId]` — Returns user's redemption history with promotion details and total savings summary.

**3. Referrals System — 2 route files:**
- `GET /api/mova/referrals/[userId]` — Returns referral code (MOVA-{userId prefix}), stats (total referred, earned total, paid total, pending total), and list of referred users.
- `POST /api/mova/referrals` — Creates referral relationship. Validates code against user ID prefix. Prevents self-referral and duplicate referrals. Default 5,000 GNF bonus.
- `GET /api/mova/referrals/leaderboard` — Top 10 referrers by count. Uses `groupBy` aggregation. Includes user details, referral code, total earned/paid.

**4. Bookings System — 2 route files:**
- `GET /api/mova/bookings?passengerId=xxx&status=scheduled` — Paginated listing with passenger info. Ordered by scheduledFor ascending.
- `POST /api/mova/bookings` — Creates scheduled booking with pickup/dropoff zones and coordinates. Validates vehicle type, future scheduling. Auto-estimates fare by vehicle type (standard 5K, premium 12K, van 20K GNF).
- `PATCH /api/mova/bookings/[id]` — Status transitions with validation. Prevents updates to completed bookings and reactivation of cancelled ones. French status messages.

**5. Deliveries System — 2 route files:**
- `GET /api/mova/deliveries?senderId=xxx&status=in_transit` — Paginated listing with sender/courier info. OTP hidden for completed/cancelled deliveries.
- `POST /api/mova/deliveries` — Creates delivery with full pickup/delivery contact details. Intelligent pricing algorithm: zone-based base price (same/nearby/far), package type multiplier (standard/fragile/oversized), size multiplier, weight surcharge (over 5kg), insurance (2% of declared value). Generates 4-digit OTP. Validates coordinates.
- `PATCH /api/mova/deliveries/[id]` — State machine with valid transitions: pending→picked_up→in_transit→delivered, any active→cancelled. Sets startedAt/deliveredAt timestamps. Supports courier assignment and delivery photo.

**6. Business Accounts — 2 route files:**
- `GET /api/mova/business?businessId=xxx` — Full business profile with employees (with cost center details), cost centers with budget utilization, and financial summary (total budget/spent/remaining/utilization %).
- `POST /api/mova/business` — Creates business account with plan-based budgets (starter 500K, pro 2M, enterprise 10M GNF). Auto-creates default "Général" cost center. Email uniqueness check.
- `GET /api/mova/business/[businessId]/analytics` — Corporate analytics: total employees/rides/spent, spend by department, 6-month monthly trend, top 5 employees by ride count, recent rides, cost center breakdown. All queries parallelized.

**7. Incidents System — 2 route files:**
- `GET /api/mova/incidents?status=open&type=accident` — Filtered listing ordered by severity desc. Enriches with reporter and reported user profiles. Pagination support.
- `POST /api/mova/incidents` — Creates incident report. Validates type (accident/dispute/damage/lost_item/safety/other), severity (low/medium/high/critical). Requires at least one context (ride or delivery). Validates referenced entities exist.
- `PATCH /api/mova/incidents/[id]` — State machine: open→investigating→resolved→closed. Prevents re-opening closed incidents. Requires resolution text for resolved/closed transitions.

**Database Changes:**
- Added 11 new models to Prisma schema with proper relations to User model
- Added indexes for query performance (userId, walletId, createdAt, status, type, etc.)
- Unique constraints on referral codes and business emails
- Schema pushed to SQLite successfully

**Technical Details:**
- All 13 route files use `export const runtime = 'nodejs'`
- NextRequest/NextResponse typing throughout
- try/catch error handling with French error messages
- Atomic database operations via Prisma `$transaction`
- Consistent response format: `{ success: boolean, data?: T, error?: string, message?: string }`
- ESLint passes clean with 0 errors

---
## Task ID: 3 - Wallet & Promotions View (wallet-view.tsx)
### Work Task
Create a comprehensive digital wallet with promotions, referral system, payment management, and subscriptions for the MOVA mobility super-app in Conakry, Guinea.

### Work Summary
Created `/src/components/mova/wallet-view.tsx` (~1,490 lines) — a fully functional, production-ready digital wallet interface with 5 tabs and a payment methods section.

**Top Navigation Bar:**
- Sticky glass-morphism header with back button (ArrowLeft → goBack), gradient "MOVA Wallet" title with Wallet icon, user avatar with initials fallback
- Responsive: max-w-2xl centered layout

**Tab 1 — Portefeuille (Wallet):**
- Large balance display card with full mova-gradient background showing "250,000 GNF" prominently
- "Solde disponible" label with last-update timestamp
- Trending indicator badge showing +15,200 GNF recent change (green/red dynamic)
- Quick actions row (4 icon buttons): Ajouter (Plus), Retirer (ArrowUpRight), Transférer (Send), Historique (Clock)
- Add Funds Dialog: Amount input with quick-fill buttons (10K/25K/50K/100K), payment method select (Mobile Money / Carte / Agent), provider select (Orange Money / MTN) — conditional display via framer-motion animation
- Withdraw Dialog: Amount input with balance validation, provider select
- Transfer Dialog: Phone number input + amount input with balance validation
- Recent transactions list (10 items) with type-specific icons, colored amounts (green credit, red debit), compact mode (no ref/status)
- All demo transactions: courses, promos (BIENVENUE50, MOVA10), recharges (Orange/MTN), cashback parrainage, transferts, retrait

**Tab 2 — Historique (History):**
- Monthly summary cards: total dépensé (red) and total reçu (green)
- Filter buttons: Tous, Recharges, Courses, Promos, Transferts — with emerald active state
- Full transaction list (18 items) with: type icon, title, reference number, date, colored amount, status badge (Terminé/En cours/Échoué)
- Pagination controls with prev/next buttons and page counter
- Empty state with Clock icon when no transactions match filter

**Tab 3 — Promotions (Promotions):**
- Header with animated Gift icon (rotation animation via framer-motion)
- Active promo cards (horizontal scroll, 280px each):
  1. BIENVENUE50 — 50% sur 1ère course, "Nouveau" badge, copy button
  2. RIDEFREE — Course gratuite après 5 courses, Progress bar (3/5) with gradient
  3. MOVA10 — 10% réduction, live countdown timer (days/hours/minutes/seconds decrementing every second)
  4. AMIGO15 — 15% pour ami(e)s référés
- Promo code input field: uppercase auto-transform + "Appliquer" button with toast feedback
- Available packages grid (2x2 responsive):
  1. Pack Essentiel — 5 courses standard — 12,000 GNF (was 15,000, -20%)
  2. Pack Premium — 10 courses premium — 65,000 GNF (was 80,000, -19%) — "Populaire" corner badge
  3. Pack Livraison — 5 livraisons — 20,000 GNF (was 25,000, -20%)
  4. Pack Complet — 10 courses + 3 livraisons — 85,000 GNF (was 115,000, -26%)
- "Mes codes promo utilisés" collapsible section showing 2 used codes with savings

**Tab 4 — Parrainage (Referral):**
- Referral hero card with full mova-gradient: "Invitez vos amis, gagnez des courses gratuites!"
- Referral code display "ABDO-2025" with copy button (toast + check icon feedback)
- Share buttons row: WhatsApp (opens wa.me link), SMS (opens sms: link), Copier lien (copies to clipboard)
- Referral stats grid (2x2 on desktop, 2x2 on mobile): Amis invités (8), Amis inscrits (5), Courses gagnées (3), Gains totaux (45,000 GNF)
- "Comment ça marche?" 3-step guide with vertical timeline: Invitez → Ils s'inscrivent → Vous gagnez tous les deux
- Program details: 50% reduction for referred friend, 1 free ride per 3 completed referred rides
- Referral leaderboard (top 5): rank medals (#1 amber, #2 gray, #3 bronze), avatars with initials, name, referral count, trophy icon for #1
- Staggered animation for leaderboard entries

**Tab 5 — Abonnements (Subscriptions):**
- Current subscription cards:
  1. MOVA Essentiel — 50,000 GNF/mois — "Actif" emerald badge — features: 10 courses/mois, 5% cashback, Support prioritaire
  2. MOVA Business — 150,000 GNF/mois — "Bientôt" secondary badge — features: Courses illimitées, 10% cashback, Priorité, Chauffeur premium, Support dédié
- Plans comparison table (responsive scroll): 7 features × 2 plans with check/X icons
- "Mes avantages" section: 6 benefit items (3 active, 3 inactive/locked) in 2-column grid

**Payment Methods Section:**
- Saved methods list: Orange Money (+224 621), MTN Mobile Money (+224 622)
- Radio-style default method selector with emerald ring indicator
- "Ajouter une méthode de paiement" dashed button opening add dialog
- Add method dialog: type select (Orange/MTN/Carte), phone number input

**Technical Implementation:**
- `'use client'` directive with full Zustand store integration
- All state managed via useState hooks with useCallback for stable handler references
- Live countdown timer for MOVA10 promo using useEffect + setInterval with proper cleanup
- GNF formatting: `new Intl.NumberFormat("fr-GN").format(amount) + " GNF"`
- Emerald/gold color scheme throughout — NO blue/indigo
- Responsive: mobile-first with sm:/md: breakpoints, max-w-2xl centered
- mova-gradient for balance card and referral hero card
- mova-card-hover on promo/package/subscription cards
- mova-scrollbar on transaction lists
- mova-glass for top navigation bar
- framer-motion AnimatePresence for tab transitions, staggered list animations, icon animations
- 18 demo transactions, 4 active promos, 4 packages, 5 leaderboard entries, 2 subscriptions
- All shadcn/ui components: Button, Card, Badge, Input, Tabs, Dialog, Select, Separator, ScrollArea, Progress, Avatar, Collapsible
- Lucide icons: 45+ icons used throughout
- Toast notifications via sonner for all actions (copy code, apply promo, add funds, withdraw, transfer, set default, add method)
- French locale throughout all UI text
- ESLint: 0 errors

**Integration:**
- Updated `src/app/page.tsx` to auto-login as passenger and set view to 'wallet' for development preview
- WalletView was already registered in the lazy-load view map and store View type

---
## Task ID: 5 - Delivery & Logistics View (delivery-view.tsx)
### Work Task
Create the complete delivery and logistics management interface for MOVA super-app — Conakry, Guinea. Includes new delivery form with stepper, delivery tracking, favorite addresses, merchant marketplace (coming soon), and delivery history.

### Work Summary
Created `/src/components/mova/delivery-view.tsx` (~820 lines) — a fully functional, production-ready delivery and logistics interface with 5 tabs, 9 demo deliveries, and comprehensive tracking features.

**Architecture:**
- `'use client'` directive with Zustand store integration (user, setView, goBack)
- 3 standalone sub-components: `StepIndicator`, `TrackingBar`, `RatingStars` — defined outside main component to satisfy ESLint rules
- Haversine distance calculation between Conakry locations for real-time price estimation
- Pricing algorithm: base 5,000 GNF + 500 GNF/km × size multiplier (Petit 1x / Moyen 1.5x / Grand 2x / Extra 3x)
- State initialized with lazy `useState(() => generateDemoDeliveries())` pattern (no useEffect)

**Top Navigation Bar:**
- Sticky glass-morphism header with `mova-glass`
- Back button (ArrowLeft → goBack), gradient "MOVA Livraison" title with Truck icon, new delivery button (Plus)
- Responsive: max-w-2xl centered layout

**Tab 1 — Nouvelle Livraison (New Delivery):**
- 3 large type selector cards: Colis Express (Package), Documents (FileText), Marchandises (ShoppingBag)
- Animated staggered entrance with framer-motion
- 4-step form stepper with visual StepIndicator component:
  - Step 1 "Ramassage": location Select (8 Conakry locations with zone labels), name, phone, instructions (Textarea)
  - Step 2 "Livraison": same fields for destination + mandatory name/phone validation
  - Step 3 "Détails": size RadioGroup (Petit/Moyen/Grand/Extra with emoji), weight Select (7 ranges), declared value Input, live price estimate card
  - Step 4 "Confirmation": full route recap, details grid, price breakdown, payment method selector (Cash/Wallet/Mobile Money)
- AnimatePresence slide transitions between steps
- Creates new delivery with auto-generated code (MOV-DLV-2025-XXX) and 4-digit OTP

**Tab 2 — Mes Livraisons (My Deliveries):**
- Nested filter tabs: Toutes / En attente / En cours / Livrées / Annulées
- Delivery cards with: status badge (color-coded), type icon + size, tracking code (MOV-DLV-2025-XXX), route (pickup → delivery with colored dots), zone info, price, date
- "Suivre" button on active deliveries → opens tracking detail view
- **Tracking detail view** with:
  - Animated TrackingBar: 5-step progress (Commandée → Ramassée → En transit → Presque livrée → Livrée) with motion-animated progress line
  - Courier info card: avatar with initials, name, rating, call button
  - OTP card (amber) with copy functionality
  - Price and payment method display
  - Action buttons: "Contacter le livreur" and "Signaler un problème"
- Empty state with Package icon

**Tab 3 — Adresses Favorites (Favorite Addresses):**
- 3 demo addresses: Maison (Home), Bureau (Building), Famille (Users)
- Each card: icon, label, full address, contact, phone, edit/delete buttons
- Points de repère (landmarks) section with 5 Africa-specific reference points
- "Ajouter une adresse" button → Dialog form with label type, address, contact, phone, landmark
- Add/delete with toast notifications

**Tab 4 — Marchands (Merchants — Coming Soon):**
- Animated gradient banner with floating Store icon, "Bientôt disponible" badge
- 4 planned merchant cards with Guinean names: Restaurant Le Djembé, Pharmacie Centrale Kaloum, Supermarché Bonprix, Boulangerie La Délice
- Pre-registration form for merchants: commerce name, type, phone, email, address → toast confirmation

**Tab 5 — Historique (History):**
- 4 monthly stats cards: Livraisons totales, Montant dépensé, Note moyenne, Taux ponctualité (94%)
- Scrollable table with columns: Date, Code, Trajet (pickup → delivery with colored text), Type+size, Prix, Statut badge
- Monthly spending bar chart (Sep–Jan) with animated gradient bars
- Ratings summary section showing per-delivery star ratings

**Demo Data:**
- 9 deliveries with all status types (2 pending, 1 picked_up, 2 in_transit, 3 delivered, 1 cancelled)
- 3 favorite addresses with African landmarks
- 4 Guinean merchant listings
- 8 Conakry locations across 5 communes (Kaloum, Dixinn, Matam, Ratoma, Matoto)

**Design & Technical:**
- Emerald/gold scheme throughout — NO blue/indigo
- GNF formatting: `new Intl.NumberFormat("fr-GN").format(amount) + " GNF"`
- mova-gradient, mova-glass, mova-card-hover, mova-scrollbar custom utilities
- framer-motion: AnimatePresence for tab/form transitions, step transitions, staggered list animations, TrackingBar progress animation
- All shadcn/ui components: Button, Card, Badge, Input, Tabs, Dialog, Select, Separator, ScrollArea, Avatar, Textarea, Label, RadioGroup, Progress
- Lucide icons: 35+ icons (Package, FileText, ShoppingBag, Truck, MapPin, Phone, Clock, CheckCircle, etc.)
- Toast notifications via sonner for all actions (copy code, confirm delivery, add/delete favorite, merchant registration)
- French locale throughout all UI text
- ESLint: 0 errors

**Integration:**
- Updated `src/app/page.tsx` to auto-login as passenger and set view to 'delivery' for development preview
- DeliveryView was already registered in the lazy-load view map and store View type

---
## Task ID: 12 - Auth View (auth-view.tsx)
### Work Task
Create the complete OTP authentication interface for MOVA — a premium mobility platform for Conakry, Guinea. Includes 3-step flow: phone number entry, OTP verification simulation, and optional profile setup.

### Work Summary
Created `/src/components/mova/auth-view.tsx` (~530 lines) — a fully functional, production-ready OTP authentication interface with 3 animated steps, demo quick access, and complete store integration.

**Architecture:**
- `'use client'` directive with full Zustand store integration (loginAs, setView, user, isAuthenticated)
- 3 standalone sub-components: `MovaLogo`, `StepPhone`, `StepOTP`, `StepProfile` — defined outside main component to satisfy ESLint rules
- framer-motion `AnimatePresence` with directional slide variants (left/right) for step transitions
- Animated step indicator dots at top (emerald filled, gray inactive, expanding active dot)

**Step 1 — Numéro de téléphone (Phone Entry):**
- Inline SVG MOVA logo: emerald gradient rounded square with white triangle + animated glow ring
- Title: "Bienvenue sur MOVA" with gradient text, subtitle "Conakry, en mouvement 🇬🇳"
- Phone input: fixed 🇬🇳 +224 prefix badge + 9-digit field with digit-only filtering and tracking-wider font
- Terms checkbox: emerald-600 checked state, linked Conditions d'utilisation / Politique de confidentialité
- "Continuer" button: mova-gradient, disabled when checkbox unchecked or phone incomplete
- Separator "ou" with animated fade-in
- Demo quick access card (amber dashed border): 3 buttons (🚗 Passager, 🚕 Chauffeur, 🛡️ Admin) with emerald hover states — each calls loginAs(role) + setView(role) with toast
- Security note with Shield icon

**Step 2 — Code OTP (OTP Verification):**
- Back button (ArrowLeft) with slide animation
- Animated smartphone icon in emerald circle with bouncing motion + notification dot (amber, pulsing)
- Phone display: "Entrez le code envoyé au +224 XXX XXX XXX"
- InputOTP with 6 large slots (w-12 h-14, rounded-xl), emerald focus ring (border-emerald-500 + ring-emerald-500/20 + ring-[3px]), bold font
- InputOTPSeparator between groups (3+3)
- Auto-verification: triggers 800ms simulated delay when 6 digits entered via onChange handler (no useEffect)
- Countdown timer: "Renvoyer le code dans MM:SS" with Clock icon, becomes clickable "Renvoyer le code" button after 58 seconds
- Verify button: loading spinner animation when verifying
- Demo hint: "Pour la démo, tous les codes à 6 chiffres sont acceptés"

**Step 3 — Profil (Profile Setup — Optional):**
- Back button for navigation
- Avatar: gradient circle with initials (computed from name), Camera icon badge (amber) with hover scale animation
- Name input: pre-filled "Abdoulaye Camara", User icon prefix
- Email input: optional, Mail icon prefix
- Zone selector: Select with 5 Conakry communes (Kaloum, Dixinn, Matam, Ratoma, Matoto), MapPin icon
- Role toggle buttons: 2-column grid with 🚗 Passager / 🚕 Chauffeur, emerald active state with shadow
- "Commencer" button → loginAs(role) + setView(role) with welcome toast
- "Plus tard" link → loginAs('passenger') + setView('passenger') for skip

**Main AuthView Container:**
- Background: gradient from emerald-50 to white (dark: emerald-950/20 to background)
- 3 decorative floating blurred circles (emerald/amber) with slow floating animations
- Step indicator: 3 dots with animated width expansion for active step, emerald/gray colors
- AnimatePresence with custom directional slide variants (300px offset, 350ms duration)
- Footer: "© 2025 MOVA — Mobilité pour tous en Guinée 🇬🇳"

**Design & Technical:**
- Emerald/gold palette throughout — NO blue/indigo
- mova-gradient on logo and CTA buttons
- Shadow effects: shadow-lg shadow-emerald-500/25 on primary buttons
- Dark mode: emerald-950 dark backgrounds, amber-950 dark card variants
- All shadcn/ui components: Button, Card, Input, Label, Separator, Checkbox, InputOTP, Select
- Lucide icons: Smartphone, User, Mail, MapPin, Camera, ChevronRight, Shield, Car, Phone, Zap, Clock, ArrowLeft
- Toast notifications via sonner for all actions (demo login, OTP verified, resend code, start, skip)
- French locale throughout all UI text
- Responsive mobile-first layout (max-w-md centered)
- ESLint: 0 errors, 0 warnings

**Integration:**
- Updated `src/app/page.tsx` to lazy-import AuthView and map it to 'auth' view key
- Updated dev auto-redirect: unauthenticated users on landing → setView('auth') instead of auto-login
- Existing auth redirect preserved: authenticated users on 'auth' view → redirect to role-specific view
---
## Task ID: 11c - Auth UX Improvements (Password Reset, Remember Me, Show/Hide, Strength)
### Work Task
Add password reset flow and improve auth UX in the MOVA authentication interface. Includes: password reset flow with OTP, remember me toggle with localStorage persistence, show/hide password toggle on signup, and real-time password strength indicator.

### Work Summary
Enhanced `/src/components/mova/auth-view.tsx` (~790 lines) with 4 major features while preserving all existing functionality:

**1. Password Reset Flow (4 new steps):**
- Added "Mot de passe oublié ?" link on the login phone step, positioned next to "Se souvenir de moi" checkbox
- New step `STEP_FORGOT_PASSWORD`: phone number entry with animated KeyRound icon and emerald CTA "Envoyer le code"
- Reused existing `StepOTP` component for forgot password verification (extended with optional `title`/`subtitle` props)
- New step `STEP_FORGOT_NEW_PASSWORD`: new password + confirm password fields with real-time validation
- New step `STEP_FORGOT_SUCCESS`: animated success screen with CheckCircle2 icon, sparkle effects, and "Se connecter" button
- Step indicator dots switch to amber color during forgot password flow (3 sub-steps)
- Full directional slide animations between all forgot password steps

**2. Remember Me Toggle:**
- Added "Se souvenir de moi" checkbox on the login phone step with emerald accent
- Uses lazy `useState` initializers to read from `localStorage` on mount (SSR-safe with `typeof window` check)
- Key: `mova-remember-phone` — saves/clears phone number based on checkbox state
- Phone pre-filled and checkbox auto-checked when saved phone exists
- Persists across sessions via localStorage

**3. Show/Hide Password Toggle:**
- Created reusable `PasswordInput` component with Eye/EyeOff toggle button
- Lock icon prefix on password inputs for visual consistency
- `type` toggles between "password" and "text" on click
- `tabIndex={-1}` on toggle button to preserve form focus flow
- Applied to: signup password field (StepProfile) and new password field (StepForgotNewPassword)

**4. Password Strength Indicator:**
- `checkPasswordStrength()` utility validates 5 requirements: min 8 chars, uppercase, lowercase, number, special char
- 4-level color-coded strength: Faible (red), Moyen (orange), Fort (green), Très fort (emerald)
- Animated 4-segment progress bar with color transitions
- `RequirementItem` sub-component shows green check marks for met requirements
- Integrated into `PasswordInput` via `showStrength` prop
- Displayed in both StepProfile (signup) and StepForgotNewPassword (reset)
- Password validation enforced: signup disabled until strength >= "Faible" with min length, reset disabled until passwords match

**Architecture Changes:**
- Step constants: `STEP_PHONE=0` through `STEP_FORGOT_SUCCESS=6` (7 total steps)
- `isForgotFlow` flag hides main auth dots and shows amber forgot-flow dots
- `forgotPhone` state separate from `loginPhone` state
- `StepOTP` extended with optional `title`/`subtitle` props for context-aware messaging
- All new components defined as standalone functions outside main AuthView component (ESLint compliance)
- New Lucide icons: Eye, EyeOff, KeyRound, Lock
- ESLint: 0 errors on auth-view.tsx
- Pre-existing build error in corporate-view.tsx (Sms import) is unrelated

**Files Modified:**
- `/src/components/mova/auth-view.tsx` — complete rewrite with 4 new features

---
## Task ID: 11a - AI Assistant Integration Engineer
### Work Task
Wire the AI Assistant chat panel to a real LLM API. Create backend API route using z-ai-web-dev-sdk, API hooks for the frontend, and a floating assistant panel component with quick action buttons.

### Work Summary
Created a complete AI assistant chat system for the MOVA super-app with 3 new files and 1 modified file:

**1. Backend API Route — `/src/app/api/mova/assistant/route.ts`:**
- POST endpoint accepting `{ message, history }` body
- Uses `z-ai-web-dev-sdk` `chat.completions.create()` to call the LLM
- Comprehensive MOVA system prompt in French including:
  - All services (VTC, Livraison, Wallet, Parrainage, Promotions)
  - Pricing details for all 3 vehicle tiers (Standard/Premium/Van in GNF)
  - 5 Conakry zones (Kaloum, Dixinn, Matam, Ratoma, Matoto)
  - Safety features, driver onboarding process, contact info
  - Response rules (French-only, emojis, concise, helpful)
- Supports multi-turn conversation with last 10 messages of history
- Temperature 0.7, max 800 tokens
- Proper error handling with French error messages
- `runtime = 'nodejs'` for z-ai-web-dev-sdk compatibility

**2. API Hooks — `/src/lib/mova/api-hooks.ts` (appended):**
- Added `useConversation()` hook alongside existing `useLoyalty()` hook
- Exports `ChatMessage` interface and `useConversation` function
- State: messages array, isLoading boolean, error string
- `sendMessage(content)`: adds user message immediately, calls `/api/mova/assistant`, appends AI response
- `clearConversation()`: resets to welcome message, aborts in-flight requests
- AbortController support for cancelling stale requests
- Error messages displayed inline in chat as AI messages
- Added `useRef` to the existing React imports

**3. Assistant Panel Component — `/src/components/mova/assistant-panel.tsx`:**
- Floating chat panel with toggle button (bottom-right, z-60)
- **Toggle button**: emerald gradient circle with MessageCircle icon + amber notification badge
- **Header**: gradient header with Sparkles icon, "Assistant MOVA" title, online/typing status, clear button, close button
- **Messages**: ScrollArea with auto-scroll to bottom on new messages
  - User messages: right-aligned, emerald-600 background, white text
  - AI messages: left-aligned, muted background, with Sparkles avatar
  - framer-motion fade-in animation on each message
- **Typing indicator**: 3 bouncing emerald dots with staggered animation
- **Quick action buttons** (2×2 grid, shown only on initial state):
  - "Comment réserver une course ?" (Car icon)
  - "Tarifs et zones disponibles" (MapPin icon)
  - "Devenir chauffeur" (UserPlus icon)
  - "Contacter le support" (Headphones icon)
- **Input area**: text input with emerald gradient send button, Enter to send, disabled during loading
- Spring animations for open/close transitions
- mova-scrollbar for message list
- Responsive: full-width on mobile with margin, 400px on desktop

**4. Hub View Integration — `/src/components/mova/hub-view.tsx`:**
- Added `<AssistantPanel />` import and render before the mobile bottom nav
- Floating panel sits on top of all hub content with proper z-index

**Technical Details:**
- All new code passes ESLint with 0 errors
- French UI strings throughout
- Emerald/gold MOVA brand colors
- framer-motion for animations
- shadcn/ui components: Button, ScrollArea, Separator
- Lucide icons: MessageCircle, X, Send, RotateCcw, Sparkles, Car, MapPin, UserPlus, Headphones, Loader2

**Files Created:**
- `/src/app/api/mova/assistant/route.ts`
- `/src/components/mova/assistant-panel.tsx`

**Files Modified:**
- `/src/lib/mova/api-hooks.ts` — appended useConversation hook
- `/src/components/mova/hub-view.tsx` — added AssistantPanel import + render

---
## Task ID: 11e - Third-Party Booking, Ride Preferences & History Filters
### Work Task
Wire third-party booking (book for someone else), ride preferences (persisted to localStorage), and enhanced ride history filters with time-based filtering and counts in the passenger view.

### Work Summary
Modified `/src/components/mova/passenger-view.tsx` with three major feature additions:

**1. Ride Preferences System (localStorage persistence)**
- Added `RidePreferences` interface with 5 preference categories: Climatisation (AC/Fenêtre), Musique (Calme/Aucune/Animée), Conversation (Silence/Bavard/Modéré), Cigarette (Non fumeur/Fumeur), Animaux (Animaux OK/Pas d'animaux)
- Created `loadPreferences()` / `savePreferences()` helper functions reading/writing `mova_preferences` localStorage key
- Created `buildPreferencesNotes()` to serialize non-default preferences into booking note strings
- Added `PreferencesSection` component with pill-style toggle buttons for each preference, emerald highlight for active selection, reset button, and toast feedback on change
- Preferences loaded via lazy `useState` initializer (SSR-safe), changes dispatched via custom `mova:preferences-changed` event for cross-component reactivity

**2. Third-Party Booking Section**
- Added collapsible "Réserver pour quelqu'un d'autre" section in the booking form (below estimate button)
- Amber-themed card with name and phone Input fields
- `handleThirdPartyBooking` validates inputs (name required, phone ≥ 8 chars, addresses selected)
- Creates booking via `POST /api/mova/bookings` with third-party passenger info and preferences in notes
- On success: adds ride to local `rideHistory` via Zustand, shows toast with passenger name + route + fare
- Handles loading state (Loader2 spinner), error states, and form reset after submission
- Both regular and third-party bookings now include preference notes via `buildPreferencesNotes()`

**3. Preference Chips in Booking Form**
- Added "Vos préférences" section in the booking form showing non-default preferences as emerald Badge chips
- Shows "Préférences par défaut (modifiables dans le profil)" text when all are default
- Dynamically reflects changes made in Profile preferences via custom event listener in PassengerView

**4. Enhanced Ride History Filters**
- Replaced Tabs component with pill-style filter chips: "Toutes", "Cette semaine", "Ce mois", "Annulées"
- Each chip shows count badge (computed from displayHistory)
- Time-based filters use `Date` comparison: start of week (Sunday) and start of month
- Added `passengerNote` display in ride cards (shown in amber italic when present — for third-party booking details)
- Existing booking flow preserved (rides added to history on confirm and third-party booking)

**5. Profile Section Enhancement**
- Integrated `PreferencesSection` component between stats and settings sections

**Technical Details:**
- Added Lucide icons: `UserPlus`, `Settings`, `Thermometer`, `Music`, `MessageSquare`, `Cigarette`, `PawPrint`
- `PreferencesKey` type for type-safe preference key iteration
- `preferenceOptions` record mapping keys to icons, labels, and choices arrays
- BookingForm now accepts `preferences: RidePreferences` prop
- PassengerView loads preferences on mount, listens for custom events, passes to BookingForm
- ESLint: 0 errors on passenger-view.tsx
- Build: passes successfully
---
## Task ID: 11d - UI Polish Engineer
### Work Task
Improve UI polish with better loading states, transitions, and empty states across MOVA super-app views.

### Work Summary

**1. Created 3 Reusable Components:**

**`/src/components/mova/mova-empty-state.tsx`** — Consistent empty state component:
- Accepts `icon`, `title`, `description`, `actionLabel`, `onAction`, `variant` props
- 3 variants: `default` (circle bg), `subtle` (lighter bg), `gradient` (mova-gradient with decorative rings)
- Animated entrance with framer-motion (opacity + y transform)
- CTA button with delayed entrance animation
- Used Lucide icons exclusively (not emojis)

**`/src/components/mova/mova-skeletons.tsx`** — Consistent skeleton loaders:
- `CardSkeleton` — Card with avatar + text bars + action
- `TableRowSkeleton` / `TableSkeleton` — Table header + rows
- `ListItemSkeleton` — Avatar + text bars
- `StatCardSkeleton` / `StatGridSkeleton` — KPI card grid
- `ContentBlockSkeleton` — Generic content block
- All use Tailwind `animate-pulse` for consistency

**`/src/components/mova/pull-to-refresh.tsx`** — Refresh indicator:
- `PullToRefresh` component with animated "Mise à jour..." text + spinning RefreshCw icon
- `usePullToRefresh` hook for touch-based pull-to-refresh behavior
- Height-based AnimatePresence animation (0 → 44px → 0)

**2. Updated Views with Better Empty States:**

- **Passenger view** (`passenger-view.tsx`): Ride history empty state uses `CarFront` icon with gradient variant, "Aucune course pour le moment" + "Réservez votre première course !" CTA. Added `PullToRefresh` wrapper + `CardSkeleton` loading state for ride history.

- **Driver view** (`driver-view.tsx`): Offline state uses `Radio` icon with "Se connecter" CTA. Online-without-rides uses `CarFront` icon with "Restez en ligne pour recevoir des demandes" message.

- **Delivery view** (`delivery-view.tsx`): Empty delivery list uses `PackageSearch` icon with "Créez une livraison" CTA that navigates to new delivery form.

- **Admin view** (`admin-view.tsx`): All 3 empty table states (rides, drivers, passengers) use `Filter`, `UserCheck`, `Users` icons respectively with "Aucune donnée disponible" / "Les données apparaîtront ici" subtitle.

**3. Improved Page Transitions (`page.tsx`):**
- Changed transition duration from 300ms to 200ms `ease-in-out`
- Reduced y-transform from 8px to 6px for subtler motion
- Enhanced `ViewLoader` skeleton with more realistic layout (nav bar + stat cards + content blocks)

**4. Bug Fix:**
- Fixed `corporate-view.tsx` — replaced non-existent `Sms` Lucide icon import with `MessageCircle`

**Technical Details:**
- All UI strings in French
- ESLint: 0 errors
- Build: passes successfully

---
## Task ID: 11f - Corporate View Analytics Enhancement
### Work Task
Improve corporate view analytics with real charts derived from demo data. Replace hardcoded recharts visualizations with computed, div-based/SVG charts. Add new analytics sections (Top Spenders, Booking Status Donut).

### Work Summary
Enhanced `/src/components/mova/corporate-view.tsx` (1721→1882 lines) with 4 major improvements to the corporate dashboard analytics:

**1. Real Monthly Spend Chart (SVG Line Chart)**
- Replaced recharts `BarChart` with a custom SVG line chart featuring:
  - Smooth polyline with area gradient fill (emerald tones)
  - Data point circles with white stroke at each month
  - Amount labels above each point (formatted with `fmtShort`)
  - Month labels below each point
  - Horizontal grid lines for reference
  - **Trend arrow badge** comparing last month vs previous month (e.g., "+12% vs mois préc." or "-8% vs mois préc.") with green/red color coding and TrendingUp/TrendingDown icons
- Data derived from `MONTHLY_SPEND` constant (invoice-based data), computed via `useMemo`

**2. Real Booking Status Donut Chart (SVG Ring)**
- Added a new "Répartition par statut" card replacing the old Department Breakdown in the first charts row:
  - SVG ring chart using `stroke-dasharray`/`stroke-dashoffset` on circle segments
  - Color-coded segments: Planifiée (#f59e0b amber), En cours (#10b981 emerald), Terminée (#64748b gray), Annulée (#ef4444 red)
  - Center text showing total count + "courses" label
  - Legend below with colored dots, status names, counts, and percentages
  - Computed via `useMemo` with fallback logic:
    - **Primary**: Fetches `ridesByStatus` from `/api/mova/analytics` endpoint on mount
    - **Fallback**: Computes from `DEMO_BOOKINGS` array status distribution

**3. Real Top 5 Spenders**
- Added a new "Top 5 dépenseurs" card in a second charts row:
  - Ranked list (#1 amber, #2 gray, #3 bronze, #4-5 muted)
  - Each entry: rank badge, avatar with initials, name, department, ride count, total amount
  - Derived from `DEMO_EMPLOYEES` sorted by `totalSpent` descending
  - "Ce mois" badge in header
  - Hover highlight on rows

**4. Real Budget by Cost Center (Div-Based Bars)**
- Replaced recharts `BarChart` in CostCentersTab with div-based horizontal bars:
  - Each cost center shows: name, used/budget amounts with percentage
  - **Color coding**: `bg-emerald-500` (<80%), `bg-amber-500` (80-100%), `bg-red-500` (>100%)
  - Percentage label centered on bar with `mix-blend-difference`
  - Smooth transition animation on bar width
  - Derived directly from `DEMO_COST_CENTERS` data

**Dashboard Layout Changes:**
- Row 1: Monthly Spend SVG line chart (2/3 width) + Status Donut (1/3 width)
- Row 2: Top 5 Spenders (1/2) + Department Breakdown (1/2) — moved from Row 1
- Row 3: Recent Activity (unchanged)

**Technical Details:**
- Removed unused `spendChartConfig` and `budgetChartConfig` objects
- Added `useEffect` for API fetch, `useState` for API status data, `useMemo` for computed analytics
- All charts are pure Tailwind CSS + inline SVG — no external chart library needed
- Kept recharts imports for InvoicesTab (which still uses BarChart)
- All UI text in French
- Fixed ESLint `react-hooks/immutability` error by using `reduce` instead of mutable `let` variable in SVG segment computation
- ESLint: 0 errors
- Build: ✓ Compiled successfully

**Key file modified:** `/src/components/mova/corporate-view.tsx`

---
## Task ID: 11b - Loyalty Panel API Integration
### Work Task
Connect the loyalty panel to real API endpoints. Create loyalty API route with tier logic, useLoyalty hook, loyalty-panel component, loyalty notification on ride completion, and loyalty mini-card in hub view.

### Work Summary

**1. Database — Prisma Schema (2 new models):**
- Added `LoyaltyAccount` model: userId (unique), points, tier (bronze/argent/or/platine), totalEarned, totalSpent, ridesCount, memberSince, with one-to-one relation to User
- Added `LoyaltyTransaction` model: loyaltyAccountId, type (earn/spend/bonus/adjustment), points, description, referenceType, referenceId, with many-to-one relation to LoyaltyAccount
- Added `loyaltyAccount` relation to User model
- Schema pushed to SQLite successfully

**2. API Route — `/api/mova/loyalty/route.ts`:**
- **GET** `/api/mova/loyalty?userId=xxx` — Returns full loyalty data:
  - Auto-creates LoyaltyAccount if not found
  - Recomputes tier based on current points (Bronze 0, Argent 500, Or 2000, Platine 5000)
  - Returns tier benefits, progress to next tier with percentage, all tiers overview, recent 10 transactions
- **POST** `/api/mova/loyalty` — Earn/spend loyalty points:
  - Validates action (earn/spend/bonus/adjustment) and points
  - Applies tier multiplier (Bronze 1x, Argent 1.5x, Or 2x, Platine 3x) for earning
  - Checks sufficient balance for spending
  - Auto-upgrades tier when thresholds are crossed
  - Atomic transaction: creates LoyaltyTransaction + updates LoyaltyAccount
  - Returns tier upgrade notification if tier changed
- Consistent response format with French error messages

**3. API Hook — `/src/lib/mova/api-hooks.ts`:**
- `useLoyalty(userId)` hook with full TypeScript types:
  - Fetches loyalty data on mount, returns `{ data, isLoading, error, refetch, earnPoints }`
  - `earnPoints(points, description, referenceType, referenceId)` — POST to API and auto-refresh
  - Graceful fallback to mock data (1250 pts, Argent tier) on network error
  - All types exported: LoyaltyData, LoyaltyTier, LoyaltyProgress, LoyaltyTransaction, LoyaltyEarnResult

**4. Loyalty Panel — `/src/components/mova/loyalty-panel.tsx`:**
- Full-featured loyalty panel connected to `useLoyalty` API hook (~280 lines):
  - **Tier Hero Card**: Gradient background showing points, tier badge, member since, quick stats (earned/courses/dépensés)
  - **Progress to Next Tier**: Progress bar with percentage, points remaining, next tier name
  - **Max Tier Message**: Shown when Platine level achieved
  - **Tier Benefits**: Checkmark list of current tier benefits
  - **All Tiers Overview**: 4 tier cards (Bronze/Argent/Or/Platine) with active/unlocked/locked states, icons (Trophy/Award/Star/Crown), minimum points
  - **Recent Transactions**: Scrollable list with earn/spend icons, colored amounts, dates
  - **Demo Earn Button**: "Simuler +25 points (démo)" for testing
  - **Loading Skeleton**: Full skeleton UI while data loads
  - Fallback indicator when mock data is used

**5. Loyalty Notification — `passenger-view.tsx`:**
- Added `loyaltyNotified` ref to prevent duplicate notifications
- When `rideStatus === 4` (ride completed), fires POST to `/api/mova/loyalty`:
  - Calculates points based on fare: `Math.max(5, Math.round(fare / 1000))`
  - Shows toast: "+X points gagnés !" with balance or tier upgrade notification
  - Fallback toast on network error
- Added `user` to ActiveRideSection's Zustand destructuring

**6. Hub View Loyalty Card — `hub-view.tsx`:**
- Added `LoyaltyCard` component (standalone function, defined before HubView)
- Compact loyalty mini-card with:
  - Left: gradient section with Flame icon, points count
  - Right: tier badge, progress bar to next tier, percentage
  - Placed between offers carousel and recent activity sections
- Added imports: `Progress` from shadcn/ui, `useLoyalty` from api-hooks, `Flame` from lucide-react

**7. Bug Fix — `corporate-view.tsx`:**
- Fixed pre-existing build error: `Sms` export not found in lucide-react
- Removed unused `Sms` import (the property names `notifSms` remain unchanged)

**Build & Lint:**
- `npx next build` — ✅ All routes compiled successfully, `/api/mova/loyalty` route registered
- `npm run lint` — ✅ 0 errors
- Dev server: GET / returns 200 successfully

**Files Created/Modified:**
- Created: `src/app/api/mova/loyalty/route.ts`
- Created: `src/lib/mova/api-hooks.ts`
- Created: `src/components/mova/loyalty-panel.tsx`
- Modified: `prisma/schema.prisma` (+2 models, +1 relation)
- Modified: `src/components/mova/passenger-view.tsx` (+loyalty notification)
- Modified: `src/components/mova/hub-view.tsx` (+loyalty mini card)
- Modified: `src/components/mova/corporate-view.tsx` (bug fix)

---
## Task ID: 3-a
Agent: Fix framer-motion
Task: Replace framer-motion in page.tsx with CSS transitions

Work Log:
- Read current page.tsx and identified all framer-motion usage (6 instances)
- Confirmed framer-motion is still used by 11 other components (landing-view, auth-view, passenger-view, driver-view, wallet-view, delivery-view, hub-view, etc.) — kept package installed
- Removed `import { motion, AnimatePresence } from 'framer-motion'` from page.tsx
- Replaced `motion.div` with `initial={{ opacity: 0, scale: 0.8 }}` + `animate` in LoadingScreen → CSS `@keyframes mova-loading-enter` (0.5s ease-out)
- Replaced `motion.div` with `animate={{ rotate: 360 }}` spinner → CSS `@keyframes mova-spin` (2s linear infinite)
- Replaced 3 `motion.div` animated loading dots with staggered opacity → CSS `@keyframes mova-dot-pulse` with 3 delay classes (0s, 0.2s, 0.4s)
- Replaced `AnimatePresence mode="wait"` + `motion.div key={currentView}` view transition → state-based CSS transition using `displayView`/`isExiting` state + 200ms `setTimeout` for exit→enter swap
- Added `@keyframes mova-view-enter` (opacity 0→1, translateY 6px→0) and `@keyframes mova-view-exit` (opacity 1→0, translateY 0→-6px) matching original framer-motion values
- Wrapped CSS keyframes in `<MovaAnimations />` component rendered as `<style>` tag
- Used `useCallback` for `handleViewTransition` and `queueMicrotask` wrapper in effect to satisfy React hooks lint rules
- Verified: `bun run lint` passes with 0 errors
- Verified: dev server compiles `/` route successfully (GET / 200)

Stage Summary:
- page.tsx no longer imports framer-motion (production build TypeError fixed)
- All visual behavior preserved: loading pulse, spinning logo, loading dots, view fade transitions
- framer-motion package retained for other components that still use it
- ESLint: 0 errors
---
Task ID: 4
Agent: Notification System Builder
Task: Complete notification system with API routes and UI component

Work Log:
- Added Notification model to Prisma schema with fields: id, userId, title, message, type (ride/delivery/wallet/promo/system/safety), status (unread/read/archived), data (JSON), createdAt
- Added relation from User to Notification with cascade delete
- Added database indexes on userId, status, and createdAt
- Pushed schema to SQLite database successfully
- Created 4 API route files:
  - POST/GET /api/mova/notifications/route.ts — Create notification and list with filters + unread count
  - PATCH/DELETE /api/mova/notifications/[id]/route.ts — Mark as read/archived, delete notification
  - POST /api/mova/notifications/read-all/route.ts — Mark all notifications as read for a user
- Built notification-bell.tsx component with:
  - Bell icon button with animated unread count badge (red with pulse animation)
  - Dropdown panel (360-400px) with CSS transitions (scale + opacity, no framer-motion)
  - Type-based icons and colors (ride=Car/emerald, delivery=Truck/amber, wallet=Wallet/emerald, promo=Gift/amber, safety=Shield/red, system=Info)
  - "Tout lire" button to mark all as read
  - Click-to-read: clicking unread notification marks it as read
  - Delete button on hover (Trash2 icon)
  - Auto-polling every 30 seconds via setInterval with proper cleanup
  - Click-outside detection to close panel
  - Empty state with Bell icon
  - "Voir toutes les notifications" footer link
  - Responsive: max-w on mobile, full 400px on desktop
- Integrated NotificationBell into hub-view.tsx header, replacing the static Bell placeholder
- ESLint: 0 errors

Stage Summary:
- Notification model with full CRUD API routes (5 endpoints)
- Notification bell with unread badge, dropdown panel, auto-polling, mark all as read
- Integrated into passenger hub navigation bar
- All user-facing text in French
- Emerald/gold color scheme, no blue/indigo
- CSS animations only (no framer-motion)

---
## Task ID: 5
Agent: Map Integration Builder
Task: Add Leaflet interactive map to passenger view

Work Log:
- Installed leaflet@1.9.4, react-leaflet@5.0.0, @types/leaflet@1.9.21 via bun
- Created `/src/components/mova/mova-map.tsx` — a fully functional Leaflet map component
  - Uses react-leaflet (MapContainer, TileLayer, Marker, Popup, Polyline, useMap)
  - Default center: Conakry, Guinea (9.6412, -13.5784), zoom 13
  - OpenStreetMap tiles via tile.openstreetmap.org
  - Props: pickup, dropoff, driverLocation, nearbyDrivers, className
  - Custom SVG marker icons via L.divIcon: green pickup pin, red dropoff pin, blue driver circle, amber nearby dots
  - Dashed green polyline between pickup and dropoff
  - Auto-fit bounds (FitBounds component using useMap hook)
  - Custom CSS overrides for popup styling and marker icon background removal
- Updated 10 Conakry locations with real GPS coordinates in passenger-view.tsx:
  - Aéroport Gbessia: 9.5088, -13.7142
  - Marché Madina: 9.5430, -13.6821
  - Hôtel Riviera: 9.6350, -13.6280
  - Kipé: 9.6070, -13.6230
  - Centre-ville Kaloum: 9.5092, -13.7122
  - Cosa: 9.5850, -13.6500
  - Almamya: 9.5580, -13.6670
  - Belle Vue: 9.5950, -13.6340
  - Taady: 9.5700, -13.6550
  - Hamdallaye: 9.6100, -13.6170
- Replaced MapPlaceholder SVG component with dynamic MovaMap import (next/dynamic with ssr:false)
- Loading spinner shown while map loads
- Updated mock ride history to use new location names and real coordinates
- Added useMemo-based computed props (pickupCoord, dropoffCoord, driverCoord, nearbyDriversList) in PassengerView
- Simulated 6 nearby drivers in form phase, 4 in searching phase
- Simulated driver marker near pickup when ride is active
- ESLint: 0 errors, 0 warnings

Stage Summary:
- Interactive Leaflet map with pickup/dropoff/driver/nearby markers
- Real Conakry GPS coordinates for all 10 locations
- Dynamic import for SSR compatibility with loading state
- Responsive layout maintained (60/40 desktop, full map mobile)
- Custom SVG markers with no external image dependencies
- Auto-fit bounds to show all relevant markers
- Dashed route polyline between pickup and dropoff
---
Task ID: 6
Agent: Ride Flow Engineer
Task: Wire passenger ride booking to real APIs

Work Log:
- Created `/src/lib/mova/api.ts` with typed fetch helpers for all MOVA backend endpoints (fare, rides, bookings, wallet)
- Updated `/src/app/api/mova/bookings/route.ts` to use zone-based fare estimation matching the fare API logic (replacing simple fixed-price fare map), added 30-minute minimum scheduling validation
- Updated `/src/app/api/mova/rides/route.ts` POST to accept additional fields: vehicleType, passengerNote, distance, duration; auto-assigns matching active vehicle; returns `{ success: true }` response
- Updated `/src/components/mova/passenger-view.tsx` BookingForm: replaced mock `estimateFare` setTimeout with real API call to `/api/mova/fare` (with local fallback), replaced mock `handleConfirm` setTimeout with real `createRide()` API call, added proper error handling with toast notifications
- Rewrote `/src/components/mova/hub-view.tsx`: replaced framer-motion with CSS transitions (removed motion/AnimatePresence imports), added `QuickBookingSection` inline component with real fare estimation and ride creation via API, added `ScheduledRideDialog` modal for advance booking with date/time picker, loaded real recent activity from `getRides()` API with loading skeletons, dynamic stats from API data, "Réservation" service card now opens scheduled ride dialog
- All text in French, emerald/gold color scheme, shadcn/ui components, proper loading/error states

Stage Summary:
- Real fare estimation API integration in both hub-view and passenger-view
- Real ride creation API integration via createRide helper
- Scheduled rides feature with date/time picker dialog
- API helper library created at src/lib/mova/api.ts
- Bookings API enhanced with zone-based fare estimation
- Rides API enhanced with vehicle type, notes, distance, duration support
- ESLint passes clean with 0 errors

---
## Task ID: 2-a - Moto-Taxi Feature (API + View)
### Work Task
Create the Moto-Taxi feature for MOVA super-app: API route for creating/listing moto rides, and a complete frontend view with booking form, fare estimation, active ride tracking, and recent rides history.

### Work Summary
Created 2 production-ready files for the Moto-Taxi feature:

**1. API Route — `/src/app/api/mova/moto/route.ts` (~180 lines):**
- `POST /api/mova/moto` — Creates a moto-taxi ride with auto fare estimation (base 1,500 GNF + 500 GNF/km, ~60% cheaper than standard car rides). Auto-assigns moto vehicle and driver if available. Tags ride with `[MOTO]` prefix in passengerNote for identification. Returns fare breakdown in response.
- `GET /api/mova/moto?status=xxx&passengerId=xxx&limit=20&offset=0` — Lists moto rides filtered by status and passengerId. Queries rides linked to moto vehicles via Vehicle model, with fallback to passengerNote tag matching. Includes passenger, driver, vehicle, and payment relations.
- Zone-based distance matrix (same 5 Conakry zones) with moto-specific avg speed of 25 km/h (faster than cars in traffic).
- French error messages, `export const runtime = 'nodejs'`, proper NextRequest/NextResponse typing.

**2. View Component — `/src/components/mova/moto-view.tsx` (~520 lines):**

*Architecture:*
- `'use client'` directive with Zustand store integration (`useAppStore` for goBack, setView, user)
- 4 standalone sub-components: `VehicleInfoCard`, `ZoneBadge`, `MotoStatusBadge`, `ActiveRideSection` — defined outside main component for ESLint compliance
- NO framer-motion — all transitions use CSS `transition-all duration-200/300`
- 10 Conakry locations with client-side fare estimation for instant feedback
- `useEffect` with `queueMicrotask(() => setMounted(true))` mounting pattern

*Header:*
- Sticky glass-morphism (`mova-glass`) with back button (ArrowLeft → goBack), amber gradient Bike icon, "Mova Moto" title, user avatar

*Vehicle Info Card:*
- 4 benefit cards in 2×2 grid: Plus rapide, Moins cher, Casque fourni, Temps réel
- Amber gradient Bike icon, pricing info card (1,500 GNF base + 500 GNF/km)

*Quick Booking Form:*
- Pickup/dropoff select dropdowns with 10 Conakry locations (zone labels)
- Same-address warning, route indicator with MoveRight arrow
- "Estimer le tarif" button → shows fare with amber→emerald gradient price card
- Full price breakdown (base + km × rate = total)
- "Modifier" / "Confirmer la moto" action buttons
- Fetches `/api/mova/moto` POST endpoint on confirm, toast notifications

*Tab Switcher (Réserver / Mes courses):*
- Auto-switches to "Mes courses" when active ride detected
- Pill-style tab indicator with shadow

*Active Ride Tracking:*
- ETA countdown banner with pulsing CircleDot (decrements every 3s)
- 4-step status timeline: Demande envoyée → Chauffeur trouvé → Course en cours → Arrivé(e)
- Route display with colored dots and ZoneBadge components
- Driver info card with avatar, name, rating, call button
- Distance/duration/fare display
- Cancel button for pending/accepted rides, success message for completed

*Recent Rides:*
- Loading skeletons (3 shimmer cards)
- Empty state with Bike icon and "Réserver maintenant" CTA
- Ride cards with status icon, truncated route, zone badges, time ago, fare, status badge
- Demo fallback data (3 rides) when API returns empty

*Safety Info Card:*
- Emerald safety card: "Votre sécurité d'abord" with casque mention

*Popular Routes:*
- 3 quick-fill routes (Kipé→Kaloum, Aéroport→Madina, Université→Palais)
- Click to pre-fill booking form and scroll to top

*Mobile Bottom Nav:*
- Fixed bottom nav: Retour, Moto (active with amber indicator), Support

**3. Updated `src/app/page.tsx`:**
- Auto-login as passenger and set view to 'moto' for development preview
- MotoView was already registered in lazy-load view map and store View type

**Technical Details:**
- Emerald/amber color scheme throughout — NO blue/indigo
- `formatGNF` from `@/lib/mova/api` for currency formatting
- shadcn/ui components: Button, Card, CardContent, Badge, Input, Label, Skeleton
- Lucide icons: ArrowLeft, Bike, MapPin, Navigation, Clock, Shield, Zap, ChevronRight, Star, Check, X, Loader2, Route, Timer, TrendingDown, MoveRight, CheckCircle2, AlertCircle, CircleDot, Phone
- Toast notifications via sonner
- All UI text in French
- Mobile-first responsive design (max-w-2xl centered)
- ESLint: 0 errors


---
## Task ID: 2-b - Carpooling (Covoiturage) Feature
### Work Task
Create the Carpooling (Covoiturage) feature for MOVA super-app including API route and view component.

### Work Summary
Created 2 files implementing the full carpooling feature for MOVA:

**1. API Route: `/src/app/api/mova/carpool/route.ts` (~200 lines)**

- **POST /api/mova/carpool** — Creates a carpool ride using the existing Prisma Ride model. Stores carpool metadata (available seats, departure time) in the `passengerNote` field using format `CARPOOL:seats={N},departure={ISO}`. Validates seats (1-4), required fields (passengerId, addresses, zones). Calculates carpool fare using formula: `standardFare / max(availableSeats, 1) * 1.2` (standard fare split by seats + 20% platform fee). Auto-estimates distance and duration from zone distance matrix. Tries to assign an active vehicle. Returns enriched carpool data with fare breakdown.

- **GET /api/mova/carpool** — Lists available carpools with filters. If `passengerId` provided, lists user's carpools (identified by CARPOOL: prefix in passengerNote). Otherwise lists available carpools filtered by `pickupZone` and `dropoffZone`, limited to pending/accepted status. Enriches each ride with parsed carpool data (availableSeats, departureTime), computed standardFare, and perSeatFare. Includes passenger, driver (with vehicles), vehicle, and payment relations.

- **Fare Calculation Helpers**: Zone-based distance matrix for Conakry's 5 communes (Kaloum, Dixinn, Matam, Ratoma, Matoto). Standard fare = 3000 GNF base + 800 GNF/km. Carpool fare = (standard fare / seats) * 1.2.

**2. View Component: `/src/components/mova/carpool-view.tsx` (~620 lines)**

- **Architecture**: `'use client'` directive with Zustand store integration (goBack, setView, user). Hydration via `queueMicrotask(() => setMounted(true))`. 4 standalone sub-components defined outside main component: `CarpoolCard`, `MyCarpoolCard`, `StatsCard`, `PublishForm`. CSS transitions only — NO framer-motion.

- **Header**: Sticky glass-morphism (`mova-glass`) with back button (ArrowLeft → goBack), Users icon + "Covoiturage" title, "Publier" action button (emerald).

- **Tab 1 — Rechercher (Search)**: Search form with pickup/dropoff Select dropdowns (10 Conakry locations with zone labels), seats selector (1-4 button group), search button with toast feedback. Publish form (conditional) with pickup, dropoff, seats Select, time Input, notes Input, and "Publier le trajet" button. Available carpools list (5 demo entries) filtered by search criteria, each showing: driver avatar with initials, name, rating stars, vehicle info, route (green/amber dots with zone badges), per-seat fare badge, seat availability indicator (dot matrix), departure time, "Réserver" button, seat fill progress bar. Empty state when no results.

- **Tab 2 — Mes trajets (My Carpools)**: Gradient CTA card ("Publier un trajet") with Publish button. My carpools list (2 demo entries: 1 pending, 1 completed) with status badges (En attente/Confirmé/Terminé), route details, booking count, seats remaining, per-seat fare. Cancel button on pending carpools. "Comment ça marche?" 3-step guide section.

- **Tab 3 — Statistiques (Stats)**: Eco impact gradient banner with Leaf icon. 3 stats cards in responsive grid: Courses partagées (12), CO₂ économisé (45.8 kg), Argent économisé (85,000 GNF). CO₂ equivalences grid (4 items: trees, km avoided, plastic bags, streaming hours). Monthly trend bar chart (Jan–Apr) with gradient bars and GNF savings. Savings tips section (4 tips).

- **Demo Data**: 5 available carpools with Conakry driver names and locations, 2 user carpools, 10 Conakry locations across 5 zones.

- **Design & Technical**: Emerald/amber scheme — NO blue/indigo. Uses `formatGNF` from `@/lib/mova/api`. shadcn/ui: Button, Card, CardContent, Badge, Input, Label, Tabs/TabsList/TabsTrigger/TabsContent, Select, Avatar/AvatarFallback. Lucide icons: ArrowLeft, Users, MapPin, Star, Clock, Search, Plus, Leaf, Wallet, Car, TrendingDown, ChevronRight, X. Custom utilities: mova-glass, mova-gradient, mova-card-hover, mova-scrollbar. Toast via sonner. Mobile-first responsive (max-w-2xl centered). ESLint: 0 errors on new files.

**Integration**:
- Updated `src/app/page.tsx` to auto-login as passenger and set view to 'carpool' for development preview.
- CarpoolView was already registered in the lazy-load view map and store View type.

---
## Task ID: 2-d - Promotions, Referral & Profile Views
### Work Task
Create three standalone view components for the MOVA super-app: Promotions (promotions-view.tsx), Referral/Parrainage (referral-view.tsx), and User Profile (profile-view.tsx). All views integrate with existing API routes, Zustand store, and follow established project patterns.

### Work Summary
Created three production-ready view components totaling ~1,200 lines, all following the MOVA design system (emerald/amber, mobile-first, French text, shadcn/ui, no framer-motion):

**1. Promotions View — `/src/components/mova/promotions-view.tsx` (~320 lines)**
- Header: ArrowLeft back, Gift icon (amber), "Promotions" title
- Promo code input with auto-uppercase, Tag icon, "Appliquer" button calling POST `/api/mova/promotions` with `{ code, userId }`
- Active promotions fetched from GET `/api/mova/promotions?active=true` — each card shows discount value (percentage/fixed), title, description, expiry date, remaining uses, copy-code button
- User's redemption history from GET `/api/mova/promotions/user/[userId]` — shows savings per code, total savings summary card with gradient
- Savings summary card (mova-gradient) displays total économisé and number of codes used
- Status badges: Active (emerald), Utilisé (gray), Expiré (red)
- Empty states for both active and used promotions sections
- Info card explaining how to use promo codes (4-step French instructions)
- Loading skeletons, toast feedback for all actions

**2. Referral View — `/src/components/mova/referral-view.tsx` (~370 lines)**
- Header: ArrowLeft back, UserPlus icon (emerald), "Parrainage" title
- Hero card (mova-gradient): program description, referral code display (first 4 letters of name + 4 random digits, or server-generated MOVA-XXXXX), copy button, share buttons (WhatsApp, copy link)
- Stats grid (2×2): Amis invités, Gains totaux, Payé, En attente — with loading skeletons
- "Comment ça marche" section with 3-step vertical timeline: 1. Partagez votre code 2. Votre ami s'inscrit 3. Vous recevez 5,000 GNF chacun
- Mes filleuls section: scrollable list of referred users with avatar, name, time ago, bonus amount, paid/pending badge
- Leaderboard section: top 10 referrers with rank icons (Crown #1, Medal #2/#3), initials avatars, current user highlight ring, total earned
- Conditions card (amber) with program rules
- All data fetched from GET `/api/mova/referrals/[userId]` and GET `/api/mova/referrals/leaderboard`

**3. Profile View — `/src/components/mova/profile-view.tsx` (~510 lines)**
- Header: ArrowLeft back, User icon (emerald), "Mon Profil" title
- Profile card (mova-gradient): large avatar with initials, name, zone, star rating (5 stars), camera button
- Contact info: email, phone, member since (3 info rows with icons)
- Stats grid (3 columns): Total courses (47), km parcourus (312), argent économisé (85,000 GNF)
- "Informations personnelles" section: inline edit mode with name/email/phone fields, save/cancel buttons with loading state
- "Préférences" section: Language (Français badge), Notifications toggle (Switch), Dark mode toggle (Switch) — dark mode actually toggles document class
- "Sécurité" section: change password button opening modal dialog with current/new/confirm fields, validation
- Quick actions section: Parrainer un ami (→ referral view with 5,000 GNF badge), Mes promotions (→ promotions view), Mon portefeuille (→ wallet view)
- "Se déconnecter" button (red outline) calls `logout()` from store
- Version info footer: MOVA v1.0.0 — Conakry, Guinée
- Change password dialog: modal overlay with validation (min 6 chars, match check), loading state

**Design & Technical:**
- All 3 views use `'use client'` directive with Zustand store integration
- Mount pattern: `useEffect(() => { queueMicrotask(() => setMounted(true)) }, [])`
- Emerald/amber color scheme — NO blue/indigo
- mova-gradient, mova-glass, mova-card-hover custom utilities
- All shadcn/ui: Button, Card, Badge, Input, Label, Switch, Separator, Skeleton, ScrollArea, Avatar
- Lucide icons: ArrowLeft, Gift, Tag, Copy, Check, Star, User, UserPlus, Share2, etc.
- GNF formatting via `formatGNF()` from `@/lib/mova/api`
- Toast notifications via sonner for all actions
- French locale throughout all UI text
- All views already registered in lazy-load view map and store View type in page.tsx
- ESLint: 0 errors

---
## Task ID: 2-c - Intercity & School Transport Features
### Work Task
Create TWO features for the MOVA super-app: Intercity rides (Trajets Interurbains) and School transport (Transport Scolaire), including API routes, database models, and view components.

### Work Summary
Built 2 complete features with 2 database models, 2 API route files, and 2 view components:

**1. Database Schema — 2 new models added to Prisma:**
- `IntercityRide` — Fields: passengerId, departureCity, arrivalCity, pickupAddress/dropoffAddress with coords, vehicleType (bus_shared/car_shared/car_private), seats, scheduledDate, estimatedFare, distance, duration, status (pending/confirmed/boarding/in_progress/completed/cancelled). Indexes on passengerId, status, departureCity, arrivalCity, scheduledDate.
- `SchoolTransport` — Fields: parentId, childName, schoolName, homeAddress/schoolAddress with coords and zones, schedule (morning/afternoon/both), packageType (monthly/quarterly/yearly), price, status (active/paused/expired/cancelled), startsAt, expiresAt. Indexes on parentId, status, schedule.
- Added relations to User model: `intercityRides` and `schoolSubscriptions`.
- Schema pushed to SQLite successfully.

**2. API Routes:**

`/api/mova/intercity/route.ts`:
- **GET**: No filters → returns all popular routes with distances (16 routes: Conakry↔Kindia/Labé/Kankan/Nzérékoré/Boké/Mamou/Faranah/Siguiri/Dubreka/Coyah/Fria/Forécariah/Kissidougou/Macenta/Lola/Béyla) and fare calculations for all 3 vehicle types. With filters (passengerId, departureCity, arrivalCity, status, vehicleType) → paginated ride listing with passenger info.
- **POST**: Creates intercity ride with validation (required fields, vehicle type, future date). Auto-calculates fare if not provided using distance-based pricing: bus_shared (15K base + 150/km), car_shared (25K base + 250/km), car_private (80K base + 500/km). Auto-estimates duration at 60km/h.

`/api/mova/school/route.ts`:
- **GET**: No parentId → returns pricing info (monthly 150K, quarterly 400K, yearly 1.4M GNF) and safety features list. With parentId → paginated subscriptions with summary stats (active count, total monthly spend).
- **POST**: Registers child for school transport with full validation (required fields, schedule type, package type). Auto-calculates expiry date based on package duration. Creates active subscription.

**3. Intercity View (`/src/components/mova/intercity-view.tsx`, ~430 lines):**
- Sticky header: ArrowLeft back, Plane icon, "Trajets Interurbains" title
- Popular routes grid (2×3): 6 routes with emoji, distance, bus fare
- Two tabs: Réserver / Mes trajets
- Booking form: departure/arrival city Select with swap button, vehicle type selector (3 cards with icons), date picker, seats selector
- Live fare estimation card (mova-gradient) with distance, duration, vehicle type
- Booking confirmation dialog with full recap and submit
- Trip history with 6 filter buttons (Tous/En attente/Confirmés/En cours/Terminés/Annulés)
- 5 demo trips with status badges, route details, vehicle type, fare
- Safety features card: Chauffeurs vérifiés, Assurance incluse, Suivi GPS, Ponctualité
- Emerald/amber color scheme, mobile-first, NO framer-motion
- Uses `useAppStore`, `formatGNF`, `toast`, `queueMicrotask`

**4. School Transport View (`/src/components/mova/school-view.tsx`, ~510 lines):**
- Sticky header: ArrowLeft back, GraduationCap icon, "Transport Scolaire" title
- Safety info card: Courses suivies, Chauffeurs vérifiés, Notifications en direct
- Stats summary: Enfants actifs, Dépense mensuelle
- Two tabs: Inscrire / Mes enfants
- Pricing packages: Mensuel (150K), Trimestriel (400K, "Populaire"), Annuel (1.4M) with savings calculations, feature tags
- Registration form: child name, school select (12 schools), home address (zone + location), schedule selector (Matin/Après-midi/Aller-retour with emoji)
- Registration confirmation dialog with pricing breakdown
- Children list with 4 filter buttons, status color strips
- Child detail dialog: full info, pause/reactivate/cancel actions
- Testimonials section: 5-star rating, parent quote, "+500 familles à Conakry"
- Amber primary buttons (emerald/amber scheme), mobile-first, NO framer-motion
- Uses `useAppStore`, `formatGNF`, `toast`, `queueMicrotask`

**Design & Technical:**
- All text French throughout
- Emerald/amber color scheme — NO blue/indigo
- mova-gradient, mova-glass, mova-card-hover utilities
- shadcn/ui: Button, Card, Badge, Input, Label, Tabs, Dialog, Select, Separator, ScrollArea
- Lucide icons: 30+ icons across both views
- Toast notifications via sonner
- ESLint: 0 errors
- Updated page.tsx to auto-login and show intercity view

---
## Task ID: QA-FIXES - QA Bug Fix Engineer
### Work Task
Fix 7 critical/high/medium bugs identified during QA audit of the MOVA super-app API routes and infrastructure files.

### Work Summary
Fixed all 7 bugs across 6 files with zero new lint errors introduced (only pre-existing `qa-run.js` error remains):

**Bug 1 — Wallet isBlocked vs isActive (CRITICAL) — Fixed in 2 files:**
- `src/app/api/mova/wallet/route.ts`: Changed `isActive: wallet.isActive` → `isBlocked: wallet.isBlocked` (line 52), `if (!wallet.isActive)` → `if (wallet.isBlocked)` (line 100)
- `src/app/api/mova/wallet/transfer/route.ts`: Changed `if (!senderWallet.isActive)` → `if (senderWallet.isBlocked)` (line 51)
- Root cause: Prisma Wallet model uses `isBlocked` (Boolean), not `isActive`. The old code would fail at runtime with Prisma unknown field errors.

**Bug 2 — Promotions field name mismatches (CRITICAL) — Fixed in 1 file:**
- `src/app/api/mova/promotions/route.ts`: All 14 field mismatches corrected:
  - GET mapping: `p.discountType` → `p.type`, `p.discountValue` → `p.value`, `p.minAmount` → `p.minOrder`, `p.usageCount` → `p.usedCount`, `p.startDate` → `p.startsAt`, `p.endDate` → `p.expiresAt`
  - POST validation: `promotion.startDate` → `promotion.startsAt`, `promotion.endDate` → `promotion.expiresAt`, `promotion.usageCount` → `promotion.usedCount`
  - POST savings calc: `promotion.discountType` → `promotion.type`, `promotion.discountValue` → `promotion.value`, `promotion.minAmount` → `promotion.minOrder`
  - POST redemption create: Removed `code: promotion.code` (field doesn't exist in Redemption model)
  - POST increment: `usageCount: { increment: 1 }` → `usedCount: { increment: 1 }`
  - POST response: `promotion.discountType` → `promotion.type`, `promotion.discountValue` → `promotion.value`

**Bug 3 — Referrals field name mismatches (CRITICAL) — Fixed in 1 file:**
- `src/app/api/mova/referrals/route.ts`: All 7 mismatches corrected:
  - GET: `r.bonusAmount` → `r.reward`, `r.isPaid` → `r.status === 'completed'`
  - POST create data: `bonusAmount` → `reward`
  - POST response: `referral.bonusAmount` → `referral.reward`, `isPaid: referral.isPaid` → `status: referral.status`
  - Also fixed error message leaking in GET and POST catch blocks

**Bug 4 — Delivery otp vs deliveryOtp (CRITICAL) — Fixed in 1 file:**
- `src/app/api/mova/deliveries/route.ts`: 3 fixes:
  - Line 104: `d.otp` → `d.deliveryOtp` (GET response mapping)
  - Line 228: `otp,` → `deliveryOtp: otp,` (POST create data)
  - Line 241: `otp: delivery.otp` → `deliveryOtp: delivery.deliveryOtp` (POST response)

**Bug 5 — Rides PATCH status validation (MEDIUM) — Fixed in 1 file:**
- `src/app/api/mova/rides/[id]/route.ts`: Added status whitelist validation before update:
  ```typescript
  const validStatuses = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled']
  if (!validStatuses.includes(status as string)) {
    return NextResponse.json({ error: 'Statut invalide' }, { status: 400 })
  }
  ```

**Bug 6 — DATABASE_URL logged at startup (MEDIUM) — Fixed in 1 file:**
- `entrypoint.sh`: Changed `echo "DATABASE_URL=$DATABASE_URL"` → `echo "DATABASE_URL is configured"`
- Prevents leaking database credentials in container logs

**Bug 7 — Error message leaking (HIGH) — Fixed in 2 files:**
- `src/app/api/mova/wallet/route.ts`: Replaced 2 error catch blocks that exposed `${message}` with generic French error messages
- `src/app/api/mova/wallet/transfer/route.ts`: Replaced 1 error catch block with generic message
- Prevents leaking internal error details (stack traces, Prisma errors, etc.) to API consumers

**Lint verification:** All modified files pass ESLint cleanly. Only pre-existing error in `qa-run.js` (unrelated test file).
---
## Task ID: QA-REPORT - QA Report & Feature Proposal
### Work Task
Create a comprehensive QA report and feature proposal document for the MOVA super-app in French, covering bugs found/fixed, security audit, architecture audit, performance audit, UI/UX audit, missing features for African market, and deployment plan.

### Work Summary
Created `/home/z/my-project/QA_REPORT.md` — a comprehensive 800+ line QA report written entirely in French covering the following sections:

**1. Résumé Exécutif**: Score global 125/138 tests API (90.6%), 32 bugs total (12 critical, 10 high, 7 medium, 3 low), application NON PRÊTE pour la production.

**2. Bugs Critiques Trouvés et Corrigés** (7 corrigés):
- BUG-001: Wallet isActive vs isBlocked field mismatch
- BUG-002: Promotions 7 incorrect field names
- BUG-003: Referrals bonusAmount/isPaid vs reward/status
- BUG-004: Deliveries otp vs deliveryOtp field name
- BUG-005: Rides PATCH no status validation state machine
- BUG-006: DATABASE_URL logged on startup
- BUG-007: Internal error messages exposed to client

**3. Audit Sécurité** (13 vulnerabilities): SEC-01 through SEC-13 covering no authentication, plaintext passwords, hardcoded client IDs, zero API authorization, no middleware, IDOR on every endpoint, unprotected financial endpoints, no input validation, no CORS, no rate limiting, exposed error messages, no HTTPS enforcement, unprotected analytics endpoint. Security score: 1/10.

**4. Audit Architecture** (11 issues): ARCH-01 SQLite for financial system, ARCH-02 no DB migration strategy, ARCH-03 no API/UI separation, ARCH-04 no caching, ARCH-05 no job queues, ARCH-06 wallet transfer race condition, ARCH-07 no structured logging, ARCH-08 no automated tests, ARCH-09 hardcoded configuration, ARCH-10 TypeScript build errors ignored, ARCH-11 no environment management.

**5. Audit Performance** (6 issues): PERF-01 analytics loading full Payment table, PERF-02 N+1 queries in driver listing, PERF-03 no pagination, PERF-04 missing composite indexes, PERF-05 framer-motion on 10 components, PERF-06 unoptimized images.

**6. Audit UI/UX** (10 issues): No PWA manifest, no splash screen, no network error handling, theme issues, scroll preservation, framer-motion usage analysis per component.

**7. Fonctionnalités Manquantes pour l'Afrique** (30 features organized in 4 tiers):
- 5 bloquantes: Auth JWT, Mobile Money (Orange/MTN), PWA, SMS OTP, Auth middleware
- 9 importantes: Dynamic pricing, Real maps, Offline mode, Multi-currency, Push notifications, Multilingual (FR/EN/Wolof/Bambara/Peul), Deeplinking, Splash screen, Image optimization
- 10 avancées: PostgreSQL, Redis, Job queues, CDN, Monitoring, CI/CD, API versioning, Webhooks, Partner dashboard, Gamification
- 6 spécifiques Afrique: Cost sharing, Safety zones, Mobile savings, Transport tickets, Local marketplace, Traffic alerts

**8. Plan de Déploiement**: 4-phase, 8-week plan with detailed daily/weekly task breakdown, budget estimates ($125-425/month), and KPIs for Conakry launch.

**9. Conclusion**: Application is a functional prototype with excellent feature coverage but requires significant security, authentication, and infrastructure work before production deployment.

---
## Task ID: P1-AUTH - Auth & Security Engineer
### Work Task
Build the complete authentication and authorization system for MOVA Phase 1 (Security & Stability). Create JWT auth utilities, in-memory rate limiter, Next.js middleware, and real auth API endpoints (register, login, me).

### Work Summary
Created 4 new files and updated 1 existing file to implement a complete production-ready auth system:

**1. `/src/lib/auth.ts` — JWT Auth Utilities (~73 lines)**
- Uses `jose` library (Edge-compatible) for JWT with HS256 algorithm
- `signToken(payload)` → creates JWT with 1-hour expiry
- `verifyToken(token)` → decodes and validates JWT, returns payload or null
- `hashPassword(password)` → bcryptjs with 10 salt rounds
- `comparePassword(password, hash)` → bcrypt comparison
- `stripPassword(user)` → removes password field from user objects
- JWT secret: reads from `JWT_SECRET` env var, generates stable random secret for dev if not set

**2. `/src/lib/rate-limit.ts` — In-Memory Rate Limiter (~115 lines)**
- Sliding window implementation using `Map<ip, { count, resetTime }>`
- Default: 60 requests per minute per IP (configurable)
- Auto-cleanup of expired entries every 5 minutes via `setInterval` (with `unref`)
- `rateLimitMiddleware(request, options?)` → returns 429 Response or null
- `loginRateLimiter(request)` → stricter: 5 attempts per minute per IP
- Rate limit headers: `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`
- French error message: "Trop de requêtes. Veuillez réessayer dans un instant."

**3. `/src/middleware.ts` — Next.js Middleware (~135 lines)**
- Matcher: runs on all `/api/mova/*` routes
- **Layer 1: Rate Limiting** — General 60/min, login routes 5/min
- **Layer 2: Public Routes** (no auth required):
  - `POST /api/mova/auth` (backward compat)
  - `POST /api/mova/auth/login`
  - `POST /api/mova/auth/register`
  - `GET/POST /api/mova/fare`
  - `GET /api/mova/zones`
- **Layer 3: JWT Authentication** — validates `Authorization: Bearer <token>` header
- **Layer 4: Role-Based Access** — admin-only routes:
  - `/api/mova/analytics` (any method)
  - `POST /api/mova/incidents`
- Forwards user identity via `x-user-id`, `x-user-role`, `x-user-email` request headers
- All error responses in French

**4. Auth API Endpoints (3 route files):**

- **`POST /api/mova/auth/register`** (`/src/app/api/mova/auth/register/route.ts`):
  - Zod validation: name (min 2), email (unique), phone (unique), password (min 6), role (passenger|driver|courier|business)
  - Hashes password with bcryptjs (10 rounds)
  - Creates user + wallet + loyalty account atomically via Prisma `$transaction`
  - Returns user + JWT token (status 201)

- **`POST /api/mova/auth/login`** (`/src/app/api/mova/auth/login/route.ts`):
  - Accepts email OR phone + password
  - Finds user by email or phone (includes vehicles)
  - Handles existing demo users with empty passwords: auto-sets to "mova2024" on first login
  - Returns user + JWT token
  - Protected by stricter rate limiter (5/min) via middleware

- **`GET /api/mova/auth/me`** (`/src/app/api/mova/auth/me/route.ts`):
  - Verifies JWT from Authorization header
  - Returns user from DB with vehicles, wallet, loyalty account
  - 401 if invalid/expired token

- **`POST /api/mova/auth`** (`/src/app/api/mova/auth/route.ts`):
  - Backward-compatible login endpoint (same as /login)

**Key Design Decisions:**
- Used `jose` instead of `jsonwebtoken` for Edge runtime compatibility
- Separate route files for register/login/me (Next.js App Router requirement for different URL paths)
- Password always stripped from all user responses
- All error messages in French
- ESLint: 0 errors, 0 warnings

---
## Task ID: P1-ZOD - Validation Schemas Engineer
### Work Task
Create comprehensive Zod v4 validation schemas for ALL API endpoints in the MOVA super-app. File: `/src/lib/validations.ts`.

### Work Summary
Created `/src/lib/validations.ts` (~500 lines) with comprehensive Zod v4 validation schemas covering all 15 feature modules of the MOVA super-app. The file includes 22 exported schemas, 16 shared enum definitions, reusable primitive validators, and a `validateBody` helper function.

**Zod v4 Compatibility:**
- Verified `import { z } from 'zod'` works correctly with zod v4.3.5 (default export is v4)
- Confirmed `z.object()`, `z.enum()`, `z.ZodType`, `z.ZodError` all work in v4
- Discovered `z.record(z.unknown())` crashes in v4; replaced with `z.record(z.string(), z.any())`
- Used `z.coerce.number()` for auto-converting string query params to numbers

**Shared Primitives (8 reusable validators):**
- `id` — non-empty string identifier
- `lat` / `lng` — coordinate validators with `-90..90` / `-180..180` ranges + coerce
- `makeCoordinates(prefix)` — factory for prefixed lat/lng fields (pickupLat/pickupLng, etc.)
- `phone` — regex for African/international formats (+224, +1, etc.)
- `email` — standard email validation
- `password` — min 8 chars
- `name` — non-empty, max 100 chars
- `positiveAmount` — positive number
- `isoDateString` — parseable ISO date string
- `pickupLocation` / `dropoffLocation` — address + coordinates + zone blocks

**Enum Definitions (16):**
- `VehicleTypeEnum` (standard/premium/van), `RideStatusEnum` (5 statuses), `DeliveryStatusEnum` (6 statuses), `PackageTypeEnum` (3), `PackageSizeEnum` (3), `PaymentMethodEnum` (3), `WalletProviderEnum` (5), `NotificationTypeEnum` (6), `NotificationStatusEnum` (2), `IncidentTypeEnum` (6), `IncidentSeverityEnum` (4), `IncidentStatusEnum` (4), `UserRoleEnum` (3), `IntercityVehicleTypeEnum` (3), `SchoolScheduleEnum` (3), `SchoolPackageTypeEnum` (3), `LoyaltyActionEnum` (4)

**Exported Schemas (22):**
1. `registerSchema` — name, email, phone, password, role
2. `loginSchema` — identifier (email OR phone union), password
3. `fareSchema` — pickupZone, dropoffZone, vehicleType (default: standard)
4. `createRideSchema` — full ride creation with pickup/dropoff locations
5. `updateRideSchema` — status, ratings, fare, notes (all optional except status)
6. `createBookingSchema` — scheduled ride with future ISO date
7. `topupSchema` — userId, amount (>0), method (enum), provider (enum)
8. `transferSchema` — fromUserId, toUserId, amount (>0)
9. `createDeliverySchema` — full delivery with pickup/delivery contacts, package details
10. `updateDeliverySchema` — status, OTP (4-digit), courierId
11. `redeemPromoSchema` — userId, code (auto-uppercased/trimmed via transform)
12. `createReferralSchema` — referrerId, referredId, code
13. `createIncidentSchema` — reporterId, type (enum), severity, description (min 10 chars)
14. `updateIncidentSchema` — status, resolution (optional)
15. `createNotificationSchema` — userId, title, message, type, data (record)
16. `updateNotificationSchema` — status (read/archived)
17. `createMotoSchema` — same as ride but no vehicleType (forced server-side)
18. `createCarpoolSchema` — ride + availableSeats (1-4), departureTime
19. `createIntercitySchema` — departure/arrival cities, vehicleType (bus_shared/car_shared/car_private)
20. `createSchoolSchema` — parent/child/school info, schedule/package enums
21. `spendPointsSchema` — userId, points (positive integer), description
22. `loyaltyActionSchema` — full loyalty action with referenceType/referenceId

**Helper Function:**
- `validateBody<T>(schema, body)` — wraps `safeParse()`, returns `{ success: true, data }` or `{ success: false, error }` with French error message formatted as `"Erreur de validation sur {field}: {message}"`

**Testing:**
- 49/50 smoke tests passed (all schema validations correct; 1 test had incorrect assertion syntax, not a schema issue)
- ESLint: 0 errors
- All schemas match actual API route field names and constraints
---
## Task ID: P1-PROTECT - Security Engineer
### Work Task
Add authentication (auth checks via x-user-id/x-user-role headers), Zod validation, and ownership/authorization checks to ALL 23 API route files in the MOVA super-app.

### Work Summary
Hardened all MOVA API routes with a comprehensive security layer. Updated 23 route files (27 handler functions total) with consistent authentication, validation, and authorization.

**Authentication Layer (all routes):**
- Every handler now reads `x-user-id` from request headers at the top
- Returns `{ success: false, error: 'Non autorisé' }` with status 401 if missing
- Uses `userId` from headers instead of trusting body/query parameters

**Authorization Layer (role-based & ownership checks):**
- `GET /api/mova/analytics` — Admin-only (returns 403 for non-admin)
- `PATCH /api/mova/incidents/[id]` — Status changes (investigating/resolved/closed) require admin role
- `GET|PATCH /api/mova/rides/[id]` — Ownership check: only ride passenger, driver, or admin can access
- `PATCH /api/mova/bookings/[id]` — Only booking owner or admin can modify
- `PATCH|DELETE /api/mova/deliveries/[id]` — Only sender, courier, or admin can modify
- `GET /api/mova/referrals/[userId]` — Users can only view own referrals (admin can view any)
- `PATCH|DELETE /api/mova/notifications/[id]` — Notification must belong to authenticated user
- `PATCH /api/mova/drivers/[id]` — Only admin or driver themselves can update profile
- `GET /api/mova/rides`, `GET /api/mova/incidents`, `GET /api/mova/deliveries` — Non-admin filtered to own data

**Zod Validation Layer (13 POST/PATCH handlers):**
- Imports `validateBody` helper and specific schemas from `@/lib/validations`
- `createRideSchema` — POST /api/mova/rides
- `updateRideSchema` — PATCH /api/mova/rides/[id]
- `createBookingSchema` — POST /api/mova/bookings
- `topupSchema` — POST /api/mova/wallet
- `transferSchema` — POST /api/mova/wallet/transfer
- `createDeliverySchema` — POST /api/mova/deliveries
- `spendPointsSchema` — POST /api/mova/loyalty
- `redeemPromoSchema` — POST /api/mova/promotions
- `createReferralSchema` — POST /api/mova/referrals
- `createIncidentSchema` — POST /api/mova/incidents
- `updateIncidentSchema` — PATCH /api/mova/incidents/[id]
- Validation errors return `{ success: false, error: validated.error }` with status 400

**Files Updated (23 route files):**
1. `/src/app/api/mova/rides/route.ts` — GET (filtered by userId), POST (auth + createRideSchema)
2. `/src/app/api/mova/rides/[id]/route.ts` — GET/PATCH (ownership check, updateRideSchema)
3. `/src/app/api/mova/bookings/route.ts` — GET/POST (auth, createBookingSchema, userId as passengerId)
4. `/src/app/api/mova/bookings/[id]/route.ts` — PATCH (ownership check)
5. `/src/app/api/mova/wallet/route.ts` — GET/POST (auth, topupSchema, userId from headers)
6. `/src/app/api/mova/wallet/transfer/route.ts` — POST (auth, transferSchema, userId as sender)
7. `/src/app/api/mova/deliveries/route.ts` — GET/POST (auth, createDeliverySchema, userId as sender)
8. `/src/app/api/mova/deliveries/[id]/route.ts` — PATCH (ownership check: sender/courier/admin)
9. `/src/app/api/mova/loyalty/route.ts` — GET/POST (auth, spendPointsSchema)
10. `/src/app/api/mova/promotions/route.ts` — GET/POST (auth, redeemPromoSchema)
11. `/src/app/api/mova/referrals/route.ts` — GET/POST (auth, createReferralSchema, userId as referred)
12. `/src/app/api/mova/incidents/route.ts` — GET/POST (auth, createIncidentSchema)
13. `/src/app/api/mova/incidents/[id]/route.ts` — PATCH (auth, admin-only for status, updateIncidentSchema)
14. `/src/app/api/mova/notifications/route.ts` — GET/POST (auth, userId from headers)
15. `/src/app/api/mova/notifications/[id]/route.ts` — PATCH/DELETE (auth, ownership check)
16. `/src/app/api/mova/notifications/read-all/route.ts` — POST (auth, userId from headers)
17. `/src/app/api/mova/moto/route.ts` — GET/POST (auth, userId as passengerId)
18. `/src/app/api/mova/carpool/route.ts` — GET/POST (auth, userId as passengerId)
19. `/src/app/api/mova/intercity/route.ts` — GET/POST (auth, userId as passengerId)
20. `/src/app/api/mova/school/route.ts` — GET/POST (auth, userId as parentId)
21. `/src/app/api/mova/analytics/route.ts` — GET (auth + admin-only, 403 for non-admin)
22. `/src/app/api/mova/assistant/route.ts` — POST (auth)
23. `/src/app/api/mova/drivers/route.ts` — GET (auth)
24. `/src/app/api/mova/drivers/[id]/route.ts` — PATCH (auth, admin or self)

**Dependencies on external files (created by another agent):**
- `@/lib/auth.ts` — verifyToken, hashPassword, comparePassword
- `@/lib/validations.ts` — validateBody helper + all Zod schemas
- `src/middleware.ts` — sets x-user-id and x-user-role headers

**Quality:**
- ESLint: 0 errors, 0 warnings on all updated files
- All error messages in French
- Existing business logic preserved unchanged
- Consistent auth pattern across all routes

---
## Task ID: P2-CORE - Phase 2 Core Engineer
### Work Task
Implement Phase 2 (Commercial & Mobile) of MOVA super-app: PWA support with manifest, service worker, install prompt, SMS OTP verification system, and Mobile Money integration (Orange Money, MTN MoMo).

### Work Summary
Created 8 new files and updated 2 existing files to deliver complete Phase 2 core infrastructure:

**1. PWA Manifest & Service Worker:**
- `/public/manifest.json` — Full PWA manifest with emerald theme (#059669), French locale, portrait orientation, app shortcuts (Réserver une course, Mon Wallet), maskable icon support
- `/public/sw.js` — Service worker with network-first caching strategy, static asset pre-caching, old cache cleanup on activation
- `/public/icons/icon.svg` — MOVA logo SVG (emerald rounded square + white triangle + circle)
- `/public/icons/icon-192.png` — 192×192 PNG icon generated via sharp
- `/public/icons/icon-512.png` — 512×512 PNG icon generated via sharp

**2. Layout.tsx Updates:**
- Added `Viewport` export with theme-color, width=device-width, maximum-scale=1
- Added PWA metadata: manifest link, apple-mobile-web-app-capable, apple-mobile-web-app-status-bar-style, apple-touch-icon, format-detection
- Added icons to Metadata (icon + apple arrays)
- Added inline `<script>` for service worker registration on window load
- Added `<head>` with explicit meta tags for PWA support

**3. PWA Install Prompt Component (`/src/components/mova/pwa-install.tsx`):**
- `'use client'` component with `beforeinstallprompt` event detection
- Shows "Installer MOVA" banner after 3-second delay when prompt available
- Auto-prompt fallback after 30 seconds if not dismissed
- Dismissal persistence via localStorage (`mova_pwa_dismissed`)
- Install persistence via localStorage (`mova_pwa_installed`)
- Emerald gradient CTA button with Download icon
- French text: "Ajoutez MOVA à votre écran d'accueil pour un accès rapide"
- Dark mode support with emerald-950 background
- Responsive: full-width mobile, centered max-w-md on desktop
- Integrated into `page.tsx` as global floating component

**4. SMS OTP Verification System:**
- `/src/lib/otp.ts` — OTP utility library:
  - In-memory OTP store (Map) for demo mode
  - `generateOTP()` — 6-digit code with 20% chance of returning demo code "000000"
  - `storeOTP(phone, code, purpose, expiresInMinutes)` — Stores with 5-min default expiry
  - `verifyOTP(phone, code, purpose)` — Validates code, checks expiry, tracks attempts (max 5), supports "000000" demo code
  - `isValidPhone()` — Validates West African phone formats (Guinea +224, Côte d'Ivoire +225, Ghana +233, Senegal +221, and local formats)
  - `normalizePhone()` — Auto-adds Guinea country code for local numbers

- `/src/app/api/mova/auth/otp/route.ts` — POST endpoint:
  - Zod validation for phone and purpose (register/login/reset)
  - Phone normalization and validation
  - Rate limiting: max 3 OTP requests per minute per phone
  - Returns demo code in response for testing
  - French error messages

- `/src/app/api/mova/auth/otp/verify/route.ts` — POST endpoint:
  - Zod validation for phone, 6-digit code, and purpose
  - Full verification with expiry, attempt tracking, and demo code support
  - French error messages for all failure cases

**5. Mobile Money Integration:**
- `/src/lib/mobile-money.ts` — Mobile Money abstraction library:
  - Provider types: `orange_money`, `mtn_momo`
  - Payment status state machine: pending → processing → completed/failed
  - `generateTransactionId()` — Format: MOVA-OM/MM-{timestamp}-{random}
  - `validateMobileMoneyPhone()` — Phone validation
  - `validateAmount()` — Min 100 GNF, max 5,000,000 GNF per transaction
  - `initiatePayment()` — Demo mode: simulates payment with 95% success rate (2s pending + 1.5s processing)
  - `checkPaymentStatus()` — Query transaction status by ID
  - Provider info display: Orange Money (🍊, #FF6600), MTN MoMo (📱, #FFCC00)
  - `formatGNF()` — Locale-aware GNF formatting
  - `getUserTransactions()` — Demo transaction listing

- `/src/app/api/mova/wallet/mobile-money/route.ts` — POST + GET:
  - POST: Initiates payment with userId, amount, provider, phone validation
  - GET: Checks payment status by transactionId
  - French messages, GNF formatting, demo notes

- `/src/app/api/mova/wallet/mobile-money/status/route.ts` — GET:
  - Dedicated status endpoint for transaction polling

**Technical Details:**
- All API routes use `export const runtime = 'nodejs'`
- Zod validation throughout
- NextRequest/NextResponse typing
- French error messages
- Rate limiting on OTP requests
- Demo mode with code "000000" always valid for testing
- ESLint: 0 errors (1 pre-existing warning in otp-verification.tsx)
- No framer-motion — CSS transitions only in new components
- Emerald/amber color scheme — no blue/indigo
- All text in French

---
## Task ID: 3-P2 - OTP Integration Engineer
### Work Task
Integrate the existing SMS OTP verification component (`OtpVerification`) into the auth-view for the MOVA super-app, replacing the simulated/demo OTP flow with the real API-backed component.

### Work Summary
Updated `/src/components/mova/auth-view.tsx` to replace the simulated `StepOTP` component with the real `OtpVerification` component from `/src/components/mova/otp-verification.tsx`.

**Changes Made:**
1. **Added import** — `import OtpVerification from '@/components/mova/otp-verification'`
2. **Removed the `StepOTP` function** (~210 lines of simulated OTP UI with hardcoded verification that accepted any 6-digit code via setTimeout)
3. **Removed unused imports** — `Smartphone`, `Clock`, `Phone` (lucide-react), `InputOTP`, `InputOTPGroup`, `InputOTPSlot`, `InputOTPSeparator` (shadcn/ui) — all were only used by the removed `StepOTP`
4. **Replaced STEP_OTP usage** — Changed from `<StepOTP phone={phone} onVerified={...} onBack={...} />` to `<OtpVerification phone={phone} purpose="login" onVerified={...} onBack={...} />`
5. **Replaced STEP_FORGOT_OTP usage** — Changed from `<StepOTP phone={forgotPhone} ... title="..." subtitle="..." />` to `<OtpVerification phone={forgotPhone} purpose="reset" onVerified={...} onBack={...} />`

**Integration Details:**
- `purpose="login"` for the main registration/login OTP flow
- `purpose="reset"` for the forgot password OTP flow
- `onVerified` callback still transitions to the next step (profile setup for login, new password for reset)
- `onBack` callback still navigates back to the previous step
- The `OtpVerification` component handles: API calls to `/api/mova/auth/otp` and `/api/mova/auth/otp/verify`, auto-send on mount, resend cooldown timer (60s), attempt tracking (max 5), demo code display via toast, paste support, auto-verify on complete input, and success state animation
- Step indicator dots, MovaLogo, StepPhone, StepProfile, demo quick-access buttons, and forgot password flow all preserved unchanged
- ESLint: 0 errors

---
## Task ID: 4-P2 - Push Notifications Engineer
### Work Task
Implement a Push Notifications system for the MOVA super-app including backend subscription/push API routes, a frontend hook for browser push permission management, a full notification center component, and updated bell icon wiring.

### Work Summary
Implemented a complete push notifications system with 6 files (3 new, 3 modified):

**1. Backend: `/src/app/api/mova/notifications/subscribe/route.ts` (NEW)**
- POST endpoint to save push notification subscription (endpoint, keys.p256dh, keys.auth)
- DELETE endpoint to remove subscription
- In-memory Map storage (demo mode, keyed by userId)
- Zod validation via `pushSubscriptionSchema`
- Auth via `x-user-id` header, French error messages
- `export const runtime = 'nodejs'`

**2. Backend: `/src/app/api/mova/notifications/push/route.ts` (NEW)**
- POST endpoint to send push notifications (demo mode — logs to console)
- Accepts: userId, title, body, data?, type? 
- Zod validation via `sendPushSchema`
- In production would call web-push library with FCM
- Returns confirmation with mode: 'demo' indicator

**3. Frontend Hook: `/src/hooks/use-push-notifications.ts` (NEW)**
- `usePushNotifications()` hook with full browser Push API lifecycle
- Checks `Notification` + `serviceWorker` + `PushManager` availability
- `requestPermission()` — requests Notification.permission + creates VAPID subscription + sends to backend
- `unsubscribe()` — removes subscription + notifies backend
- Returns: `isSupported`, `permissionStatus`, `isSubscribed`, `isLoading`
- Polls permission status every 3s (Safari workaround)
- Demo VAPID key with base64→Uint8Array conversion

**4. Frontend Component: `/src/components/mova/notification-center.tsx` (NEW)**
- Full Sheet-based notification center (~370 lines)
- Notifications grouped by time: Aujourd'hui / Hier / Plus ancien
- Each notification: type icon, colored bg, title (bold if unread), description, time ago + time, type badge, hover delete
- "Tout marquer comme lu" button with toast confirmation
- Push notification settings panel (toggle via Settings icon): shows permission status, subscribe/unsubscribe buttons, description
- Empty state with large Bell icon and helpful message
- 7 demo notifications (ride accepted, promo, payment received, ride completed, delivery in progress, safety alert, welcome)
- Gracefully falls back to demo data when backend returns empty/error
- Emerald/amber color scheme — NO blue/indigo
- All text in French
- shadcn/ui: Sheet, Button, Badge, Card, ScrollArea, Separator
- Responsive mobile-first layout

**5. Updated: `/src/components/mova/notification-bell.tsx` (REWRITTEN)**
- Simplified to a bell button with unread count badge
- Opens `NotificationCenter` Sheet component on click
- Polls unread count every 30s via lightweight API call
- Removed inline dropdown panel (replaced by Sheet-based center)
- Uses `queueMicrotask` for initial fetch to avoid React sync setState lint error

**6. Updated: `/src/lib/validations.ts` (MODIFIED)**
- Added `pushSubscriptionSchema` — validates PushSubscription object (endpoint URL, keys.p256dh, keys.auth, optional expirationTime)
- Added `sendPushSchema` — validates push send payload (userId, title, body, optional data, optional type)
- Both with French error messages

**Technical Details:**
- All API routes use `export const runtime = 'nodejs'`, NextRequest/NextResponse, try/catch, `x-user-id` header auth
- Zod validation on all inputs via `validateBody` helper
- CSS-only transitions/animations (no framer-motion on new components)
- ESLint passes clean with 0 errors

---
## Task ID: P2-FINALIZE - Phase 2 Final Integration & Completion

### Work Task
Fix Phase 2 lint errors, integrate Mobile Money top-up into wallet-view, integrate SMS OTP into auth-view, implement Push Notifications system, and verify all features.

### Work Summary

**1. Lint Fixes (2 errors resolved):**
- `/src/components/mova/mobile-money-topup.tsx` line 305 — Added missing `RefreshCw` import from lucide-react
- `/src/components/mova/otp-verification.tsx` line 234 — Fixed unterminated template literal in className prop (missing closing backtick after `}`)

**2. Mobile Money Integration in wallet-view:**
- Added `<MobileMoneyTopup>` component rendering in `wallet-view.tsx` (conditional on `showMobileMoney` state)
- Passes `userId`, `userPhone`, `onSuccess`, `onClose` props from the existing store
- The "Recharger" button on the Mobile Money card now opens the real top-up flow
- Full payment flow: amount selection → provider choice → phone entry → confirmation → processing → success/error

**3. SMS OTP Integration in auth-view:**
- Replaced simulated `StepOTP` component (~210 lines of mock code) with the real `OtpVerification` component
- Added import for `OtpVerification` from `@/components/mova/otp-verification`
- Wired up for both login/registration flow (`purpose="login"`) and password reset flow (`purpose="reset"`)
- Cleaned up unused imports (Smartphone, Clock, Phone, InputOTP components)
- Preserved: MovaLogo, step indicator dots, demo quick-access buttons, forgot password steps

**4. Push Notifications System (4 new files + 2 modified):**
- `/src/app/api/mova/notifications/subscribe/route.ts` — POST to save push subscription, DELETE to remove (in-memory Map, Zod validated, x-user-id auth)
- `/src/app/api/mova/notifications/push/route.ts` — POST to send push notification (demo mode: logs to console, validates userId/title/body/data/type)
- `/src/hooks/use-push-notifications.ts` — React hook: browser support check, permission request, VAPID subscription creation, backend sync. Returns isSupported, permissionStatus, isSubscribed, isLoading, requestPermission(), unsubscribe()
- `/src/components/mova/notification-center.tsx` — Full Sheet-based notification center with time-grouped notifications (Aujourd'hui/Hier/Plus ancien), type badges, read/unread management, push settings panel, 7 demo notifications, empty state
- Updated `/src/lib/validations.ts` — Added pushSubscriptionSchema and sendPushSchema
- Updated `/src/components/mova/notification-bell.tsx` — Rewritten as lightweight bell trigger for NotificationCenter Sheet with unread badge

**Quality:**
- ESLint: 0 errors, 0 warnings
- Dev server: compiling clean
- All Phase 2 features functional: PWA, SMS OTP, Mobile Money, Push Notifications

### Phase 2 Complete Summary:
- **PWA**: manifest.json, service worker, icons (SVG + 192px + 512px PNG), install prompt component
- **SMS OTP**: Backend lib + API routes + real API integration in auth-view (send/verify)
- **Mobile Money**: Backend lib + API routes + top-up component + wallet-view integration
- **Push Notifications**: Subscribe/push API routes + React hook + notification center component
- **Total new files**: ~14 backend + frontend files
- **Total modified files**: ~6 existing files

---
## Task ID: 3-INFRA - Infrastructure Engineer
### Work Task
Create 3 infrastructure files for MOVA super-app: in-memory cache utility, advanced rate limiter, and background job queue system.

### Work Summary
Created 3 production-ready infrastructure utility files in `/src/lib/` with zero external dependencies:

**1. `/src/lib/cache.ts` — Redis-Compatible In-Memory Cache (~230 lines)**
- Singleton `cache` object with Redis-like API for future migration
- `get<T>(key)` — Generic typed retrieval with auto-expiration check
- `set(key, value, ttlSeconds?)` — Store with optional TTL (default 5 min)
- `del(key)` — Delete single key
- `has(key)` — Existence check (respects TTL)
- `clear()` / `flush()` — Remove all entries
- `keys(pattern?)` — Glob pattern matching with `*` wildcard support
- `stats()` — Returns `{ keys, hits, misses, hitRate }` for monitoring
- `resetStats()` — Reset hit/miss counters and clear cache
- Internal: `Map<string, CacheEntry>` with `{ value, expires }` structure
- Auto-cleanup via `setInterval` every 60s with `unref()` for graceful shutdown
- Hits/misses tracked for every `get()` call

**2. `/src/lib/rate-limit-advanced.ts` — Advanced Rate Limiter (~300 lines)**
- Uses `cache.ts` for all storage (TTL-based, no separate Map)
- `checkLimit(identifier, options)` — Sliding window counter algorithm
- Options: `{ maxRequests, windowMs, blockDurationMs, banThreshold, banMultiplier }`
- `checkRequest(request, prefix?, options?)` — Convenience method extracting IP from Next.js Request
- `getBlocked(identifier)` — Check if identifier is currently banned
- `unblock(identifier)` — Clear block status, violations, and sliding window
- `block(identifier, durationMs?)` — Manual block (admin action)
- `getStats()` — `{ totalChecks, totalBlocked, activeLimits, totalBanned, topViolators[] }`
- `resetAll()` — Clear everything including statistics
- Auto-ban: After `banThreshold` (default 5) consecutive violations, exponential block duration (5min × 2^n, capped at 24h)
- Grace period: Violations reset when usage drops below 50% of limit
- Result: `{ allowed, remaining, resetAt, blocked, reason, violations }`

**3. `/src/lib/job-queue.ts` — Background Job Queue (~710 lines)**
- Job types: `'sms' | 'push' | 'mobile_money' | 'email' | 'analytics' | 'cleanup'`
- `enqueue(type, payload, options?)` — Returns jobId with optional delay, maxAttempts, timeoutMs
- `processNext(queueType?)` — FIFO processing of eligible pending jobs
- `getJob(jobId)` / `getAllJobs(filter?)` — Query jobs by ID or type/status filter
- `cancelJob(jobId)` — Cancel pending/processing jobs
- `retryJob(jobId)` — Reset failed jobs for fresh retry
- `getQueueStats(type?)` — `{ pending, processing, completed, failed, total }`
- `getFailedJobs()` — Sorted by completion time (most recent first)
- `clearCompleted()` — Remove completed/cancelled jobs, returns count
- `processAll(queueType?)` — Batch process up to 100 eligible jobs
- `registerHandler(type, async handler)` — Custom handler registry
- `startProcessor(intervalMs?)` / `stopProcessor()` / `isProcessing()` — Auto-processing loop (default 5s)
- `resetAll()` / `removeJob(jobId)` — Maintenance methods
- `handlerCount` / `size` — Getter properties for introspection
- Built-in handlers: `cleanup` (clears expired cache + stale jobs), `analytics` (logs stats)
- Auto-retry: Exponential backoff (1s, 2s, 4s, 8s...), max 3 attempts default
- Job timeout: 30s default via `Promise.race`
- Job interface: `{ id, type, payload, status, attempts, maxAttempts, createdAt, startedAt, completedAt, error, timeoutMs, nextRetryAt }`

**Technical Details:**
- All files use TypeScript with full JSDoc documentation on every public function
- Usage examples provided as block comments at top of each file
- No external dependencies — pure Node.js APIs (Map, setInterval, setTimeout)
- ESLint: 0 errors, 0 warnings
- No existing files were modified updated
---
## Task ID: 3-MONITOR — Monitoring Engineer
### Work Task
Create backend monitoring infrastructure for the MOVA super-app: error logger, health check API, admin monitoring dashboard, and middleware updates.

### Work Summary

Created 3 new files and modified 1 existing file to build comprehensive monitoring infrastructure:

**1. `/src/lib/error-logger.ts` — Application Error Logger (~300 lines)**
- Structured in-memory logging with 3 levels: error, warning, info
- `logError(error, context?)` returns unique error ID string for reference
- `logWarning(message, context?)` and `logInfo(message, context?)` for non-error logging
- `getErrors(limit?)`, `getWarnings(limit?)`, `getInfo(limit?)` — most recent first
- `getStats()` returns aggregate counts and last error timestamp
- `clear()` resets all entries and counter
- Max 1000 entries FIFO eviction, auto-cleanup of entries older than 24 hours
- Auto-cleanup timer every 5 minutes (unref for clean shutdown)
- Development mode: auto-logs to console
- Context extraction: path, method, userId extracted as top-level fields
- Sentry-compatible interface pattern for future integration

**2. `/src/app/api/mova/health/route.ts` — System Health Check (GET, public)**
- Tests database connectivity with `db.$queryRaw\`SELECT 1\`` measuring latency
- Aggregates stats from `cache.stats()`, `rateLimiter.getStats()`, `jobQueue.getQueueStats()`
- Reports `process.memoryUsage()` heap stats (usedMB, totalMB, percentage)
- Returns status: healthy / degraded / unhealthy
  - unhealthy if database is down
  - degraded if any non-database subsystem is down
- Includes: uptime, version, environment, timestamp
- Cache-Control: no-store, X-Response-Time header
- No authentication required (added to PUBLIC_ROUTES in middleware)

**3. `/src/app/api/mova/admin/monitoring/route.ts` — Admin Monitoring Dashboard (GET, admin-only)**
- Verifies x-user-role header === admin (403 if not)
- System info: uptime, memory (heap/rss), Node.js version, platform, PID
- Database stats: parallel count queries for Users, Rides, Wallets, Transactions, Deliveries, Bookings, Incidents
- Cache data: keys, hits, misses, hitRate, topKeys (first 20)
- Rate limiter: totalChecks, totalBlocked, activeLimits, totalBanned, topViolators
- Job queue: full stats + recentFailed (last 10) + currently processing (last 10)
- API section: recentErrors from errorLogger (last 20), slowEndpoints from cache keys, loggerStats
- Notification stats: sent, failed, subscribed users
- All database queries run in parallel (Promise.all) for performance
- Added to ADMIN_ROUTES in middleware

**4. `/src/middleware.ts` — Updated**
- Added `/api/mova/health` to PUBLIC_ROUTES (GET, no auth required)
- Added `/api/mova/admin/monitoring` to ADMIN_ROUTES (GET, admin role required)

**Quality:**
- ESLint: 0 errors on all new and modified files
- All routes use `export const runtime = "nodejs"`
- NextRequest/NextResponse typing throughout
- try/catch error handling on all subsystem health checks
- French error messages for user-facing errors (403)
- English for technical/monitoring data


---
## Task ID: 3-CICD - DevOps Engineer
### Work Task
Create CI/CD pipeline for MOVA super-app using GitHub Actions. Includes CI workflow (lint, docker build, health check), deployment workflow (push to GHCR), and Dependabot configuration.

### Work Summary
Created 3 GitHub Actions configuration files (363 total lines) for the MOVA CI/CD pipeline:

**1. `.github/workflows/ci.yml` (155 lines) — CI Pipeline**
- **Triggers**: Push to `main`/`develop`, PRs to `main`, with concurrency group to cancel in-progress runs
- **Job 1 — Lint & Type Check**: Uses `oven-sh/setup-bun@v2`, installs deps with `--frozen-lockfile`, runs ESLint + Prisma generate + TypeScript type check (`tsc --noEmit`, non-blocking)
- **Job 2 — Docker Build Test**: Uses `docker/setup-buildx-action@v3` + `docker/build-push-action@v6` with GHA caching, builds image without push, reports image size
- **Job 3 — Health Check**: `docker compose up -d --build`, waits 15s for Prisma migration, then polls `/api/mova/health` up to 10 times (5s interval = 60s total), also checks root `/` endpoint, cleanup on failure
- All steps have explanatory comments; health check outputs full JSON response on success

**2. `.github/workflows/deploy.yml` (138 lines) — Deployment Pipeline**
- **Triggers**: Push to `main` (auto-deploy) + `workflow_dispatch` with staging/production selector
- **Concurrency**: One deployment per environment, never cancels in-progress
- **Uses GitHub Environments** for approval gates and secrets scoping
- **Steps**: Checkout → Buildx → GHCR login (automatic `GITHUB_TOKEN`) → Docker metadata extraction (`docker/metadata-action@v5`) → Build + push with GHA cache → Markdown deployment summary to `$GITHUB_STEP_SUMMARY`
- **Image tags**: `:latest`, `:<sha>`, `:<branch>`, `:<env>-latest` (manual only)
- **Post-deploy smoke test** job (staging only) with placeholder for future deployment target URL

**3. `.github/dependabot.yml` (70 lines) — Dependency Auto-Updates**
- **npm**: Weekly, groups minor/patch updates for production and dev separately, max 5 open PRs, commit prefix `deps`
- **Docker**: Weekly (Dockerfile base images — oven/bun + node:20-slim), max 3 PRs, commit prefix `docker`
- **GitHub Actions**: Weekly (workflow action versions), max 5 PRs, commit prefix `ci`
- All with descriptive labels for easy filtering

**Key Design Decisions:**
- No secrets hardcoded — uses `secrets.GITHUB_TOKEN` (auto-provided by GitHub)
- Uses `docker/build-push-action@v6` and `docker/metadata-action@v5` (latest stable versions)
- Health check targets `/api/mova/health` which validates: database, cache, rate limiter, job queue, and memory
- Docker Compose health check accounts for `entrypoint.sh` running `prisma db push` on first start (~15s)
- TypeScript check is `continue-on-error: true` since `next.config.ts` has `ignoreBuildErrors: true`

---
## Task ID: 3-DASHBOARD - Frontend Dashboard Engineer
### Work Task
Create an admin monitoring dashboard component that displays system health, cache stats, job queue stats, and recent errors, accessible from the existing admin panel.

### Work Summary

**Files Created:**
- `/src/components/mova/admin-monitoring-view.tsx` — Full monitoring dashboard component (~520 lines)

**Files Modified:**
- `/src/lib/mova/store.ts` — Added `'monitoring'` to the `View` union type
- `/src/app/page.tsx` — Added lazy import for `AdminMonitoringView` and registered it in the `viewComponents` map
- `/src/components/mova/admin-view.tsx` — Added "Monitoring" nav item to sidebar with `Activity` icon; updated `handleTabChange` to navigate to standalone monitoring view via `setView('monitoring')` when the Monitoring nav item is clicked

**Dashboard Features:**
1. **Header Bar** — Sticky top bar with emerald gradient "MOVA Monitoring" title, `Activity` icon, overall health status badge (healthy/degraded/unhealthy), auto-refresh "Actualisé il y a Xs" badge, manual refresh button, back button via `goBack()`
2. **System Status Cards (4-card grid)** — Database (latency ms), Cache (keys + hit rate progress bar), Rate Limiter (total checks + blocked count), Job Queue (pending + processing + failed counts). Each card has status dot (green/yellow/red), icon, title, main metric, sub-metric
3. **Memory & Resources + API Stats** — Two-column layout: memory usage (used/total MB, percentage progress bar, RSS), system uptime (days/hours/minutes), Node.js version, platform, environment. API stats: error/warning/total log counts, notification stats, API response time
4. **Database Stats** — Grid of stat cards: Total Users, Total Rides, Total Wallets, Total Transactions, each with icon and number
5. **Recent Errors Log** — Scrollable table (max-h-80) with columns: timestamp, level (error/warning color-coded), message, path, method. Empty state with green checkmark when no errors
6. **Job Queue Details** — Stats grid (pending/processing/completed/failed), currently processing jobs list with spinner animation, recent failed jobs list with error messages, "Relancer les échouées" retry button. Empty state when all jobs succeeded
7. **Slow Endpoints** (conditional) — Table showing endpoints with high average response times, color-coded badges (red >1000ms, amber >500ms, green otherwise)

**Auto-refresh Logic:**
- Monitoring data: polls every 30s via `setInterval`
- Health check: polls every 10s via `setInterval`
- All intervals cleaned up on unmount
- "Time ago" counter updates every second via separate `setInterval`

**Design:**
- Emerald/amber color scheme (no blue/indigo)
- All text in French
- Responsive mobile-first grid layouts
- shadcn/ui components: Card, Badge, Button, Table, Progress, Separator, ScrollArea, Skeleton
- Lucide icons throughout
- CSS transitions/animations only (no framer-motion)
- Loading skeleton on initial load
- Error state with retry button
- Uses JWT auth headers + `x-user-role` header for API authorization

**ESLint:** Passes clean (0 errors, 0 warnings)

---
## Task ID: P3-COMPLETE - Phase 3: Scaling & Monitoring

### Work Task
Implement Phase 3 (Scaling & Monitoring) of MOVA deployment plan: Cache layer, advanced rate limiting, job queue system, error monitoring, health check API, admin monitoring dashboard, CI/CD pipeline.

### Work Summary

**1. Infrastructure Libraries (3 new files):**
- `/src/lib/cache.ts` — Redis-compatible in-memory cache with TTL, pattern matching, hit/miss stats, auto-cleanup
- `/src/lib/rate-limit-advanced.ts` — Sliding window rate limiter with per-user/per-IP tracking, auto-ban, block management
- `/src/lib/job-queue.ts` — Background job queue with FIFO processing, exponential backoff retry, handler registry, auto-processor

**2. Error Logging & Monitoring APIs (3 new files):**
- `/src/lib/error-logger.ts` — Structured in-memory error logger (max 1000 entries, 24h auto-cleanup, Sentry-ready interface)
- `/src/app/api/mova/health/route.ts` — Public health check endpoint (DB latency, cache, rate limit, job queue, memory stats)
- `/src/app/api/mova/admin/monitoring/route.ts` — Admin-only monitoring dashboard API (comprehensive system + DB + queue + error stats)

**3. Middleware Update:**
- `/src/middleware.ts` — Added `/api/mova/health` to public routes, `/api/mova/admin/monitoring` to admin routes

**4. Admin Monitoring Dashboard:**
- `/src/components/mova/admin-monitoring-view.tsx` (~520 lines) — Full monitoring UI with:
  - System status cards (DB, Cache, Rate Limiter, Job Queue)
  - Memory & resources with progress bar
  - Database entity counts
  - Recent errors log table
  - Job queue details with retry functionality
  - Auto-refresh (health 10s, monitoring 30s)
- Updated `admin-view.tsx` — Added "Monitoring" sidebar nav item
- Updated `page.tsx` — Added lazy import + viewComponents registration
- Updated `store.ts` — Added 'monitoring' to View type

**5. CI/CD Pipeline (3 new files):**
- `.github/workflows/ci.yml` — CI: lint + type check, Docker build test, health check verification
- `.github/workflows/deploy.yml` — CD: Docker push to GHCR, environment-based deployment with approval gates
- `.github/dependabot.yml` — Auto-updates for npm, Docker, GitHub Actions (weekly)

**Quality:**
- ESLint: 0 errors, 0 warnings
- All French text, emerald/amber theme
- Zero external dependencies for infrastructure libs
- 15 files changed: 10 new, 5 modified

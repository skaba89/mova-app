/**
 * MOVA — Comprehensive Database Seed Script
 * Populates PostgreSQL database with realistic Conakry, Guinea data.
 *
 * Run: npx tsx prisma/seed.ts
 */

import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

/* ═══════════════════════════════════════════════════════════════════════════════
   HELPER: deterministically reset DB (PostgreSQL)
   ═══════════════════════════════════════════════════════════════════════════════ */
async function resetDatabase() {
  // Disable foreign key checks, truncate all tables, re-enable
  await db.$executeRawUnsafe(`SET session_replication_role = 'replica'`)

  const tablenames = await db.$queryRaw<
    Array<{ tablename: string }>
  >`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`

  for (const { tablename } of tablenames) {
    try {
      await db.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE`)
    } catch {
      // skip tables that error on truncate
    }
  }

  // Re-enable foreign key checks
  await db.$executeRawUnsafe(`SET session_replication_role = 'origin'`)
  console.log('[seed] Database cleared')
}

/* ═══════════════════════════════════════════════════════════════════════════════
   HELPER: relative date generators (so seed data is always recent)
   ═══════════════════════════════════════════════════════════════════════════════ */
function daysAgo(days: number, hour: number, minute: number): Date {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d
}

function daysAhead(days: number, hour: number, minute: number): Date {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d
}

/* ═══════════════════════════════════════════════════════════════════════════════
   SEED DATA DEFINITIONS
   ═══════════════════════════════════════════════════════════════════════════════ */

// --- USERS (20) ---
const users = [
  // 3 Admins
  { name: 'Admin Principal', email: 'admin@mova.gn', phone: '+224 621 00 00 01', role: 'admin', zone: 'Kaloum', password: 'admin123', isOnline: false, rating: 5.0, totalRides: 0, currentLat: 9.5092, currentLng: -13.7122 },
  { name: 'Ousmane Bangoura', email: 'ousmane.admin@mova.gn', phone: '+224 621 00 00 02', role: 'admin', zone: 'Kaloum', password: 'admin123', isOnline: false, rating: 5.0, totalRides: 0, currentLat: 9.5100, currentLng: -13.7100 },
  { name: 'Aissatou Bah', email: 'aissatou.admin@mova.gn', phone: '+224 621 00 00 03', role: 'admin', zone: 'Dixinn', password: 'admin123', isOnline: false, rating: 5.0, totalRides: 0, currentLat: 9.5350, currentLng: -13.6820 },

  // 5 Drivers
  { name: 'Mamadou Diallo', email: 'mamadou@mova.gn', phone: '+224 661 00 01 00', role: 'driver', zone: 'Ratoma', password: 'demo123', isOnline: true, rating: 4.8, totalRides: 342, currentLat: 9.6418, currentLng: -13.5784 },
  { name: 'Ibrahim Soumah', email: 'ibrahim@mova.gn', phone: '+224 661 00 02 00', role: 'driver', zone: 'Matam', password: 'demo123', isOnline: true, rating: 4.9, totalRides: 518, currentLat: 9.5540, currentLng: -13.6720 },
  { name: 'Sekouba Camara', email: 'sekouba@mova.gn', phone: '+224 661 00 03 00', role: 'driver', zone: 'Matoto', password: 'demo123', isOnline: false, rating: 4.7, totalRides: 275, currentLat: 9.5860, currentLng: -13.6230 },
  { name: 'Abdoulaye Balde', email: 'abdoulaye@mova.gn', phone: '+224 661 00 04 00', role: 'driver', zone: 'Kaloum', password: 'demo123', isOnline: true, rating: 4.6, totalRides: 189, currentLat: 9.5120, currentLng: -13.7080 },
  { name: 'Fode Cisse', email: 'fode@mova.gn', phone: '+224 661 00 05 00', role: 'driver', zone: 'Dixinn', password: 'demo123', isOnline: true, rating: 4.8, totalRides: 403, currentLat: 9.5380, currentLng: -13.6790 },

  // 10 Passengers
  { name: 'Fatoumata Conde', email: 'fatoumata@mova.gn', phone: '+224 622 00 01 00', role: 'passenger', zone: 'Kaloum', password: 'demo123', isOnline: false, rating: 4.9, totalRides: 67, currentLat: 9.5070, currentLng: -13.7140 },
  { name: 'Moussa Keita', email: 'moussa@mova.gn', phone: '+224 622 00 02 00', role: 'passenger', zone: 'Ratoma', password: 'demo123', isOnline: false, rating: 4.7, totalRides: 34, currentLat: 9.6390, currentLng: -13.5820 },
  { name: 'Hawa Sylla', email: 'hawa@mova.gn', phone: '+224 622 00 03 00', role: 'passenger', zone: 'Matam', password: 'demo123', isOnline: false, rating: 5.0, totalRides: 12, currentLat: 9.5500, currentLng: -13.6750 },
  { name: 'Lamine Toure', email: 'lamine@mova.gn', phone: '+224 622 00 04 00', role: 'passenger', zone: 'Dixinn', password: 'demo123', isOnline: false, rating: 4.5, totalRides: 89, currentLat: 9.5360, currentLng: -13.6850 },
  { name: 'Mariama Doumbouya', email: 'mariama@mova.gn', phone: '+224 622 00 05 00', role: 'passenger', zone: 'Matoto', password: 'demo123', isOnline: false, rating: 4.8, totalRides: 23, currentLat: 9.5900, currentLng: -13.6180 },
  { name: 'Aboubacar Sow', email: 'aboubacar@mova.gn', phone: '+224 622 00 06 00', role: 'passenger', zone: 'Ratoma', password: 'demo123', isOnline: false, rating: 4.6, totalRides: 56, currentLat: 9.6450, currentLng: -13.5700 },
  { name: 'Kadiatou Barry', email: 'kadiatou@mova.gn', phone: '+224 622 00 07 00', role: 'passenger', zone: 'Kaloum', password: 'demo123', isOnline: false, rating: 4.9, totalRides: 41, currentLat: 9.5110, currentLng: -13.7060 },
  { name: 'Ibrahima Guilavogui', email: 'ibrahima.g@mova.gn', phone: '+224 622 00 08 00', role: 'passenger', zone: 'Matoto', password: 'demo123', isOnline: false, rating: 4.4, totalRides: 8, currentLat: 9.5880, currentLng: -13.6300 },
  { name: 'Aminata Diop', email: 'aminata@mova.gn', phone: '+224 622 00 09 00', role: 'passenger', zone: 'Dixinn', password: 'demo123', isOnline: false, rating: 4.7, totalRides: 75, currentLat: 9.5320, currentLng: -13.6880 },
  { name: 'Sekou Traore', email: 'sekou.p@mova.gn', phone: '+224 622 00 10 00', role: 'passenger', zone: 'Matam', password: 'demo123', isOnline: false, rating: 4.3, totalRides: 19, currentLat: 9.5560, currentLng: -13.6680 },

  // 2 Business account employees
  { name: 'Thierno Oury Diallo', email: 'thierno@socopao.gn', phone: '+224 628 00 01 00', role: 'passenger', zone: 'Kaloum', password: 'demo123', isOnline: false, rating: 4.6, totalRides: 120, currentLat: 9.5080, currentLng: -13.7130 },
  { name: 'Hadja Aminata Souare', email: 'hadja@socopao.gn', phone: '+224 628 00 02 00', role: 'passenger', zone: 'Kaloum', password: 'demo123', isOnline: false, rating: 4.8, totalRides: 95, currentLat: 9.5095, currentLng: -13.7115 },
]

// --- VEHICLES (5) ---
const vehicles = [
  { type: 'standard', brand: 'Toyota', model: 'Corolla', plate: 'CG-1234-AB', color: 'Blanc', year: 2019, seats: 4, driverPhone: '+224 661 00 01 00' },
  { type: 'premium', brand: 'Hyundai', model: 'Accent', plate: 'CG-5678-CD', color: 'Noir', year: 2021, seats: 4, driverPhone: '+224 661 00 02 00' },
  { type: 'standard', brand: 'Toyota', model: 'Hilux', plate: 'CG-9012-EF', color: 'Gris', year: 2020, seats: 5, driverPhone: '+224 661 00 03 00' },
  { type: 'premium', brand: 'Mercedes', model: 'C-Class', plate: 'CG-3456-GH', color: 'Argent', year: 2022, seats: 4, driverPhone: '+224 661 00 04 00' },
  { type: 'van', brand: 'Toyota', model: 'Hiace', plate: 'CG-7890-IJ', color: 'Blanc', year: 2018, seats: 8, driverPhone: '+224 661 00 05 00' },
]

// --- ZONES (13 communes de Conakry — Law L/2024/003/CNT) ---
const zones = [
  // 5 original communes
  { name: 'Kaloum', nameFr: 'Kaloum', lat: 9.5092, lng: -13.7122, radius: 3.5, sortOrder: 1 },
  { name: 'Dixinn', nameFr: 'Dixinn', lat: 9.5380, lng: -13.6850, radius: 3.0, sortOrder: 2 },
  { name: 'Matam', nameFr: 'Matam', lat: 9.5560, lng: -13.6700, radius: 2.5, sortOrder: 3 },
  { name: 'Ratoma', nameFr: 'Ratoma', lat: 9.6350, lng: -13.5950, radius: 3.0, sortOrder: 4 },
  { name: 'Matoto', nameFr: 'Matoto', lat: 9.5860, lng: -13.6230, radius: 3.0, sortOrder: 5 },
  // NEW communes (Law L/2024/003/CNT)
  { name: 'Gbessia', nameFr: 'Gbessia', lat: 9.5920, lng: -13.6100, radius: 3.0, sortOrder: 6 },
  { name: 'Tombolia', nameFr: 'Tombolia', lat: 9.6400, lng: -13.5800, radius: 2.5, sortOrder: 7 },
  { name: 'Lambanyi', nameFr: 'Lambanyi', lat: 9.6100, lng: -13.6150, radius: 2.5, sortOrder: 8 },
  { name: 'Sonfonia', nameFr: 'Sonfonia', lat: 9.6200, lng: -13.5850, radius: 2.5, sortOrder: 9 },
  { name: 'Kagbelene', nameFr: 'Kagbelene', lat: 9.6000, lng: -13.5450, radius: 2.5, sortOrder: 10 },
  { name: 'Dubreka', nameFr: 'Dubreka', lat: 9.7833, lng: -13.5167, radius: 3.0, sortOrder: 11 },
  { name: 'Maneah', nameFr: 'Maneah', lat: 9.5800, lng: -13.4950, radius: 3.0, sortOrder: 12 },
  { name: 'Sanoyah', nameFr: 'Sanoyah', lat: 9.5650, lng: -13.4800, radius: 3.0, sortOrder: 13 },
]

// --- RIDES (30) ---
interface RideSeed {
  passengerPhone: string
  driverPhone: string | null
  vehiclePlate: string | null
  status: string
  pickupAddress: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffAddress: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  estimatedFare: number
  actualFare: number | null
  distance: number | null
  duration: number | null
  passengerRating: number | null
  driverRating: number | null
  passengerNote: string | null
  driverNote: string | null
  completedAt: Date | null
  cancelledAt: Date | null
}

const rides: RideSeed[] = [
  // Completed rides (15)
  { passengerPhone: '+224 622 00 01 00', driverPhone: '+224 661 00 01 00', vehiclePlate: 'CG-1234-AB', status: 'completed', pickupAddress: 'Almamya, Kaloum', pickupLat: 9.5070, pickupLng: -13.7140, pickupZone: 'Kaloum', dropoffAddress: 'Marche Niger, Matam', dropoffLat: 9.5540, dropoffLng: -13.6720, dropoffZone: 'Matam', estimatedFare: 5000, actualFare: 4800, distance: 5.2, duration: 18, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: 'Bon client', completedAt: daysAgo(0, 8, 30), cancelledAt: null },
  { passengerPhone: '+224 622 00 02 00', driverPhone: '+224 661 00 02 00', vehiclePlate: 'CG-5678-CD', status: 'completed', pickupAddress: 'Kipe, Ratoma', pickupLat: 9.6418, pickupLng: -13.5784, pickupZone: 'Ratoma', dropoffAddress: 'Centre Ville, Kaloum', dropoffLat: 9.5092, dropoffLng: -13.7122, dropoffZone: 'Kaloum', estimatedFare: 8000, actualFare: 7500, distance: 8.4, duration: 25, passengerRating: 4, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(0, 9, 15), cancelledAt: null },
  { passengerPhone: '+224 622 00 03 00', driverPhone: '+224 661 00 03 00', vehiclePlate: 'CG-9012-EF', status: 'completed', pickupAddress: 'Belle Vue, Dixinn', pickupLat: 9.5350, pickupLng: -13.6820, pickupZone: 'Dixinn', dropoffAddress: 'Aeroport Gbessia, Matoto', dropoffLat: 9.5860, dropoffLng: -13.6230, dropoffZone: 'Matoto', estimatedFare: 12000, actualFare: 11500, distance: 11.2, duration: 30, passengerRating: 5, driverRating: 4, passengerNote: 'Tres ponctuel', driverNote: null, completedAt: daysAgo(1, 6, 0), cancelledAt: null },
  { passengerPhone: '+224 622 00 04 00', driverPhone: '+224 661 00 04 00', vehiclePlate: 'CG-3456-GH', status: 'completed', pickupAddress: 'Cosa, Ratoma', pickupLat: 9.6380, pickupLng: -13.5850, pickupZone: 'Ratoma', dropoffAddress: 'Ambassade France, Kaloum', dropoffLat: 9.5120, dropoffLng: -13.7080, dropoffZone: 'Kaloum', estimatedFare: 7000, actualFare: 7200, distance: 7.8, duration: 22, passengerRating: 4, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(1, 10, 30), cancelledAt: null },
  { passengerPhone: '+224 622 00 05 00', driverPhone: '+224 661 00 05 00', vehiclePlate: 'CG-7890-IJ', status: 'completed', pickupAddress: 'Koloma, Matoto', pickupLat: 9.5900, pickupLng: -13.6180, pickupZone: 'Matoto', dropoffAddress: 'Kaloum Port', dropoffLat: 9.5050, dropoffLng: -13.7200, dropoffZone: 'Kaloum', estimatedFare: 9000, actualFare: 8500, distance: 9.1, duration: 28, passengerRating: 5, driverRating: 5, passengerNote: 'Chauffeur top', driverNote: null, completedAt: daysAgo(2, 14, 0), cancelledAt: null },
  { passengerPhone: '+224 622 00 06 00', driverPhone: '+224 661 00 01 00', vehiclePlate: 'CG-1234-AB', status: 'completed', pickupAddress: 'Hamdallaye, Ratoma', pickupLat: 9.6350, pickupLng: -13.5900, pickupZone: 'Ratoma', dropoffAddress: 'Madina, Matam', dropoffLat: 9.5560, dropoffLng: -13.6680, dropoffZone: 'Matam', estimatedFare: 4500, actualFare: 4200, distance: 4.5, duration: 15, passengerRating: 5, driverRating: 4, passengerNote: null, driverNote: null, completedAt: daysAgo(2, 7, 45), cancelledAt: null },
  { passengerPhone: '+224 622 00 07 00', driverPhone: '+224 661 00 02 00', vehiclePlate: 'CG-5678-CD', status: 'completed', pickupAddress: 'Sandervalia, Kaloum', pickupLat: 9.5150, pickupLng: -13.7050, pickupZone: 'Kaloum', dropoffAddress: 'Universite Gbessia, Matoto', dropoffLat: 9.5880, dropoffLng: -13.6300, dropoffZone: 'Matoto', estimatedFare: 6500, actualFare: 6000, distance: 6.8, duration: 20, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: 'Tranquille', completedAt: daysAgo(3, 8, 0), cancelledAt: null },
  { passengerPhone: '+224 622 00 08 00', driverPhone: '+224 661 00 03 00', vehiclePlate: 'CG-9012-EF', status: 'completed', pickupAddress: 'Cameroun, Matam', pickupLat: 9.5520, pickupLng: -13.6760, pickupZone: 'Matam', dropoffAddress: 'Kipe, Ratoma', dropoffLat: 9.6450, dropoffLng: -13.5700, dropoffZone: 'Ratoma', estimatedFare: 6000, actualFare: 5800, distance: 6.3, duration: 19, passengerRating: 4, driverRating: 4, passengerNote: null, driverNote: null, completedAt: daysAgo(3, 16, 30), cancelledAt: null },
  { passengerPhone: '+224 622 00 09 00', driverPhone: '+224 661 00 04 00', vehiclePlate: 'CG-3456-GH', status: 'completed', pickupAddress: 'Nongo, Ratoma', pickupLat: 9.6480, pickupLng: -13.5650, pickupZone: 'Ratoma', dropoffAddress: 'Boulbinet, Kaloum', dropoffLat: 9.5030, dropoffLng: -13.7180, dropoffZone: 'Kaloum', estimatedFare: 9500, actualFare: 9200, distance: 10.5, duration: 32, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: 'Très bien', completedAt: daysAgo(4, 11, 0), cancelledAt: null },
  { passengerPhone: '+224 622 00 10 00', driverPhone: '+224 661 00 05 00', vehiclePlate: 'CG-7890-IJ', status: 'completed', pickupAddress: 'Coronthie, Matam', pickupLat: 9.5580, pickupLng: -13.6650, pickupZone: 'Matam', dropoffAddress: 'Tombolia, Ratoma', dropoffLat: 9.6300, dropoffLng: -13.5950, dropoffZone: 'Ratoma', estimatedFare: 4000, actualFare: 3800, distance: 3.8, duration: 12, passengerRating: 4, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(4, 9, 0), cancelledAt: null },
  { passengerPhone: '+224 628 00 01 00', driverPhone: '+224 661 00 01 00', vehiclePlate: 'CG-1234-AB', status: 'completed', pickupAddress: 'Boucarr, Kaloum', pickupLat: 9.5100, pickupLng: -13.7090, pickupZone: 'Kaloum', dropoffAddress: 'Koloma, Matoto', dropoffLat: 9.5900, dropoffLng: -13.6180, dropoffZone: 'Matoto', estimatedFare: 8000, actualFare: 7800, distance: 8.0, duration: 24, passengerRating: 5, driverRating: 5, passengerNote: 'Course pro SOCOPAO', driverNote: null, completedAt: daysAgo(5, 7, 30), cancelledAt: null },
  { passengerPhone: '+224 628 00 02 00', driverPhone: '+224 661 00 02 00', vehiclePlate: 'CG-5678-CD', status: 'completed', pickupAddress: 'Ministere Commerce, Kaloum', pickupLat: 9.5080, pickupLng: -13.7130, pickupZone: 'Kaloum', dropoffAddress: 'Kipe, Ratoma', dropoffLat: 9.6418, dropoffLng: -13.5784, dropoffZone: 'Ratoma', estimatedFare: 7500, actualFare: 7000, distance: 7.5, duration: 22, passengerRating: 5, driverRating: 4, passengerNote: null, driverNote: null, completedAt: daysAgo(5, 12, 0), cancelledAt: null },
  { passengerPhone: '+224 622 00 01 00', driverPhone: '+224 661 00 05 00', vehiclePlate: 'CG-7890-IJ', status: 'completed', pickupAddress: 'Almamya, Kaloum', pickupLat: 9.5070, pickupLng: -13.7140, pickupZone: 'Kaloum', dropoffAddress: 'Madina, Matam', dropoffLat: 9.5560, dropoffLng: -13.6680, dropoffZone: 'Matam', estimatedFare: 4500, actualFare: 4500, distance: 4.8, duration: 16, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(6, 17, 30), cancelledAt: null },
  { passengerPhone: '+224 622 00 04 00', driverPhone: '+224 661 00 03 00', vehiclePlate: 'CG-9012-EF', status: 'completed', pickupAddress: 'Belle Vue, Dixinn', pickupLat: 9.5350, pickupLng: -13.6820, pickupZone: 'Dixinn', dropoffAddress: 'Cosa, Ratoma', dropoffLat: 9.6380, dropoffLng: -13.5850, dropoffZone: 'Ratoma', estimatedFare: 5500, actualFare: 5200, distance: 5.8, duration: 17, passengerRating: 4, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(6, 8, 15), cancelledAt: null },
  { passengerPhone: '+224 622 00 06 00', driverPhone: '+224 661 00 04 00', vehiclePlate: 'CG-3456-GH', status: 'completed', pickupAddress: 'Hamdallaye, Ratoma', pickupLat: 9.6350, pickupLng: -13.5900, pickupZone: 'Ratoma', dropoffAddress: 'Sandervalia, Kaloum', dropoffLat: 9.5150, dropoffLng: -13.7050, dropoffZone: 'Kaloum', estimatedFare: 6500, actualFare: 6300, distance: 7.0, duration: 21, passengerRating: 5, driverRating: 4, passengerNote: null, driverNote: null, completedAt: daysAgo(6, 13, 0), cancelledAt: null },

  // In progress rides (3)
  { passengerPhone: '+224 622 00 01 00', driverPhone: '+224 661 00 02 00', vehiclePlate: 'CG-5678-CD', status: 'in_progress', pickupAddress: 'Almamya, Kaloum', pickupLat: 9.5070, pickupLng: -13.7140, pickupZone: 'Kaloum', dropoffAddress: 'Kipe, Ratoma', dropoffLat: 9.6450, dropoffLng: -13.5700, dropoffZone: 'Ratoma', estimatedFare: 7500, actualFare: null, distance: 7.5, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },
  { passengerPhone: '+224 622 00 03 00', driverPhone: '+224 661 00 01 00', vehiclePlate: 'CG-1234-AB', status: 'in_progress', pickupAddress: 'Belle Vue, Dixinn', pickupLat: 9.5350, pickupLng: -13.6820, pickupZone: 'Dixinn', dropoffAddress: 'Centre Ville, Kaloum', dropoffLat: 9.5092, dropoffLng: -13.7122, dropoffZone: 'Kaloum', estimatedFare: 3500, actualFare: null, distance: 3.2, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },
  { passengerPhone: '+224 622 00 09 00', driverPhone: '+224 661 00 05 00', vehiclePlate: 'CG-7890-IJ', status: 'in_progress', pickupAddress: 'Nongo, Ratoma', pickupLat: 9.6480, pickupLng: -13.5650, pickupZone: 'Ratoma', dropoffAddress: 'Aeroport Gbessia, Matoto', dropoffLat: 9.5860, dropoffLng: -13.6230, dropoffZone: 'Matoto', estimatedFare: 4000, actualFare: null, distance: 4.0, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },

  // Accepted rides (2)
  { passengerPhone: '+224 622 00 05 00', driverPhone: '+224 661 00 03 00', vehiclePlate: 'CG-9012-EF', status: 'accepted', pickupAddress: 'Koloma, Matoto', pickupLat: 9.5900, pickupLng: -13.6180, pickupZone: 'Matoto', dropoffAddress: 'Marche Niger, Matam', dropoffLat: 9.5540, dropoffLng: -13.6720, dropoffZone: 'Matam', estimatedFare: 3500, actualFare: null, distance: 3.5, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },
  { passengerPhone: '+224 622 00 07 00', driverPhone: '+224 661 00 04 00', vehiclePlate: 'CG-3456-GH', status: 'accepted', pickupAddress: 'Sandervalia, Kaloum', pickupLat: 9.5150, pickupLng: -13.7050, pickupZone: 'Kaloum', dropoffAddress: 'Cameroun, Matam', dropoffLat: 9.5520, dropoffLng: -13.6760, dropoffZone: 'Matam', estimatedFare: 4000, actualFare: null, distance: 4.0, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },

  // Pending rides (3)
  { passengerPhone: '+224 622 00 02 00', driverPhone: null, vehiclePlate: null, status: 'pending', pickupAddress: 'Kipe, Ratoma', pickupLat: 9.6418, pickupLng: -13.5784, pickupZone: 'Ratoma', dropoffAddress: 'Almamya, Kaloum', dropoffLat: 9.5070, dropoffLng: -13.7140, dropoffZone: 'Kaloum', estimatedFare: 7000, actualFare: null, distance: 7.5, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },
  { passengerPhone: '+224 622 00 08 00', driverPhone: null, vehiclePlate: null, status: 'pending', pickupAddress: 'Cameroun, Matam', pickupLat: 9.5520, pickupLng: -13.6760, pickupZone: 'Matam', dropoffAddress: 'Dixinn, Belle Vue', dropoffLat: 9.5350, dropoffLng: -13.6820, dropoffZone: 'Dixinn', estimatedFare: 2500, actualFare: null, distance: 2.5, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },
  { passengerPhone: '+224 622 00 10 00', driverPhone: null, vehiclePlate: null, status: 'pending', pickupAddress: 'Madina, Matam', pickupLat: 9.5560, pickupLng: -13.6680, pickupZone: 'Matam', dropoffAddress: 'Tombolia, Ratoma', dropoffLat: 9.6300, dropoffLng: -13.5950, dropoffZone: 'Ratoma', estimatedFare: 4000, actualFare: null, distance: 3.8, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, completedAt: null, cancelledAt: null },

  // Cancelled rides (5)
  { passengerPhone: '+224 622 00 01 00', driverPhone: null, vehiclePlate: null, status: 'cancelled', pickupAddress: 'Almamya, Kaloum', pickupLat: 9.5070, pickupLng: -13.7140, pickupZone: 'Kaloum', dropoffAddress: 'Nongo, Ratoma', dropoffLat: 9.6480, dropoffLng: -13.5650, dropoffZone: 'Ratoma', estimatedFare: 9000, actualFare: null, distance: 9.5, duration: null, passengerRating: null, driverRating: null, passengerNote: 'Pas de chauffeurs disponibles', driverNote: null, completedAt: null, cancelledAt: daysAgo(0, 19, 0) },
  { passengerPhone: '+224 622 00 04 00', driverPhone: '+224 661 00 02 00', vehiclePlate: 'CG-5678-CD', status: 'cancelled', pickupAddress: 'Belle Vue, Dixinn', pickupLat: 9.5350, pickupLng: -13.6820, pickupZone: 'Dixinn', dropoffAddress: 'Koloma, Matoto', dropoffLat: 9.5900, dropoffLng: -13.6180, dropoffZone: 'Matoto', estimatedFare: 5000, actualFare: null, distance: 5.0, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: 'Passager introuvable', completedAt: null, cancelledAt: daysAgo(1, 18, 30) },
  { passengerPhone: '+224 622 00 06 00', driverPhone: null, vehiclePlate: null, status: 'cancelled', pickupAddress: 'Hamdallaye, Ratoma', pickupLat: 9.6350, pickupLng: -13.5900, pickupZone: 'Ratoma', dropoffAddress: 'Centre Ville, Kaloum', dropoffLat: 9.5092, dropoffLng: -13.7122, dropoffZone: 'Kaloum', estimatedFare: 6500, actualFare: null, distance: 7.0, duration: null, passengerRating: null, driverRating: null, passengerNote: 'Annulation par le passager', driverNote: null, completedAt: null, cancelledAt: daysAgo(2, 20, 0) },
  { passengerPhone: '+224 622 00 07 00', driverPhone: null, vehiclePlate: null, status: 'cancelled', pickupAddress: 'Sandervalia, Kaloum', pickupLat: 9.5150, pickupLng: -13.7050, pickupZone: 'Kaloum', dropoffAddress: 'Coronthie, Matam', dropoffLat: 9.5580, dropoffLng: -13.6650, dropoffZone: 'Matam', estimatedFare: 4500, actualFare: null, distance: 4.5, duration: null, passengerRating: null, driverRating: null, passengerNote: 'Changement de plan', driverNote: null, completedAt: null, cancelledAt: daysAgo(3, 21, 0) },
  { passengerPhone: '+224 622 00 09 00', driverPhone: '+224 661 00 01 00', vehiclePlate: 'CG-1234-AB', status: 'cancelled', pickupAddress: 'Nongo, Ratoma', pickupLat: 9.6480, pickupLng: -13.5650, pickupZone: 'Ratoma', dropoffAddress: 'Boulbinet, Kaloum', dropoffLat: 9.5030, dropoffLng: -13.7180, dropoffZone: 'Kaloum', estimatedFare: 9500, actualFare: null, distance: 10.5, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: 'Probleme mecanique', completedAt: null, cancelledAt: daysAgo(4, 15, 0) },
  // Additional completed rides to fill to 30
  { passengerPhone: '+224 622 00 03 00', driverPhone: '+224 661 00 04 00', vehiclePlate: 'CG-3456-GH', status: 'completed', pickupAddress: 'Cameroun, Matam', pickupLat: 9.5520, pickupLng: -13.6760, pickupZone: 'Matam', dropoffAddress: 'Almamya, Kaloum', dropoffLat: 9.5070, dropoffLng: -13.7140, dropoffZone: 'Kaloum', estimatedFare: 5500, actualFare: 5200, distance: 5.2, duration: 16, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(6, 10, 0), cancelledAt: null },
  { passengerPhone: '+224 622 00 05 00', driverPhone: '+224 661 00 02 00', vehiclePlate: 'CG-5678-CD', status: 'completed', pickupAddress: 'Koloma, Matoto', pickupLat: 9.5900, pickupLng: -13.6180, pickupZone: 'Matoto', dropoffAddress: 'Tombolia, Ratoma', dropoffLat: 9.6300, dropoffLng: -13.5950, dropoffZone: 'Ratoma', estimatedFare: 5000, actualFare: 4800, distance: 5.5, duration: 18, passengerRating: 4, driverRating: 5, passengerNote: null, driverNote: null, completedAt: daysAgo(6, 8, 30), cancelledAt: null },
]

// --- PROMOTIONS (5) ---
const promotions = [
  { code: 'BIENVENUE50', title: 'Bienvenue sur MOVA', description: '50% de remise sur votre premiere course', discountType: 'percentage', discountValue: 50, minAmount: 2000, maxDiscount: 5000, usageLimit: 10000, usageCount: 3450, perUserLimit: 1, startDate: new Date('2025-01-01'), endDate: new Date('2025-12-31'), isActive: true },
  { code: 'MOVA2025', title: 'Nouvelle annee MOVA', description: '2 000 GNF de remise sur toute course', discountType: 'fixed', discountValue: 2000, minAmount: 5000, maxDiscount: 2000, usageLimit: 5000, usageCount: 1820, perUserLimit: 3, startDate: new Date('2025-01-01'), endDate: new Date('2025-03-31'), isActive: true },
  { code: 'GNP100', title: 'Guinee Numérique Plus', description: '1 000 GNF offerts en partenariat avec GNP', discountType: 'fixed', discountValue: 1000, minAmount: 3000, maxDiscount: 1000, usageLimit: 2000, usageCount: 890, perUserLimit: 2, startDate: new Date('2025-01-15'), endDate: new Date('2025-06-30'), isActive: true },
  { code: 'FIRSTFREE', title: 'Premiere course offerte', description: 'Votre premiere course gratuite jusqu\'a 5 000 GNF', discountType: 'free_ride', discountValue: 5000, minAmount: null, maxDiscount: 5000, usageLimit: 1000, usageCount: 412, perUserLimit: 1, startDate: new Date('2025-01-01'), endDate: new Date('2025-12-31'), isActive: true },
  { code: 'REFER25', title: 'Parrainage MOVA', description: '2 500 GNF offerts pour vous et votre filleul', discountType: 'fixed', discountValue: 2500, minAmount: 3000, maxDiscount: 2500, usageLimit: 50000, usageCount: 15670, perUserLimit: 10, startDate: new Date('2025-01-01'), endDate: new Date('2025-12-31'), isActive: true },
]

// --- PAYMENTS (25) ---
const payments = [
  // Cash payments (10)
  { rideIdx: 0, userPhone: '+224 622 00 01 00', amount: 4800, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 1, userPhone: '+224 622 00 02 00', amount: 7500, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 2, userPhone: '+224 622 00 03 00', amount: 11500, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 4, userPhone: '+224 622 00 05 00', amount: 8500, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 5, userPhone: '+224 622 00 06 00', amount: 4200, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 7, userPhone: '+224 622 00 08 00', amount: 5800, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 8, userPhone: '+224 622 00 09 00', amount: 9200, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 9, userPhone: '+224 622 00 10 00', amount: 3800, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 12, userPhone: '+224 622 00 01 00', amount: 4500, method: 'cash', status: 'completed', provider: null, reference: null },
  { rideIdx: 13, userPhone: '+224 622 00 04 00', amount: 5200, method: 'cash', status: 'completed', provider: null, reference: null },
  // Mobile money payments (10)
  { rideIdx: 3, userPhone: '+224 622 00 04 00', amount: 7200, method: 'mobile_money', status: 'completed', provider: 'Orange Money', reference: 'OM-20250114-001' },
  { rideIdx: 6, userPhone: '+224 622 00 07 00', amount: 6000, method: 'mobile_money', status: 'completed', provider: 'Orange Money', reference: 'OM-20250112-002' },
  { rideIdx: 10, userPhone: '+224 628 00 01 00', amount: 7800, method: 'mobile_money', status: 'completed', provider: 'MTN', reference: 'MTN-20250110-001' },
  { rideIdx: 11, userPhone: '+224 628 00 02 00', amount: 7000, method: 'mobile_money', status: 'completed', provider: 'MTN', reference: 'MTN-20250110-002' },
  { rideIdx: 14, userPhone: '+224 622 00 06 00', amount: 6300, method: 'mobile_money', status: 'completed', provider: 'Orange Money', reference: 'OM-20250108-003' },
  { rideIdx: 28, userPhone: '+224 622 00 03 00', amount: 5200, method: 'mobile_money', status: 'completed', provider: 'Orange Money', reference: 'OM-20250107-004' },
  { rideIdx: 29, userPhone: '+224 622 00 05 00', amount: 4800, method: 'mobile_money', status: 'completed', provider: 'MTN', reference: 'MTN-20250106-003' },
  // Wallet payments (5)
  { rideIdx: 15, userPhone: '+224 622 00 01 00', amount: 7500, method: 'wallet', status: 'completed', provider: null, reference: 'WLT-20250115-001' },
  { rideIdx: 16, userPhone: '+224 622 00 03 00', amount: 3500, method: 'wallet', status: 'completed', provider: null, reference: 'WLT-20250115-002' },
  { rideIdx: 17, userPhone: '+224 622 00 09 00', amount: 4000, method: 'wallet', status: 'completed', provider: null, reference: 'WLT-20250115-003' },
  { rideIdx: 18, userPhone: '+224 622 00 05 00', amount: 3500, method: 'wallet', status: 'pending', provider: null, reference: 'WLT-20250116-001' },
  { rideIdx: 19, userPhone: '+224 622 00 07 00', amount: 4000, method: 'wallet', status: 'pending', provider: null, reference: 'WLT-20250116-002' },
]

// --- WALLETS (10) ---
const wallets = [
  { userPhone: '+224 622 00 01 00', balance: 25000, isActive: true },
  { userPhone: '+224 622 00 02 00', balance: 15000, isActive: true },
  { userPhone: '+224 622 00 03 00', balance: 50000, isActive: true },
  { userPhone: '+224 622 00 04 00', balance: 8500, isActive: true },
  { userPhone: '+224 622 00 05 00', balance: 32000, isActive: true },
  { userPhone: '+224 622 00 06 00', balance: 1200, isActive: true },
  { userPhone: '+224 622 00 07 00', balance: 17500, isActive: true },
  { userPhone: '+224 622 00 08 00', balance: 5000, isActive: true },
  { userPhone: '+224 622 00 09 00', balance: 42000, isActive: true },
  { userPhone: '+224 628 00 01 00', balance: 100000, isActive: true },
]

// --- BOOKINGS (5) ---
const bookings = [
  { passengerPhone: '+224 628 00 01 00', vehicleType: 'premium', pickupAddress: 'Siege SOCOPAO, Kaloum', pickupLat: 9.5080, pickupLng: -13.7130, pickupZone: 'Kaloum', dropoffAddress: 'Aeroport Gbessia', dropoffLat: 9.5860, dropoffLng: -13.6230, dropoffZone: 'Matoto', scheduledFor: daysAhead(1, 6, 30), estimatedFare: 12000, notes: 'Vol Conakry-Dakar 08h30', status: 'scheduled' },
  { passengerPhone: '+224 628 00 02 00', vehicleType: 'standard', pickupAddress: 'Ministere Commerce, Kaloum', pickupLat: 9.5080, pickupLng: -13.7130, pickupZone: 'Kaloum', dropoffAddress: 'Kipe, Ratoma', dropoffLat: 9.6418, dropoffLng: -13.5784, dropoffZone: 'Ratoma', scheduledFor: daysAhead(1, 17, 0), estimatedFare: 7500, notes: 'Reunion direction', status: 'scheduled' },
  { passengerPhone: '+224 622 00 01 00', vehicleType: 'van', pickupAddress: 'Almamya, Kaloum', pickupLat: 9.5070, pickupLng: -13.7140, pickupZone: 'Kaloum', dropoffAddress: 'Kindia (prefecture)', dropoffLat: 10.0556, dropoffLng: -12.8667, dropoffZone: 'Kaloum', scheduledFor: daysAhead(5, 5, 0), estimatedFare: 50000, notes: 'Voyage famille 6 personnes', status: 'scheduled' },
  { passengerPhone: '+224 622 00 07 00', vehicleType: 'premium', pickupAddress: 'Sandervalia, Kaloum', pickupLat: 9.5150, pickupLng: -13.7050, pickupZone: 'Kaloum', dropoffAddress: 'Ambassade US, Kaloum', dropoffLat: 9.5110, dropoffLng: -13.7150, dropoffZone: 'Kaloum', scheduledFor: daysAhead(0, 9, 0), estimatedFare: 2000, notes: 'Rendez-vous visa', status: 'confirmed' },
  { passengerPhone: '+224 622 00 04 00', vehicleType: 'standard', pickupAddress: 'Belle Vue, Dixinn', pickupLat: 9.5350, pickupLng: -13.6820, pickupZone: 'Dixinn', dropoffAddress: 'Aeroport Gbessia', dropoffLat: 9.5860, dropoffLng: -13.6230, dropoffZone: 'Matoto', scheduledFor: daysAhead(2, 14, 0), estimatedFare: 12000, notes: 'Vol Conakry-Abidjan 16h', status: 'scheduled' },
]

// --- DELIVERIES (5) ---
const deliveries = [
  { senderPhone: '+224 622 00 01 00', courierPhone: '+224 661 00 01 00', pickupName: 'Fatoumata Conde', pickupPhone: '+224 622 00 01 00', pickupAddress: 'Almamya, Kaloum', pickupLat: 9.5070, pickupLng: -13.7140, pickupZone: 'Kaloum', pickupNotes: 'Appartement B12, 2eme etage', deliveryName: 'Moussa Keita', deliveryPhone: '+224 622 00 02 00', deliveryAddress: 'Kipe, Ratoma', deliveryLat: 9.6418, deliveryLng: -13.5784, deliveryZone: 'Ratoma', deliveryNotes: 'Garder au bureau accueil', otp: '4821', packageType: 'standard', packageSize: 'medium', weight: 2.5, declaredValue: 50000, estimatedPrice: 5000, actualPrice: 4500, distance: 7.5, duration: 25, status: 'delivered', startedAt: daysAgo(1, 10, 0), pickedUpAt: daysAgo(1, 10, 15), deliveredAt: daysAgo(1, 10, 40), cancelledAt: null },
  { senderPhone: '+224 622 00 03 00', courierPhone: '+224 661 00 03 00', pickupName: 'Hawa Sylla', pickupPhone: '+224 622 00 03 00', pickupAddress: 'Belle Vue, Dixinn', pickupLat: 9.5350, pickupLng: -13.6820, pickupZone: 'Dixinn', pickupNotes: null, deliveryName: 'Mariama Doumbouya', deliveryPhone: '+224 622 00 05 00', deliveryAddress: 'Koloma, Matoto', deliveryLat: 9.5900, deliveryLng: -13.6180, deliveryZone: 'Matoto', deliveryNotes: 'Livrer avant 18h', otp: '7394', packageType: 'fragile', packageSize: 'small', weight: 0.5, declaredValue: 150000, estimatedPrice: 4000, actualPrice: null, distance: 5.5, duration: null, status: 'in_transit', startedAt: daysAgo(0, 14, 0), pickedUpAt: daysAgo(0, 14, 10), deliveredAt: null, cancelledAt: null },
  { senderPhone: '+224 622 00 07 00', courierPhone: null, pickupName: 'Kadiatou Barry', pickupPhone: '+224 622 00 07 00', pickupAddress: 'Sandervalia, Kaloum', pickupLat: 9.5150, pickupLng: -13.7050, pickupZone: 'Kaloum', pickupNotes: 'Appeler avant livraison', deliveryName: 'Aboubacar Sow', deliveryPhone: '+224 622 00 06 00', deliveryAddress: 'Hamdallaye, Ratoma', deliveryLat: 9.6350, deliveryLng: -13.5900, deliveryZone: 'Ratoma', deliveryNotes: null, otp: '1568', packageType: 'standard', packageSize: 'large', weight: 8.0, declaredValue: 20000, estimatedPrice: 7000, actualPrice: null, distance: 7.0, duration: null, status: 'pending', startedAt: null, pickedUpAt: null, deliveredAt: null, cancelledAt: null },
  { senderPhone: '+224 622 00 09 00', courierPhone: '+224 661 00 05 00', pickupName: 'Aminata Diop', pickupPhone: '+224 622 00 09 00', pickupAddress: 'Nongo, Ratoma', pickupLat: 9.6480, pickupLng: -13.5650, pickupZone: 'Ratoma', pickupNotes: null, deliveryName: 'Kadiatou Barry', deliveryPhone: '+224 622 00 07 00', deliveryAddress: 'Sandervalia, Kaloum', deliveryLat: 9.5150, deliveryLng: -13.7050, deliveryZone: 'Kaloum', deliveryNotes: 'Laisser au gardien', otp: '2037', packageType: 'standard', packageSize: 'medium', weight: 3.0, declaredValue: 75000, estimatedPrice: 6000, actualPrice: 5800, distance: 10.5, duration: 30, status: 'delivered', startedAt: daysAgo(2, 11, 0), pickedUpAt: daysAgo(2, 11, 20), deliveredAt: daysAgo(2, 11, 50), cancelledAt: null },
  { senderPhone: '+224 622 00 05 00', courierPhone: '+224 661 00 02 00', pickupName: 'Mariama Doumbouya', pickupPhone: '+224 622 00 05 00', pickupAddress: 'Koloma, Matoto', pickupLat: 9.5900, pickupLng: -13.6180, pickupZone: 'Matoto', pickupNotes: 'Documents officiels - manipuler avec soin', deliveryName: 'Lamine Toure', deliveryPhone: '+224 622 00 04 00', deliveryAddress: 'Belle Vue, Dixinn', deliveryLat: 9.5350, deliveryLng: -13.6820, deliveryZone: 'Dixinn', deliveryNotes: null, otp: '6149', packageType: 'fragile', packageSize: 'small', weight: 0.2, declaredValue: 0, estimatedPrice: 3500, actualPrice: 3500, distance: 5.5, duration: 18, status: 'delivered', startedAt: daysAgo(3, 9, 0), pickedUpAt: daysAgo(3, 9, 5), deliveredAt: daysAgo(3, 9, 23), cancelledAt: null },
]

// --- REFERRALS (5) ---
const referrals = [
  { referrerPhone: '+224 622 00 01 00', referredPhone: '+224 622 00 02 00', code: 'FATOU2025', bonusAmount: 2500, isPaid: true, status: 'completed', completedAt: daysAgo(2, 0, 0) },
  { referrerPhone: '+224 622 00 01 00', referredPhone: '+224 622 00 03 00', code: 'FATOU2025', bonusAmount: 2500, isPaid: true, status: 'completed', completedAt: daysAgo(4, 0, 0) },
  { referrerPhone: '+224 622 00 04 00', referredPhone: '+224 622 00 05 00', code: 'LAMINE2025', bonusAmount: 2500, isPaid: true, status: 'completed', completedAt: daysAgo(5, 0, 0) },
  { referrerPhone: '+224 622 00 07 00', referredPhone: '+224 622 00 08 00', code: 'KADI2025', bonusAmount: 2500, isPaid: false, status: 'pending', completedAt: null },
  { referrerPhone: '+224 622 00 09 00', referredPhone: '+224 622 00 10 00', code: 'AMINA2025', bonusAmount: 2500, isPaid: false, status: 'pending', completedAt: null },
]

// --- INCIDENTS (3) ---
const incidents = [
  { reporterPhone: '+224 622 00 09 00', reportedPhone: '+224 661 00 01 00', rideIdx: 11, deliveryIdx: null, type: 'safety', severity: 'medium', description: 'Chauffeur roulait trop vite sur la route de Koloma. Vitesse estimee au-dessus de la limite.', status: 'investigating', resolution: null },
  { reporterPhone: '+224 622 00 04 00', reportedPhone: null, rideIdx: null, deliveryIdx: null, type: 'lost_item', severity: 'low', description: 'J\'ai oublie mon telephone dans le vehicule CG-5678-CD lors de la course annulee du 14 janvier.', status: 'open', resolution: null },
  { reporterPhone: '+224 661 00 02 00', reportedPhone: '+224 622 00 02 00', rideIdx: 1, deliveryIdx: null, type: 'dispute', severity: 'low', description: 'Passager pretend que le tarif n\'etait pas celui affiche. Le tarif etait correct selon l\'app.', status: 'resolved', resolution: 'Tarif verifie et confirme. Explication fournie au passager.' },
]

// --- SUBSCRIPTIONS (3) ---
const subscriptions = [
  { userPhone: '+224 622 00 01 00', plan: 'premium', status: 'active', price: 25000, ridesLeft: 8, cashbackRate: 5, startsAt: daysAgo(30, 0, 0), expiresAt: daysAhead(0, 0, 0) },
  { userPhone: '+224 622 00 04 00', plan: 'essential', status: 'active', price: 10000, ridesLeft: 3, cashbackRate: 2, startsAt: daysAgo(15, 0, 0), expiresAt: daysAhead(15, 0, 0) },
  { userPhone: '+224 628 00 01 00', plan: 'business', status: 'active', price: 100000, ridesLeft: 50, cashbackRate: 10, startsAt: daysAgo(30, 0, 0), expiresAt: daysAhead(60, 0, 0) },
]

// --- BUSINESS ACCOUNT + EMPLOYEES + COST CENTERS ---
const businessAccount = {
  name: 'SOCOPAO Guinee',
  siret: 'GN-2025-SOCOPAO',
  address: 'Route de Niger, Almamya, Kaloum, Conakry',
  email: 'contact@socopao.gn',
  phone: '+224 620 00 00 00',
  plan: 'enterprise',
  monthlyBudget: 5000000,
  isActive: true,
  status: 'active',
}

const costCenters = [
  { name: 'Direction Generale', budget: 2000000, spent: 850000, manager: 'Thierno Oury Diallo', isActive: true },
  { name: 'Service Commercial', budget: 3000000, spent: 1200000, manager: 'Hadja Aminata Souare', isActive: true },
]

const businessEmployees = [
  { userPhone: '+224 628 00 01 00', department: 'Direction', position: 'Directeur General', costCenterName: 'Direction Generale', monthlyLimit: 500000, isActive: true },
  { userPhone: '+224 628 00 02 00', department: 'Commercial', position: 'Responsable Ventes', costCenterName: 'Service Commercial', monthlyLimit: 300000, isActive: true },
  { userPhone: '+224 622 00 04 00', department: 'Logistique', position: 'Chef Logistique', costCenterName: 'Service Commercial', monthlyLimit: 200000, isActive: true },
]


/* ═══════════════════════════════════════════════════════════════════════════════
   MAIN SEED FUNCTION
   ═══════════════════════════════════════════════════════════════════════════════ */
async function main() {
  console.log('========================================')
  console.log('  MOVA Database Seed')
  console.log('========================================')

  // Reset DB
  await resetDatabase()

  // --- 1. USERS (SEC-02 fix: hash passwords with bcrypt) ---
  console.log('\n[1/13] Creating users...')
  const userMap = new Map<string, string>()
  for (const u of users) {
    const hashedPassword = await bcrypt.hash(u.password, 10)
    const created = await db.user.create({ data: { ...u, password: hashedPassword } })
    userMap.set(u.phone, created.id)
    console.log(`  + ${u.name} (${u.role})`)
  }

  // --- 2. VEHICLES ---
  console.log('\n[2/13] Creating vehicles...')
  const vehicleMap = new Map<string, string>()
  for (const v of vehicles) {
    const driverId = userMap.get(v.driverPhone)!
    const { driverPhone: _, ...data } = v
    const created = await db.vehicle.create({ data: { ...data, driverId } })
    vehicleMap.set(v.plate, created.id)
    console.log(`  + ${v.brand} ${v.model} (${v.plate})`)
  }

  // --- 3. ZONES ---
  console.log('\n[3/13] Creating zones...')
  for (const z of zones) {
    await db.zone.create({ data: z })
    console.log(`  + ${z.name}`)
  }

  // --- 4. RIDES ---
  console.log('\n[4/13] Creating rides...')
  const rideMap = new Map<number, string>()
  for (let i = 0; i < rides.length; i++) {
    const r = rides[i]
    const rideData: Record<string, unknown> = {
      status: r.status,
      passengerId: userMap.get(r.passengerPhone)!,
      pickupAddress: r.pickupAddress,
      pickupLat: r.pickupLat,
      pickupLng: r.pickupLng,
      pickupZone: r.pickupZone,
      dropoffAddress: r.dropoffAddress,
      dropoffLat: r.dropoffLat,
      dropoffLng: r.dropoffLng,
      dropoffZone: r.dropoffZone,
      estimatedFare: r.estimatedFare,
      actualFare: r.actualFare,
      distance: r.distance,
      duration: r.duration,
      passengerRating: r.passengerRating,
      driverRating: r.driverRating,
      passengerNote: r.passengerNote,
      driverNote: r.driverNote,
      completedAt: r.completedAt,
      cancelledAt: r.cancelledAt,
    }
    if (r.driverPhone) {
      rideData.driverId = userMap.get(r.driverPhone)!
    }
    if (r.vehiclePlate) {
      rideData.vehicleId = vehicleMap.get(r.vehiclePlate)!
    }
    const created = await db.ride.create({ data: rideData as never })
    rideMap.set(i, created.id)
    if ((i + 1) % 10 === 0 || i === rides.length - 1) {
      console.log(`  + ${i + 1}/${rides.length} rides created`)
    }
  }

  // --- 5. PAYMENTS ---
  console.log('\n[5/13] Creating payments...')
  for (const p of payments) {
    await db.payment.create({
      data: {
        rideId: rideMap.get(p.rideIdx)!,
        userId: userMap.get(p.userPhone)!,
        amount: p.amount,
        method: p.method,
        status: p.status,
        provider: p.provider,
        reference: p.reference,
      },
    })
  }
  console.log(`  + ${payments.length} payments created`)

  // --- 6. PROMOTIONS ---
  console.log('\n[6/13] Creating promotions...')
  for (const promo of promotions) {
    await db.promotion.create({ data: promo })
    console.log(`  + ${promo.code}`)
  }

  // --- 7. WALLETS ---
  console.log('\n[7/13] Creating wallets...')
  for (const w of wallets) {
    const userId = userMap.get(w.userPhone)!
    const { userPhone: _, ...data } = w
    await db.wallet.create({ data: { ...data, userId } })
  }
  console.log(`  + ${wallets.length} wallets created`)

  // --- 8. BOOKINGS ---
  console.log('\n[8/13] Creating bookings...')
  for (const b of bookings) {
    await db.booking.create({
      data: {
        passengerId: userMap.get(b.passengerPhone)!,
        vehicleType: b.vehicleType,
        pickupAddress: b.pickupAddress,
        pickupLat: b.pickupLat,
        pickupLng: b.pickupLng,
        pickupZone: b.pickupZone,
        dropoffAddress: b.dropoffAddress,
        dropoffLat: b.dropoffLat,
        dropoffLng: b.dropoffLng,
        dropoffZone: b.dropoffZone,
        scheduledFor: b.scheduledFor,
        estimatedFare: b.estimatedFare,
        notes: b.notes,
        status: b.status,
      },
    })
  }
  console.log(`  + ${bookings.length} bookings created`)

  // --- 9. DELIVERIES ---
  console.log('\n[9/13] Creating deliveries...')
  for (const d of deliveries) {
    const data: Record<string, unknown> = {
      senderId: userMap.get(d.senderPhone)!,
      pickupName: d.pickupName,
      pickupPhone: d.pickupPhone,
      pickupAddress: d.pickupAddress,
      pickupLat: d.pickupLat,
      pickupLng: d.pickupLng,
      pickupZone: d.pickupZone,
      pickupNotes: d.pickupNotes,
      deliveryName: d.deliveryName,
      deliveryPhone: d.deliveryPhone,
      deliveryAddress: d.deliveryAddress,
      deliveryLat: d.deliveryLat,
      deliveryLng: d.deliveryLng,
      deliveryZone: d.deliveryZone,
      deliveryNotes: d.deliveryNotes,
      otp: d.otp,
      packageType: d.packageType,
      packageSize: d.packageSize,
      weight: d.weight,
      declaredValue: d.declaredValue,
      estimatedPrice: d.estimatedPrice,
      actualPrice: d.actualPrice,
      distance: d.distance,
      duration: d.duration,
      status: d.status,
      startedAt: d.startedAt,
      pickedUpAt: d.pickedUpAt,
      deliveredAt: d.deliveredAt,
      cancelledAt: d.cancelledAt,
    }
    if (d.courierPhone) {
      data.courierId = userMap.get(d.courierPhone)!
    }
    await db.delivery.create({ data: data as never })
  }
  console.log(`  + ${deliveries.length} deliveries created`)

  // --- 10. REFERRALS ---
  console.log('\n[10/13] Creating referrals...')
  for (const ref of referrals) {
    await db.referral.create({
      data: {
        referrerId: userMap.get(ref.referrerPhone)!,
        referredId: userMap.get(ref.referredPhone)!,
        code: ref.code,
        bonusAmount: ref.bonusAmount,
        isPaid: ref.isPaid,
        status: ref.status,
        completedAt: ref.completedAt,
      },
    })
  }
  console.log(`  + ${referrals.length} referrals created`)

  // --- 11. INCIDENTS ---
  console.log('\n[11/13] Creating incidents...')
  for (const inc of incidents) {
    const data: Record<string, unknown> = {
      reporterId: userMap.get(inc.reporterPhone)!,
      type: inc.type,
      severity: inc.severity,
      description: inc.description,
      status: inc.status,
      resolution: inc.resolution,
    }
    if (inc.reportedPhone) {
      data.reportedId = userMap.get(inc.reportedPhone)!
    }
    if (inc.rideIdx !== null) {
      data.rideId = rideMap.get(inc.rideIdx)!
    }
    await db.incident.create({ data: data as never })
  }
  console.log(`  + ${incidents.length} incidents created`)

  // --- 12. SUBSCRIPTIONS ---
  console.log('\n[12/13] Creating subscriptions...')
  for (const sub of subscriptions) {
    await db.subscription.create({
      data: {
        userId: userMap.get(sub.userPhone)!,
        plan: sub.plan,
        status: sub.status,
        price: sub.price,
        ridesLeft: sub.ridesLeft,
        cashbackRate: sub.cashbackRate,
        startsAt: sub.startsAt,
        expiresAt: sub.expiresAt,
      },
    })
  }
  console.log(`  + ${subscriptions.length} subscriptions created`)

  // --- 13. BUSINESS ACCOUNT + EMPLOYEES + COST CENTERS ---
  console.log('\n[13/13] Creating business account...')
  const biz = await db.businessAccount.create({ data: businessAccount })
  console.log(`  + ${biz.name}`)

  const ccMap = new Map<string, string>()
  for (const cc of costCenters) {
    const created = await db.businessCostCenter.create({
      data: { ...cc, businessId: biz.id },
    })
    ccMap.set(cc.name, created.id)
    console.log(`  + Cost center: ${cc.name}`)
  }

  for (const emp of businessEmployees) {
    const costCenterId = ccMap.get(emp.costCenterName)!
    const { userPhone: _, costCenterName: __, ...data } = emp
    await db.businessEmployee.create({
      data: { ...data, businessId: biz.id, userId: userMap.get(emp.userPhone)!, costCenterId },
    })
    console.log(`  + Employee: ${emp.userPhone} (${emp.department})`)
  }

  // --- 14. NOTIFICATIONS ---
  console.log('\n[14/18] Creating notifications...')
  const notifData = [
    { userPhone: '+224 622 00 01 00', type: 'ride', title: 'Course acceptee', message: 'Mamadou Diallo a accepte votre course Kaloum → Kipe.', read: true },
    { userPhone: '+224 622 00 01 00', type: 'promo', title: 'Promo BIENVENUE50', message: 'Utilisez le code BIENVENUE50 pour 50% de remise sur votre prochaine course.', read: false },
    { userPhone: '+224 622 00 01 00', type: 'system', title: 'Bienvenue sur MOVA', message: 'Merci de rejoindre MOVA, votre super app de mobilite a Conakry.', read: true },
    { userPhone: '+224 622 00 02 00', type: 'ride', title: 'Course terminee', message: 'Votre course Kipe → Kaloum est terminee. Cout: 7 500 GNF.', read: true },
    { userPhone: '+224 622 00 02 00', type: 'delivery', title: 'Livraison en cours', message: 'Votre colis est en route vers Kipe, Ratoma.', read: false },
    { userPhone: '+224 622 00 03 00', type: 'safety', title: 'Alerte securite', message: 'Rappel: verifiez toujours le nom du chauffeur et la plaque avant de monter.', read: true },
    { userPhone: '+224 661 00 01 00', type: 'ride', title: 'Nouvelle demande', message: 'Course disponible: Almamya → Marche Niger (5.2 km, 5 000 GNF).', read: false },
    { userPhone: '+224 661 00 01 00', type: 'system', title: 'Documents expirant', message: 'Votre assurance expire dans 15 jours. Renouvelez-la rapidement.', read: false },
    { userPhone: '+224 628 00 01 00', type: 'promo', title: 'Cashback entreprise', message: 'Vous avez gagne 3 750 GNF de cashback ce mois.', read: true },
    { userPhone: '+224 622 00 04 00', type: 'ride', title: 'Course annulee', message: 'Votre course Belle Vue → Koloma a ete annulee.', read: true },
  ]
  for (const n of notifData) {
    await db.appNotification.create({
      data: { userId: userMap.get(n.userPhone)!, type: n.type, title: n.title, message: n.message, read: n.read },
    })
  }
  console.log(`  + ${notifData.length} notifications created`)

  // --- 15. SUPPORT TICKETS ---
  console.log('\n[15/18] Creating support tickets...')
  const ticketData = [
    { userPhone: '+224 622 00 01 00', subject: 'Paiement non debite', description: 'J\'ai paye par Orange Money mais le solde du wallet n\'a pas augmente. Montant: 10 000 GNF.', category: 'paiement', status: 'resolved', priority: 'high', response: 'Le paiement a ete retroactive. Votre solde a ete mis a jour.' },
    { userPhone: '+224 622 00 04 00', subject: 'Chauffeur absent', description: 'Le chauffeur n\'est pas venu au point de depart apres acceptation.', category: 'course', status: 'open', priority: 'medium', response: null },
    { userPhone: '+224 622 00 09 00', subject: 'Objet oublie', description: 'J\'ai oublie mon telephone dans le vehicule CG-1234-AB.', category: 'autre', status: 'in_progress', priority: 'high', response: 'Nous contactons le chauffeur. Vous serez informe sous 24h.' },
    { userPhone: '+224 628 00 01 00', subject: 'Facture entreprise', description: 'Besoin de la facture detaillee de janvier 2025 pour la comptabilite SOCOPAO.', category: 'compte', status: 'open', priority: 'low', response: null },
  ]
  for (const t of ticketData) {
    await db.supportTicket.create({
      data: { userId: userMap.get(t.userPhone)!, subject: t.subject, description: t.description, category: t.category, status: t.status, priority: t.priority, response: t.response },
    })
  }
  console.log(`  + ${ticketData.length} support tickets created`)

  // --- 16. FEEDBACK ---
  console.log('\n[16/18] Creating feedback entries...')
  const feedbackData = [
    { userPhone: '+224 622 00 01 00', type: 'ride', targetRideIdx: 0, rating: 5, comment: 'Excellent chauffeur, vehicule propre et climatisation', categories: '["ponctualite","confort"]' },
    { userPhone: '+224 622 00 02 00', type: 'ride', targetRideIdx: 1, rating: 4, comment: 'Bon service, un peu de circulation', categories: '["confort"]' },
    { userPhone: '+224 622 00 03 00', type: 'ride', targetRideIdx: 2, rating: 5, comment: 'Tres ponctuel, je recommande', categories: '["ponctualite","securite"]' },
    { userPhone: '+224 622 00 05 00', type: 'delivery', targetRideIdx: null, rating: 4, comment: 'Livraison rapide mais emballage un peu abime', categories: '["delai"]' },
    { userPhone: '+224 622 00 07 00', type: 'ride', targetRideIdx: 6, rating: 5, comment: 'Chauffeur tres professionnel', categories: '["professionnalisme"]' },
    { userPhone: '+224 622 00 04 00', type: 'ride', targetRideIdx: 3, rating: 4, comment: 'Bon trajet', categories: '["confort"]' },
    { userPhone: '+224 622 00 09 00', type: 'ride', targetRideIdx: 8, rating: 5, comment: 'Course parfaite', categories: '["ponctualite","confort","securite"]' },
    { userPhone: '+224 622 00 06 00', type: 'ride', targetRideIdx: 5, rating: 5, comment: 'Tres bien', categories: '["securite"]' },
  ]
  for (const f of feedbackData) {
    await db.feedback.create({
      data: { userId: userMap.get(f.userPhone)!, type: f.type, targetId: f.targetRideIdx !== null ? rideMap.get(f.targetRideIdx)! : null, rating: f.rating, comment: f.comment, categories: f.categories },
    })
  }
  console.log(`  + ${feedbackData.length} feedback entries created`)

  // --- 17. LOYALTY PROFILES ---
  console.log('\n[17/18] Creating loyalty profiles...')
  const loyaltyData = [
    { userPhone: '+224 622 00 01 00', points: 350, tier: 'bronze', streak: 3, totalEarned: 350, totalSpent: 0, transactions: [{ type: 'earned', points: 150, desc: 'Course Kaloum → Matoto' }, { type: 'earned', points: 100, desc: 'Course Almamya → Madina' }, { type: 'bonus', points: 100, desc: 'Bonus parrainage' }] },
    { userPhone: '+224 622 00 04 00', points: 1200, tier: 'silver', streak: 8, totalEarned: 1500, totalSpent: 300, transactions: [{ type: 'earned', points: 350, desc: 'Course Cosa → Kaloum' }, { type: 'bonus', points: 500, desc: 'Bonus serie 5 courses' }, { type: 'spent', points: 300, desc: 'Reduction 3 000 GNF' }] },
    { userPhone: '+224 622 00 07 00', points: 500, tier: 'bronze', streak: 2, totalEarned: 500, totalSpent: 0, transactions: [{ type: 'earned', points: 300, desc: 'Course Sandervalia → Gbessia' }, { type: 'bonus', points: 200, desc: 'Avis laisse' }] },
    { userPhone: '+224 628 00 01 00', points: 5500, tier: 'gold', streak: 15, totalEarned: 6000, totalSpent: 500, transactions: [{ type: 'earned', points: 800, desc: 'Course SOCOPAO Aeroport' }, { type: 'bonus', points: 500, desc: 'Bonus serie 15 courses' }, { type: 'spent', points: 500, desc: 'Course gratuite 8 000 GNF' }] },
  ]
  for (const l of loyaltyData) {
    const profile = await db.loyaltyProfile.create({
      data: { userId: userMap.get(l.userPhone)!, points: l.points, tier: l.tier, streak: l.streak, lastRideDate: new Date().toISOString().split('T')[0], totalEarned: l.totalEarned, totalSpent: l.totalSpent },
    })
    for (const tx of l.transactions) {
      await db.loyaltyTransaction.create({
        data: { profileId: profile.id, type: tx.type, points: tx.points, description: tx.desc },
      })
    }
  }
  console.log(`  + ${loyaltyData.length} loyalty profiles created`)

  // --- 18. CHAT MESSAGES ---
  console.log('\n[18/18] Creating chat messages...')
  const chatData = [
    { rideIdx: 0, senderPhone: '+224 622 00 01 00', receiverPhone: '+224 661 00 01 00', content: 'Bonjour, je suis devant Almamya pres du magasin', type: 'text' },
    { rideIdx: 0, senderPhone: '+224 661 00 01 00', receiverPhone: '+224 622 00 01 00', content: 'J\'arrive dans 2 minutes, vehicule blanc Toyota Corolla CG-1234-AB', type: 'text' },
    { rideIdx: 0, senderPhone: '+224 661 00 01 00', receiverPhone: '+224 622 00 01 00', content: 'Je suis la, a cote du portail vert', type: 'text' },
    { rideIdx: 0, senderPhone: '+224 622 00 01 00', receiverPhone: '+224 661 00 01 00', content: 'Merci, j\'arrive !', type: 'text' },
    { rideIdx: 15, senderPhone: '+224 622 00 01 00', receiverPhone: '+224 661 00 05 00', content: 'Bonjour, je serai a l\'entree principale de SOCOPAO', type: 'text' },
    { rideIdx: 15, senderPhone: '+224 661 00 05 00', receiverPhone: '+224 622 00 01 00', content: 'Bien recu, j\'arrive a 7h25', type: 'text' },
    { rideIdx: 15, senderPhone: '+224 622 00 01 00', receiverPhone: '+224 661 00 05 00', content: 'Parfait, c\'est pour un voyage avec 6 personnes', type: 'text' },
    { rideIdx: 15, senderPhone: '+224 661 00 05 00', receiverPhone: '+224 622 00 01 00', content: 'Pas de probleme, le Hiace peut accommoder 8 personnes', type: 'text' },
  ]
  for (const c of chatData) {
    await db.chatMessage.create({
      data: { rideId: rideMap.get(c.rideIdx)!, senderId: userMap.get(c.senderPhone)!, receiverId: userMap.get(c.receiverPhone)!, content: c.content, type: c.type, read: true },
    })
  }
  console.log(`  + ${chatData.length} chat messages created`)

  // --- SUMMARY ---
  console.log('\n========================================')
  console.log('  SEED COMPLETE')
  console.log('========================================')
  console.log(`  Users:         ${users.length}`)
  console.log(`  Vehicles:      ${vehicles.length}`)
  console.log(`  Zones:         ${zones.length}`)
  console.log(`  Rides:         ${rides.length}`)
  console.log(`  Payments:      ${payments.length}`)
  console.log(`  Promotions:    ${promotions.length}`)
  console.log(`  Wallets:       ${wallets.length}`)
  console.log(`  Bookings:      ${bookings.length}`)
  console.log(`  Deliveries:    ${deliveries.length}`)
  console.log(`  Referrals:     ${referrals.length}`)
  console.log(`  Incidents:     ${incidents.length}`)
  console.log(`  Subscriptions: ${subscriptions.length}`)
  console.log(`  Business:      1 account, ${costCenters.length} cost centers, ${businessEmployees.length} employees`)
  console.log(`  Notifications: ${notifData.length}`)
  console.log(`  Support:       ${ticketData.length}`)
  console.log(`  Feedback:      ${feedbackData.length}`)
  console.log(`  Loyalty:       ${loyaltyData.length} profiles`)
  console.log(`  Chat:          ${chatData.length} messages`)
  console.log('========================================')
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await db.$disconnect(); });

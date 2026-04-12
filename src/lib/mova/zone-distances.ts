/**
 * Shared zone distance matrix for Conakry communes.
 * Single source of truth used by pricing-engine, API routes, and components.
 * Distances are approximate road distances in km.
 */

export const ZONE_DISTANCES: Record<string, Record<string, number>> = {
  "Kaloum":   { "Kaloum": 0,   "Dixinn": 3,   "Matam": 5,   "Ratoma": 8,   "Matoto": 14,  "Kipé": 12,  "Hamdallaye": 10 },
  "Dixinn":   { "Kaloum": 3,   "Dixinn": 0,   "Matam": 3,   "Ratoma": 6,   "Matoto": 12,  "Kipé": 10,  "Hamdallaye": 8  },
  "Matam":    { "Kaloum": 5,   "Dixinn": 3,   "Matam": 0,   "Ratoma": 4,   "Matoto": 10,  "Kipé": 8,   "Hamdallaye": 7  },
  "Ratoma":   { "Kaloum": 8,   "Dixinn": 6,   "Matam": 4,   "Ratoma": 0,   "Matoto": 7,   "Kipé": 5,   "Hamdallaye": 4  },
  "Matoto":   { "Kaloum": 14,  "Dixinn": 12,  "Matam": 10,  "Ratoma": 7,   "Matoto": 0,   "Kipé": 4,   "Hamdallaye": 5  },
  "Kipé":     { "Kaloum": 12,  "Dixinn": 10,  "Matam": 8,   "Ratoma": 5,   "Matoto": 4,   "Kipé": 0,   "Hamdallaye": 3  },
  "Hamdallaye": { "Kaloum": 10, "Dixinn": 8,   "Matam": 7,   "Ratoma": 4,   "Matoto": 5,   "Kipé": 3,   "Hamdallaye": 0  },
};

export const CONAKRY_ZONES = Object.keys(ZONE_DISTANCES);

/**
 * Get distance between two zones in km.
 * Returns a default estimate for unknown zones.
 */
export function getZoneDistance(from: string, to: string): number {
  const fromZone = normalizeZone(from);
  const toZone = normalizeZone(to);
  
  if (ZONE_DISTANCES[fromZone]?.[toZone] !== undefined) {
    return ZONE_DISTANCES[fromZone][toZone];
  }
  
  // Default estimate for unknown zones
  return 8;
}

/**
 * Normalize zone name for matching.
 */
export function normalizeZone(zone: string): string {
  if (!zone) return 'Matam';
  const normalized = zone.trim();
  
  // Try exact match
  if (ZONE_DISTANCES[normalized]) return normalized;
  
  // Try case-insensitive match
  const lower = normalized.toLowerCase();
  for (const key of CONAKRY_ZONES) {
    if (key.toLowerCase() === lower) return key;
    // Partial match (e.g., "Kagbelen" is in Ratoma)
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) return key;
  }
  
  return normalized;
}

/**
 * Calculate Haversine distance between two coordinates in km.
 */
export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

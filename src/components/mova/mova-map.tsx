'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import { Route, Clock } from 'lucide-react'
import dynamic from 'next/dynamic'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Polygon,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'

// ─── Fix Leaflet default marker icon paths for Next.js ─────────────────────────
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ─── Types ─────────────────────────────────────────────────────────────────────

interface MovaMapProps {
  pickup?: { lat: number; lng: number; name?: string } | null
  dropoff?: { lat: number; lng: number; name?: string } | null
  drivers?: Array<{ lat: number; lng: number; id: string }>
  showZones?: boolean
  className?: string
  onLocationSelect?: (lat: number, lng: number) => void
  interactive?: boolean
  showRoute?: boolean
  routeData?: {
    points: [number, number][]  // Array of [lat, lng] waypoints
    duration: number  // in seconds
    distance: number  // in meters
  } | null
}

interface ZoneData {
  name: string
  color: string
  center: [number, number]
  polygon: [number, number][]
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const CONAKRY_CENTER: [number, number] = [9.5380, -13.6783]
const CONAKRY_ZOOM = 12

const ZONES: ZoneData[] = [
  {
    name: 'Kaloum',
    color: '#10b981',
    center: [9.5045, -13.7120],
    polygon: [
      [9.495, -13.740], [9.490, -13.710], [9.495, -13.690], [9.510, -13.685],
      [9.520, -13.695], [9.525, -13.720], [9.515, -13.740], [9.500, -13.745],
    ],
  },
  {
    name: 'Dixinn',
    color: '#f59e0b',
    center: [9.5380, -13.6950],
    polygon: [
      [9.520, -13.695], [9.525, -13.720], [9.535, -13.730], [9.545, -13.720],
      [9.550, -13.695], [9.545, -13.675], [9.530, -13.670], [9.515, -13.680],
    ],
  },
  {
    name: 'Matam',
    color: '#6366f1',
    center: [9.5560, -13.6700],
    polygon: [
      [9.545, -13.695], [9.550, -13.675], [9.555, -13.650], [9.565, -13.645],
      [9.570, -13.660], [9.565, -13.680], [9.555, -13.695],
    ],
  },
  {
    name: 'Ratoma',
    color: '#ec4899',
    center: [9.5700, -13.6200],
    polygon: [
      [9.555, -13.650], [9.565, -13.645], [9.590, -13.600], [9.595, -13.580],
      [9.580, -13.560], [9.560, -13.570], [9.545, -13.600], [9.540, -13.630],
    ],
  },
  {
    name: 'Matoto',
    color: '#8b5cf6',
    center: [9.5920, -13.5700],
    polygon: [
      [9.580, -13.610], [9.595, -13.600], [9.610, -13.580], [9.615, -13.550],
      [9.605, -13.530], [9.585, -13.540], [9.575, -13.560], [9.570, -13.590],
    ],
  },
]

// ─── Custom Icons ──────────────────────────────────────────────────────────────

function createPickupIcon(): L.DivIcon {
  return L.divIcon({
    className: 'mova-marker-pickup',
    html: `
      <div style="position:relative;width:40px;height:40px;">
        <div style="position:absolute;inset:0;border-radius:50%;background:rgba(16,185,129,0.25);animation:mova-pulse-ring 2s ease-out infinite;"></div>
        <div style="position:absolute;inset:6px;border-radius:50%;background:rgba(16,185,129,0.15);animation:mova-pulse-ring 2s ease-out infinite 0.5s;"></div>
        <div style="position:absolute;inset:10px;border-radius:50%;background:#10b981;border:3px solid white;box-shadow:0 2px 8px rgba(16,185,129,0.5);display:flex;align-items:center;justify-content:center;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/></svg>
        </div>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  })
}

function createDropoffIcon(): L.DivIcon {
  return L.divIcon({
    className: 'mova-marker-dropoff',
    html: `
      <div style="position:relative;width:36px;height:36px;">
        <div style="position:absolute;inset:4px;border-radius:50%;background:rgba(245,158,11,0.2);"></div>
        <div style="position:absolute;inset:7px;border-radius:50%;background:#f59e0b;border:3px solid white;box-shadow:0 2px 8px rgba(245,158,11,0.5);display:flex;align-items:center;justify-content:center;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

function createDriverIcon(): L.DivIcon {
  return L.divIcon({
    className: 'mova-marker-driver',
    html: `
      <div style="position:relative;width:32px;height:32px;">
        <div style="position:absolute;inset:4px;border-radius:50%;background:rgba(59,130,246,0.15);animation:mova-pulse-ring 3s ease-out infinite;"></div>
        <div style="position:absolute;inset:6px;border-radius:50%;background:#3b82f6;border:2px solid white;box-shadow:0 2px 6px rgba(59,130,246,0.4);display:flex;align-items:center;justify-content:center;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2.7-3.6A1 1 0 0 0 14.5 6h-5a1 1 0 0 0-.8.4L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/>
            <circle cx="7" cy="17" r="2"/>
            <path d="M9 17h6"/>
            <circle cx="17" cy="17" r="2"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

// Memoize icons to prevent re-creation on every render
const pickupIcon = createPickupIcon()
const dropoffIcon = createDropoffIcon()
const driverIcon = createDriverIcon()

// ─── Polyline Decoder (OSRM encoded polylines) ───────────────────────────────

function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = []
  let index = 0, lat = 0, lng = 0
  while (index < encoded.length) {
    let shift = 0, result = 0, byte = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const dlat = ((result & 1) ? ~(result >>> 1) : result >>> 1)
    lat += dlat
    shift = 0; result = 0
    do {
      byte = encoded.charCodeAt(index++) - 63
      result |= (byte & 0x1f) << shift
      shift += 5
    } while (byte >= 0x20)
    const dlng = ((result & 1) ? ~(result >>> 1) : result >>> 1)
    lng += dlng
    points.push([lat / 1e5, lng / 1e5])
  }
  return points
}

// ─── Sub-Components ────────────────────────────────────────────────────────────

/** Auto-fits map bounds when pickup/dropoff change */
function FitBoundsHandler({
  pickup,
  dropoff,
}: {
  pickup?: { lat: number; lng: number } | null
  dropoff?: { lat: number; lng: number } | null
}) {
  const map = useMap()
  const hasFitted = useRef(false)

  useEffect(() => {
    if (!pickup && !dropoff) return

    const points: L.LatLngExpression[] = []
    if (pickup) points.push([pickup.lat, pickup.lng])
    if (dropoff) points.push([dropoff.lat, dropoff.lng])

    if (points.length >= 2) {
      const bounds = L.latLngBounds(points)
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 })
      hasFitted.current = true
    } else if (points.length === 1) {
      map.setView(points[0], 14, { animate: true })
      hasFitted.current = true
    }
  }, [pickup, dropoff, map])

  return null
}

/** Handles map click events for location selection */
function ClickHandler({
  onLocationSelect,
  interactive = true,
}: {
  onLocationSelect?: (lat: number, lng: number) => void
  interactive?: boolean
}) {
  useMapEvents({
    click(e) {
      if (interactive && onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng)
      }
    },
  })
  return null
}

/** Zone polygon with label tooltip */
function ZonePolygon({ zone }: { zone: ZoneData }) {
  const positions = useMemo(() => zone.polygon, [zone.polygon])
  const pathOptions = useMemo(
    () => ({
      color: zone.color,
      weight: 2,
      opacity: 0.8,
      fillColor: zone.color,
      fillOpacity: 0.12,
    }),
    [zone.color],
  )

  return (
    <Polygon positions={positions} pathOptions={pathOptions}>
      <Tooltip
        permanent={false}
        direction="center"
        className="mova-zone-tooltip"
      >
        <span style={{ fontWeight: 600, fontSize: 12, color: zone.color }}>
          {zone.name}
        </span>
      </Tooltip>
    </Polygon>
  )
}

/** OSRM-powered route line between pickup and dropoff */
function RouteLine({
  pickup,
  dropoff,
  routePoints,
}: {
  pickup?: { lat: number; lng: number } | null
  dropoff?: { lat: number; lng: number } | null
  routePoints?: [number, number][] | null
}) {
  const positions = useMemo(() => {
    if (routePoints && routePoints.length > 0) return routePoints as L.LatLngExpression[]
    if (!pickup || !dropoff) return []
    return [
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng],
    ] as L.LatLngExpression[]
  }, [pickup, dropoff, routePoints])

  if (positions.length === 0) return null

  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color: '#059669',
        weight: 5,
        opacity: 0.8,
        lineCap: 'round',
        lineJoin: 'round',
      }}
    />
  )
}

/** Animated marker wrapper with entrance animation via CSS */
function AnimatedMarker({
  position,
  icon,
  label,
}: {
  position: [number, number]
  icon: L.DivIcon
  label?: string
}) {
  return (
    <Marker position={position} icon={icon}>
      {label && (
        <Tooltip
          permanent={false}
          direction="top"
          offset={[0, -20]}
          className="mova-marker-tooltip"
        >
          {label}
        </Tooltip>
      )}
    </Marker>
  )
}

// ─── Main Map Component ────────────────────────────────────────────────────────

export function MovaMap({
  pickup,
  dropoff,
  drivers,
  showZones = true,
  className = '',
  onLocationSelect,
  interactive = true,
  showRoute = true,
}: MovaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [routePoints, setRoutePoints] = useState<[number, number][] | null>(null)
  const [routeInfo, setRouteInfo] = useState<{ distance: number; duration: number } | null>(null)

  // Inject CSS keyframes for marker pulse animation
  useEffect(() => {
    const styleId = 'mova-map-styles'
    if (document.getElementById(styleId)) return

    const style = document.createElement('style')
    style.id = styleId
    style.textContent = `
      @keyframes mova-pulse-ring {
        0% {
          transform: scale(0.8);
          opacity: 0.8;
        }
        100% {
          transform: scale(1.6);
          opacity: 0;
        }
      }

      .mova-marker-pickup,
      .mova-marker-dropoff,
      .mova-marker-driver {
        background: transparent !important;
        border: none !important;
      }

      .mova-zone-tooltip {
        background: rgba(255, 255, 255, 0.95) !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 6px 12px !important;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1) !important;
        font-family: system-ui, -apple-system, sans-serif !important;
      }

      .mova-zone-tooltip::before {
        border-top-color: rgba(255, 255, 255, 0.95) !important;
      }

      .mova-marker-tooltip {
        background: rgba(15, 23, 42, 0.9) !important;
        color: white !important;
        border: none !important;
        border-radius: 6px !important;
        padding: 4px 10px !important;
        font-size: 12px !important;
        font-weight: 500 !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2) !important;
        font-family: system-ui, -apple-system, sans-serif !important;
      }

      .mova-marker-tooltip::before {
        border-top-color: rgba(15, 23, 42, 0.9) !important;
      }

      /* Hide default Leaflet attribution styling on small screens */
      @media (max-width: 640px) {
        .leaflet-control-attribution {
          font-size: 8px !important;
          padding: 2px 4px !important;
        }
      }

      /* Smooth marker entrance */
      .leaflet-marker-icon {
        animation: mova-marker-enter 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }

      @keyframes mova-marker-enter {
        0% {
          opacity: 0;
          transform: scale(0.5) translateY(8px);
        }
        100% {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }
    `
    document.head.appendChild(style)

    return () => {
      const el = document.getElementById(styleId)
      if (el) el.remove()
    }
  }, [])

  // Fetch OSRM route when both pickup and dropoff are set
  useEffect(() => {
    if (!pickup || !dropoff || !showRoute) return

    const controller = new AbortController()

    const fetchRoute = async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=full&geometries=polylines&steps=true`
        const res = await fetch(url, { signal: controller.signal })
        const data = await res.json()

        if (data.routes && data.routes[0]) {
          const route = data.routes[0]
          const decoded = decodePolyline(route.geometry)
          setRoutePoints(decoded)
          setRouteInfo({
            distance: route.distance,
            duration: route.duration,
          })
        }
      } catch {
        // Fallback to straight line
        setRoutePoints(null)
      }
    }

    fetchRoute()
    return () => controller.abort()
  }, [pickup, dropoff, showRoute])

  // Default driver positions (simulated around Conakry)
  const defaultDrivers = useMemo(
    () => [
      { lat: 9.5200, lng: -13.7000, id: 'd1' },
      { lat: 9.5450, lng: -13.6650, id: 'd2' },
      { lat: 9.5680, lng: -13.6250, id: 'd3' },
      { lat: 9.5900, lng: -13.5800, id: 'd4' },
      { lat: 9.5100, lng: -13.7150, id: 'd5' },
      { lat: 9.5550, lng: -13.6400, id: 'd6' },
      { lat: 9.6000, lng: -13.5600, id: 'd7' },
      { lat: 9.5350, lng: -13.6900, id: 'd8' },
    ],
    [],
  )

  const activeDrivers = drivers ?? defaultDrivers

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <MapContainer
        center={CONAKRY_CENTER}
        zoom={CONAKRY_ZOOM}
        className="w-full h-full"
        zoomControl={false}
        attributionControl={true}
        scrollWheelZoom={interactive}
        dragging={interactive}
        doubleClickZoom={interactive}
        touchZoom={interactive}
      >
        {/* OpenStreetMap tile layer */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          crossOrigin="anonymous"
          maxZoom={18}
        />

        {/* Click handler for location selection */}
        <ClickHandler
          onLocationSelect={onLocationSelect}
          interactive={interactive}
        />

        {/* Auto-fit bounds when markers change */}
        <FitBoundsHandler pickup={pickup} dropoff={dropoff} />

        {/* Zone polygons */}
        {showZones &&
          ZONES.map((zone) => (
            <ZonePolygon key={zone.name} zone={zone} />
          ))}

        {/* Pickup marker */}
        {pickup && (
          <AnimatedMarker
            position={[pickup.lat, pickup.lng]}
            icon={pickupIcon}
            label={pickup.name || 'Depart'}
          />
        )}

        {/* Dropoff marker */}
        {dropoff && (
          <AnimatedMarker
            position={[dropoff.lat, dropoff.lng]}
            icon={dropoffIcon}
            label={dropoff.name || 'Arrivee'}
          />
        )}

        {/* Route line (OSRM or fallback) */}
        {showRoute && <RouteLine pickup={pickup} dropoff={dropoff} routePoints={routePoints} />}

        {/* Driver markers */}
        {activeDrivers.map((driver) => (
          <AnimatedMarker
            key={driver.id}
            position={[driver.lat, driver.lng]}
            icon={driverIcon}
          />
        ))}

        {/* Zoom control (right side) */}
        <ZoomControl position="topright" />
      </MapContainer>

      {/* Route info overlay (distance + duration) */}
      {routeInfo && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 mova-glass rounded-xl px-4 py-2 shadow-lg z-[1000]">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <Route className="size-4 text-emerald-600" />
              <span className="font-medium">{(routeInfo.distance / 1000).toFixed(1)} km</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="size-4 text-amber-600" />
              <span className="font-medium">{Math.ceil(routeInfo.duration / 60)} min</span>
            </div>
          </div>
        </div>
      )}

      {/* MOVA watermark overlay */}
      <div className="absolute top-3 left-3 z-[1000] mova-glass rounded-lg px-3 py-1.5 shadow-sm pointer-events-none">
        <p className="text-xs font-bold mova-gradient-text tracking-wide">MOVA</p>
      </div>
    </div>
  )
}

// ─── Zoom Control Component ────────────────────────────────────────────────────

function ZoomControl({ position }: { position: L.ControlPosition }) {
  const map = useMap()

  useEffect(() => {
    const zoom = L.control.zoom({ position })
    zoom.addTo(map)
    return () => {
      map.removeControl(zoom)
    }
  }, [map, position])

  return null
}

// ─── Dynamic Import Wrapper ────────────────────────────────────────────────────

export { MovaMap as default }

/**
 * Dynamic import wrapper for MovaMap — use this in parent components to avoid
 * SSR issues with Leaflet (which requires `window`).
 *
 * @example
 * ```tsx
 * import { DynamicMovaMap } from '@/components/mova/mova-map'
 *
 * <DynamicMovaMap pickup={...} dropoff={...} showZones />
 * ```
 */
export const DynamicMovaMap = dynamic(
  () => import('@/components/mova/mova-map').then((mod) => ({ default: mod.MovaMap })),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-gradient-to-br from-emerald-50 via-emerald-100/50 to-amber-50 dark:from-emerald-950/50 dark:via-emerald-900/30 dark:to-amber-950/30 animate-pulse flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 rounded-xl mova-gradient mx-auto mb-2 animate-pulse" />
          <p className="text-xs text-muted-foreground">Chargement de la carte...</p>
        </div>
      </div>
    ),
  },
)

// Re-export types
export type { MovaMapProps }

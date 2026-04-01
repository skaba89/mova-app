"use client"

import { useEffect, useMemo } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet"

// ─── Conakry Center ───────────────────────────────────────────────────────────

const CONAKRY_CENTER: [number, number] = [9.6412, -13.5784]
const DEFAULT_ZOOM = 13

// ─── Custom Marker Icons (SVG via L.divIcon — no external deps) ───────────────

function createSvgIcon(
  svgContent: string,
  size: number = 32,
  anchorX: number = 16,
  anchorY: number = 32
): L.DivIcon {
  return L.divIcon({
    html: svgContent,
    className: "mova-marker-icon",
    iconSize: [size, size],
    iconAnchor: [anchorX, anchorY],
    popupAnchor: [0, -anchorY + 4],
  })
}

const pickupIcon = createSvgIcon(
  `<svg width="28" height="40" viewBox="0 0 28 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 26 14 26s14-15.5 14-26C28 6.268 21.732 0 14 0z" fill="#10b981"/>
    <circle cx="14" cy="14" r="6" fill="white"/>
    <circle cx="14" cy="14" r="3" fill="#10b981"/>
  </svg>`,
  28,
  14,
  40
)

const dropoffIcon = createSvgIcon(
  `<svg width="28" height="40" viewBox="0 0 28 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 26 14 26s14-15.5 14-26C28 6.268 21.732 0 14 0z" fill="#ef4444"/>
    <circle cx="14" cy="14" r="6" fill="white"/>
    <circle cx="14" cy="14" r="3" fill="#ef4444"/>
  </svg>`,
  28,
  14,
  40
)

const driverIcon = createSvgIcon(
  `<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="16" cy="16" r="14" fill="#3b82f6" stroke="white" stroke-width="3"/>
    <circle cx="16" cy="16" r="5" fill="white"/>
  </svg>`,
  32,
  16,
  16
)

const nearbyDriverIcon = createSvgIcon(
  `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="7" cy="7" r="6" fill="#f59e0b" opacity="0.85"/>
  </svg>`,
  14,
  7,
  7
)

// ─── Auto-fit bounds to all markers ──────────────────────────────────────────

function FitBounds({
  pickup,
  dropoff,
  driverLocation,
  nearbyDrivers,
}: {
  pickup: { lat: number; lng: number; name: string } | null
  dropoff: { lat: number; lng: number; name: string } | null
  driverLocation: { lat: number; lng: number } | null
  nearbyDrivers: { lat: number; lng: number; id: string }[] | null
}) {
  const map = useMap()

  useEffect(() => {
    const points: [number, number][] = []

    if (pickup) points.push([pickup.lat, pickup.lng])
    if (dropoff) points.push([dropoff.lat, dropoff.lng])
    if (driverLocation) points.push([driverLocation.lat, driverLocation.lng])
    if (nearbyDrivers) {
      nearbyDrivers.forEach((d) => points.push([d.lat, d.lng]))
    }

    if (points.length > 1) {
      const bounds = L.latLngBounds(points)
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
    } else if (points.length === 1) {
      map.setView(points[0], DEFAULT_ZOOM)
    }
  }, [map, pickup, dropoff, driverLocation, nearbyDrivers])

  return null
}

// ─── Props ────────────────────────────────────────────────────────────────────

export interface MovaMapProps {
  pickup: { lat: number; lng: number; name: string } | null
  dropoff: { lat: number; lng: number; name: string } | null
  driverLocation: { lat: number; lng: number } | null
  nearbyDrivers: { lat: number; lng: number; id: string }[] | null
  className?: string
}

// ─── Main Map Component ──────────────────────────────────────────────────────

export default function MovaMap({
  pickup,
  dropoff,
  driverLocation,
  nearbyDrivers,
  className = "",
}: MovaMapProps) {
  // Route polyline between pickup and dropoff
  const routePositions: [number, number][] | null = useMemo(() => {
    if (!pickup || !dropoff) return null
    // Simple straight line (in production, use OSRM routing API)
    return [
      [pickup.lat, pickup.lng],
      [
        (pickup.lat + dropoff.lat) / 2 + (Math.random() - 0.5) * 0.005,
        (pickup.lng + dropoff.lng) / 2 + (Math.random() - 0.5) * 0.005,
      ],
      [dropoff.lat, dropoff.lng],
    ]
  }, [pickup, dropoff])

  return (
    <div className={`relative ${className}`} style={{ minHeight: 300 }}>
      {/* Inject marker icon styles */}
      <style>{`
        .mova-marker-icon {
          background: none !important;
          border: none !important;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
          padding: 4px 8px !important;
        }
        .leaflet-popup-tip {
          box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
        }
        .leaflet-popup-content {
          margin: 8px 12px !important;
          font-size: 13px;
          font-weight: 600;
          line-height: 1.3;
        }
        .mova-popup-label {
          font-family: system-ui, -apple-system, sans-serif;
          color: #1a1a1a;
          white-space: nowrap;
        }
        .mova-popup-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-right: 6px;
          vertical-align: middle;
        }
      `}</style>

      <MapContainer
        center={CONAKRY_CENTER}
        zoom={DEFAULT_ZOOM}
        className="h-full w-full rounded-none"
        zoomControl={false}
        attributionControl={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {/* Auto-fit bounds */}
        <FitBounds
          pickup={pickup}
          dropoff={dropoff}
          driverLocation={driverLocation}
          nearbyDrivers={nearbyDrivers}
        />

        {/* Pickup marker (green) */}
        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
            <Popup>
              <span className="mova-popup-label">
                <span className="mova-popup-dot" style={{ background: "#10b981" }} />
                {pickup.name}
              </span>
            </Popup>
          </Marker>
        )}

        {/* Dropoff marker (red) */}
        {dropoff && (
          <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon}>
            <Popup>
              <span className="mova-popup-label">
                <span className="mova-popup-dot" style={{ background: "#ef4444" }} />
                {dropoff.name}
              </span>
            </Popup>
          </Marker>
        )}

        {/* Driver location marker (blue) */}
        {driverLocation && (
          <Marker
            position={[driverLocation.lat, driverLocation.lng]}
            icon={driverIcon}
          >
            <Popup>
              <span className="mova-popup-label">🚗 Votre chauffeur</span>
            </Popup>
          </Marker>
        )}

        {/* Nearby drivers (amber dots) */}
        {nearbyDrivers &&
          nearbyDrivers.map((driver) => (
            <Marker
              key={driver.id}
              position={[driver.lat, driver.lng]}
              icon={nearbyDriverIcon}
            />
          ))}

        {/* Route polyline (dashed green) */}
        {routePositions && (
          <Polyline
            positions={routePositions}
            pathOptions={{
              color: "#10b981",
              weight: 3,
              dashArray: "10, 8",
              opacity: 0.8,
            }}
          />
        )}
      </MapContainer>
    </div>
  )
}

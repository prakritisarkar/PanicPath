"use client";

import "leaflet/dist/leaflet.css";
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Phone,
  Navigation,
  HeartPulse,
  Shield,
  Flame,
  Loader2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

type ServiceType = "hospital" | "police" | "fire";

interface ServicePlace {
  id: number;
  name: string;
  address: string;
  distance: number; // metres
  phone?: string;
  lat: number;
  lng: number;
}

type LoadState = "idle" | "locating" | "fetching" | "done" | "error";

// ─── Config ────────────────────────────────────────────────────────────────────

const SERVICE_CONFIG: Record<
  ServiceType,
  {
    label: string;
    icon: React.ReactNode;
    color: string;
    activeBg: string;
    activeText: string;
    markerColor: string;
    overpassTag: string;
  }
> = {
  hospital: {
    label: "Hospital",
    icon: <HeartPulse size={14} />,
    color: "text-red-400",
    activeBg: "bg-red-600",
    activeText: "text-white",
    markerColor: "#ef4444",
    overpassTag: 'amenity~"hospital|clinic"',
  },
  police: {
    label: "Police",
    icon: <Shield size={14} />,
    color: "text-violet-400",
    activeBg: "bg-violet-600",
    activeText: "text-white",
    markerColor: "#7c3aed",
    overpassTag: 'amenity="police"',
  },
  fire: {
    label: "Fire Station",
    icon: <Flame size={14} />,
    color: "text-orange-400",
    activeBg: "bg-orange-600",
    activeText: "text-white",
    markerColor: "#ea580c",
    overpassTag: 'amenity="fire_station"',
  },
};

const SEARCH_RADIUS = 2000; // metres
const MAX_RESULTS = 6;

// ─── Helpers ───────────────────────────────────────────────────────────────────

function haversine(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

function directionsURL(destLat: number, destLng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`;
}

// ─── Overpass API ──────────────────────────────────────────────────────────────

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

async function fetchOverpass(
  lat: number,
  lng: number,
  type: ServiceType
): Promise<ServicePlace[]> {
  const tag = SERVICE_CONFIG[type].overpassTag;
  const query = `
    [out:json][timeout:15];
    (
      node[${tag}](around:${SEARCH_RADIUS},${lat},${lng});
      way[${tag}](around:${SEARCH_RADIUS},${lat},${lng});
      relation[${tag}](around:${SEARCH_RADIUS},${lat},${lng});
    );
    out center tags;
  `.trim();

  const url =
    "https://overpass-api.de/api/interpreter?data=" +
    encodeURIComponent(query);

  const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);

  const json = await res.json();
  const elements: OverpassElement[] = json.elements ?? [];

  return elements
    .map((el) => {
      const eLat = el.lat ?? el.center?.lat;
      const eLng = el.lon ?? el.center?.lon;
      if (!eLat || !eLng) return null;

      const tags = el.tags ?? {};
      const name =
        tags.name ||
        tags["name:en"] ||
        tags.operator ||
        SERVICE_CONFIG[type].label;

      const addressParts = [
        tags["addr:housenumber"],
        tags["addr:street"],
        tags["addr:city"],
      ].filter(Boolean);
      const address =
        addressParts.length > 0 ? addressParts.join(" ") : tags["addr:full"] || "";

      const phone =
        tags.phone ||
        tags["contact:phone"] ||
        tags["contact:mobile"] ||
        undefined;

      return {
        id: el.id,
        name,
        address,
        distance: haversine(lat, lng, eLat, eLng),
        phone: phone?.replace(/\s+/g, ""),
        lat: eLat,
        lng: eLng,
      } satisfies ServicePlace;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, MAX_RESULTS);
}

// ─── Leaflet map (dynamic import to avoid SSR) ─────────────────────────────────

function LeafletMap({
  userLat,
  userLng,
  places,
  serviceType,
}: {
  userLat: number;
  userLng: number;
  places: ServicePlace[];
  serviceType: ServiceType;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);
  const markersRef = useRef<unknown[]>([]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    let L: typeof import("leaflet");
    let map: import("leaflet").Map;

    async function initMap() {
      // Dynamic import — safe for Next.js SSR
      L = (await import("leaflet")).default;
      

      // Avoid double-init
      if (mapInstanceRef.current) {
        (mapInstanceRef.current as import("leaflet").Map).remove();
      }

      map = L.map(mapContainerRef.current!, {
        center: [userLat, userLng],
        zoom: 14,
        zoomControl: false,
        attributionControl: false,
      });

      mapInstanceRef.current = map;

      // Dark tile layer via CartoDB Dark Matter
      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        { maxZoom: 19 }
      ).addTo(map);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // User marker
      const userIcon = L.divIcon({
        html: `<div style="width:14px;height:14px;background:#3b82f6;border:2px solid #fff;border-radius:50%;box-shadow:0 0 8px #3b82f680;"></div>`,
        className: "",
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([userLat, userLng], { icon: userIcon })
        .addTo(map)
        .bindPopup("Your location");

      // Clear old markers
      markersRef.current.forEach((m) =>
        (m as import("leaflet").Marker).remove()
      );
      markersRef.current = [];

      // Place markers
      const color = SERVICE_CONFIG[serviceType].markerColor;
      places.forEach((p) => {
        const icon = L.divIcon({
          html: `<div style="width:10px;height:10px;background:${color};border:2px solid #fff;border-radius:50%;box-shadow:0 0 6px ${color}80;"></div>`,
          className: "",
          iconSize: [10, 10],
          iconAnchor: [5, 5],
        });
        const marker = L.marker([p.lat, p.lng], { icon })
          .addTo(map)
          .bindPopup(`<b>${p.name}</b><br/>${formatDistance(p.distance)}`);
        markersRef.current.push(marker);
      });
    }

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        (mapInstanceRef.current as import("leaflet").Map).remove();
        mapInstanceRef.current = null;
      }
    };
    // Re-init whenever data changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLat, userLng, places, serviceType]);

  return <div ref={mapContainerRef} className="w-full h-full" />;
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function LoadingState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <Loader2 size={22} className="text-white/30 animate-spin" />
      <p className="text-white/40 text-sm">{message}</p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 gap-4 px-6 text-center">
      <div className="w-12 h-12 rounded-full bg-orange-500/10 border border-orange-500/25 flex items-center justify-center">
        <AlertTriangle size={20} className="text-orange-400" />
      </div>
      <div>
        <p className="text-white/70 text-sm font-medium mb-1">
          Could not load services
        </p>
        <p className="text-white/35 text-xs leading-relaxed max-w-xs">
          {message}
        </p>
      </div>
      <button
        onClick={onRetry}
        className="flex items-center gap-2 text-xs font-semibold text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/25 px-4 py-2 rounded-lg transition-all duration-200"
      >
        <RefreshCw size={12} />
        Try again
      </button>
    </div>
  );
}

function PlaceCard({
  place,
  serviceType,
  index,
}: {
  place: ServicePlace;
  serviceType: ServiceType;
  index: number;
}) {
  const cfg = SERVICE_CONFIG[serviceType];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.055, duration: 0.28 }}
      className="group rounded-xl border border-white/8 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/15 p-4 transition-all duration-200"
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-lg bg-white/5 border border-white/8 flex items-center justify-center ${cfg.color} mt-0.5`}
        >
          {cfg.icon}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-white text-sm font-semibold leading-snug truncate">
            {place.name}
          </h3>
          {place.address && (
            <p className="text-white/35 text-xs mt-0.5 truncate">
              {place.address}
            </p>
          )}
          <div className="flex items-center gap-1.5 mt-1.5">
            <MapPin size={11} className={cfg.color} />
            <span className={`text-xs font-bold ${cfg.color}`}>
              {formatDistance(place.distance)}
            </span>
            <span className="text-white/15">·</span>
            <span className="text-white/30 text-xs">away</span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 mt-3">
        <a
          href={directionsURL(place.lat, place.lng)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 px-3 py-1.5 rounded-lg transition-all duration-200 flex-1 justify-center"
        >
          <Navigation size={11} />
          Directions
          <ExternalLink size={10} className="opacity-50" />
        </a>

        {place.phone ? (
          <a
            href={`tel:${place.phone}`}
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors duration-200 flex-1 justify-center"
          >
            <Phone size={11} />
            Call
          </a>
        ) : (
          <button
            disabled
            className="flex items-center gap-1.5 text-xs font-semibold text-white/20 border border-white/5 px-3 py-1.5 rounded-lg flex-1 justify-center cursor-not-allowed"
          >
            <Phone size={11} />
            No number
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function EmergencyMap({
  initialServiceType = "hospital",
}: {
  initialServiceType?: ServiceType;
}) {
  const [activeTab, setActiveTab] = useState<ServiceType>(initialServiceType);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [places, setPlaces] = useState<Record<ServiceType, ServicePlace[]>>({
    hospital: [],
    police: [],
    fire: [],
  });

  // ── Master init ──
  const init = useCallback(async () => {
    setLoadState("locating");
    setErrorMessage("");

    try {
      // 1. Geolocation
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
          })
      );

      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      setUserLat(lat);
      setUserLng(lng);

      setLoadState("fetching");

      // 2. Parallel Overpass queries for all 3 types
      const currentPlaces = await fetchOverpass(lat, lng, activeTab);

setPlaces((prev) => ({
  ...prev,
  [activeTab]: currentPlaces,
}));
      setLoadState("done");
    } catch (err: unknown) {
      let msg = "An unknown error occurred.";

      if (err instanceof GeolocationPositionError) {
        msg =
          err.code === 1
            ? "Location access denied. Please allow location permissions in your browser settings."
            : err.code === 2
            ? "Your position could not be determined. Check your GPS or network."
            : "Location request timed out. Please try again.";
      } else if (err instanceof Error) {
        msg = err.message.includes("timeout")
          ? "The map data request timed out. Check your connection and try again."
          : err.message;
      }

      setErrorMessage(msg);
      setLoadState("error");
    }
  }, []);

  // ── Auto-init on mount ──
  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
  if (userLat && userLng && places[activeTab].length === 0) {
    init();
  }
}, [activeTab]);

  // ─── Render ───────────────────────────────────────────────────────────────────

  const activePlaces = places[activeTab];

  return (
    <div className="flex flex-col rounded-2xl border border-white/8 bg-white/[0.02] overflow-hidden">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/5">
        <div className="flex items-center gap-2">
          <MapPin size={15} className="text-red-400" />
          <span className="text-white font-semibold text-sm">
            Nearby Emergency Services
          </span>
        </div>
        {loadState === "done" && (
          <button
            onClick={init}
            className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/70 transition-colors duration-200"
          >
            <RefreshCw size={12} />
            Refresh
          </button>
        )}
      </div>

      {/* ── Map canvas ── */}
      <div className="relative w-full h-52 bg-[#0f0f0f]">
        {loadState === "done" && userLat !== null && userLng !== null ? (
          <LeafletMap
            userLat={userLat}
            userLng={userLng}
            places={activePlaces}
            serviceType={activeTab}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0c0c0c]">
            {(loadState === "locating" || loadState === "fetching") && (
              <>
                <Loader2
                  size={20}
                  className={`animate-spin ${
                    loadState === "locating"
                      ? "text-blue-400"
                      : "text-red-400"
                  }`}
                />
                <span className="text-white/35 text-xs">
                  {loadState === "locating"
                    ? "Detecting your location…"
                    : "Loading map data…"}
                </span>
              </>
            )}
            {loadState === "error" && (
              <>
                <AlertTriangle size={18} className="text-orange-400" />
                <span className="text-white/35 text-xs">Map unavailable</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Filter tabs ── */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 overflow-x-auto">
        {(Object.keys(SERVICE_CONFIG) as ServiceType[]).map((type) => {
          const cfg = SERVICE_CONFIG[type];
          const isActive = activeTab === type;
          const count = places[type].length;
          return (
            <button
              key={type}
              onClick={() => {
  setActiveTab(type);
}}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                isActive
                  ? `${cfg.activeBg} ${cfg.activeText}`
                  : `bg-white/5 ${cfg.color} hover:bg-white/10`
              }`}
            >
              {cfg.icon}
              {cfg.label}
              {loadState === "done" && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    isActive ? "bg-white/20 text-white" : "bg-white/8 text-white/40"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Places list ── */}
      <div className="flex flex-col p-4 gap-3 max-h-96 overflow-y-auto">
        <AnimatePresence mode="wait">
          {(loadState === "locating" || loadState === "fetching") && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <LoadingState
                message={
                  loadState === "locating"
                    ? "Getting your location…"
                    : "Fetching nearby services via OpenStreetMap…"
                }
              />
            </motion.div>
          )}

          {loadState === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ErrorState message={errorMessage} onRetry={init} />
            </motion.div>
          )}

          {loadState === "done" && activePlaces.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-12 gap-3 text-center"
            >
              <div
                className={`w-10 h-10 rounded-full bg-white/5 border border-white/8 flex items-center justify-center ${SERVICE_CONFIG[activeTab].color}`}
              >
                {SERVICE_CONFIG[activeTab].icon}
              </div>
              <p className="text-white/40 text-sm">
                No {SERVICE_CONFIG[activeTab].label.toLowerCase()}s found within 5 km
              </p>
            </motion.div>
          )}

          {loadState === "done" && activePlaces.length > 0 && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3"
            >
              {activePlaces.map((place, i) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  serviceType={activeTab}
                  index={i}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Footer ── */}
      {loadState === "done" && (
        <div className="px-4 py-3 border-t border-white/5 text-center">
          <p className="text-white/20 text-[10px]">
            Results within 5 km · Sorted by distance · Data © OpenStreetMap contributors
          </p>
        </div>
      )}
    </div>
  );
}
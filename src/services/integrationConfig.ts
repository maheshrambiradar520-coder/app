export interface KeylessCapabilities {
  maps: {
    provider: 'osm_leaflet';
    requiresKey: false;
  };
  virtualTryOn: {
    provider: 'mediapipe_canvas_2d';
    requiresKey: false;
  };
  aiEngine: {
    provider: 'transformers_js_with_rule_fallback';
    requiresKey: false;
  };
  payments: {
    provider: 'cod_and_simulated_demo';
    requiresKey: false;
  };
  storage: {
    provider: 'indexeddb_with_json_export';
    requiresKey: false;
  };
  appUrl: string;
}

export function getKeylessCapabilities(env?: { APP_URL?: string }): KeylessCapabilities {
  return {
    maps: { provider: 'osm_leaflet', requiresKey: false },
    virtualTryOn: { provider: 'mediapipe_canvas_2d', requiresKey: false },
    aiEngine: { provider: 'transformers_js_with_rule_fallback', requiresKey: false },
    payments: { provider: 'cod_and_simulated_demo', requiresKey: false },
    storage: { provider: 'indexeddb_with_json_export', requiresKey: false },
    appUrl: env?.APP_URL?.trim() || 'http://localhost:3000',
  };
}

/**
 * Pure Haversine distance (km) and travel-time estimator used for OpenStreetMap
 * nearby listing sorting and in-map directions without any external paid APIs.
 */
export function estimateRouteMetrics(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  travelMode: 'DRIVING' | 'WALKING',
): { distanceKm: string; durationMins: number } {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(destination.lat - origin.lat);
  const dLng = toRad(destination.lng - origin.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(origin.lat)) *
      Math.cos(toRad(destination.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadFactor = 1.28;
  const km = Math.max(0.2, R * c * roadFactor);
  const speedKmh = travelMode === 'WALKING' ? 4.8 : 22;
  const mins = Math.max(2, Math.round((km / speedKmh) * 60));
  return {
    distanceKm: km.toFixed(1),
    durationMins: mins,
  };
}

export interface GarmentOverlayPlacement {
  topPct: number;
  leftPct: number;
  widthPct: number;
  heightPct: number;
  rotationDeg: number;
  opacity: number;
  zoneLabel: string;
}

export function clampGarmentOverlay(
  raw: Partial<GarmentOverlayPlacement> | undefined | null,
): GarmentOverlayPlacement {
  const clamp = (val: unknown, min: number, max: number, fallback: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  };
  return {
    topPct: clamp(raw?.topPct, 12, 62, 26),
    leftPct: clamp(raw?.leftPct, 10, 56, 26),
    widthPct: clamp(raw?.widthPct, 26, 72, 48),
    heightPct: clamp(raw?.heightPct, 24, 68, 44),
    rotationDeg: clamp(raw?.rotationDeg, -12, 12, 0),
    opacity: clamp(raw?.opacity, 0.65, 0.96, 0.88),
    zoneLabel:
      typeof raw?.zoneLabel === 'string' && raw.zoneLabel.trim()
        ? raw.zoneLabel.trim().slice(0, 60)
        : 'Upper torso & shoulders',
  };
}

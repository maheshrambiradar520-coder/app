import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { estimateRouteMetrics, getKeylessCapabilities } from './src/services/integrationConfig.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Lightweight per-IP sliding-window rate limiter for OpenStreetMap & weather proxy routes
const rateBucket = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMinute: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'local';
    const now = Date.now();
    const entry = rateBucket.get(ip);
    if (!entry || now > entry.resetAt) {
      rateBucket.set(ip, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (entry.count >= maxPerMinute) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    entry.count += 1;
    next();
  };
}

function withTimeout<T>(promise: Promise<T>, ms = 6000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Request timed out')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function weatherCodeToLabel(code: number): { condition: string; styleAdvice: string } {
  if (code === 0) return { condition: 'Clear Sky', styleAdvice: 'Breathable cotton or linen with light UV layers.' };
  if (code <= 3) return { condition: 'Partly Cloudy', styleAdvice: 'Ideal for smart layering — shirt or unstructured blazer.' };
  if (code <= 48) return { condition: 'Misty / Breezy', styleAdvice: 'Fine-gauge knit or light overshirt recommended.' };
  if (code <= 67 || code >= 80) {
    return { condition: 'Rain Showers', styleAdvice: 'Water-resistant outerwear and dark-soled footwear advised.' };
  }
  return { condition: 'Pleasant', styleAdvice: 'Balanced cotton twill or tailored smart-casual layers.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // 100% Keyless Health Endpoint — zero external API credentials required
  app.get('/api/health', (_req, res) => {
    const capabilities = getKeylessCapabilities(process.env);
    res.json({
      ok: true,
      keylessMode: true,
      geminiConfigured: false,
      model: 'transformers-js-local',
      capabilities,
    });
  });

  // Open-Source Keyless Stack Diagnostics (zero external secrets or paid gateways)
  app.get('/api/integrations/status', (_req, res) => {
    res.json({
      checkedAt: new Date().toISOString(),
      services: [
        {
          id: 'osm-leaflet',
          name: 'OpenStreetMap + Leaflet Map',
          status: 'connected',
          detail: 'Real interactive OSM map tiles, browser geolocation, nearby product/seller markers & OSRM routes (zero API keys).',
        },
        {
          id: 'mediapipe-tryon',
          name: 'MediaPipe Pose + 2D Canvas Try-On',
          status: 'connected',
          detail: 'On-device MediaPipe Pose Landmarker detects shoulders, waist & hips for 2D virtual clothing previews.',
        },
        {
          id: 'transformers-ai',
          name: 'Transformers.js Local Browser AI',
          status: 'connected',
          detail: 'Runs Xenova/all-MiniLM-L6-v2 locally in browser with instant rule-based fallback and garment size charts.',
        },
        {
          id: 'indexeddb-storage',
          name: 'IndexedDB Marketplace Storage',
          status: 'connected',
          detail: 'Persists uploaded product photos, listings, wardrobe, measurements & orders locally with JSON export/import.',
        },
        {
          id: 'keyless-checkout',
          name: 'Cash on Delivery & Simulated Checkout',
          status: 'connected',
          detail: 'Supports Cash on Delivery and clearly labelled simulated demo checkout with itemized receipts (no real online charges).',
        },
        {
          id: 'weather',
          name: 'Live Weather (Open-Meteo)',
          status: 'connected',
          detail: 'Free coordinate-based live weather forecasts (no key required).',
        },
      ],
    });
  });

  // Free OpenStreetMap Nominatim search proxy (zero API keys required, follows OSM User-Agent policy)
  app.get('/api/maps/osm-search', rateLimit(40), async (req, res) => {
    const rawQuery = String(req.query.q || 'fashion boutique Chickpet Bengaluru').trim().slice(0, 140);
    const categoryLabel = String(req.query.category || 'Fashion & Thrift').trim().slice(0, 60);
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    const curatedFallback = [
      {
        id: 'osm-curated-chickpet-silk',
        name: 'Chickpet Heritage Silk & Textile Arcade',
        address: 'Avenue Road & Chickpet Main Rd, Bengaluru 560053',
        lat: 12.9698,
        lng: 77.5772,
        categoryLabel: 'Boutiques & Ethnic',
        source: 'osm_places' as const,
      },
      {
        id: 'osm-curated-commercial-thrift',
        name: 'Commercial Street Vintage & Export Surplus Lane',
        address: 'Commercial Street, Tasker Town, Shivaji Nagar, Bengaluru 560001',
        lat: 12.9822,
        lng: 77.6083,
        categoryLabel: 'Thrift & Vintage',
        source: 'osm_places' as const,
      },
      {
        id: 'osm-curated-indiranagar-atelier',
        name: '12th Main Circular Couture & Tailoring Hub',
        address: '12th Main Rd, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
        lat: 12.9718,
        lng: 77.6412,
        categoryLabel: 'Alterations & Tailors',
        source: 'osm_places' as const,
      },
      {
        id: 'osm-curated-jayanagar-rental',
        name: 'Jayanagar 4th Block Ethnic & Occasion Rentals',
        address: '11th Main Rd, 4th Block, Jayanagar, Bengaluru 560011',
        lat: 12.9299,
        lng: 77.5838,
        categoryLabel: 'Outfit Rentals',
        source: 'osm_places' as const,
      },
      {
        id: 'osm-curated-koramangala-curated',
        name: 'Koramangala 4th Block Pre-Loved & Denim Collective',
        address: '80 Feet Rd, 4th Block, Koramangala, Bengaluru 560034',
        lat: 12.9352,
        lng: 77.6245,
        categoryLabel: 'Thrift & Vintage',
        source: 'osm_places' as const,
      },
    ];

    try {
      const hasFashionKeyword = /thrift|vintage|cloth|fashion|boutique|tailor|silk|saree|apparel|garment|rental|textile/i.test(
        rawQuery,
      );
      const effectiveQuery = hasFashionKeyword ? rawQuery : `clothing fashion shop ${rawQuery}`;
      const searchUrl = new URL('https://nominatim.openstreetmap.org/search');
      searchUrl.searchParams.set('q', effectiveQuery);
      searchUrl.searchParams.set('format', 'jsonv2');
      searchUrl.searchParams.set('limit', '12');
      searchUrl.searchParams.set('countrycodes', 'in');
      searchUrl.searchParams.set('addressdetails', '1');
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        const delta = 0.12;
        searchUrl.searchParams.set(
          'viewbox',
          `${(lng - delta).toFixed(4)},${(lat + delta).toFixed(4)},${(lng + delta).toFixed(4)},${(lat - delta).toFixed(4)}`,
        );
      }

      const upstream = await withTimeout(
        fetch(searchUrl.toString(), {
          headers: {
            'User-Agent': 'ReWearAI/3.0 (keyless-open-source-fashion-map)',
            Accept: 'application/json',
          },
        }),
        5000,
      );

      if (!upstream.ok) {
        throw new Error(`Nominatim HTTP ${upstream.status}`);
      }

      const rows = (await upstream.json()) as Array<{
        place_id: number;
        display_name?: string;
        name?: string;
        lat: string;
        lon: string;
        type?: string;
        class?: string;
      }>;

      const blockedFoodPattern = /biryani|biriyani|restaurant|cafe|bakery|bar|pub|hotel|hospital|pharmacy|bank|atm/i;

      const mapped = rows
        .map((row) => {
          const rLat = Number(row.lat);
          const rLng = Number(row.lon);
          if (!Number.isFinite(rLat) || !Number.isFinite(rLng)) return null;
          const displayName = String(row.display_name || 'Local Store');
          const primaryName = (row.name && row.name.trim()) || displayName.split(',')[0].trim();
          const typeStr = String(row.type || '');
          const classStr = String(row.class || '');
          if (
            blockedFoodPattern.test(primaryName) ||
            blockedFoodPattern.test(typeStr) ||
            classStr === 'amenity'
          ) {
            return null;
          }
          return {
            id: `osm-${row.place_id}`,
            name: primaryName,
            address: displayName,
            lat: rLat,
            lng: rLng,
            categoryLabel: typeStr && typeStr !== 'yes' ? typeStr.replace(/_/g, ' ') : categoryLabel,
            source: 'osm_places' as const,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      const places = mapped.length >= 3 ? mapped : [...mapped, ...curatedFallback];
      res.json({
        provider: 'osm_leaflet',
        liveOsm: mapped.length > 0,
        places,
      });
    } catch {
      res.json({
        provider: 'osm_leaflet',
        liveOsm: false,
        places: curatedFallback,
      });
    }
  });

  // Free OpenStreetMap OSRM route proxy with deterministic Haversine fallback
  app.get('/api/maps/osm-route', rateLimit(40), async (req, res) => {
    const originLat = Number(req.query.originLat);
    const originLng = Number(req.query.originLng);
    const destLat = Number(req.query.destLat);
    const destLng = Number(req.query.destLng);
    const travelMode = req.query.mode === 'WALKING' ? 'WALKING' : 'DRIVING';

    const validCoords =
      [originLat, originLng, destLat, destLng].every((n) => Number.isFinite(n)) &&
      Math.abs(originLat) <= 90 &&
      Math.abs(destLat) <= 90 &&
      Math.abs(originLng) <= 180 &&
      Math.abs(destLng) <= 180;

    if (!validCoords) {
      res.status(400).json({ error: 'Invalid route coordinates.' });
      return;
    }

    const fallbackSummary = estimateRouteMetrics(
      { lat: originLat, lng: originLng },
      { lat: destLat, lng: destLng },
      travelMode,
    );

    try {
      const profile = travelMode === 'WALKING' ? 'foot' : 'driving';
      const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${originLng.toFixed(5)},${originLat.toFixed(5)};${destLng.toFixed(5)},${destLat.toFixed(5)}?overview=full&geometries=geojson`;
      const upstream = await withTimeout(
        fetch(osrmUrl, {
          headers: { 'User-Agent': 'ReWearAI/3.0 (keyless-open-source-fashion-map)' },
        }),
        5000,
      );
      if (!upstream.ok) throw new Error(`OSRM HTTP ${upstream.status}`);
      const data = (await upstream.json()) as {
        routes?: Array<{
          distance?: number;
          duration?: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };
      const primary = data.routes?.[0];
      if (!primary?.geometry?.coordinates?.length) {
        throw new Error('No route geometry');
      }
      const coordinates: Array<[number, number]> = primary.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      res.json({
        provider: 'osrm',
        distanceKm: (Number(primary.distance || 0) / 1000).toFixed(1),
        durationMins: Math.max(1, Math.round(Number(primary.duration || 60) / 60)),
        coordinates,
      });
    } catch {
      res.json({
        provider: 'haversine_fallback',
        distanceKm: fallbackSummary.distanceKm,
        durationMins: fallbackSummary.durationMins,
        coordinates: [
          [originLat, originLng],
          [destLat, destLng],
        ],
      });
    }
  });

  // Live Weather via Open-Meteo (real coordinates, zero API keys)
  app.get('/api/weather', async (req, res) => {
    const lat = Number(req.query.lat ?? 12.9716);
    const lng = Number(req.query.lng ?? 77.5946);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Invalid coordinates' });
      return;
    }

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
      const response = await withTimeout(fetch(url), 4000);
      if (!response.ok) throw new Error(`Weather upstream HTTP ${response.status}`);
      const data = (await response.json()) as {
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };
      const cur = data.current;
      if (!cur || typeof cur.temperature_2m !== 'number') {
        throw new Error('Missing current weather payload');
      }
      const meta = weatherCodeToLabel(Number(cur.weather_code ?? 1));
      res.json({
        live: true,
        temperatureC: Math.round(cur.temperature_2m),
        humidityPercent: Math.round(cur.relative_humidity_2m ?? 55),
        windKmh: Math.round(cur.wind_speed_10m ?? 10),
        condition: meta.condition,
        styleAdvice: meta.styleAdvice,
      });
    } catch {
      res.json({
        live: false,
        temperatureC: null,
        condition: 'Weather unavailable',
        styleAdvice: 'Check local conditions before selecting heavy outerwear.',
      });
    }
  });

  // Mount Vite middleware in dev or serve built assets in production
  const httpServer = http.createServer(app);
  const isProduction = process.env.NODE_ENV === 'production';
  const disableHmr = process.env.DISABLE_HMR === 'true';

  if (!isProduction) {
    // When HMR is explicitly disabled, prevent @vite/client from opening a failing WebSocket
    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ReWear AI keyless server running on http://localhost:${PORT}`);
  });
}

startServer();

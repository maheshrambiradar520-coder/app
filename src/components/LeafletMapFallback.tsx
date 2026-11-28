import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Search,
  ShoppingBag,
  Store,
  Tag,
} from 'lucide-react';
import { RegisteredStore, useReWear } from '../context/ReWearContext';
import { ThriftProduct } from '../types/rewear';
import { estimateRouteMetrics } from '../services/integrationConfig';
import { FashionImage } from './BrandLogo';

const DEFAULT_CENTER = { lat: 12.9698, lng: 77.5772 }; // Chickpet / Central Bengaluru

type FilterLayer = 'all' | 'listings' | 'stores' | 'osm';

interface OsmPlaceItem {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  categoryLabel: string;
  source: 'osm_places';
}

interface UnifiedMapItem {
  id: string;
  kind: 'listing' | 'store' | 'osm';
  title: string;
  subtitle: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  priceInr?: number;
  size?: string;
  condition?: string;
  image?: string;
  product?: ThriftProduct;
  verified?: boolean;
}

interface RouteOverlay {
  distanceKm: string;
  durationMins: number;
  provider: 'osrm' | 'haversine_fallback';
  coordinates: Array<[number, number]>;
}

const QUICK_SEARCH_PRESETS = [
  { label: 'Thrift & Vintage', query: 'thrift vintage clothing Bengaluru' },
  { label: 'Chickpet Silk & Ethnic', query: 'Chickpet silk boutique Bengaluru' },
  { label: 'Tailors & Alterations', query: 'tailor alteration shop Bengaluru' },
  { label: 'Indiranagar Studios', query: 'fashion boutique Indiranagar Bengaluru' },
];

function createSafePinIcon(kind: 'listing' | 'store' | 'osm' | 'origin', selected: boolean) {
  const palette =
    kind === 'origin'
      ? { bg: '#2563EB', ring: 'rgba(37,99,235,0.28)' }
      : kind === 'listing'
        ? { bg: '#176B4D', ring: 'rgba(23,107,77,0.3)' }
        : kind === 'store'
          ? { bg: '#C5A46D', ring: 'rgba(197,164,109,0.35)' }
          : { bg: '#1F2937', ring: 'rgba(31,41,55,0.25)' };
  const size = selected ? 20 : kind === 'origin' ? 16 : 14;
  return L.divIcon({
    className: 'rewear-osm-pin',
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${palette.bg};border:2.5px solid #ffffff;box-shadow:0 0 0 ${selected ? 5 : 3}px ${palette.ring}, 0 4px 10px rgba(0,0,0,0.35);"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export const LeafletMapFallback: React.FC<{
  registeredStores: RegisteredStore[];
  onSwitchToTab?: () => void;
}> = ({ registeredStores }) => {
  const { thriftProducts, addToCart, notify, setView } = useReWear();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);

  const [origin, setOrigin] = useState<{ lat: number; lng: number; label: string }>({
    ...DEFAULT_CENTER,
    label: 'Chickpet, Bengaluru (Default)',
  });
  const [layerFilter, setLayerFilter] = useState<FilterLayer>('all');
  const [searchInput, setSearchInput] = useState('');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(15);
  const [osmPlaces, setOsmPlaces] = useState<OsmPlaceItem[]>([]);
  const [loadingOsm, setLoadingOsm] = useState(false);
  const [liveOsmActive, setLiveOsmActive] = useState(false);
  const [locating, setLocating] = useState(false);
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING'>('DRIVING');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [routeOverlay, setRouteOverlay] = useState<RouteOverlay | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [pickLocationMode, setPickLocationMode] = useState(false);

  const runOsmSearch = useCallback(
    async (queryText: string, centerLat: number, centerLng: number) => {
      setLoadingOsm(true);
      try {
        const params = new URLSearchParams({
          q: queryText || 'fashion boutique Chickpet Bengaluru',
          category: 'Fashion & Thrift',
          lat: String(centerLat),
          lng: String(centerLng),
        });
        const res = await fetch(`/api/maps/osm-search?${params.toString()}`);
        if (!res.ok) throw new Error('OSM search error');
        const data = (await res.json()) as { liveOsm?: boolean; places?: OsmPlaceItem[] };
        setOsmPlaces(Array.isArray(data.places) ? data.places : []);
        setLiveOsmActive(Boolean(data.liveOsm));
      } catch {
        setOsmPlaces([]);
      } finally {
        setLoadingOsm(false);
      }
    },
    [],
  );

  useEffect(() => {
    void runOsmSearch('thrift vintage fashion Bengaluru', DEFAULT_CENTER.lat, DEFAULT_CENTER.lng);
  }, [runOsmSearch]);

  // Combine real stored Marketplace Listings + Registered Stores + Live OpenStreetMap Fashion Hubs
  const unifiedItems = useMemo<UnifiedMapItem[]>(() => {
    const q = searchInput.trim().toLowerCase();
    const list: UnifiedMapItem[] = [];

    if (layerFilter === 'all' || layerFilter === 'listings') {
      thriftProducts.forEach((prod, idx) => {
        const lat = typeof prod.lat === 'number' ? prod.lat : DEFAULT_CENTER.lat + ((idx % 7) - 3) * 0.004;
        const lng = typeof prod.lng === 'number' ? prod.lng : DEFAULT_CENTER.lng + ((idx % 5) - 2) * 0.004;
        const dist = Number(estimateRouteMetrics(origin, { lat, lng }, 'DRIVING').distanceKm);
        const hay = `${prod.name} ${prod.brand} ${prod.category} ${prod.seller} ${prod.location}`.toLowerCase();
        if (q && !hay.includes(q)) return;
        if (dist > maxDistanceKm) return;
        list.push({
          id: `listing-${prod.id}`,
          kind: 'listing',
          title: prod.name,
          subtitle: `${prod.brand} · ${prod.seller}`,
          address: prod.location,
          lat,
          lng,
          distanceKm: dist,
          priceInr: prod.price,
          size: prod.size,
          condition: prod.condition,
          image: prod.image,
          product: prod,
        });
      });
    }

    if (layerFilter === 'all' || layerFilter === 'stores') {
      registeredStores.forEach((store) => {
        const dist = Number(estimateRouteMetrics(origin, { lat: store.lat, lng: store.lng }, 'DRIVING').distanceKm);
        const hay = `${store.name} ${store.storeType} ${store.address} ${store.city}`.toLowerCase();
        if (q && !hay.includes(q)) return;
        if (dist > maxDistanceKm) return;
        list.push({
          id: `store-${store.id}`,
          kind: 'store',
          title: store.name,
          subtitle: `${store.storeType} · Registered Seller`,
          address: `${store.address}, ${store.city}`,
          lat: store.lat,
          lng: store.lng,
          distanceKm: dist,
          verified: store.verified,
        });
      });
    }

    if (layerFilter === 'all' || layerFilter === 'osm') {
      osmPlaces.forEach((place) => {
        const dist = Number(estimateRouteMetrics(origin, { lat: place.lat, lng: place.lng }, 'DRIVING').distanceKm);
        const hay = `${place.name} ${place.categoryLabel} ${place.address}`.toLowerCase();
        if (q && !hay.includes(q) && layerFilter !== 'osm') return;
        if (dist > maxDistanceKm + 8) return;
        list.push({
          id: place.id,
          kind: 'osm',
          title: place.name,
          subtitle: `${place.categoryLabel} · OpenStreetMap`,
          address: place.address,
          lat: place.lat,
          lng: place.lng,
          distanceKm: dist,
        });
      });
    }

    return list.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [thriftProducts, registeredStores, osmPlaces, origin, layerFilter, searchInput, maxDistanceKm]);

  const selectedItem = useMemo(
    () => unifiedItems.find((i) => i.id === selectedItemId) || unifiedItems[0] || null,
    [unifiedItems, selectedItemId],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Map click-to-select location handler
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const onMapClick = (e: L.LeafletMouseEvent) => {
      if (!pickLocationMode) return;
      const lat = Math.round(e.latlng.lat * 100000) / 100000;
      const lng = Math.round(e.latlng.lng * 100000) / 100000;
      setOrigin({ lat, lng, label: `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})` });
      setPickLocationMode(false);
      setRouteOverlay(null);
      notify('Map Location Selected', `Distances recalculated from ${lat.toFixed(4)}, ${lng.toFixed(4)}.`, 'success');
    };
    map.on('click', onMapClick);
    return () => {
      map.off('click', onMapClick);
    };
  }, [pickLocationMode, notify]);

  // Sync markers to Leaflet layer
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // User / Selected Origin marker
    L.marker([origin.lat, origin.lng], {
      icon: createSafePinIcon('origin', true),
      title: origin.label,
    })
      .bindTooltip(`Origin: ${origin.label}`, { direction: 'top' })
      .addTo(layer);

    unifiedItems.slice(0, 45).forEach((item) => {
      const isSelected = selectedItem?.id === item.id;
      const marker = L.marker([item.lat, item.lng], {
        icon: createSafePinIcon(item.kind, isSelected),
        title: item.title,
      });
      marker.bindTooltip(
        `${item.title}${item.priceInr ? ` · ₹${item.priceInr}` : ''} (${item.distanceKm.toFixed(1)} km)`,
        { direction: 'top' },
      );
      marker.on('click', () => {
        setSelectedItemId(item.id);
        setRouteOverlay(null);
      });
      marker.addTo(layer);
    });
  }, [unifiedItems, selectedItem, origin]);

  // Sync OSRM / Haversine route polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }
    if (routeOverlay && routeOverlay.coordinates.length >= 2) {
      const poly = L.polyline(routeOverlay.coordinates, {
        color: '#176B4D',
        weight: 4,
        opacity: 0.9,
        dashArray: routeOverlay.provider === 'haversine_fallback' ? '8 6' : undefined,
      }).addTo(map);
      routeLayerRef.current = poly;
      map.fitBounds(poly.getBounds(), { padding: [36, 36] });
    }
  }, [routeOverlay]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      notify('Geolocation unavailable', 'Your browser does not support live GPS geolocation.', 'warning');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setOrigin({ lat, lng, label: 'Your Live Location (GPS)' });
        setRouteOverlay(null);
        mapRef.current?.setView([lat, lng], 14, { animate: true });
        void runOsmSearch(searchInput || 'fashion thrift store', lat, lng);
        setLocating(false);
        notify('Live Location Active', 'Showing nearby listings and sellers sorted by real distance.', 'success');
      },
      () => {
        setLocating(false);
        notify(
          'Location permission declined',
          'Using Bengaluru default center. You can also click "Pick on Map" to choose any spot.',
          'warning',
        );
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  };

  const handleComputeRoute = async (target: UnifiedMapItem, mode: 'DRIVING' | 'WALKING') => {
    setLoadingRoute(true);
    try {
      const params = new URLSearchParams({
        originLat: String(origin.lat),
        originLng: String(origin.lng),
        destLat: String(target.lat),
        destLng: String(target.lng),
        mode,
      });
      const res = await fetch(`/api/maps/osm-route?${params.toString()}`);
      if (!res.ok) throw new Error('Route failed');
      const data = (await res.json()) as RouteOverlay;
      setRouteOverlay(data);
    } catch {
      const fallback = estimateRouteMetrics(origin, { lat: target.lat, lng: target.lng }, mode);
      setRouteOverlay({
        provider: 'haversine_fallback',
        distanceKm: fallback.distanceKm,
        durationMins: fallback.durationMins,
        coordinates: [
          [origin.lat, origin.lng],
          [target.lat, target.lng],
        ],
      });
    } finally {
      setLoadingRoute(false);
    }
  };

  const listingCount = unifiedItems.filter((i) => i.kind === 'listing').length;
  const storeCount = unifiedItems.filter((i) => i.kind === 'store' || i.kind === 'osm').length;

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runOsmSearch(searchInput || 'fashion boutique Bengaluru', origin.lat, origin.lng);
            }}
            className="flex-1 flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F5F5F] dark:text-[#A3A3A3]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Filter nearby listings, brands, sellers, or search OpenStreetMap places..."
                aria-label="Search nearby listings and fashion stores"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8F7F4] dark:bg-[#121212] border border-[#111111]/12 dark:border-[#2E2E2E] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loadingOsm}
              className="px-4 py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] whitespace-nowrap inline-flex items-center gap-1.5"
            >
              {loadingOsm ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search Area
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              className="px-3.5 py-2.5 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
              Use My Location
            </button>

            <button
              type="button"
              onClick={() => setPickLocationMode((prev) => !prev)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap transition-colors ${
                pickLocationMode
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#F8F7F4] dark:bg-[#121212] border-[#111111]/15 dark:border-[#2E2E2E]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {pickLocationMode ? 'Click Map to Set Origin...' : 'Pick Location on Map'}
            </button>
          </div>
        </div>

        {/* Layer Tabs + Radius + Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All Nearby (${unifiedItems.length})` },
                { id: 'listings', label: `Product Listings (${listingCount})` },
                { id: 'stores', label: `Registered Sellers (${registeredStores.length})` },
                { id: 'osm', label: `OSM Fashion Hubs (${osmPlaces.length})` },
              ] as Array<{ id: FilterLayer; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLayerFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  layerFilter === tab.id
                    ? 'bg-[#176B4D] text-white'
                    : 'bg-[#F8F7F4] dark:bg-[#121212] text-[#5F5F5F] dark:text-[#A3A3A3] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label htmlFor="osm-radius" className="opacity-70 whitespace-nowrap">
              Max Distance: <strong className="font-mono tabular-nums">{maxDistanceKm} km</strong>
            </label>
            <input
              id="osm-radius"
              type="range"
              min={2}
              max={30}
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
              className="w-28 accent-[#176B4D]"
            />
          </div>
        </div>

        {/* Quick Preset Chips & Attribution Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_SEARCH_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setSearchInput('');
                  void runOsmSearch(p.query, origin.lat, origin.lng);
                }}
                className="px-2.5 py-1 rounded-md border border-[#111111]/12 dark:border-[#2E2E2E] hover:border-[#176B4D] transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 opacity-75">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> Origin ({origin.label})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#176B4D]" /> Product Listings
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C5A46D]" /> Sellers
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1F2937]" /> OSM Hubs ({liveOsmActive ? 'Live' : 'Curated'})
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Split View: Leaflet Map + Nearby Listings/Sellers List */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Real OpenStreetMap + Leaflet Canvas */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative rounded-3xl overflow-hidden border border-[#111111]/12 dark:border-[#2E2E2E] shadow-sm bg-[#EFECE4] dark:bg-[#1A1A1A]">
            {pickLocationMode && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold shadow-lg">
                Click anywhere on the OpenStreetMap to set your new location origin
              </div>
            )}
            <div
              ref={mapContainerRef}
              className="w-full h-[460px] sm:h-[520px] z-0"
              aria-label="OpenStreetMap interactive map showing nearby fashion listings and sellers"
            />
            <div className="px-4 py-2.5 bg-white dark:bg-[#1A1A1A] border-t border-[#111111]/10 dark:border-[#2E2E2E] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5F5F5F] dark:text-[#A3A3A3]">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#176B4D] dark:text-[#C5A46D]" />
                Powered by OpenStreetMap &amp; Leaflet · Zero API Keys Required
              </span>
              <span>
                Map data &copy;{' '}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-[#176B4D]"
                >
                  OpenStreetMap contributors
                </a>{' '}
                (ODbL)
              </span>
            </div>
          </div>

          {/* Selected Pin Inspector & In-Map Directions */}
          {selectedItem && (
            <div className="bg-white dark:bg-[#1A1A1A] rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  {selectedItem.image ? (
                    <FashionImage
                      src={selectedItem.image}
                      alt={selectedItem.title}
                      className="w-16 h-20 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#176B4D]/12 text-[#176B4D] dark:text-[#C5A46D] flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#176B4D] dark:text-[#C5A46D] uppercase tracking-wider">
                      {selectedItem.kind === 'listing'
                        ? `Available Product · Size ${selectedItem.size || 'M'} · ${selectedItem.condition || 'Pre-Loved'}`
                        : selectedItem.subtitle}
                    </p>
                    <h3 className="font-editorial text-xl font-medium truncate">{selectedItem.title}</h3>
                    <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3] truncate">
                      {selectedItem.address} · <strong className="font-mono tabular-nums">{selectedItem.distanceKm.toFixed(1)} km away</strong>
                    </p>
                  </div>
                </div>

                {selectedItem.priceInr && (
                  <div className="font-mono text-xl font-bold tabular-nums shrink-0 text-[#176B4D] dark:text-[#C5A46D]">
                    ₹{selectedItem.priceInr.toLocaleString('en-IN')}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#111111]/8 dark:border-[#2E2E2E]">
                {selectedItem.product && (
                  <button
                    type="button"
                    onClick={() => addToCart(selectedItem.product!)}
                    className="px-4 py-2 rounded-xl bg-[#176B4D] text-white text-xs font-bold hover:bg-[#135A40] inline-flex items-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Add to Bag
                  </button>
                )}

                <button
                  type="button"
                  disabled={loadingRoute}
                  onClick={() => void handleComputeRoute(selectedItem, travelMode)}
                  className="px-3.5 py-2 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {loadingRoute ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
                  Show {travelMode === 'DRIVING' ? 'Drive' : 'Walk'} Route
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = travelMode === 'DRIVING' ? 'WALKING' : 'DRIVING';
                    setTravelMode(next);
                    if (routeOverlay) void handleComputeRoute(selectedItem, next);
                  }}
                  className="px-3 py-2 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold"
                >
                  Mode: {travelMode === 'DRIVING' ? 'Driving' : 'Walking'}
                </button>

                <a
                  href={`https://www.openstreetmap.org/directions?from=${origin.lat},${origin.lng}&to=${selectedItem.lat},${selectedItem.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold inline-flex items-center gap-1 hover:border-[#176B4D]"
                >
                  OpenStreetMap Directions
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {routeOverlay && (
                <div className="p-3 rounded-xl bg-[#176B4D]/10 border border-[#176B4D]/25 text-xs flex flex-wrap items-center justify-between gap-2 text-[#176B4D] dark:text-[#9BE3C6]">
                  <span>
                    <strong>In-Map Route Active:</strong> {routeOverlay.distanceKm} km · ~{routeOverlay.durationMins} mins ({travelMode.toLowerCase()})
                  </span>
                  <span className="font-mono text-[10px] opacity-80">
                    {routeOverlay.provider === 'osrm' ? 'OSRM Road Geometry' : 'Haversine Direct Estimate'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Nearby Available Products & Sellers Directory */}
        <aside className="lg:col-span-5 bg-white dark:bg-[#1A1A1A] rounded-3xl border border-[#111111]/10 dark:border-[#2E2E2E] p-4 sm:p-5 space-y-3 max-h-[680px] flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#111111]/8 dark:border-[#2E2E2E]">
            <div>
              <h2 className="font-editorial text-2xl font-medium">Nearby Listings &amp; Sellers</h2>
              <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                Sorted nearest to {origin.label} · {listingCount} items · {storeCount} locations
              </p>
            </div>
            <button
              type="button"
              onClick={() => setView('sell')}
              className="px-3 py-1.5 rounded-lg bg-[#176B4D]/12 text-[#176B4D] dark:text-[#9BE3C6] text-xs font-semibold hover:bg-[#176B4D] hover:text-white transition-colors whitespace-nowrap"
            >
              + List Nearby
            </button>
          </div>

          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            {unifiedItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#5F5F5F] dark:text-[#A3A3A3] space-y-2">
                <p>No listings or stores within {maxDistanceKm} km matching your search.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setMaxDistanceKm(25);
                    setLayerFilter('all');
                  }}
                  className="text-[#176B4D] dark:text-[#C5A46D] font-semibold underline"
                >
                  Expand radius &amp; reset filters
                </button>
              </div>
            ) : (
              unifiedItems.map((item) => {
                const isSelected = selectedItem?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedItemId(item.id);
                      setRouteOverlay(null);
                      mapRef.current?.setView([item.lat, item.lng], 14, { animate: true });
                    }}
                    className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 ${
                      isSelected
                        ? 'bg-[#176B4D]/10 border-[#176B4D] dark:border-[#C5A46D]'
                        : 'bg-[#F8F7F4] dark:bg-[#121212] border-[#111111]/8 dark:border-[#2E2E2E] hover:border-[#176B4D]/50'
                    }`}
                  >
                    {item.image ? (
                      <FashionImage
                        src={item.image}
                        alt={item.title}
                        className="w-12 h-14 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-[#C5A46D]/20 text-[#7A5E2A] dark:text-[#C5A46D] flex items-center justify-center shrink-0">
                        {item.kind === 'store' ? <Store className="w-4 h-4" /> : <Tag className="w-4 h-4" />}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#176B4D] dark:text-[#C5A46D]">
                          {item.kind === 'listing' ? 'Product Listing' : item.kind === 'store' ? 'Seller Store' : 'OSM Hub'}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums opacity-75">
                          {item.distanceKm.toFixed(1)} km
                        </span>
                      </div>
                      <p className="text-xs font-bold truncate mt-0.5">{item.title}</p>
                      <p className="text-[11px] opacity-65 truncate">
                        {item.address}
                        {item.priceInr ? ` · ₹${item.priceInr.toLocaleString('en-IN')}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

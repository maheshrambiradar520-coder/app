import React from 'react';
import { MapPin } from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { LeafletMapFallback } from './LeafletMapFallback';

/**
 * Nearby Fashion, Listings & Sellers Discovery Map
 * Powered 100% by OpenStreetMap + Leaflet + Browser Geolocation (zero API keys required).
 */
export const GoogleMapsDiscovery: React.FC = () => {
  const { registeredStores } = useReWear();

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#121212] text-[#111111] dark:text-[#F5F5F5] pt-20 pb-24 lg:pb-16 transition-colors">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#111111]/10 dark:border-[#2E2E2E]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#176B4D] dark:text-[#C5A46D] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              OpenStreetMap + Leaflet · Browser Geolocation · Zero API Keys
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight mt-1">
              Nearby Listings &amp; Fashion Map
            </h1>
            <p className="text-sm sm:text-base text-[#5F5F5F] dark:text-[#A3A3A3] mt-1">
              Discover available pre-loved product listings, community sellers, and Bengaluru thrift hubs near your live location.
            </p>
          </div>
        </div>

        <LeafletMapFallback registeredStores={registeredStores} />
      </div>
    </div>
  );
};

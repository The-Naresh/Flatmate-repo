'use client';

import { MapPin, ExternalLink } from 'lucide-react';
import { LocationInfo } from '@/lib/types';

export default function LocationMapPreview({ location }: { location?: LocationInfo }) {
  if (!location?.city && !location?.area) return null;

  const query = encodeURIComponent(
    [location.address, location.area, location.city].filter(Boolean).join(', ')
  );
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
      {apiKey ? (
        <iframe
          title="Google Maps Location"
          className="h-44 w-full border-0"
          loading="lazy"
          allowFullScreen
          src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${query}`}
        />
      ) : (
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-slate-50 to-brand-50/40">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg bg-brand-100 p-2 text-brand-700">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800">
                {location.area}, {location.city}
              </p>
              {location.address && (
                <p className="text-xs text-slate-500">{location.address}</p>
              )}
              {location.lat !== undefined && location.lng !== undefined && (
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Coords: {Number(location.lat).toFixed(4)}, {Number(location.lng).toFixed(4)}
                </p>
              )}
            </div>
          </div>
          <a
            href={externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            Open Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}

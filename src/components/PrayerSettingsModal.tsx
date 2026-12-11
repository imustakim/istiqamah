import React, { useId, useState } from 'react';
import { Compass, LocateFixed, MapPin, ShieldCheck, X } from 'lucide-react';
import {
  PrayerCalculationMethodKey,
  PrayerMadhabKey,
  PrayerSettings
} from '../types';
import {
  CALCULATION_METHODS,
  CITY_PRESETS,
  CityPreset,
  calculateDailyPrayerTimes,
  formatPrayerTime
} from '../utils/prayerTimes';
import { OBLIGATORY_PRAYER_KEYS } from '../utils/salahUtils';
import { useTodayKey } from '../hooks/useTodayKey';
import { Dialog } from './ui/Dialog';

interface PrayerSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSettings?: PrayerSettings;
  onSave: (settings: PrayerSettings | undefined) => void;
}

export const PrayerSettingsModal: React.FC<PrayerSettingsModalProps> = ({
  isOpen,
  onClose,
  initialSettings,
  onSave
}) => {
  const titleId = useId();
  const { now: today } = useTodayKey();
  const [cityQuery, setCityQuery] = useState('');
  const [locationLabel, setLocationLabel] = useState(initialSettings?.locationLabel ?? '');
  const [latInput, setLatInput] = useState(
    initialSettings ? String(initialSettings.latitude) : ''
  );
  const [lngInput, setLngInput] = useState(
    initialSettings ? String(initialSettings.longitude) : ''
  );
  const [method, setMethod] = useState<PrayerCalculationMethodKey>(
    initialSettings?.method ?? 'MuslimWorldLeague'
  );
  const [madhab, setMadhab] = useState<PrayerMadhabKey>(initialSettings?.madhab ?? 'shafi');
  const [timeZone, setTimeZone] = useState<string | undefined>(initialSettings?.timeZone);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [geoError, setGeoError] = useState('');

  const parsedLat = Number(latInput);
  const parsedLng = Number(lngInput);
  const hasValidCoords =
    latInput.trim() !== '' &&
    lngInput.trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const previewSchedule = hasValidCoords
    ? calculateDailyPrayerTimes(
        {
          latitude: parsedLat,
          longitude: parsedLng,
          locationLabel: locationLabel.trim() || 'Custom Location',
          method,
          madhab
        },
        today
      )
    : null;

  const filteredCities = CITY_PRESETS.filter(city => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      city.label.toLowerCase().includes(q) || city.region.toLowerCase().includes(q)
    );
  });

  const applyCity = (city: CityPreset) => {
    setLocationLabel(city.label);
    setLatInput(String(city.latitude));
    setLngInput(String(city.longitude));
    setMethod(city.recommendedMethod);
    setTimeZone(city.timeZone);
    setGeoStatus('idle');
    setGeoError('');
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('error');
      setGeoError('Geolocation is not available in this browser. Pick a city or enter coordinates below.');
      return;
    }

    setGeoStatus('loading');
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setLatInput(String(lat));
        setLngInput(String(lng));
        setTimeZone(undefined);
        if (!locationLabel.trim()) {
          setLocationLabel('My Location');
        }
        setGeoStatus('idle');
      },
      () => {
        setGeoStatus('error');
        setGeoError('Location permission denied or unavailable. Choose a city preset or enter coordinates manually.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidCoords) return;

    onSave({
      latitude: Number(parsedLat.toFixed(4)),
      longitude: Number(parsedLng.toFixed(4)),
      locationLabel: locationLabel.trim() || 'My Location',
      method,
      madhab,
      ...(timeZone ? { timeZone } : {})
    });
    onClose();
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} labelledBy={titleId} maxWidthClass="max-w-xl">
      {/* Header */}
      <div className="px-6 py-5 border-b border-rule flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Compass className="w-5 h-5 text-accent shrink-0" />
          <div>
            <h3 id={titleId} className="text-base font-medium text-ink">
              Offline Prayer Times
            </h3>
            <p className="text-xs text-ink-muted">
              Astronomical calculation computed locally on your device
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close prayer settings"
          className="p-1.5 rounded-md text-ink-faint hover:text-ink hover:bg-surface-subtle transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
        <div className="px-3.5 py-2.5 rounded-lg bg-accent-soft/60 border border-accent/25 text-xs text-ink-muted flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <span>
            Coordinates stay exclusively in this browser&apos;s storage. Zero network requests.
          </span>
        </div>

        {/* City Presets */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink">Choose a City</span>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={geoStatus === 'loading'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-rule bg-surface-subtle hover:border-accent hover:text-accent text-ink-muted text-xs font-medium transition-colors disabled:opacity-50"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>{geoStatus === 'loading' ? 'Locating…' : 'Use Device Location'}</span>
            </button>
          </div>

          {geoError && (
            <p role="alert" className="text-xs text-missed">
              {geoError}
            </p>
          )}

          <input
            type="search"
            value={cityQuery}
            onChange={e => setCityQuery(e.target.value)}
            placeholder="Filter cities (e.g. Makkah, London, Toronto, Cairo)..."
            aria-label="Filter preset cities"
            className="w-full px-3 py-2 rounded-lg border border-rule bg-surface text-ink placeholder:text-ink-faint text-xs focus:outline-none focus:border-accent"
          />

          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto py-0.5">
            {filteredCities.map(city => {
              const isSelected = locationLabel === city.label;
              return (
                <button
                  key={`${city.label}-${city.region}`}
                  type="button"
                  onClick={() => applyCity(city)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                    isSelected
                      ? 'bg-accent text-accent-ink border-accent'
                      : 'bg-surface-subtle/50 border-rule text-ink-muted hover:border-rule-strong hover:text-ink'
                  }`}
                >
                  <MapPin className="w-3 h-3 opacity-75" />
                  <span>{city.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Manual Coordinates */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="prayer-loc-label" className="block text-xs font-medium text-ink">
              Label
            </label>
            <input
              id="prayer-loc-label"
              type="text"
              value={locationLabel}
              onChange={e => setLocationLabel(e.target.value)}
              placeholder="e.g. Toronto"
              className="w-full px-3 py-2 rounded-lg border border-rule bg-surface text-ink text-xs focus:outline-none focus:border-accent"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="prayer-lat" className="block text-xs font-medium text-ink">
              Latitude
            </label>
            <input
              id="prayer-lat"
              type="number"
              step="any"
              required
              value={latInput}
              onChange={e => {
                setLatInput(e.target.value);
                setTimeZone(undefined);
              }}
              placeholder="43.6532"
              className="w-full px-3 py-2 rounded-lg border border-rule bg-surface text-ink text-xs font-mono tabular-nums focus:outline-none focus:border-accent"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="prayer-lng" className="block text-xs font-medium text-ink">
              Longitude
            </label>
            <input
              id="prayer-lng"
              type="number"
              step="any"
              required
              value={lngInput}
              onChange={e => {
                setLngInput(e.target.value);
                setTimeZone(undefined);
              }}
              placeholder="-79.3832"
              className="w-full px-3 py-2 rounded-lg border border-rule bg-surface text-ink text-xs font-mono tabular-nums focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Method & Madhhab */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-2">
            <label htmlFor="prayer-method" className="block text-xs font-medium text-ink">
              Calculation Method
            </label>
            <select
              id="prayer-method"
              value={method}
              onChange={e => setMethod(e.target.value as PrayerCalculationMethodKey)}
              className="w-full px-3 py-2 rounded-lg border border-rule bg-surface text-ink text-xs focus:outline-none focus:border-accent"
            >
              {CALCULATION_METHODS.map(opt => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink">
              Asr Juristic Method
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                aria-pressed={madhab === 'shafi'}
                onClick={() => setMadhab('shafi')}
                className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  madhab === 'shafi'
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-surface border-rule text-ink-muted hover:text-ink'
                }`}
              >
                Standard (Shafi)
              </button>
              <button
                type="button"
                aria-pressed={madhab === 'hanafi'}
                onClick={() => setMadhab('hanafi')}
                className={`py-2 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  madhab === 'hanafi'
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-surface border-rule text-ink-muted hover:text-ink'
                }`}
              >
                Hanafi
              </button>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        {previewSchedule && (
          <div className="p-3.5 rounded-lg bg-surface-subtle/60 border border-rule space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Today&apos;s Preview ({locationLabel.trim() || 'Custom'})
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-center font-mono tabular-nums">
              {OBLIGATORY_PRAYER_KEYS.map(key => (
                <div key={key} className="bg-surface rounded-md border border-rule py-1.5 px-1">
                  <div className="text-[10px] font-sans capitalize text-ink-faint">{key}</div>
                  <div className="text-xs font-medium text-ink mt-0.5">
                    {formatPrayerTime(previewSchedule[key], timeZone)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-2">
          {initialSettings ? (
            <button
              type="button"
              onClick={() => {
                onSave(undefined);
                onClose();
              }}
              className="px-3 py-2 rounded-lg text-missed hover:bg-missed-soft text-xs font-medium transition-colors"
            >
              Clear Location
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-rule bg-surface text-ink-muted hover:text-ink text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!hasValidCoords}
              className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-45 text-accent-ink text-xs font-medium transition-all active:scale-[0.98]"
            >
              Save Prayer Times
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
};

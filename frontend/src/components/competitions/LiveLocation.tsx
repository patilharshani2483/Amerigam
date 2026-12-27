import { useEffect, useRef, useState } from 'react';
import { Icon } from '../common/Icon';

/** Great-circle distance in km. */
function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : km < 100 ? `${km.toFixed(1)} km` : `${Math.round(km).toLocaleString()} km`);

type Live = { state: 'idle' } | { state: 'locating' } | { state: 'live'; km: number | null; accuracy: number; at: Date } | { state: 'error'; message: string };

/**
 * Venue location: an embedded live map, directions from wherever the person is right now, and a
 * live "distance from you" that follows the device's location (only after the person allows it).
 * Venues whose address is not public yet show that honestly instead of a made-up place.
 */
export function LiveLocation({ address, venue, latitude, longitude }: { address: string; venue: string; latitude: number | null; longitude: number | null }) {
  const hasCoords = latitude != null && longitude != null;
  const hasAddress = hasCoords || (!!address && !/announced|to be confirmed|tba\b/i.test(address));
  const query = hasCoords ? `${latitude},${longitude}` : address;
  const [live, setLive] = useState<Live>({ state: 'idle' });
  const watchId = useRef<number | null>(null);

  useEffect(() => () => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  if (!hasAddress) {
    return (
      <div className="liveloc liveloc--pending">
        <Icon name="location" size={26} stroke={1.4} />
        <div className="grow">
          <b>{venue}</b>
          <p className="t-sm t-muted">The exact address is shared with your ticket, so the live map and directions appear once it is confirmed.</p>
        </div>
      </div>
    );
  }

  const start = () => {
    if (!('geolocation' in navigator)) {
      setLive({ state: 'error', message: 'This browser cannot share your location.' });
      return;
    }
    setLive({ state: 'locating' });
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLive({ state: 'live', km: hasCoords ? distanceKm(me, { lat: latitude!, lng: longitude! }) : null, accuracy: pos.coords.accuracy, at: new Date() });
      },
      (err) =>
        setLive({
          state: 'error',
          message: err.code === err.PERMISSION_DENIED ? 'Location permission was denied. Allow it in your browser to see the live distance.' : 'Could not get your location right now. Try again.',
        }),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  };
  const stop = () => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setLive({ state: 'idle' });
  };

  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
  const open = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const embed = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;

  return (
    <div className="liveloc">
      <div className="liveloc__addr">
        <Icon name="location" size={26} stroke={1.4} />
        <div className="grow">
          <b>{venue}</b>
          <span className="t-sm t-muted">{address}</span>
        </div>
      </div>

      <div className="liveloc__map">
        <iframe title={`Map of ${venue}`} src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        {live.state === 'live' && (
          <span className="liveloc__badge">
            <span className="liveloc__dot" /> Live
          </span>
        )}
      </div>

      <div className="liveloc__live" aria-live="polite">
        {live.state === 'idle' && <span className="t-sm t-muted">See how far you are from the venue, updated as you move.</span>}
        {live.state === 'locating' && (
          <span className="t-sm">
            <span className="spinner spinner--sm" /> Finding your location…
          </span>
        )}
        {live.state === 'live' && (
          <span className="t-sm">
            {live.km != null ? (
              <>
                <b>{fmtKm(live.km)}</b> from you
              </>
            ) : (
              <b>Your location is on</b>
            )}{' '}
            <span className="t-muted">
              · ±{Math.round(live.accuracy)} m · updated {live.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </span>
        )}
        {live.state === 'error' && <span className="t-sm field__error">{live.message}</span>}
      </div>

      <div className="liveloc__actions">
        {live.state === 'live' || live.state === 'locating' ? (
          <button type="button" className="btn btn--surface btn--sm" onClick={stop}>
            Stop live location
          </button>
        ) : (
          <button type="button" className="btn btn--surface btn--sm" onClick={start}>
            <Icon name="location" size={16} /> Use my live location
          </button>
        )}
        <a className="btn btn--accent btn--sm" href={directions} target="_blank" rel="noopener noreferrer">
          Directions
        </a>
        <a className="btn btn--ghost btn--sm" href={open} target="_blank" rel="noopener noreferrer">
          Open in Maps
        </a>
      </div>
    </div>
  );
}

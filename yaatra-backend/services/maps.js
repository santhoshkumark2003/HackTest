import fetch from 'node-fetch';

const KEY = () => process.env.GOOGLE_MAPS_API_KEY;

function modeParam(mode) {
  if (mode === 'bike' || mode === 'car') return 'driving';
  if (mode === 'bus' || mode === 'train') return 'transit';
  return 'driving';
}

export async function geocode(address) {
  const res  = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${KEY()}`);
  const data = await res.json();
  if (data.status !== 'OK') throw new Error(`Geocode: ${data.status} for "${address}"`);
  const { lat, lng } = data.results[0].geometry.location;
  return { lat, lng };
}

export async function getRoute(origin, destination, mode) {
  const org = typeof origin === 'string' ? origin : `${origin.lat},${origin.lng}`;
  const res  = await fetch(
    `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(org)}&destination=${encodeURIComponent(destination)}&mode=${modeParam(mode)}&key=${KEY()}`
  );
  const data = await res.json();
  if (data.status !== 'OK') throw new Error(`Directions: ${data.status}`);
  const leg = data.routes[0].legs[0];
  return {
    distance:     leg.distance.text,
    duration:     leg.duration.text,
    polyline:     data.routes[0].overview_polyline.points,
    startAddress: leg.start_address,
    endAddress:   leg.end_address,
  };
}

function decodePolyline(encoded) {
  const pts = []; let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : result >> 1;
    pts.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return pts;
}

async function placesNearby(lat, lng, type, rankBy = 'prominence', radius = 8000, extra = {}) {
  const params = new URLSearchParams({ location: `${lat},${lng}`, type, key: KEY() });
  rankBy === 'distance' ? params.set('rankby', 'distance') : params.set('radius', radius);
  if (extra.maxprice != null) params.set('maxprice', extra.maxprice);
  if (extra.minprice != null) params.set('minprice', extra.minprice);
  const res  = await fetch(`https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params}`);
  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') throw new Error(`Places: ${data.status}`);
  return data.results || [];
}

function fmt(p) {
  return {
    id:           p.place_id,
    name:         p.name,
    rating:       p.rating || null,
    totalRatings: p.user_ratings_total || 0,
    address:      p.vicinity,
    priceLevel:   p.price_level ?? null,
    photo:        p.photos?.[0]?.photo_reference
      ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${p.photos[0].photo_reference}&key=${KEY()}`
      : null,
    open:         p.opening_hours?.open_now ?? null,
    types:        p.types || [],
  };
}

export async function getPetrolStations(polyline) {
  const pts  = decodePolyline(polyline);
  const step = Math.max(1, Math.floor(pts.length / 5));
  const sampled = [0,1,2,3,4].map(i => pts[Math.min(i * step, pts.length - 1)]);
  const all  = await Promise.allSettled(sampled.map(p => placesNearby(p.lat, p.lng, 'gas_station', 'distance')));
  const seen = new Set(), stations = [];
  for (const r of all) {
    if (r.status !== 'fulfilled') continue;
    for (const p of r.value) {
      if (!seen.has(p.place_id)) { seen.add(p.place_id); stations.push(fmt(p)); }
    }
  }
  return stations.sort((a,b) => (b.rating||0) - (a.rating||0)).slice(0, 6);
}

// Convert nightly budget to Google price_level (0–4)
function nightBudgetToMaxPrice(nightBudget) {
  if (!nightBudget || nightBudget <= 0) return undefined;
  if (nightBudget < 500)  return 0;
  if (nightBudget < 1500) return 1;
  if (nightBudget < 4000) return 2;
  if (nightBudget < 8000) return 3;
  return 4;
}

export async function getLodging(destination, totalBudget, days) {
  const { lat, lng } = await geocode(destination);
  // estimate stay share: ~45% of total budget, split by nights
  const nightBudget = (totalBudget && days) ? Math.round(totalBudget * 0.45 / days) : 0;
  const maxprice    = nightBudgetToMaxPrice(nightBudget);
  // try with budget filter first; fall back to unfiltered if too few results
  let results = await placesNearby(lat, lng, 'lodging', 'prominence', 10000, { maxprice });
  if (results.length < 3) {
    results = await placesNearby(lat, lng, 'lodging', 'prominence', 10000);
  }
  return results.map(fmt).sort((a,b) => (b.rating||0) - (a.rating||0)).slice(0, 8);
}

export async function getRestaurants(destination) {
  const { lat, lng } = await geocode(destination);
  const results = await placesNearby(lat, lng, 'restaurant', 'prominence', 5000);
  return results.map(fmt).sort((a,b) => (b.rating||0) - (a.rating||0)).slice(0, 6);
}

export async function getNearestHospital(destination) {
  const { lat, lng } = await geocode(destination);
  const results = await placesNearby(lat, lng, 'hospital', 'distance');
  return results.slice(0, 2).map(fmt);
}

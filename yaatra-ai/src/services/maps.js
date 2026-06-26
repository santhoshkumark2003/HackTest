const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

function modeParam(mode) {
  if (mode === 'bike' || mode === 'car') return 'driving';
  if (mode === 'bus') return 'transit';
  if (mode === 'train') return 'transit';
  return 'driving';
}

export async function getRoute(origin, destination, mode) {
  const org = typeof origin === 'string' ? origin : `${origin.lat},${origin.lng}`;
  const res = await fetch(
    `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(org)}&destination=${encodeURIComponent(destination)}&mode=${modeParam(mode)}&key=${KEY}`
  );
  const data = await res.json();
  if (data.status !== 'OK') throw new Error(`Directions: ${data.status}`);
  const leg = data.routes[0].legs[0];
  return {
    distance: leg.distance.text,
    duration: leg.duration.text,
    polyline: data.routes[0].overview_polyline.points,
    startAddress: leg.start_address,
    endAddress: leg.end_address,
  };
}

function decodePolyline(encoded) {
  const points = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : result >> 1;
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

async function placesNearby(lat, lng, type, rankBy = 'prominence', radius = 8000) {
  const params = new URLSearchParams({ location: `${lat},${lng}`, type, key: KEY });
  if (rankBy === 'distance') { params.set('rankby', 'distance'); }
  else { params.set('radius', radius); }

  const res = await fetch(`https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params}`);
  const data = await res.json();
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') throw new Error(`Places: ${data.status}`);
  return data.results || [];
}

function formatPlace(p) {
  return {
    id: p.place_id,
    name: p.name,
    rating: p.rating || null,
    totalRatings: p.user_ratings_total || 0,
    address: p.vicinity,
    priceLevel: p.price_level ?? null,
    photo: p.photos?.[0]?.photo_reference
      ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${p.photos[0].photo_reference}&key=${KEY}`
      : null,
    open: p.opening_hours?.open_now ?? null,
    types: p.types || [],
  };
}

export async function getPetrolStations(polyline) {
  const points = decodePolyline(polyline);
  // Sample 5 evenly spaced points along the route
  const step = Math.floor(points.length / 5);
  const sampled = [0, 1, 2, 3, 4].map(i => points[Math.min(i * step, points.length - 1)]);

  const allResults = await Promise.allSettled(
    sampled.map(pt => placesNearby(pt.lat, pt.lng, 'gas_station', 'distance'))
  );

  const seen = new Set();
  const stations = [];
  for (const r of allResults) {
    if (r.status !== 'fulfilled') continue;
    for (const p of r.value) {
      if (!seen.has(p.place_id)) {
        seen.add(p.place_id);
        stations.push(formatPlace(p));
      }
    }
  }
  return stations.sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6);
}

export async function getLodging(destination, budget) {
  const geo = await geocode(destination);
  const results = await placesNearby(geo.lat, geo.lng, 'lodging', 'prominence', 10000);
  return results
    .map(formatPlace)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 6);
}

export async function getRestaurants(destination) {
  const geo = await geocode(destination);
  const results = await placesNearby(geo.lat, geo.lng, 'restaurant', 'prominence', 5000);
  return results
    .map(formatPlace)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 6);
}

export async function getNearestHospital(destination) {
  const geo = await geocode(destination);
  const results = await placesNearby(geo.lat, geo.lng, 'hospital', 'distance');
  return results.slice(0, 2).map(formatPlace);
}

export async function geocode(address) {
  const res = await fetch(
    `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${KEY}`
  );
  const data = await res.json();
  if (data.status !== 'OK') throw new Error(`Geocode: ${data.status}`);
  const loc = data.results[0].geometry.location;
  return { lat: loc.lat, lng: loc.lng };
}

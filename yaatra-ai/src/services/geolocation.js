const CHENNAI = { lat: 13.0827, lng: 80.2707, name: 'Chennai' };

export function getCurrentLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(CHENNAI);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: 'Your Location' }),
      () => resolve(CHENNAI),
      { timeout: 6000 }
    );
  });
}

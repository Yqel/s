import * as Location from 'expo-location';

export type DeviceLocation = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  speedKmh?: number | null;
  heading?: number | null;
  capturedAt: string;
};

export async function getCurrentDeviceLocation(): Promise<DeviceLocation | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== Location.PermissionStatus.GRANTED) return null;

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High
  });
  const speed = position.coords.speed;

  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy ?? null,
    speedKmh: typeof speed === 'number' && speed >= 0 ? speed * 3.6 : null,
    heading:
      typeof position.coords.heading === 'number' && position.coords.heading >= 0
        ? position.coords.heading
        : null,
    capturedAt: new Date(position.timestamp || Date.now()).toISOString()
  };
}

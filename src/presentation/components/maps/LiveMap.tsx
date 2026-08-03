import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { widthPercentageToDP as wp } from 'react-native-responsive-screen';

import { Colors } from '@/core/theme';
import type { Coordinate } from '@/types';

type VehicleLocation = Coordinate & {
  speed?: number;
  heading?: number;
};

interface LiveMapProps {
  unitId: string;
  origin?: Coordinate;
  destination?: Coordinate;
  routePath?: Coordinate[];
  traveledPath?: Coordinate[];
  liveLocation?: VehicleLocation | null;
  showRoute?: boolean;
}

function hasCoordinate(coordinate: Coordinate | null | undefined): coordinate is Coordinate {
  return Boolean(
    coordinate &&
      Number.isFinite(coordinate.latitude) &&
      Number.isFinite(coordinate.longitude) &&
      !(coordinate.latitude === 0 && coordinate.longitude === 0)
  );
}

export function LiveMap({ unitId, origin, destination, routePath = [], traveledPath = [], liveLocation, showRoute = true }: LiveMapProps) {
  const mapRef = useRef<MapView>(null);
  const [currentLocation, setCurrentLocation] = useState<VehicleLocation | null>(null);
  const [loading, setLoading] = useState(true);

  const validRoutePath = useMemo(() => routePath.filter(hasCoordinate), [routePath]);
  const validTraveledPath = useMemo(() => traveledPath.filter(hasCoordinate), [traveledPath]);
  const visibleCoordinates = useMemo(
    () => [origin, destination, currentLocation, ...validRoutePath, ...validTraveledPath].filter(hasCoordinate),
    [currentLocation, destination, origin, validRoutePath, validTraveledPath]
  );

  useEffect(() => {
    setCurrentLocation(liveLocation && hasCoordinate(liveLocation) ? liveLocation : null);
    setLoading(false);
  }, [liveLocation]);

  const fitToCoordinates = useCallback(() => {
    if (!mapRef.current || visibleCoordinates.length === 0) {
      return;
    }

    if (visibleCoordinates.length === 1) {
      mapRef.current.animateToRegion(
        {
          latitude: visibleCoordinates[0].latitude,
          longitude: visibleCoordinates[0].longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08
        },
        300
      );
      return;
    }

    mapRef.current.fitToCoordinates(visibleCoordinates, {
      edgePadding: { top: 70, right: 50, bottom: 70, left: 50 },
      animated: true
    });
  }, [visibleCoordinates]);

  useEffect(() => {
    if (!loading) {
      fitToCoordinates();
    }
  }, [fitToCoordinates, loading]);

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Cargando ubicación...</Text>
      </View>
    );
  }

  if (visibleCoordinates.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Icon name="map-marker-off-outline" size={wp('12%')} color={Colors.gray} />
        <Text style={styles.emptyTitle}>Sin coordenadas de ruta</Text>
        <Text style={styles.emptyText}>Este viaje no tiene geometría u origen/destino georreferenciado en el backend.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: visibleCoordinates[0].latitude,
          longitude: visibleCoordinates[0].longitude,
          latitudeDelta: 0.5,
          longitudeDelta: 0.5
        }}
        showsUserLocation={false}
        showsTraffic
        showsCompass
        mapType="standard"
      >
        {origin && (
          <Marker coordinate={origin} title="Origen">
            <View style={styles.originMarker}>
              <Icon name="package-up" size={wp('5%')} color={Colors.white} />
            </View>
          </Marker>
        )}
        {destination && (
          <Marker coordinate={destination} title="Destino">
            <View style={styles.destMarker}>
              <Icon name="package-down" size={wp('5%')} color={Colors.white} />
            </View>
          </Marker>
        )}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude
            }}
            title={unitId}
            description={`Velocidad: ${currentLocation.speed || 0} km/h`}
          >
            <View style={styles.vehicleMarker}>
              <Icon name="truck-fast" size={wp('6%')} color={Colors.primary} />
            </View>
          </Marker>
        )}
        {showRoute && validRoutePath.length > 1 && <Polyline coordinates={validRoutePath} strokeColor={Colors.primary} strokeWidth={4} />}
        {validTraveledPath.length > 1 && <Polyline coordinates={validTraveledPath} strokeColor={Colors.warning} strokeWidth={6} />}
        {showRoute && validRoutePath.length <= 1 && origin && destination && (
          <Polyline coordinates={[origin, destination]} strokeColor={Colors.primary} strokeWidth={4} lineDashPattern={[10, 10]} />
        )}
      </MapView>
      {currentLocation && (
        <View style={styles.infoOverlay}>
          <View style={styles.infoRow}>
            <Icon name="speedometer" size={wp('4%')} color={Colors.primary} />
            <Text style={styles.infoText}>{currentLocation.speed || 0} km/h</Text>
          </View>
          <View style={styles.infoRow}>
            <Icon name="navigation" size={wp('4%')} color={Colors.primary} />
            <Text style={styles.infoText}>{currentLocation.heading || 0}°</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.grayLightest },
  map: { ...StyleSheet.absoluteFillObject },
  centered: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: {
    marginTop: 12,
    color: Colors.gray,
    fontSize: wp('3.5%'),
    fontWeight: '500'
  },
  emptyTitle: {
    color: Colors.black,
    fontSize: wp('4.2%'),
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center'
  },
  emptyText: {
    color: Colors.gray,
    fontSize: wp('3.4%'),
    fontWeight: '500',
    marginTop: 6,
    textAlign: 'center'
  },
  originMarker: {
    backgroundColor: Colors.success,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.white
  },
  destMarker: {
    backgroundColor: Colors.error,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.white
  },
  vehicleMarker: {
    backgroundColor: Colors.white,
    padding: 8,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: Colors.primary,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5
  },
  infoOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 12,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  infoText: {
    color: Colors.black,
    fontSize: wp('3.5%'),
    fontWeight: '600'
  }
});

export default LiveMap;

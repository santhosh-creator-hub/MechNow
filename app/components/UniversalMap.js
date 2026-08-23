import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { COLORS } from '../utils/theme';

export const UniversalMarker = ({ coordinate, children }) => (
  <Marker coordinate={coordinate}>
    {children}
  </Marker>
);

export const UniversalPolyline = ({ coordinates, strokeColor, strokeWidth, lineDashPattern }) => (
  <Polyline
    coordinates={coordinates}
    strokeColor={strokeColor}
    strokeWidth={strokeWidth}
    lineDashPattern={lineDashPattern}
  />
);

const UniversalMap = React.forwardRef(({ 
  style, 
  initialRegion, 
  region, 
  showsUserLocation,
  children 
}, ref) => {
  return (
    <MapView
      ref={ref}
      style={style || StyleSheet.absoluteFillObject}
      provider={PROVIDER_GOOGLE}
      initialRegion={initialRegion}
      region={region}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton={false}
    >
      {children}
    </MapView>
  );
});

export default UniversalMap;

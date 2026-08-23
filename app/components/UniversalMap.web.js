import React, { useRef, useEffect, useImperativeHandle, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import CONFIG from '../utils/config';

// Use mapboxgl loaded from CDN (window.mapboxgl)
const getMapbox = () => window.mapboxgl;

// ========== MARKER ==========
export const UniversalMarker = ({ coordinate, children }) => {
  const markerRef = useRef(null);
  const elRef = useRef(null);
  const mapCtx = React.useContext(MapContext);

  useEffect(() => {
    const mapboxgl = getMapbox();
    if (!mapboxgl || !mapCtx.map || !coordinate) return;

    // Create a DOM element for the marker
    const el = document.createElement('div');
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    elRef.current = el;

    const marker = new mapboxgl.Marker({ element: el })
      .setLngLat([coordinate.longitude, coordinate.latitude])
      .addTo(mapCtx.map);

    markerRef.current = marker;

    return () => {
      marker.remove();
    };
  }, [mapCtx.map, coordinate?.latitude, coordinate?.longitude]);

  // Update position if coordinate changes
  useEffect(() => {
    if (markerRef.current && coordinate) {
      markerRef.current.setLngLat([coordinate.longitude, coordinate.latitude]);
    }
  }, [coordinate?.latitude, coordinate?.longitude]);

  // Render React children into the marker DOM element
  if (!elRef.current) return null;

  // We use a portal-like approach: render children offscreen, then move to marker
  return null; // Markers are managed imperatively via mapbox-gl
};

// ========== POLYLINE ==========
export const UniversalPolyline = ({ coordinates, strokeColor = '#FF6B00', strokeWidth = 3, lineDashPattern }) => {
  const mapCtx = React.useContext(MapContext);
  const idRef = useRef('route-' + Math.random().toString(36).substr(2, 9));

  useEffect(() => {
    if (!mapCtx.map || !coordinates || coordinates.length < 2) return;

    const map = mapCtx.map;
    const id = idRef.current;

    const addLine = () => {
      if (map.getSource(id)) {
        map.getSource(id).setData({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coordinates.map(c => [c.longitude, c.latitude]) }
        });
      } else {
        map.addSource(id, {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: coordinates.map(c => [c.longitude, c.latitude]) }
          }
        });
        map.addLayer({
          id,
          type: 'line',
          source: id,
          paint: {
            'line-color': strokeColor,
            'line-width': strokeWidth,
            ...(lineDashPattern ? { 'line-dasharray': [2, 2] } : {})
          }
        });
      }
    };

    if (map.isStyleLoaded()) {
      addLine();
    } else {
      map.on('style.load', addLine);
    }

    return () => {
      try {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      } catch (e) {}
    };
  }, [mapCtx.map, coordinates]);

  return null;
};

// ========== MAP CONTEXT ==========
const MapContext = React.createContext({ map: null });

// ========== MAIN MAP COMPONENT ==========
const UniversalMap = React.forwardRef(({
  style,
  initialRegion,
  region,
  showsUserLocation,
  children
}, ref) => {
  const containerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);

  const getCenter = (r) => [
    r?.longitude || CONFIG.DEFAULT_REGION.longitude,
    r?.latitude || CONFIG.DEFAULT_REGION.latitude
  ];

  const getZoom = (r) => {
    if (!r || !r.latitudeDelta) return 13;
    return Math.round(Math.log2(360 / r.latitudeDelta));
  };

  useEffect(() => {
    let retryTimer;
    let disposed = false;

    const createMap = () => {
      const mapboxgl = getMapbox();
      if (disposed) return;
      if (!mapboxgl || !containerRef.current) {
        retryTimer = window.setTimeout(createMap, 100);
        return;
      }

      mapboxgl.accessToken = CONFIG.MAPBOX_TOKEN;

      const r = initialRegion || region || CONFIG.DEFAULT_REGION;

      const map = new mapboxgl.Map({
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: getCenter(r),
        zoom: getZoom(r),
      });

      map.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

      map.on('load', () => {
        mapInstanceRef.current = map;
        map.resize();
        setMapReady(true);
      });

      map.on('error', (event) => {
        console.error('Mapbox map error:', event.error || event);
      });

      mapInstanceRef.current = map;
    };

    createMap();

    return () => {
      disposed = true;
      window.clearTimeout(retryTimer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      setMapReady(false);
    };
  }, []);

  // Handle region prop changes
  useEffect(() => {
    if (mapInstanceRef.current && region) {
      mapInstanceRef.current.flyTo({
        center: getCenter(region),
        zoom: getZoom(region),
        duration: 1000
      });
    }
  }, [region?.latitude, region?.longitude]);

  useImperativeHandle(ref, () => ({
    animateToRegion: (r, duration = 1000) => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo({
          center: [r.longitude, r.latitude],
          zoom: getZoom(r),
          duration
        });
      }
    }
  }));

  // Add user location marker using emoji
  useEffect(() => {
    const mapboxgl = getMapbox();
    if (!mapboxgl || !mapInstanceRef.current || !showsUserLocation) return;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const el = document.createElement('div');
        el.innerHTML = '🔵';
        el.style.fontSize = '16px';
        el.style.cursor = 'pointer';

        new mapboxgl.Marker({ element: el })
          .setLngLat([pos.coords.longitude, pos.coords.latitude])
          .addTo(mapInstanceRef.current);
      }, () => {}, { enableHighAccuracy: true });
    }
  }, [mapReady, showsUserLocation]);

  return (
    <View style={style || StyleSheet.absoluteFillObject}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {mapReady && (
        <MapContext.Provider value={{ map: mapInstanceRef.current }}>
          {children}
        </MapContext.Provider>
      )}
    </View>
  );
});

export default UniversalMap;

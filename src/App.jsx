import Map, { Marker, Source, Layer } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useRef, useState } from "react";

function App() {
  const mapRef = useRef(null);
  const [viewState, setViewState] = useState({
    longitude: -60,
    latitude: -31,
    zoom: 5,
    pitch: 60,
    bearing: 0,
  });

  const [marker, setMarker] = useState([]);
  const [address, setAddress] = useState(null);
  const [query, setQuery] = useState("");
  const [accuracy, setAccuracy] = useState(null);
  const [tracking, setTracking] = useState(false);
  const watchId = useRef(null);
  const [route, setRoute] = useState([]);
  const [mapReady, setMapReady] = useState(false);

  const flyToLocation = (lng, lat, zoom = 17) => {
    mapRef.current?.flyTo({
      center: [lng, lat],
      zoom,
      speed: 1.2,
      curve: 1.8,
      essential: true,
    });
    setViewState((prev) => ({
      ...prev,
      longitude: lng,
      latitude: lat,
      zoom,
    }));
  };
  const getAddress = async (lng, lat) => {
    try {
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}`,
      );
      const data = await res.json();
      setAddress(data.features[0]?.place_name || "Direccion no Encontrada");
    } catch (error) {
      console.error("Error Ceocoding:", error);
    }
  };
  useEffect(() => {
    if (!navigator.geolocation) {
      console.log("Geolocalizacion no soportada");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        flyToLocation(lng, lat, 16);
        setMarker([{ latitude: lat, longitude: lng }]);
        getAddress(lng, lat);
      },
      (error) => {
        console.log("Permiso denegado", error);
      },
    );
  }, []);
  const searchPlace = async () => {
    if (!query) return;
    try {
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}&limit=1`,
      );
      const data = await res.json();
      const place = data.features[0];

      if (!place) return;

      const [lng, lat] = place.center;
      flyToLocation(lng, lat, 16);

      setMarker((prev) => [...prev, { latitude: lat, longitude: lng }]);
      setAddress(place.place_name);
      setQuery("");
    } catch (err) {
      console.error(err);
    }
  };
  const goToMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocalizacion no soportada");
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const acc = position.coords.flyToLocation(lng, lat, 17);
        setMarker([{ latitude: lat, longitude: lng }]);
        getAddress(lng, lat);
      },
      () => {
        alert("No pudo obtener tu ubicacion");
      },
      { enableHighAccuracy: true },
    );
  };
  const startTracking = () => {
    if (!mapReady) return;

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        //const acc = pos.coords.accuracy;

        mapRef.current?.flyTo({
          center: [lng, lat],
          zoom: 18,
          speed: 1.2,
        });
        setMarker([{ latitude: lat, longitude: lng }]);
      },
      (err) => console.log(err),
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 5000,
      },
    );
  };
  const stopTracing = () => {
    navigator.geolocation.clearWatch(watchId.current);
  };

  const handleMapClik = (e) => {
    const lng = e.lngLat.lng;
    const lat = e.lngLat.lat;

    mapRef.current?.flyTo({
      center: [lng, lat],
      zoom: 17,
      speed: 1.2,
      curve: 1.8,
      essential: true,
    });
    setViewState((prev) => ({
      ...prev,
      longitude: lng,
      latitude: lat,
      zoom: 17,
    }));
    setMarker((prev) => [...prev, { latitude: lat, longitude: lng }]);
    getAddress(lng, lat);
  };
  const accuracyGeoJSON =
    accuracy && marker.length
      ? {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [marker[0].longitude, marker[0].latitude],
          },
          properties: {
            accuracy,
          },
        }
      : null;
  useEffect(() => {
    return () => {
      if (watchId.current != null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  const routeGeoJSON =
    route.length > 1
      ? {
          type: "feature",
          geometry: {
            type: "LineString",
            coordinates: route,
          },
        }
      : null;

  return (
    <div style={{ position: "relative", width: "100%", height: "100vh" }}>
      <div
        style={{
          position: "absolute",
          top: 20,
          left: 20,
          display: "flex",
          gap: 8,
          zIndex: 1,
        }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar Direccion..."
          style={{
            padding: "10px",
            borderRadius: 8,
            border: "1px solid #ccc",
            width: 220,
          }}
          onKeyDown={(e) => e.key === "Enter" && searchPlace()}
        />
        <button
          onClick={searchPlace}
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            Border: "none",
            background: "#1976d2",
            color: "white",
            cursor: "pointer",
          }}
        >
          Buscar
        </button>
      </div>
      <Map
        ref={mapRef}
        onLoad={() => setMapReady(true)}
        mapboxAccessToken={import.meta.env.VITE_MAPBOX_TOKEN}
        {...viewState}
        onMove={(e) => setViewState(e.viewState)}
        onClick={handleMapClik}
        style={{ width: "100%", height: "100vh" }}
        mapStyle="mapbox://styles/mapbox/standard"
      >
        {accuracyGeoJSON && (
          <Source
            id="accuracy-circle"
            type="geojson"
            data={accuracyGeoJSON}
          >
            <Layer
              id="accuracy"
              type="circle"
              source="accuracy-circle"
              paint={{
                "circles-radius": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  0,
                  0,
                  20,
                  accuracy,
                ],
                "circle-color": "#3b82f6",
                "circle-opacity": 0.25,
              }}
            />
          </Source>
        )}
        {routeGeoJSON && (
          <Source>
            <Layer
              id="route-line"
              type="line"
              paint={{
                "line-color": "#1a73e8",
                "line-width": 6,
                "line-opacity": 0.9,
              }}
              layout={{
                "line-cap": "round",
                "line-join": "round",
              }}
            ></Layer>
          </Source>
        )}
        {marker.map((m, i) => (
          <Marker
            key={i}
            latitude={m.latitude}
            longitude={m.longitude}
          >
            <div
              style={{
                width: 18,
                height: 18,
                background: "#1a73e8",
                borderRadius: "50%",
                border: "3px solid white",
                boxShadow: "0 0 10px rgba(0,0,0,0.4)",
              }}
            />
          </Marker>
        ))}
        <button
          onClick={tracking ? stopTracing : startTracking}
          style={{
            position: "absolute",
            bottom: 190,
            right: 20,
            width: 55,
            height: 55,
            borderRadius: "50%",
            border: "none",
            background: tracking ? "#e53935" : "#1a73e8",
            color: "white",
            fontSize: 22,
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(0,0,0,0.3)",
          }}
        >
          {tracking ? "■" : "▶"}
        </button>
      </Map>
      {address && (
        <div
          style={{
            position: "absolute",
            bottom: 20,
            left: 20,
            background: "white",
            padding: "12px 16px",
            borderRadius: 12,
            boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
            fontFamily: "sans-serif",
            maxWidth: "300px",
          }}
        >
          <strong>Ubicacion:</strong> <br />
          {address}
        </div>
      )}
      <button
        onClick={goToMyLocation}
        style={{
          position: "absolute",
          bottom: 120,
          right: 20,
          width: 55,
          height: 55,
          borderRadius: "50%",
          border: "none",
          background: "white",
          boxShadow: "0 4px 14px rgba(0.0.0.0.3)",
          fontSize: 26,
          cursor: "pointer",
        }}
      >
        📍
      </button>
    </div>
  );
}
export default App;

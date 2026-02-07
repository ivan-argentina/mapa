import Map, { Marker } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import {  useEffect, useRef, useState } from "react";


function App() {
  
  const mapRef = useRef(null)
  const [viewState] = useState({
    longitude: -60.4167,
    latitude: -30.3833,
    zoom:12,
    pitch:60,
    bearing: 0
  })

  const [marker, setMarker] = useState([])
  const [address, setAddress] = useState(null)
  const [query, setQuery] = useState('')

  
  useEffect(() =>{
    setMarker([
      {latitude: -30.3833, longitude: -60.4167}
    ])
  },[])

  const getAddress = async (lng,lat)=>{
    try {
      const res = await fetch(
         `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}`
      )
      const data = await res.json()
      setAddress(data.features[0]?.place_name || 'Direccion no Encontrada')
    }catch(error){
      console.error('Error Ceocoding:', error)
    }
  }

  const searchPlace = async() => {
    if(!query)return
    try {
      const res= await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${import.meta.env.VITE_MAPBOX_TOKEN}&limit=1`
      )
      const data = await res.json()
      const place = data.feature[0]
      if(!place) return ;
      const [lng, lat];
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom:16,
        speed: 1.2,
        curve: 1.8,
        essential: true
      })

    }
  }

  const handleMapClik = (e) => {
        const lng = e.lngLat.lng;
        const lat = e.lngLat.lat;
       console.log("Click:", lat, lng);
        mapRef.current.flyTo({
         center:[lng, lat],
         zoom: 17,
         speed: 1.2,
         curve: 1.8,
         essential: true
        })
        
      setMarker((prev) =>[...prev, {latitude: lat, longitude: lng}])
      getAddress(lng, lat)
  } 
   
  return (
    <div style={{position:'relative'}}>
    <Map
      ref={mapRef}
      mapboxAccessToken={import.meta.env.VITE_MAPBOX_TOKEN}
      initialViewState={viewState }
      onClick={handleMapClik}
      style={{ width: "100%", height: "100vh" }}
      mapStyle="mapbox://styles/mapbox/standard"
    >
      {marker.map((m,i) =>(
        <Marker
          key={i}
          latitude={m.latitude}
          longitude={m.longitude}
        />
      ))}
    </Map>
    {address &&(
      <div style={{
        position: 'absolute',
        bottom: 20,
        left: 20,
        background: 'white',
        padding: '12px 16px',
        borderRadius: 12,
        boxShadow: '0 6px 18px rgba(0,0,0,0.25)',
        fontFamily: 'sans-serif',
        maxWidth: '300px'
      }}>
         <strong>Ubicacion:</strong> <br/>
         {address}
      </div>
    )}
    </div>
  );
}
export default App

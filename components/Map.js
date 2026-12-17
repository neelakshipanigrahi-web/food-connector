'use client'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const icon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
})

export default function ListingsMap({ listings, myPos }) {
  const center = myPos
    ? [myPos.lat, myPos.lng]
    : listings[0]
    ? [listings[0].lat, listings[0].lng]
    : [20.5937, 78.9629]

  return (
    <MapContainer
      key={center.join(',')}
      center={center}
      zoom={13}
      style={{ height: '320px', width: '100%' }}
      className="rounded-2xl shadow z-0"
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {myPos && (
        <Marker position={[myPos.lat, myPos.lng]} icon={icon}>
          <Popup>You are here</Popup>
        </Marker>
      )}
      {listings.map((l) => (
        <Marker key={l.id} position={[l.lat, l.lng]} icon={icon}>
          <Popup>
            <b>{l.title}</b>
            <br />
            {l.quantity} meals
            <br />
            {l.address}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
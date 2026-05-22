import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix pour les icônes Leaflet par défaut dans React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function InterventionMap({ lat, lng, address }) {
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  if (!lat || !lng || isNaN(parsedLat) || isNaN(parsedLng)) {
    return <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px', textAlign: 'center', fontSize: '13px', color: '#888' }}>Aucune donnée de localisation GPS valide disponible.</div>;
  }

  const position = [parsedLat, parsedLng];

  return (
    <div style={{ height: '250px', width: '100%', borderRadius: '12px', overflow: 'hidden', border: '1px solid #e8ecf4' }}>
      <MapContainer center={position} zoom={18} maxZoom={22} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxZoom={22}
          maxNativeZoom={18}
        />
        <Marker position={position}>
          <Popup>
            {address || "Lieu de l'intervention"}
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

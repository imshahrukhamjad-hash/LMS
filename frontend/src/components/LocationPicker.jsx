import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search, MapPin, Loader2, Navigation } from 'lucide-react';

// Fix for default marker icons in React/Vite
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

// Component to handle map centering
const ChangeView = ({ center }) => {
    const map = useMap();
    map.setView(center, 15);
    return null;
};

const LocationPicker = ({ onLocationSelect, initialLocation }) => {
    const [position, setPosition] = useState(initialLocation || { lat: 24.8607, lng: 67.0011 }); // Default Karachi
    const [address, setAddress] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        if (initialLocation) {
            setPosition(initialLocation);
        }
    }, [initialLocation]);

    const MapEvents = () => {
        useMapEvents({
            click(e) {
                const { lat, lng } = e.latlng;
                setPosition({ lat, lng });
                reverseGeocode(lat, lng);
            },
        });
        return position ? <Marker position={[position.lat, position.lng]} /> : null;
    };

    const reverseGeocode = async (lat, lng) => {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
            const data = await response.json();
            const addr = data.display_name || 'Selected Location';
            setAddress(addr);
            onLocationSelect({ lat, lng, address: addr });
        } catch (error) {
            console.error('Geocoding error:', error);
            onLocationSelect({ lat, lng, address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}` });
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        
        setSearching(true);
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`);
            const data = await response.json();
            setSearchResults(data);
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setSearching(false);
        }
    };

    const selectSearchResult = (result) => {
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        const addr = result.display_name;
        
        setPosition({ lat, lng });
        setAddress(addr);
        onLocationSelect({ lat, lng, address: addr });
        setSearchResults([]);
        setSearchQuery('');
    };

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative group">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSearch(e);
                        }
                    }}
                    placeholder="Search for an address or city..."
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-4 pl-12 pr-12 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all"
                />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-500 transition-colors" size={18} />
                <button
                    type="button"
                    onClick={handleSearch}
                    disabled={searching}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-all active:scale-90 disabled:opacity-50"
                >
                    {searching ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
                </button>

                {/* Search Results Dropdown */}
                {searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl z-[1000] overflow-hidden">
                        {searchResults.map((result, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => selectSearchResult(result)}
                                className="w-full text-left px-5 py-4 hover:bg-purple-50 flex items-start gap-3 transition-colors border-b border-gray-50 last:border-0"
                            >
                                <MapPin size={16} className="text-purple-500 mt-0.5 shrink-0" />
                                <span className="text-xs font-semibold text-gray-700 leading-snug">{result.display_name}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Map Area */}
            <div className="h-72 rounded-[2rem] overflow-hidden border-2 border-gray-100 relative z-0 shadow-inner group">
                <MapContainer 
                    center={[position.lat, position.lng]} 
                    zoom={13} 
                    scrollWheelZoom={true}
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <ChangeView center={[position.lat, position.lng]} />
                    <MapEvents />
                </MapContainer>
                
                {/* Visual Overlay for 3D feel */}
                <div className="absolute inset-0 pointer-events-none border-[12px] border-white/10 rounded-[2rem] z-10" />
            </div>

            {/* Address Display */}
            {address && (
                <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-500">
                    <div className="p-2 bg-white rounded-xl shadow-sm">
                        <MapPin size={16} className="text-purple-600" />
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-purple-600 mb-1">Selected Location</p>
                        <p className="text-xs font-bold text-gray-800 leading-relaxed italic">{address}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LocationPicker;

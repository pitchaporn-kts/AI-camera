import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import React, { useMemo, useEffect, useState } from "react";
import Image from "next/image";
import { CameraConfig, VehicleEvent } from "@/hooks/useSocket";
import { getRoute, RoutePoint } from "@/utils/routing";
import RouteStats from "./RouteStats";
import HLSPlayer from "./HLSPlayer";

type LatLng = { lat: number; lng: number };

interface MapViewProps {
  route: LatLng[];
  cameras: CameraConfig[];
  searchResults: VehicleEvent[];
}

export default function MapView({ route, cameras, searchResults }: MapViewProps) {
  const [vehicleRoutes, setVehicleRoutes] = useState<{ [plateText: string]: { events: VehicleEvent[], path: LatLng[], color: string, roadRoute?: RoutePoint[] } }>({});
  const [routeLoading, setRouteLoading] = useState<{ [plateText: string]: boolean }>({});
  // เพิ่ม state สำหรับค้นหากล้อง
  const [cameraSearchTerm, setCameraSearchTerm] = useState<string>('');
  const [filteredCameras, setFilteredCameras] = useState<CameraConfig[]>(cameras || []);
  // เพิ่ม ref สำหรับควบคุมแมพ
  const [map, setMap] = useState<L.Map | null>(null);

  // Debug logging
  console.log('MapView rendered with:', {
    cameras: cameras?.length || 0,
    searchResults: searchResults?.length || 0,
    route: route?.length || 0
  });
  console.log('Camera data:', cameras);

  // Filter cameras based on search term
  useEffect(() => {
    if (!cameras) {
      setFilteredCameras([]);
      return;
    }

    if (!cameraSearchTerm.trim()) {
      setFilteredCameras(cameras);
      return;
    }

    const searchLower = cameraSearchTerm.toLowerCase().trim();
    const filtered = cameras.filter(camera => 
      camera.camera_id?.toLowerCase().includes(searchLower)
    );
    setFilteredCameras(filtered);
  }, [cameras, cameraSearchTerm]);

  // Clear search when cameras change
  useEffect(() => {
    setCameraSearchTerm('');
  }, [cameras]);

  // Function to handle Enter key press and navigate to first found camera
  const handleSearchEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filteredCameras.length > 0 && map) {
      const firstCamera = filteredCameras[0];
      if (firstCamera.location_lat && firstCamera.location_lon) {
        // ย้ายแมพไปยังตำแหน่งกล้องแรกที่ค้นเจอ
        map.setView([firstCamera.location_lat, firstCamera.location_lon], 16);
        console.log(`🎯 นำทางไปยังกล้อง: ${firstCamera.camera_id}`);
      }
    }
  };
  
  // Fix default marker icons (avoid 404 for marker images)
  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });

  // สร้าง camera icon แบบง่าย CCTV
  const cameraIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">
        <circle cx="16" cy="16" r="15" fill="#2563EB" stroke="#1E40AF" stroke-width="2"/>
        <rect x="10" y="12" width="12" height="8" rx="2" fill="#FFFFFF"/>
        <circle cx="13" cy="16" r="2" fill="#1E40AF"/>
        <rect x="21" y="15" width="3" height="2" fill="#FFFFFF"/>
        <text x="16" y="26" text-anchor="middle" font-size="6" fill="white" font-family="Arial">CCTV</text>
      </svg>
    `),
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  }), []);

  // สร้าง highlighted camera icon สำหรับกล้องที่ตรงกับการค้นหา
  const highlightedCameraIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="36" height="36">
        <circle cx="16" cy="16" r="15" fill="#EF4444" stroke="#DC2626" stroke-width="2"/>
        <rect x="10" y="12" width="12" height="8" rx="2" fill="#FFFFFF"/>
        <circle cx="13" cy="16" r="2" fill="#DC2626"/>
        <rect x="21" y="15" width="3" height="2" fill="#FFFFFF"/>
        <text x="16" y="26" text-anchor="middle" font-size="6" fill="white" font-family="Arial">CCTV</text>
        <!-- เพิ่มแสงกระพริบ -->
        <circle cx="16" cy="16" r="18" fill="none" stroke="#EF4444" stroke-width="2" opacity="0.6">
          <animate attributeName="r" values="18;22;18" dur="1.5s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.6;0;0.6" dur="1.5s" repeatCount="indefinite"/>
        </circle>
      </svg>
    `),
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  }), []);

  // สร้าง event icon แบบง่าย (รถ)
  const eventIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml;base64,' + btoa(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28">
        <circle cx="16" cy="16" r="15" fill="#DC2626" stroke="#B91C1C" stroke-width="2"/>
        <rect x="8" y="13" width="16" height="6" rx="2" fill="#FFFFFF"/>
        <circle cx="11" cy="20" r="2" fill="#374151"/>
        <circle cx="21" cy="20" r="2" fill="#374151"/>
        <rect x="10" y="14" width="12" height="3" rx="1" fill="#60A5FA"/>
        <text x="16" y="10" text-anchor="middle" font-size="6" fill="white" font-family="Arial">CAR</text>
      </svg>
    `),
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  }), []);

  // สร้าง custom vehicle icon ถ้ามีรูปรถ
  const createVehicleIcon = useMemo(() => {
    return (imageUrl?: string) => {
      if (imageUrl) {
        // ถ้ามีรูปรถให้ใช้รูปจริง
        return new L.Icon({
          iconUrl: imageUrl,
          iconSize: [40, 30],
          iconAnchor: [20, 30],
          popupAnchor: [0, -30],
          className: 'vehicle-image-marker'
        });
      }
      // ถ้าไม่มีรูปใช้ icon default
      return eventIcon;
    };
  }, [eventIcon]);

  // สร้าง start/end point icons สำหรับเส้นทางรถ
  const startIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28">
        <circle cx="16" cy="16" r="14" fill="#10B981" stroke="#065F46" stroke-width="2"/>
        <text x="16" y="12" text-anchor="middle" font-size="8" fill="white" font-weight="bold">START</text>
        <text x="16" y="22" text-anchor="middle" font-size="12" fill="white">🚩</text>
      </svg>
    `),
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  }), []);

  const endIcon = useMemo(() => new L.Icon({
    iconUrl: 'data:image/svg+xml,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28">
        <circle cx="16" cy="16" r="14" fill="#DC2626" stroke="#B91C1C" stroke-width="2"/>
        <text x="16" y="12" text-anchor="middle" font-size="8" fill="white" font-weight="bold">END</text>
        <text x="16" y="22" text-anchor="middle" font-size="12" fill="white">🏁</text>
      </svg>
    `),
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  }), []);

  const center = useMemo<LatLng>(() => {
    // ถ้ามีผลการค้นหา ให้ใช้ตำแหน่งแรก
    if (searchResults && Array.isArray(searchResults) && searchResults.length > 0) {
      const firstResult = searchResults[0];
      if (firstResult && 
          typeof firstResult.location_lat === 'number' && 
          typeof firstResult.location_lon === 'number') {
        return { lat: firstResult.location_lat, lng: firstResult.location_lon };
      }
    }
    
    // ถ้ามี route ให้ใช้จุดแรกของ route
    if (route && Array.isArray(route) && route.length > 0) {
      const firstRoute = route[0];
      if (firstRoute && typeof firstRoute.lat === 'number' && typeof firstRoute.lng === 'number') {
        return firstRoute;
      }
    }
    
    // ถ้ามีกล้อง ให้ใช้ตำแหน่งกล้องแรก
    if (cameras && Array.isArray(cameras) && cameras.length > 0) {
      const firstCamera = cameras[0];
      if (firstCamera && 
          typeof firstCamera.location_lat === 'number' && 
          typeof firstCamera.location_lon === 'number') {
        return { lat: firstCamera.location_lat, lng: firstCamera.location_lon };
      }
    }
    
    // fallback เป็น Bangkok
    return { lat: 13.7563, lng: 100.5018 };
  }, [route, cameras, searchResults]);

  const polylinePositions = useMemo(() => route || [], [route]);

  // จัดกลุ่มผลการค้นหาตามทะเบียนรถและสร้างเส้นทาง
  useEffect(() => {
    if (!searchResults || !Array.isArray(searchResults) || searchResults.length === 0) {
      setVehicleRoutes({});
      return;
    }
    
    const routesByPlate: { [plateText: string]: VehicleEvent[] } = {};
    
    // จัดกลุ่มตามทะเบียน
    searchResults.forEach(result => {
      if (result && 
          result.plate_text && 
          typeof result.location_lat === 'number' && 
          typeof result.location_lon === 'number' &&
          result.location_lat != null && 
          result.location_lon != null) {
        
        const plate = result.plate_text.trim();
        if (!routesByPlate[plate]) {
          routesByPlate[plate] = [];
        }
        routesByPlate[plate].push(result);
      }
    });
    
    // เรียงลำดับตามเวลาและสร้างเส้นทาง
    const routes: { [plateText: string]: { events: VehicleEvent[], path: LatLng[], color: string, roadRoute?: RoutePoint[] } } = {};
    const colors = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#06B6D4', '#F97316'];
    let colorIndex = 0;
    
    Object.keys(routesByPlate).forEach(plate => {
      const events = routesByPlate[plate].sort((a, b) => {
        const timeA = a.captured_at_local ? new Date(a.captured_at_local).getTime() : 0;
        const timeB = b.captured_at_local ? new Date(b.captured_at_local).getTime() : 0;
        return timeA - timeB;
      });
      
      if (events.length > 1) { // เฉพาะรถที่มีมากกว่า 1 จุด
        const path = events.map(event => ({ 
          lat: event.location_lat!, 
          lng: event.location_lon! 
        }));
        
        routes[plate] = {
          events,
          path,
          color: colors[colorIndex % colors.length]
        };
        colorIndex++;
      }
    });
    
    setVehicleRoutes(routes);
    
    // สร้างเส้นทางตามถนนจริงสำหรับแต่ละรถ
    Object.keys(routes).forEach(async (plate) => {
      const routeData = routes[plate];
      if (routeData.path.length >= 2) {
        setRouteLoading(prev => ({ ...prev, [plate]: true }));
        
        try {
          // ใช้เฉพาะจุดแรกและจุดสุดท้าย เพื่อลดความซับซ้อน
          const startPoint = routeData.path[0];
          const endPoint = routeData.path[routeData.path.length - 1];
          
          const roadRoute = await getRoute([startPoint, endPoint]);
          
          if (roadRoute && roadRoute.coordinates.length > 2) {
            setVehicleRoutes(prev => ({
              ...prev,
              [plate]: {
                ...prev[plate],
                roadRoute: roadRoute.coordinates
              }
            }));
            console.log(`✅ สร้างเส้นทางตามถนนสำหรับรถ ${plate} สำเร็จ (${roadRoute.coordinates.length} จุด, ${(roadRoute.distance/1000).toFixed(2)} กม.)`);
          } else {
            console.log(`⚠️  ไม่สามารถสร้างเส้นทางตามถนนสำหรับรถ ${plate} ได้ ใช้เส้นตรงแทน`);
          }
        } catch (error) {
          console.error(`❌ เกิดข้อผิดพลาดในการสร้างเส้นทางสำหรับรถ ${plate}:`, error);
        } finally {
          setRouteLoading(prev => ({ ...prev, [plate]: false }));
        }
      }
    });
  }, [searchResults]);

  // สร้างจุดสำหรับผลการค้นหาที่มีตำแหน่ง
  const searchResultPositions = useMemo(() => {
    if (!searchResults || !Array.isArray(searchResults)) return [];
    return searchResults.filter(result => 
      result && 
      typeof result.location_lat === 'number' && 
      typeof result.location_lon === 'number' &&
      result.location_lat != null && 
      result.location_lon != null
    );
  }, [searchResults]);

  return (
    <div className="relative w-full h-full">
      {/* Camera Search Box */}
      <div className="absolute top-4 right-4 z-[1000] bg-white rounded-lg shadow-lg p-3 min-w-[280px]">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-medium text-black">🔍 ค้นหากล้อง:</span>
          {cameraSearchTerm && (
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
              {filteredCameras.length} / {cameras?.length || 0}
            </span>
          )}
        </div>
        <div className="relative">
          <input
            type="text"
            value={cameraSearchTerm}
            onChange={(e) => setCameraSearchTerm(e.target.value)}
            onKeyDown={handleSearchEnter}
            placeholder="พิมพ์ Camera ID เพื่อค้นหา... (กด Enter เพื่อไป)"
            className="w-full px-3 py-2 text-sm text-black border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-500"
          />
          {cameraSearchTerm && (
            <button
              onClick={() => setCameraSearchTerm('')}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
        {cameraSearchTerm && filteredCameras.length === 0 && (
          <p className="text-xs text-red-500 mt-1">ไม่พบกล้องที่ตรงกับการค้นหา</p>
        )}
        {cameraSearchTerm && filteredCameras.length > 0 && (
          <div className="mt-2 max-h-32 overflow-y-auto">
            {filteredCameras.slice(0, 5).map((camera, idx) => (
              <div key={idx} className="text-xs text-black py-1 border-b border-gray-100 last:border-b-0">
                📹 {camera.camera_id}
              </div>
            ))}
            {filteredCameras.length > 5 && (
              <div className="text-xs text-black py-1">และอีก {filteredCameras.length - 5} กล้อง...</div>
            )}
          </div>
        )}
      </div>

      <MapContainer 
        center={[center.lat, center.lng]} 
        zoom={12} 
        className="w-full h-full"
        ref={setMap}
      >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      {/* แสดง route polyline */}
      {polylinePositions.length > 1 && (
        <Polyline 
          positions={polylinePositions.map((p) => [p.lat, p.lng])} 
          pathOptions={{ color: "#3b82f6", weight: 4 }} 
        />
      )}
      
      {/* แสดงเส้นทางของรถแต่ละคัน (ตามทะเบียน) */}
      {Object.keys(vehicleRoutes).map(plateText => {
        const route = vehicleRoutes[plateText];
        const isLoading = routeLoading[plateText];
        
        // ใช้เส้นทางตามถนนถ้ามี ถ้าไม่มีใช้เส้นตรงระหว่างจุด
        const pathToShow = route.roadRoute && route.roadRoute.length > 2 
          ? route.roadRoute.map(p => [p.lat, p.lng] as [number, number])
          : route.path.map(p => [p.lat, p.lng] as [number, number]);
        
        if (pathToShow.length > 1) {
          return (
            <Polyline
              key={`vehicle-route-${plateText}`}
              positions={pathToShow}
              pathOptions={{
                color: route.color,
                weight: route.roadRoute ? 4 : 3, // เส้นหนาขึ้นถ้าเป็นเส้นทางตามถนน
                opacity: isLoading ? 0.5 : 0.8,
                dashArray: route.roadRoute ? undefined : '5, 10' // เส้นประไม่ใช่เส้นทางตามถนน
              }}
            />
          );
        }
        return null;
      })}
      
      {/* แสดงจุดเริ่มต้นและสิ้นสุดของเส้นทางรถแต่ละคัน */}
      {Object.keys(vehicleRoutes).map(plateText => {
        const route = vehicleRoutes[plateText];
        if (route.events.length > 1) {
          const startEvent = route.events[0];
          const endEvent = route.events[route.events.length - 1];
          
          return (
            <React.Fragment key={`route-endpoints-${plateText}`}>
              {/* จุดเริ่มต้น */}
              <Marker 
                position={[startEvent.location_lat!, startEvent.location_lon!]}
                icon={startIcon}
              >
                <Popup>
                  <div className="p-2">
                    <h3 className="font-semibold text-green-600 text-sm mb-2">จุดเริ่มต้นเส้นทาง</h3>
                    <p><strong>ทะเบียน:</strong> <span className="font-mono text-blue-600">{plateText}</span></p>
                    <p><strong>เวลาเริ่ม:</strong> {new Date(startEvent.captured_at_local!).toLocaleString('th-TH')}</p>
                    <p><strong>กล้อง:</strong> {startEvent.camera_id}</p>
                  </div>
                </Popup>
              </Marker>
              
              {/* จุดสิ้นสุด */}
              <Marker 
                position={[endEvent.location_lat!, endEvent.location_lon!]}
                icon={endIcon}
              >
                <Popup>
                  <div className="p-2">
                    <h3 className="font-semibold text-red-600 text-sm mb-2">🏁 จุดสิ้นสุดเส้นทาง</h3>
                    <p><strong>ทะเบียน:</strong> <span className="font-mono text-blue-600">{plateText}</span></p>
                    <p><strong>เวลาสิ้นสุด:</strong> {new Date(endEvent.captured_at_local!).toLocaleString('th-TH')}</p>
                    <p><strong>กล้อง:</strong> {endEvent.camera_id}</p>
                    <div className="mt-2 p-2 bg-gray-50 rounded">
                      <p className="text-xs text-gray-600">
                        📊 ระยะเวลารวม: {Math.round((new Date(endEvent.captured_at_local!).getTime() - new Date(startEvent.captured_at_local!).getTime()) / (1000 * 60))} นาที
                      </p>
                      <p className="text-xs text-gray-600">
                        📍 จำนวนจุดที่พบ: {route.events.length} จุด
                      </p>
                    </div>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        }
        return null;
      })}

      {/* แสดงหมุดกล้อง */}
      {cameras && cameras.length > 0 && cameras.map((camera, i) => {
        if (!camera.location_lat || !camera.location_lon) return null;
        
        // ตรวจสอบว่ากล้องนี้ตรงกับการค้นหาหรือไม่
        const isHighlighted = cameraSearchTerm.trim() && 
          camera.camera_id?.toLowerCase().includes(cameraSearchTerm.toLowerCase().trim());
        
        return (
          <Marker 
            key={`camera-${camera.camera_id}-${i}`} 
            position={[camera.location_lat, camera.location_lon]}
            icon={isHighlighted ? highlightedCameraIcon : cameraIcon}
          >
            <Popup>
              <div className="p-3 min-w-[200px]">
                <h3 className="font-semibold text-blue-600 text-lg mb-2 flex items-center">
                  📹 กล้องวงจรปิด
                  {isHighlighted && (
                    <span className="ml-2 px-2 py-1 bg-red-500 text-white text-xs rounded animate-pulse">
                      ผลการค้นหา
                    </span>
                  )}
                </h3>
                <div className="space-y-1 text-sm">
                  <p><strong className="text-gray-700">ID:</strong> <span className="font-mono text-blue-600">{camera.camera_id}</span></p>
                    <div className="mb-3">
                      {camera.source && (
                      <div className="relative bg-black rounded-lg overflow-hidden">
                        {/* สำหรับไฟล์วิดีโอ (.mp4, .avi, etc.) */}
                        {camera.source.includes('.mp4') || camera.source.includes('.avi') || camera.source.includes('/video/') ? (
                          <div className="aspect-video relative">
                            <video
                              className="w-full h-full object-cover rounded"
                              autoPlay
                              muted
                              loop
                              playsInline
                              controls
                              onError={(e) => {
                                console.error('Video file error:', camera.source);
                                const target = e.target as HTMLVideoElement;
                                target.style.display = 'none';
                                // แสดงข้อความ error แทน
                                const errorDiv = target.nextElementSibling as HTMLDivElement;
                                if (errorDiv) errorDiv.style.display = 'flex';
                              }}
                            >
                              <source src={camera.source} type="video/mp4" />
                            </video>
                            {/* Error fallback */}
                            <div 
                              className="absolute inset-0 bg-gray-800 flex items-center justify-center text-white text-center" 
                              style={{ display: 'none' }}
                            >
                              <div>
                                <div className="text-2xl mb-2">📹</div>
                                <p className="text-sm">ไฟล์วิดีโอไม่พบ</p>
                                <p className="text-xs text-gray-400 mt-1">Camera {camera.camera_id}</p>
                                <p className="text-xs text-gray-400 break-all mt-2">{camera.source}</p>
                              </div>
                            </div>
                          </div>
                        ) : camera.source.includes('rtsp://') ? (
                          /* สำหรับ RTSP */
                          <div className="aspect-video bg-gray-900 flex items-center justify-center text-white text-sm">
                            <div className="text-center">
                              {/* <div className="animate-pulse mb-2 text-red-500">🔴 LIVE</div> */}
                              <p>RTSP Stream</p>
                              <p className="text-xs text-gray-400 mt-1">Camera {camera.camera_id}</p>
                              <p className="text-xs text-yellow-400 mt-2">⚠️ ต้องมี WebRTC Gateway</p>
                              {/* ลองใช้ HLS แทน */}
                              <video
                                className="w-full h-full object-cover mt-2"
                                autoPlay
                                muted
                                playsInline
                                onError={() => console.error('RTSP stream error:', camera.source)}
                                style={{ display: 'none' }}
                              >
                                <source src={`/api/stream/hls/${camera.camera_id}.m3u8`} type="application/x-mpegURL" />
                              </video>
                            </div>
                          </div>
                        ) : camera.source.includes('http') && (camera.source.includes('.m3u8') || camera.source.includes('playlist')) ? (
                          /* สำหรับ HLS Stream */
                          <HLSPlayer src={camera.source} camera_id={camera.camera_id} />
                        ) : camera.source.includes('http') ? (
                          /* สำหรับ HTTP Image/MJPEG */
                          <div className="aspect-video relative">
                            <Image 
                              src={camera.source}
                              alt={`Camera ${camera.camera_id} Live Stream`}
                              fill
                              className="object-cover rounded"
                              onError={(e) => {
                                console.error('HTTP stream error:', camera.source);
                                // Handle error by hiding the image
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                              }}
                              onLoad={() => console.log('HTTP stream loaded:', camera.source)}
                            />
                            <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-bold animate-pulse">
                              🔴 LIVE
                            </div>
                          </div>
                        ) : (
                          /* Source ไม่รู้จัก */
                          <div className="aspect-video bg-gray-800 flex items-center justify-center text-white text-center">
                            <div>
                              <div className="text-2xl mb-2">❓</div>
                              <p className="text-sm">รูปแบบไฟล์ไม่รองรับ</p>
                              <p className="text-xs text-gray-400 mt-1">Camera {camera.camera_id}</p>
                              <p className="text-xs text-gray-400 break-all mt-2 max-w-[200px]">{camera.source}</p>
                            </div>
                          </div>
                        )}

                        {/* ปุ่มควบคุมเพิ่มเติม */}
                        {/* <div className="absolute bottom-2 right-2 flex gap-1">
                          <button 
                            className="px-2 py-1 bg-black bg-opacity-70 text-white text-xs rounded hover:bg-opacity-90 transition-opacity"
                            onClick={() => window.open(camera.source, '_blank')}
                            title="เปิดในหน้าใหม่"
                          >
                            🔗
                          </button>
                          <button 
                            className="px-2 py-1 bg-black bg-opacity-70 text-white text-xs rounded hover:bg-opacity-90 transition-opacity"
                            onClick={() => {
                              navigator.clipboard.writeText(camera.source || '');
                              alert('คัดลอก URL แล้ว!');
                            }}
                            title="คัดลอก URL"
                          >
                            📋
                          </button>
                        </div> */}
                      </div>
                    )}
                    </div>
                  <p><strong className="text-gray-700">ตำแหน่ง:</strong></p>
                  <p className="text-xs text-gray-600 ml-2">📍 {camera.location_lat?.toFixed(6)}, {camera.location_lon?.toFixed(6)}</p>
                  {camera.updated_at && (
                    <>
                      <p><strong className="text-gray-700">อัพเดตล่าสุด:</strong></p>
                      <p className="text-xs text-gray-600 ml-2">🕒 {new Date(camera.updated_at).toLocaleString('th-TH')}</p>
                    </>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* แสดงหมุดผลการค้นหา */}
      {searchResultPositions && searchResultPositions.length > 0 && searchResultPositions.map((result, i) => {
        // Type assertion เพื่อให้รองรับ fields เพิ่มเติมจาก backend
        const extendedResult = result as VehicleEvent & { 
          vehicle_image_url?: string; 
          crop_image_url?: string; 
        };
        
        const vehicleIcon = createVehicleIcon(extendedResult.vehicle_image_url);
        const routeInfo = result.plate_text ? vehicleRoutes[result.plate_text.trim()] : null;
        
        return (
          <Marker 
            key={`event-${result.event_id}-${i}`} 
            position={[result.location_lat!, result.location_lon!]}
            icon={vehicleIcon}
          >
            <Popup>
              <div className="p-3 max-w-sm">
                <h3 className="font-semibold text-red-600 text-lg mb-2 flex items-center">
                  🚗 พบยานพาหนะ
                </h3>
                
                {/* แสดงรูปรถถ้ามี */}
                {extendedResult.vehicle_image_url && (
                  <div className="mb-3">
                    <Image 
                      src={extendedResult.vehicle_image_url} 
                      alt="รถที่พบ" 
                      width={200}
                      height={150}
                      className="w-full max-w-[200px] h-auto rounded-md border"
                      onError={(e) => {
                        console.error('Failed to load vehicle image:', extendedResult.vehicle_image_url);
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                {/* แสดงรูปป้ายทะเบียนถ้ามี */}
                {extendedResult.crop_image_url && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-600 mb-1">ป้ายทะเบียน:</p>
                    <Image 
                      src={extendedResult.crop_image_url} 
                      alt="ป้ายทะเบียน" 
                      width={150}
                      height={75}
                      className="w-full max-w-[150px] h-auto rounded border"
                      onError={(e) => {
                        console.error('Failed to load crop image:', extendedResult.crop_image_url);
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                <div className="space-y-1 text-sm">
                  {result.plate_text && (
                    <p><strong className="text-gray-700">ป้ายทะเบียน:</strong> 
                      <span className="text-blue-600 font-mono font-bold">{result.plate_text}</span>
                      {routeInfo && (
                        <span 
                          className="ml-2 px-2 py-1 rounded text-xs text-white" 
                          style={{ backgroundColor: routeInfo.color }}
                        >
                          เส้นทาง
                        </span>
                      )}
                    </p>
                  )}
                  {result.plate_province && (
                    <p><strong className="text-gray-700">จังหวัด:</strong> <span className="text-gray-800">{result.plate_province}</span></p>
                  )}
                  {result.vehicle_color && (
                    <p><strong className="text-gray-700">สีรถ:</strong> <span className="text-gray-800">{result.vehicle_color}</span></p>
                  )}
                  {result.vehicle_brand && (
                    <p><strong className="text-gray-700">ยี่ห้อ:</strong> <span className="text-gray-800">{result.vehicle_brand}</span></p>
                  )}
                  {result.camera_id && (
                    <p><strong className="text-gray-700">กล้อง:</strong> <span className="font-mono text-blue-600">{result.camera_id}</span></p>
                  )}
                  {result.captured_at_local && (
                    <>
                      <p><strong className="text-gray-700">เวลา:</strong></p>
                      <p className="text-xs text-gray-600 ml-2">🕒 {new Date(result.captured_at_local).toLocaleString('th-TH')}</p>
                    </>
                  )}
                  <p><strong className="text-gray-700">ตำแหน่ง:</strong></p>
                  <p className="text-xs text-gray-600 ml-2">📍 {result.location_lat?.toFixed(6)}, {result.location_lon?.toFixed(6)}</p>
                  {result.plate_confidence && (
                    <p><strong className="text-gray-700">ความแม่นยำ:</strong> 
                      <span className="text-green-600 font-semibold">{(result.plate_confidence * 100).toFixed(1)}%</span>
                    </p>
                  )}
                  
                  {/* แสดงข้อมูลเส้นทางถ้ามี */}
                  {routeInfo && routeInfo.events.length > 1 && (
                    <div className="mt-2 p-2 bg-gray-50 rounded">
                      <p className="text-xs font-semibold text-gray-700">🛣️ เส้นทางของรถคันนี้:</p>
                      <p className="text-xs text-gray-600">
                        📍 พบ {routeInfo.events.length} จุด 
                        {routeInfo.events[0].captured_at_local && (
                          <span> ตั้งแต่ {new Date(routeInfo.events[0].captured_at_local).toLocaleTimeString('th-TH')}</span>
                        )}
                      </p>
                      {routeInfo.events[routeInfo.events.length - 1].captured_at_local && (
                        <p className="text-xs text-gray-600">
                          🏁 ถึง {new Date(routeInfo.events[routeInfo.events.length - 1].captured_at_local!).toLocaleTimeString('th-TH')}
                        </p>
                      )}
                      {routeInfo.roadRoute && routeInfo.roadRoute.length > 2 && (
                        <p className="text-xs text-green-600 font-medium">
                          ✅ เส้นทางตามถนนจริง ({routeInfo.roadRoute.length} จุด)
                        </p>
                      )}
                      {routeLoading[result.plate_text!.trim()] && (
                        <p className="text-xs text-blue-600">
                          ⏳ กำลังโหลดเส้นทางตามถนน...
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>          );
        })}
      </MapContainer>
      
      {/* แสดงสถิติเส้นทาง */}
      <RouteStats 
        vehicleRoutes={vehicleRoutes} 
        routeLoading={routeLoading} 
      />
    </div>
  );
}



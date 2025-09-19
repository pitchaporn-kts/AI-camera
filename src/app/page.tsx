"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useState, useCallback } from "react";
import "leaflet/dist/leaflet.css";
import { useSocket, VehicleEvent, SearchFilters } from "@/hooks/useSocket";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

export default function Home() {
  // simple auth guard
  useEffect(() => {
    if (typeof window !== "undefined") {
      const authed = localStorage.getItem("auth");
      if (!authed) {
        window.location.href = "/login";
      }
    }
  }, []);

  const { 
    connected, 
    cameras, 
    loading, 
    getCameras, 
    getVehicleEvents 
  } = useSocket("192.168.0.5:5000");

  const [filters, setFilters] = useState<SearchFilters>({
    licensePlate: "",
    province: "",
    vehicleType: "",
    vehicleModel: "",
    vehicleColor: "",
    timeRange: "",
  });

  const [results, setResults] = useState<VehicleEvent[]>([]);
  const [route, setRoute] = useState<{ lat: number; lng: number }[]>([]);
  const [blacklistImage, setBlacklistImage] = useState<File | null>(null);

  // Load cameras when connected
  useEffect(() => {
    if (connected) {
      console.log('Loading cameras on connect...');
      getCameras();
    }
  }, [connected, getCameras]);

  const onSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      console.log('Starting search with filters:', filters);
      const searchResults = await getVehicleEvents(filters);
      setResults(searchResults);
      
      // สร้าง route จากผลการค้นหาที่มีตำแหน่ง
      const routePoints = searchResults
        .filter(result => result.location_lat != null && result.location_lon != null)
        .map(result => ({
          lat: result.location_lat!,
          lng: result.location_lon!
        }));
      
      console.log('Route points:', routePoints);
      setRoute(routePoints);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
      setRoute([]);
    }
  }, [filters, getVehicleEvents]);

  const onClear = useCallback(() => {
    setFilters({
      licensePlate: "",
      province: "",
      vehicleType: "",
      vehicleModel: "",
      vehicleColor: "",
      timeRange: "",
    });
    setResults([]);
    setRoute([]);
    setBlacklistImage(null);
  }, []);

  async function markBlacklist() {
    if (!blacklistImage) return;
    const form = new FormData();
    form.append("file", blacklistImage);
    form.append("licensePlate", filters.licensePlate || "");
    await fetch("/api/blacklist", { method: "POST", body: form });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-600 w-10 h-10 rounded-lg flex items-center justify-center">
                <span className="text-white text-lg">📹</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">
                  ระบบติดตามยานพาหนะ
                </h1>
                <div className="flex items-center space-x-2 text-sm">
                  <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className={connected ? 'text-green-600' : 'text-red-600'}>
                    {connected ? 'เชื่อมต่อแล้ว' : 'ไม่ได้เชื่อมต่อ'}
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="text-blue-600">กล้อง: {cameras.length}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem("auth");
                window.location.href = "/login";
              }}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-80px)]">
        <aside className="w-80 bg-white shadow-lg border-r border-gray-200 overflow-y-auto">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
              ค้นหาข้อมูลยานพาหนะ
            </h2>
            
            {loading && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center space-x-2">
                  <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                  <span className="text-blue-700 text-sm">กำลังโหลดข้อมูล...</span>
                </div>
              </div>
            )}
            
            <form className="space-y-4" onSubmit={onSearch}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ป้ายทะเบียน
                </label>
                <input
                  value={filters.licensePlate}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, licensePlate: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                  placeholder="เช่น กข 1234"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  จังหวัด
                </label>
                <select
                  value={filters.province}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, province: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                >
                  <option value="">เลือกจังหวัด</option>
                  <option value="กรุงเทพมหานคร">กรุงเทพมหานคร</option>
                  <option value="กระบี่">กระบี่</option>
                  <option value="กาญจนบุรี">กาญจนบุรี</option>
                  <option value="กาฬสินธุ์">กาฬสินธุ์</option>
                  <option value="กำแพงเพชร">กำแพงเพชร</option>
                  <option value="ขอนแก่น">ขอนแก่น</option>
                  <option value="จันทบุรี">จันทบุรี</option>
                  <option value="ฉะเชิงเทรา">ฉะเชิงเทรา</option>
                  <option value="ชลบุรี">ชลบุรี</option>
                  <option value="ชัยนาท">ชัยนาท</option>
                  <option value="ชัยภูมิ">ชัยภูมิ</option>
                  <option value="ชุมพร">ชุมพร</option>
                  <option value="เชียงราย">เชียงราย</option>
                  <option value="เชียงใหม่">เชียงใหม่</option>
                  <option value="ตรัง">ตรัง</option>
                  <option value="ตราด">ตราด</option>
                  <option value="ตาก">ตาก</option>
                  <option value="นครนายก">นครนายก</option>
                  <option value="นครปฐม">นครปฐม</option>
                  <option value="นครพนม">นครพนม</option>
                  <option value="นครราชสีมา">นครราชสีมา</option>
                  <option value="นครศรีธรรมราช">นครศรีธรรมราช</option>
                  <option value="นครสวรรค์">นครสวรรค์</option>
                  <option value="นนทบุรี">นนทบุรี</option>
                  <option value="นราธิวาส">นราธิวาส</option>
                  <option value="น่าน">น่าน</option>
                  <option value="บึงกาฬ">บึงกาฬ</option>
                  <option value="บุรีรัมย์">บุรีรัมย์</option>
                  <option value="ปทุมธานี">ปทุมธานี</option>
                  <option value="ประจวบคีรีขันธ์">ประจวบคีรีขันธ์</option>
                  <option value="ปราจีนบุรี">ปราจีนบุรี</option>
                  <option value="ปัตตานี">ปัตตานี</option>
                  <option value="พระนครศรีอยุธยา">พระนครศรีอยุธยา</option>
                  <option value="พะเยา">พะเยา</option>
                  <option value="พังงา">พังงา</option>
                  <option value="พัทลุง">พัทลุง</option>
                  <option value="พิจิตร">พิจิตร</option>
                  <option value="พิษณุโลก">พิษณุโลก</option>
                  <option value="เพชรบุรี">เพชรบุรี</option>
                  <option value="เพชรบูรณ์">เพชรบูรณ์</option>
                  <option value="แพร่">แพร่</option>
                  <option value="ภูเก็ต">ภูเก็ต</option>
                  <option value="มหาสารคาม">มหาสารคาม</option>
                  <option value="มุกดาหาร">มุกดาหาร</option>
                  <option value="แม่ฮ่องสอน">แม่ฮ่องสอน</option>
                  <option value="ยโสธร">ยโสธร</option>
                  <option value="ยะลา">ยะลา</option>
                  <option value="ร้อยเอ็ด">ร้อยเอ็ด</option>
                  <option value="ระนอง">ระนอง</option>
                  <option value="ระยอง">ระยอง</option>
                  <option value="ราชบุรี">ราชบุรี</option>
                  <option value="ลพบุรี">ลพบุรี</option>
                  <option value="ลำปาง">ลำปาง</option>
                  <option value="ลำพูน">ลำพูน</option>
                  <option value="ศรีสะเกษ">ศรีสะเกษ</option>
                  <option value="สกลนคร">สกลนคร</option>
                  <option value="สงขลา">สงขลา</option>
                  <option value="สตูล">สตูล</option>
                  <option value="สมุทรปราการ">สมุทรปราการ</option>
                  <option value="สมุทรสงคราม">สมุทรสงคราม</option>
                  <option value="สมุทรสาคร">สมุทรสาคร</option>
                  <option value="สระแก้ว">สระแก้ว</option>
                  <option value="สระบุรี">สระบุรี</option>
                  <option value="สิงห์บุรี">สิงห์บุรี</option>
                  <option value="สุโขทัย">สุโขทัย</option>
                  <option value="สุพรรณบุรี">สุพรรณบุรี</option>
                  <option value="สุราษฎร์ธานี">สุราษฎร์ธานี</option>
                  <option value="สุรินทร์">สุรินทร์</option>
                  <option value="หนองคาย">หนองคาย</option>
                  <option value="หนองบัวลำภู">หนองบัวลำภู</option>
                  <option value="อ่างทอง">อ่างทอง</option>
                  <option value="อำนาจเจริญ">อำนาจเจริญ</option>
                  <option value="อุดรธานี">อุดรธานี</option>
                  <option value="อุตรดิตถ์">อุตรดิตถ์</option>
                  <option value="อุทัยธานี">อุทัยธานี</option>
                  <option value="อุบลราชธานี">อุบลราชธานี</option>  
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ช่วงเวลา
                </label>
                <input
                  type="datetime-local"
                  value={filters.timeRange}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, timeRange: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ยี่ห้อ
                </label>
                <input
                  value={filters.vehicleModel}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, vehicleModel: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                  placeholder="เช่น Toyota, Honda"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  สีรถ
                </label>
                <select
                  value={filters.vehicleColor}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, vehicleColor: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800"
                >
                  <option value="">เลือกสี</option>
                  <option value="ขาว">ขาว</option>
                  <option value="ดำ">ดำ</option>
                  <option value="เงิน">เงิน</option>
                  <option value="แดง">แดง</option>
                  <option value="น้ำเงิน">น้ำเงิน</option>
                  <option value="เหลือง">เหลือง</option>
                  <option value="เขียว">เขียว</option>
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2 px-4 rounded-md transition-colors"
                >
                  {loading ? 'ค้นหา...' : 'ค้นหา'}
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  className="w-full bg-gray-500 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-md transition-colors"
                >
                  ล้างข้อมูล
                </button>
              </div>

              <div className="pt-4 space-y-3 border-t border-gray-200">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    อัพโหลดรูป Blacklist
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setBlacklistImage(e.target.files?.[0] || null)}
                    className="w-full text-sm text-gray-600"
                  />
                  <button
                    type="button"
                    onClick={markBlacklist}
                    className="mt-2 w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                  >
                    ติด Blacklist
                  </button>
                </div>
              </div>
            </form>

            {results.length > 0 && (
              <div className="border-t border-gray-200 mt-6 pt-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <span className="text-green-600 mr-2">✅</span>
                  ผลการค้นหา ({results.length} รายการ)
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {results.map((result, i) => {
                    // Type assertion เพื่อให้รองรับ fields เพิ่มเติมจาก backend
                    const extendedResult = result as VehicleEvent & { 
                      vehicle_image_url?: string; 
                      crop_image_url?: string; 
                    };
                    
                    return (
                    <div key={`${result.event_id}-${i}`} className="p-3 rounded-lg border bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 transition-colors">
                      
                      {/* แสดงรูปภาพ */}
                      <div className="flex gap-3 mb-3">
                        {extendedResult.vehicle_image_url && (
                          <div className="flex-shrink-0">
                            <p className="text-xs text-gray-600 mb-1">รูปรถ:</p>
                            <Image 
                              src={extendedResult.vehicle_image_url} 
                              alt="รถที่พบ"
                              width={120}
                              height={80}
                              className="rounded border object-cover"
                              onError={(e) => {
                                console.error('Failed to load vehicle image:', extendedResult.vehicle_image_url);
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                        
                        {extendedResult.crop_image_url && (
                          <div className="flex-shrink-0">
                            <p className="text-xs text-gray-600 mb-1">ป้ายทะเบียน:</p>
                            <Image 
                              src={extendedResult.crop_image_url} 
                              alt="ป้ายทะเบียน"
                              width={100}
                              height={50}
                              className="rounded border object-cover"
                              onError={(e) => {
                                console.error('Failed to load crop image:', extendedResult.crop_image_url);
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>
                      
                      <div className="space-y-1">
                        {result.plate_text && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">ทะเบียน:</span>
                            <span className="font-mono font-bold text-blue-700 bg-white px-2 py-1 rounded border">
                              {result.plate_text}
                            </span>
                          </div>
                        )}
                        
                        {result.plate_province && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">จังหวัด:</span>
                            <span className="text-sm text-gray-800">{result.plate_province}</span>
                          </div>
                        )}
                        
                        {result.vehicle_color && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">สี:</span>
                            <span className="text-sm text-purple-700 font-medium">{result.vehicle_color}</span>
                          </div>
                        )}
                        
                        {result.vehicle_brand && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">ยี่ห้อ:</span>
                            <span className="text-sm text-green-700 font-medium">{result.vehicle_brand}</span>
                          </div>
                        )}
                        
                        {result.camera_id && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">กล้อง:</span>
                            <span className="text-sm text-orange-700 font-mono">{result.camera_id}</span>
                          </div>
                        )}
                        
                        {result.captured_at_local && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">เวลา:</span>
                            <span className="text-xs text-gray-500">
                              {new Date(result.captured_at_local).toLocaleString('th-TH')}
                            </span>
                          </div>
                        )}
                        
                        {result.plate_confidence && (
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-600 w-16">แม่นยำ:</span>
                            <div className="flex items-center space-x-2">
                              <div className="bg-gray-200 rounded-full h-2 w-16">
                                <div 
                                  className="bg-green-500 h-2 rounded-full" 
                                  style={{ width: `${result.plate_confidence * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-xs text-green-600 font-medium">
                                {(result.plate_confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            {cameras.length > 0 && (
              <div className="border-t border-gray-200 mt-6 pt-4">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
                  <span className="text-blue-600 mr-2">📹</span>
                  กล้องในระบบ ({cameras.length} ตัว)
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cameras.map((camera, i) => (
                    <div key={`${camera.camera_id}-${i}`} className="p-2 rounded border bg-blue-50 text-sm">
                      <div className="font-medium text-blue-700">กล้องไอดี {camera.camera_id}</div>
                      {camera.location_lat && camera.location_lon && (
                        <div className="text-gray-600 text-xs">
                          📍 {camera.location_lat.toFixed(4)}, {camera.location_lon.toFixed(4)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 relative">
          <MapView 
            route={route} 
            cameras={cameras} 
            searchResults={results}
          />
        </main>
      </div>
    </div>
  );
}

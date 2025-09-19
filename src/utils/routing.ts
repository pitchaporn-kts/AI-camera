export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface RouteResult {
  coordinates: RoutePoint[];
  distance: number; // in meters
  duration: number; // in seconds
}

/**
 * รับเส้นทางตามถนนจริงระหว่างจุดต่างๆ โดยใช้ OSRM (Open Source Routing Machine)
 */
export async function getRouteFromOSRM(waypoints: RoutePoint[]): Promise<RouteResult | null> {
  if (waypoints.length < 2) {
    return null;
  }

  try {
    // สร้าง URL สำหรับ OSRM API
    const coordinates = waypoints.map(point => `${point.lng},${point.lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;
    
    console.log('Fetching route from OSRM:', url);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`OSRM API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      console.warn('No route found from OSRM');
      return null;
    }
    
    const route = data.routes[0];
    const geometry = route.geometry;
    
    // แปลง coordinates จาก [lng, lat] เป็น {lat, lng}
    const routeCoordinates: RoutePoint[] = geometry.coordinates.map((coord: [number, number]) => ({
      lat: coord[1],
      lng: coord[0]
    }));
    
    return {
      coordinates: routeCoordinates,
      distance: route.distance,
      duration: route.duration
    };
    
  } catch (error) {
    console.error('Error fetching route from OSRM:', error);
    return null;
  }
}

/**
 * รับเส้นทางตามถนนจริงโดยใช้ OpenRouteService (ต้องมี API key)
 */
export async function getRouteFromOpenRouteService(waypoints: RoutePoint[], apiKey?: string): Promise<RouteResult | null> {
  if (waypoints.length < 2 || !apiKey) {
    return null;
  }

  try {
    const coordinates = waypoints.map(point => [point.lng, point.lat]);
    
    const requestBody = {
      coordinates: coordinates,
      format: 'geojson',
      profile: 'driving-car',
      geometry: true
    };
    
    const response = await fetch('https://api.openrouteservice.org/v2/directions/driving-car/geojson', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': apiKey
      },
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      throw new Error(`OpenRouteService API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.features || data.features.length === 0) {
      console.warn('No route found from OpenRouteService');
      return null;
    }
    
    const route = data.features[0];
    const geometry = route.geometry;
    const properties = route.properties;
    
    // แปลง coordinates จาก [lng, lat] เป็น {lat, lng}
    const routeCoordinates: RoutePoint[] = geometry.coordinates.map((coord: [number, number]) => ({
      lat: coord[1],
      lng: coord[0]
    }));
    
    return {
      coordinates: routeCoordinates,
      distance: properties.segments[0].distance,
      duration: properties.segments[0].duration
    };
    
  } catch (error) {
    console.error('Error fetching route from OpenRouteService:', error);
    return null;
  }
}

/**
 * ฟังก์ชันหลักสำหรับรับเส้นทาง - จะลอง OSRM ก่อน ถ้าไม่ได้จะใช้ OpenRouteService
 */
export async function getRoute(waypoints: RoutePoint[], openRouteServiceApiKey?: string): Promise<RouteResult | null> {
  // ลอง OSRM ก่อน (ฟรี)
  const osrmRoute = await getRouteFromOSRM(waypoints);
  if (osrmRoute) {
    return osrmRoute;
  }
  
  // ถ้า OSRM ไม่ได้ และมี API key สำหรับ OpenRouteService
  if (openRouteServiceApiKey) {
    return await getRouteFromOpenRouteService(waypoints, openRouteServiceApiKey);
  }
  
  return null;
}

/**
 * สร้างเส้นทางแบบง่ายๆ (เส้นตรง) เป็น fallback
 */
export function createStraightLineRoute(start: RoutePoint, end: RoutePoint): RouteResult {
  // คำนวณระยะทางแบบง่ายๆ (Haversine formula)
  const R = 6371000; // รัศมีโลกในหน่วยเมตร
  const lat1 = start.lat * Math.PI / 180;
  const lat2 = end.lat * Math.PI / 180;
  const deltaLat = (end.lat - start.lat) * Math.PI / 180;
  const deltaLng = (end.lng - start.lng) * Math.PI / 180;
  
  const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
           Math.cos(lat1) * Math.cos(lat2) *
           Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  
  // สมมติความเร็วเฉลี่ย 50 km/h สำหรับการคำนวณเวลา
  const duration = distance / (50 * 1000 / 3600);
  
  return {
    coordinates: [start, end],
    distance,
    duration
  };
}

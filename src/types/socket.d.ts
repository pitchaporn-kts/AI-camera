declare module "@/hooks/useSocket" {
  export interface VehicleEvent {
    event_id: string;
    plate_text?: string;
    plate_province?: string;
    plate_confidence?: number;
    plate_bbox?: number[];
    crop_image_base64?: string;
    vehicle_brand?: string;
    vehicle_color?: string;
    vehicle_confidence?: number;
    camera_id?: string;
    location_lat?: number;
    location_lon?: number;
    captured_at_utc?: string;
    captured_at_local?: string;
  }

  export interface CameraConfig {
    camera_id: string;
    source?: string;
    location_lat?: number;
    location_lon?: number;
    updated_at?: string;
  }

  export interface SearchFilters {
    licensePlate?: string;
    province?: string;
    vehicleType?: string;
    vehicleModel?: string;
    vehicleColor?: string;
    timeRange?: string;
    camera_id?: string;
  }

  export function useSocket(serverUrl?: string): {
    socket: Socket | null;
    connected: boolean;
    cameras: CameraConfig[];
    events: VehicleEvent[];
    loading: boolean;
    getCameras: (params?: { camera_id?: string }) => Promise<CameraConfig[]>;
    getVehicleEvents: (params?: SearchFilters) => Promise<VehicleEvent[]>;
  };
}

import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

export interface VehicleEvent {
  event_id: string;
  plate_text?: string;
  plate_province?: string;
  plate_confidence?: number;
  plate_bbox?: number[];
  crop_image_base64?: string;
  crop_image_url?: string; // URL สำหรับรูปป้ายทะเบียน
  vehicle_image_path?: string;
  vehicle_image_url?: string; // URL สำหรับรูปรถจริง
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

export const useSocket = (serverUrl: string = '192.168.0.5:5000') => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [cameras, setCameras] = useState<CameraConfig[]>([]);
  const [events, setEvents] = useState<VehicleEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const isInitialized = useRef(false);

  useEffect(() => {
    if (isInitialized.current) return;
    
    console.log('Initializing socket connection...');
    const socketInstance = io(`http://${serverUrl}`, {
      transports: ['polling', 'websocket'], // polling first, then websocket
      timeout: 20000,
      forceNew: true
    });

    socketInstance.on('connect', () => {
      console.log('Connected to Socket.IO server');
      setConnected(true);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('Disconnected from Socket.IO server:', reason);
      setConnected(false);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket.IO connection error:', error);
      setConnected(false);
    });

    socketInstance.on('error', (error) => {
      console.error('Socket.IO error:', error);
    });

    setSocket(socketInstance);
    isInitialized.current = true;

    return () => {
      console.log('Cleaning up socket connection...');
      socketInstance.disconnect();
      isInitialized.current = false;
    };
  }, [serverUrl]); // เพิ่ม serverUrl dependency

  const getCameras = useCallback(async (params?: { camera_id?: string }) => {
    if (!socket || !connected) {
      console.log('Socket not ready for getCameras');
      return [];
    }
    
    setLoading(true);
    
    try {
      console.log('Fetching cameras...');
      const response = await socket.emitWithAck('get_config_cameras', params);
      console.log('Cameras response:', response);
      
      if (response?.status === 'ok') {
        setCameras(response.data || []);
        return response.data || [];
      } else {
        console.error('Error getting cameras:', response?.message);
        return [];
      }
    } catch (error) {
      console.error('Error getting cameras:', error);
      return [];
    } finally {
      setLoading(false);
    }
  }, [socket, connected]);

  const getVehicleEvents = useCallback(async (params?: SearchFilters) => {
    if (!socket || !connected) {
      console.log('Socket not ready for getVehicleEvents');
      return [];
    }
    
    setLoading(true);
    
    try {
      // สร้าง filter object สำหรับ database query
      const dbParams: Record<string, unknown> = {};
      
      if (params?.camera_id) {
        dbParams.camera_id = params.camera_id;
      }
      
      if (params?.licensePlate) {
        dbParams.plate_text = params.licensePlate;
      }
      
      if (params?.province) {
        dbParams.plate_province = params.province;
      }
      
      if (params?.vehicleColor) {
        dbParams.vehicle_color = params.vehicleColor;
      }
      
      if (params?.vehicleModel) {
        dbParams.vehicle_brand = params.vehicleModel;
      }
      
      if (params?.timeRange) {
        dbParams.start_time = params.timeRange;
      }
      
      // เพิ่ม limit
      dbParams.limit = 500;
      
      console.log('Fetching vehicle events with params:', dbParams);
      const response = await socket.emitWithAck('get_vehicle_events', dbParams);
      console.log('Vehicle events response:', response);
      
      if (response?.status === 'ok') {
        setEvents(response.data || []);
        return response.data || [];
      } else {
        console.error('Error getting vehicle events:', response?.message);
        return [];
      }
    } catch (error) {
      console.error('Error getting vehicle events:', error);
      return [];
    } finally {
      setLoading(false);
    }
  }, [socket, connected]);

  return {
    socket,
    connected,
    cameras,
    events,
    loading,
    getCameras,
    getVehicleEvents
  };
};

"use client";

import React from 'react';
import { VehicleEvent } from '@/hooks/useSocket';

interface LatLng {
  lat: number;
  lng: number;
}

interface RoutePoint {
  lat: number;
  lng: number;
}

interface RouteStatsProps {
  vehicleRoutes: { [plateText: string]: { events: VehicleEvent[], path: LatLng[], color: string, roadRoute?: RoutePoint[] } };
  routeLoading: { [plateText: string]: boolean };
}

export default function RouteStats({ vehicleRoutes, routeLoading }: RouteStatsProps) {
  const totalRoutes = Object.keys(vehicleRoutes).length;
  const routesWithRoadData = Object.values(vehicleRoutes).filter(route => route.roadRoute && route.roadRoute.length > 2).length;
  const loadingRoutes = Object.values(routeLoading).filter(loading => loading).length;

  if (totalRoutes === 0) {
    return null;
  }

  return (
    <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-4 z-[1000] max-w-xs">
      <h3 className="font-semibold text-gray-800 mb-2 flex items-center">
        <span className="text-blue-600 mr-2">🛣️</span>
        สถิติเส้นทาง
      </h3>
      
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">จำนวนรถทั้งหมด:</span>
          <span className="font-semibold text-blue-600">{totalRoutes} คัน</span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-gray-600">เส้นทางตามถนน:</span>
          <span className="font-semibold text-green-600">{routesWithRoadData} เส้น</span>
        </div>
        
        {loadingRoutes > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-600">กำลังโหลด:</span>
            <span className="font-semibold text-orange-600">{loadingRoutes} เส้น</span>
          </div>
        )}
        
        <div className="border-t pt-2 mt-2">
          <div className="space-y-1">
            {Object.entries(vehicleRoutes).map(([plate, route]) => (
              <div key={plate} className="flex items-center justify-between text-xs">
                <div className="flex items-center">
                  <div 
                    className="w-3 h-3 rounded-full mr-2" 
                    style={{ backgroundColor: route.color }}
                  ></div>
                  <span className="font-mono text-gray-700">{plate}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-gray-500">{route.events.length}จุด</span>
                  {route.roadRoute && route.roadRoute.length > 2 && (
                    <span className="text-green-600">🛣️</span>
                  )}
                  {routeLoading[plate] && (
                    <span className="text-orange-600">⏳</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

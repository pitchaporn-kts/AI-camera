import { NextRequest, NextResponse } from "next/server";

type LatLng = { lat: number; lng: number };

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const filters = Object.fromEntries(searchParams.entries());

  // Simulate search results and route based on any filter provided
  const hasAny = Object.values(filters).some((v) => !!v);

  const route: LatLng[] = hasAny
    ? [
        { lat: 13.736717, lng: 100.523186 },
        { lat: 13.742, lng: 100.55 },
        { lat: 13.75, lng: 100.57 },
        { lat: 13.765, lng: 100.58 },
      ]
    : [];

  const results = hasAny
    ? [
        {
          licensePlate: filters.licensePlate || "กข 1234",
          province: filters.province || "กรุงเทพมหานคร",
          color: filters.vehicleColor || "ดำ",
        },
      ]
    : [];

  return NextResponse.json({ results, route });
}



import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/spots - 获取营地/景点列表
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const search = searchParams.get("search");
  const id = searchParams.get("id");

  // 单个查询
  if (id) {
    const spot = await prisma.spot.findUnique({ where: { id } });
    if (!spot) {
      return NextResponse.json({ error: "未找到该营地" }, { status: 404 });
    }
    return NextResponse.json(formatSpot(spot));
  }

  // 列表查询
  const where: Record<string, unknown> = {};

  if (type && type !== "all") {
    where.type = type;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { province: { contains: search, mode: "insensitive" } },
      { city: { contains: search, mode: "insensitive" } },
    ];
  }

  const spots = await prisma.spot.findMany({
    where,
    orderBy: { rating: "desc" },
  });

  return NextResponse.json(spots.map(formatSpot));
}

function formatSpot(s: {
  id: string;
  name: string;
  type: string;
  description: string;
  latitude: unknown;
  longitude: unknown;
  province: string;
  city: string;
  address: string;
  hasWater: boolean;
  hasElectricity: boolean;
  hasToilet: boolean;
  hasSignal: boolean;
  isFree: boolean;
  priceNote: string;
  rating: unknown;
  reviewCount: number;
  imageUrl: string;
  createdAt: Date;
}) {
  return {
    id: s.id,
    name: s.name,
    type: s.type,
    description: s.description,
    latitude: s.latitude ? Number(s.latitude) : null,
    longitude: s.longitude ? Number(s.longitude) : null,
    province: s.province,
    city: s.city,
    address: s.address,
    has_water: s.hasWater,
    has_electricity: s.hasElectricity,
    has_toilet: s.hasToilet,
    has_signal: s.hasSignal,
    is_free: s.isFree,
    price_note: s.priceNote,
    rating: Number(s.rating),
    review_count: s.reviewCount,
    image_url: s.imageUrl,
    created_at: s.createdAt.toISOString(),
  };
}

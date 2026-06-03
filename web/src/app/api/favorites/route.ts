import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

// GET /api/favorites - 获取用户收藏列表
export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const favorites = await prisma.favoriteSpot.findMany({
    where: { userId: user.id },
    include: {
      spot: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    favorites.map((f) => ({
      id: f.id,
      spot_id: f.spotId,
      note: f.note,
      created_at: f.createdAt.toISOString(),
      spot: formatSpot(f.spot),
    }))
  );
}

// POST /api/favorites - 添加收藏
export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const body = await request.json();
  const { spot_id, note = "" } = body;

  if (!spot_id) {
    return NextResponse.json({ error: "缺少spot_id" }, { status: 400 });
  }

  // 检查营地是否存在
  const spot = await prisma.spot.findUnique({ where: { id: spot_id } });
  if (!spot) {
    return NextResponse.json({ error: "营地不存在" }, { status: 404 });
  }

  // 检查是否已收藏
  const existing = await prisma.favoriteSpot.findUnique({
    where: {
      userId_spotId: {
        userId: user.id,
        spotId: spot_id,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ error: "已收藏" }, { status: 400 });
  }

  // 创建收藏
  const favorite = await prisma.favoriteSpot.create({
    data: {
      userId: user.id,
      spotId: spot_id,
      note,
    },
    include: {
      spot: true,
    },
  });

  return NextResponse.json({
    id: favorite.id,
    spot_id: favorite.spotId,
    note: favorite.note,
    created_at: favorite.createdAt.toISOString(),
    spot: formatSpot(favorite.spot),
  });
}

// DELETE /api/favorites - 取消收藏
export async function DELETE(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const spotId = searchParams.get("spot_id");

  if (!spotId) {
    return NextResponse.json({ error: "缺少spot_id" }, { status: 400 });
  }

  // 查找收藏
  const favorite = await prisma.favoriteSpot.findUnique({
    where: {
      userId_spotId: {
        userId: user.id,
        spotId,
      },
    },
  });

  if (!favorite) {
    return NextResponse.json({ error: "未收藏" }, { status: 404 });
  }

  // 删除收藏
  await prisma.favoriteSpot.delete({
    where: { id: favorite.id },
  });

  return NextResponse.json({ success: true });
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

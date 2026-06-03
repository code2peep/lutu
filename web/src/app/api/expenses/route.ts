import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/expenses - 获取当前用户的所有开销（支持搜索筛选）
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const orderBy = searchParams.get("orderBy") || "expense_date";
  const order = searchParams.get("order") || "desc";
  
  // 搜索筛选参数
  const category = searchParams.get("category");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const minAmount = searchParams.get("minAmount");
  const maxAmount = searchParams.get("maxAmount");
  const search = searchParams.get("search");

  // 构建查询条件
  const where: any = { userId: user.userId };
  
  if (category) {
    where.category = category;
  }
  
  if (startDate || endDate) {
    where.expenseDate = {};
    if (startDate) {
      where.expenseDate.gte = new Date(startDate);
    }
    if (endDate) {
      where.expenseDate.lte = new Date(endDate);
    }
  }
  
  if (minAmount || maxAmount) {
    where.amount = {};
    if (minAmount) {
      where.amount.gte = parseFloat(minAmount);
    }
    if (maxAmount) {
      where.amount.lte = parseFloat(maxAmount);
    }
  }
  
  if (search) {
    where.note = {
      contains: search,
      mode: 'insensitive',
    };
  }

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: orderBy === "expense_date"
      ? [{ expenseDate: order as "asc" | "desc" }, { createdAt: "desc" }]
      : { createdAt: order as "asc" | "desc" },
  });

  // 转换字段名以匹配前端期望的格式
  const data = expenses.map((e) => ({
    id: e.id,
    user_id: e.userId,
    trip_id: e.tripId,
    amount: Number(e.amount),
    category: e.category,
    note: e.note,
    expense_date: e.expenseDate.toISOString().split("T")[0],
    created_at: e.createdAt.toISOString(),
  }));

  return NextResponse.json(data);
}

// POST /api/expenses - 创建新开销
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const { amount, category, note, expense_date, trip_id } = await request.json();

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json({ error: "请输入有效金额" }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        userId: user.userId,
        tripId: trip_id || null,
        amount: parseFloat(amount),
        category: category || "other",
        note: note || "",
        expenseDate: expense_date ? new Date(expense_date) : new Date(),
      },
    });

    return NextResponse.json({
      id: expense.id,
      user_id: expense.userId,
      trip_id: expense.tripId,
      amount: Number(expense.amount),
      category: expense.category,
      note: expense.note,
      expense_date: expense.expenseDate.toISOString().split("T")[0],
      created_at: expense.createdAt.toISOString(),
    });
  } catch (error) {
    console.error("Create expense error:", error);
    return NextResponse.json({ error: "保存失败" }, { status: 500 });
  }
}

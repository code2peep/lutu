import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/expenses/[id] - 获取单条记录
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await params;

  const expense = await prisma.expense.findFirst({
    where: { id, userId: user.userId },
  });

  if (!expense) {
    return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  }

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
}

// PUT /api/expenses/[id] - 更新开销
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await params;

  // 确保只能编辑自己的记录
  const existingExpense = await prisma.expense.findFirst({
    where: { id, userId: user.userId },
  });

  if (!existingExpense) {
    return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  }

  try {
    const { amount, category, note, expense_date } = await request.json();

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json({ error: "请输入有效金额" }, { status: 400 });
    }

    const expense = await prisma.expense.update({
      where: { id },
      data: {
        amount: parseFloat(amount),
        category: category || existingExpense.category,
        note: note !== undefined ? note : existingExpense.note,
        expenseDate: expense_date ? new Date(expense_date) : existingExpense.expenseDate,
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
    console.error("Update expense error:", error);
    return NextResponse.json({ error: "更新失败" }, { status: 500 });
  }
}

// DELETE /api/expenses/[id] - 删除开销
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const { id } = await params;

  // 确保只能删除自己的记录
  const expense = await prisma.expense.findFirst({
    where: { id, userId: user.userId },
  });

  if (!expense) {
    return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  }

  await prisma.expense.delete({ where: { id } });

  return NextResponse.json({ success: true });
}

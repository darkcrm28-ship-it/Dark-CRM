import { prisma } from "@/lib/db";
import { requirePageRole, ROLE } from "@/lib/auth";
import UserProfileClient from "./UserProfileClient";

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePageRole([ROLE.GENERAL_MANAGER]);

  // Fetch the user
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      dateJoined: true,
      isActive: true,
      nationalId: true,
      birthDate: true,
      address: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
      qualification: true,
      experience: true,
      salaryBase: true,
      bankAccountDetails: true,
    },
  });

  if (!user) {
    return <div className="p-8">المستخدم غير موجود.</div>;
  }

  // Fetch only what the profile displays, and aggregate the totals in the database.
  const customerWhere = { assignedToId: user.id };
  const dealWhere = { salesRepId: user.id };
  const reminderWhere = { userId: user.id };

  const [
    totalCustomers,
    customers,
    totalDeals,
    salesValueRows,
    commissionAggregate,
    reminderStatusCounts,
    deals,
    reminders,
    interactions,
  ] = await Promise.all([
    prisma.customer.count({ where: customerWhere }),
    prisma.customer.findMany({
      where: customerWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 10,
      select: { id: true, name: true, phone: true, type: true, status: true },
    }),
    prisma.deal.count({ where: dealWhere }),
    prisma.$queryRaw<Array<{ totalSalesValue: number }>>`
      SELECT COALESCE(
        SUM(COALESCE(NULLIF("finalPrice", 0), "value")),
        0
      )::float8 AS "totalSalesValue"
      FROM "Deal"
      WHERE "salesRepId" = ${user.id}
    `,
    prisma.commission.aggregate({
      where: { userId: user.id },
      _sum: { amount: true },
    }),
    prisma.reminder.groupBy({
      by: ["status"],
      where: reminderWhere,
      _count: { _all: true },
    }),
    prisma.deal.findMany({
      where: dealWhere,
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        finalPrice: true,
        value: true,
        commissionAmt: true,
        createdAt: true,
        customer: { select: { name: true } },
      },
    }),
    prisma.reminder.findMany({
      where: reminderWhere,
      orderBy: { dueDate: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        dueDate: true,
        status: true,
        customer: { select: { name: true } },
      },
    }),
    prisma.interaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        notes: true,
        createdAt: true,
        customer: { select: { name: true } },
      },
    }),
  ]);

  const totalSalesValue = salesValueRows[0]?.totalSalesValue ?? 0;
  const totalCommissions = commissionAggregate._sum.amount ?? 0;
  const conversionRate = totalCustomers > 0
    ? ((totalDeals / totalCustomers) * 100).toFixed(1)
    : 0;
  const completedReminders =
    reminderStatusCounts.find((item) => item.status === "COMPLETED")?._count._all ?? 0;
  const pendingReminders =
    reminderStatusCounts.find((item) => item.status === "PENDING")?._count._all ?? 0;

  return (
    <UserProfileClient
      user={user}
      customers={customers}
      totalCustomers={totalCustomers}
      deals={deals}
      reminders={reminders}
      interactions={interactions}
      kpis={{
        totalDeals,
        totalSalesValue,
        totalCommissions,
        conversionRate,
        completedReminders,
        pendingReminders
      }}
    />
  );
}

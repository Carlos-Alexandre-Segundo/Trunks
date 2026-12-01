import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const plans = await prisma().plan.findMany({
      select: { id: true, name: true, price: true, modality: true, timesPerWeek: true },
      orderBy: [{ price: 'asc' }, { id: 'asc' }],
    });
    return Response.json(
      { plans: plans.map((plan) => ({ ...plan, price: plan.price.toFixed(2) })) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json(
      { error: 'Não foi possível consultar os planos. Tente novamente mais tarde.' },
      { status: 503 },
    );
  }
}

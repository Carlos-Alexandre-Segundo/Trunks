import { prisma } from '@/server/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const plans = await prisma().plan.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        price: true,
        modality: { select: { name: true } },
        timesPerWeek: true,
      },
      orderBy: [{ price: 'asc' }, { id: 'asc' }],
    });
    return Response.json(
      {
        plans: plans.map((plan) => ({
          ...plan,
          modality: plan.modality?.name || null,
          price: plan.price.toFixed(2),
        })),
        modalities: await prisma().modality.findMany({ orderBy: { name: 'asc' } }),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json(
      { error: 'Não foi possível consultar os planos. Tente novamente mais tarde.' },
      { status: 503 },
    );
  }
}

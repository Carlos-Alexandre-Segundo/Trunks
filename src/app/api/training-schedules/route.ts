import { listSchedules } from '@/server/schedule-repository';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    return Response.json(
      { schedules: await listSchedules() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json(
      { error: 'Não foi possível consultar os horários. Tente novamente.' },
      { status: 503 },
    );
  }
}

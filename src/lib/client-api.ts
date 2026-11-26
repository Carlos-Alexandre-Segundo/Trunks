export class ApiError extends Error {
  status: number;
  retryAfter?: number;
  constructor(message: string, status: number, retryAfter?: number) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Não foi possível carregar os dados. Tente novamente.');
  }
  if (!response.ok) {
    const wait = Number(response.headers.get('Retry-After') || data.retryAfter);
    throw new ApiError(
      data.error || 'Não foi possível concluir.',
      response.status,
      Number.isInteger(wait) && wait > 0 ? wait : undefined,
    );
  }
  return data as T;
}
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Não foi possível concluir. Tente novamente.';
}

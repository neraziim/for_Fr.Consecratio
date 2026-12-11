export async function send(path: string, method: 'POST' | 'PUT', body?: unknown) {
  let response: Response;
  try {
    response = await fetch(path, {
      method, cache: 'no-store',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error('연결을 확인한 뒤 다시 시도해 주세요.');
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? '요청을 처리하지 못했습니다. 다시 시도해 주세요.');
  }
}

export type GroupOption = { id: number; name: string; isActive: boolean; isRestricted: boolean };

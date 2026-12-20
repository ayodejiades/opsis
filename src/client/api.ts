export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string; status: number; network: boolean }

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, { method, headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin' })
    const data = (await res.json().catch(() => ({}))) as T & { error?: string }
    if (!res.ok) return { ok: false, message: data.error ?? 'Something went wrong. Try again.', status: res.status, network: false }
    return { ok: true, data }
  } catch {
    return { ok: false, message: 'No connection. Check your data and try again.', status: 0, network: true }
  }
}

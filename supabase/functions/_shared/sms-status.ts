// sender.ge delivery reports and balance (no Deno APIs, so Node tests can load it).

const BASE = 'https://sender.ge/api/';
const STATUSES = ['pending', 'delivered', 'undelivered'] as const;

export type Delivery = typeof STATUSES[number] | 'unknown';

const post = (endpoint: string, body: Record<string, string>, fetcher: typeof fetch) =>
  fetcher(BASE + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(15000),
  });

/** null means "ask again later"; fatal means the key is refused. */
export async function checkDelivery(
  apiKey: string,
  messageId: string,
  ageHours: number,
  fetcher: typeof fetch = fetch,
): Promise<{ delivery: Delivery | null; fatal?: boolean }> {
  try {
    const res = await post('callback.php', { apikey: apiKey, messageId }, fetcher);
    if (res.status === 401) return { delivery: null, fatal: true };
    const body = await res.json().catch(() => null);
    const status = STATUSES[Number(body?.data?.[0]?.statusId ?? NaN)];
    if (res.ok && status) return { delivery: status };
    // "no record found": a day later the provider is not going to find it either.
    if (res.status === 403 && ageHours > 24) return { delivery: 'unknown' };
    return { delivery: null };
  } catch {
    return { delivery: null };
  }
}

export async function getBalance(
  apiKey: string,
  fetcher: typeof fetch = fetch,
  onError: (reason: string) => void = () => {},
) {
  try {
    const res = await post('getBalance.php', { apikey: apiKey }, fetcher);
    const text = await res.text();
    let body: any = null;
    try {
      body = JSON.parse(text);
    } catch { /* reported below */ }
    // The documented shape is {data:{…}}; accept the neighbouring ones too.
    const data = [body?.data?.[0], body?.data, body].find((d) => d?.balance !== undefined);
    const balance = Number.parseFloat(data?.balance);
    if (!res.ok || !Number.isFinite(balance)) {
      onError(`${res.status} ${text.replaceAll(apiKey, '***').slice(0, 200)}`);
      return null;
    }
    return { balance, overdraft: Number.parseFloat(data.overdraft) || 0 };
  } catch (error) {
    onError(error instanceof Error ? error.name : 'request failed');
    return null;
  }
}

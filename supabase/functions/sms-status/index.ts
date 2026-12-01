// Asks sender.ge what happened to sent SMS and how much money is left.
// Sends no SMS. Callers: the hourly cron (x-cron-secret) or a signed-in
// administrator (the refresh button of the SMS page).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
import { checkDelivery, getBalance } from '../_shared/sms-status.ts';

const BATCH = 200;
const CONCURRENCY = 5;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');

  const secret = Deno.env.get('STATS_SMS_CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
    const { data: auth } = await db.auth.getUser(token);
    if (!auth?.user) return json({ error: 'Unauthorized' }, 401);
    const { data: admin } = await db.rpc('is_admin', { user_id: auth.user.id });
    if (admin !== true) return json({ error: 'Administrator access required' }, 403);
  }
  const apiKey = Deno.env.get('SENDER_API_KEY') ?? '';
  if (!apiKey) return json({ error: 'SENDER_API_KEY is not set' }, 500);

  let balanceError: string | undefined;
  const balance = await getBalance(apiKey, fetch, (reason) => (balanceError = reason));
  if (balance) await db.from('sms_balance').insert(balance);

  const summary = { checked: 0, delivered: 0, undelivered: 0, pending: 0, unknown: 0, balance, balanceError, more: false };
  const recent = new Date(Date.now() - 3 * 864e5).toISOString();
  for (const table of ['sms_log', 'sms_campaign_log']) {
    // Never asked yet, or still on the way within the last three days.
    const { data: rows, error } = await db
      .from(table)
      .select('provider_message_id, created_at')
      .not('provider_message_id', 'is', null)
      .or(`delivery_status.is.null,and(delivery_status.eq.pending,created_at.gt.${recent})`)
      .order('delivery_checked_at', { ascending: true, nullsFirst: true })
      .limit(BATCH);
    if (error) return json({ error: error.message }, 500);
    if (rows.length === BATCH) summary.more = true;

    let next = 0;
    let refused = false;
    const worker = async () => {
      while (!refused && next < rows.length) {
        const row = rows[next++];
        const age = (Date.now() - Date.parse(row.created_at)) / 36e5;
        const { delivery, fatal } = await checkDelivery(apiKey, row.provider_message_id, age);
        if (fatal) refused = true;
        if (!delivery) continue;
        const { error: failed } = await db
          .from(table)
          .update({ delivery_status: delivery, delivery_checked_at: new Date().toISOString() })
          .eq('provider_message_id', row.provider_message_id);
        if (failed) console.error('delivery update failed', table, failed.message);
        else {
          summary.checked++;
          summary[delivery]++;
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    if (refused) return json({ ...summary, error: 'sender.ge refused the API key' }, 502);
  }
  console.log('sms-status', JSON.stringify(summary));
  return json(summary);
});

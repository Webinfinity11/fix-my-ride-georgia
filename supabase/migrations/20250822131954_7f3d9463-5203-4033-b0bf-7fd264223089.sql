-- Create a scheduled job to update sitemap daily
SELECT cron.schedule(
  'update-sitemap-daily',
  '0 2 * * *', -- Run at 2 AM every day
  $$
  SELECT
    net.http_post(
        url:='https://kwozniwtygkdoagjegom.supabase.co/functions/v1/generate-sitemap',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer <REVOKED_SERVICE_ROLE_KEY_REMOVED>"}'::jsonb,
        body:='{"trigger": "scheduled_daily"}'::jsonb
    ) as request_id;
  $$
);
# SMS ანალიტიკა (`/dashboard/admin/sms`)

ჩანართები: მიმოხილვა, ჟურნალი, ეფექტი, გამორთული ნომრები.

## რას ნიშნავს ციფრები

- **გაგზავნილი** — sender.ge-მ მიიღო. **მიწოდებული / ვერ მიწოდდა** — ოპერატორის პასუხი.
- **ხარჯი** — SMS ნაწილები × `sms_part_price()` (0.025 ₾). ტარიფის ცვლილებისას შეცვალეთ ფუნქცია.
- **ბმული გახსნეს** — მხოლოდ პირადბმულიანი SMS (`fixup.ge/s/<კოდი>`).
- **VIP მოითხოვეს** — მოთხოვნა SMS-იდან 7 დღეში; დროში დამთხვევაა, მიზეზი არა.

## ჩართვის რიგი (მნიშვნელოვანია)

1. SQL Editor: `supabase/migrations/20261201100000_sms_analytics.sql`.
2. ფუნქციები: `sms-status` (ახალი), `stats-sms`, `lead-sms`, `promo-sms`.
3. სტატუსების საათობრივი შემოწმება (SQL Editor):

```sql
select cron.schedule('fixup-sms-status-hourly', '20 * * * *', $$
  select net.http_post(
    url := 'https://kwozniwtygkdoagjegom.supabase.co/functions/v1/sms-status',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <საჯარო anon გასაღები>',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'stats_sms_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
$$);
```

4. საიტის გამოქვეყნება და შემოწმება, რომ `https://fixup.ge/s/zzzzzz` მთავარ გვერდზე გადადის.
5. **მხოლოდ ამის შემდეგ:** Edge Functions Secrets → `STATS_SMS_SHORT_LINKS=true`.
   მანამდე SMS ძველი ბმულებით იგზავნება. გამორთვა: წაშალეთ ეს ცვლადი.

ძველი აქციისა და შეხსენების SMS-ებს პროვაიდერის ID არ შენახულა, ამიტომ მათი მიწოდება უცნობი რჩება.

ტესტები: `node --test scripts/sms-analytics.test.mjs`.

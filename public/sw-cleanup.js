// Previous workers cached REST reads and signed storage URLs across sessions.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await caches.delete('supabase-api');
    if (!(await caches.has('supabase-images'))) return;
    const images = await caches.open('supabase-images');
    const requests = await images.keys();
    await Promise.all(requests
      .filter(request => !new URL(request.url).pathname.startsWith('/storage/v1/object/public/'))
      .map(request => images.delete(request)));
  })());
});

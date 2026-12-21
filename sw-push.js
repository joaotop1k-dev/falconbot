// sw-push.js — Service Worker do FalconBot, só pra Web Push.
// Não faz cache nem funciona offline: a única razão dele existir é poder
// receber um evento "push" mesmo com a aba/navegador fechados e mostrar
// uma notificação do sistema operacional.

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'FalconBot', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'FalconBot';
  // ícone = logo do falcão; badge = falcão branco da barra de status (Android);
  // image = faixa "FalconBot · Venda aprovada" (Android e computador; o iPhone não mostra imagem grande)
  const options = {
    body: data.body || '',
    icon: data.icon || './assets/icon-192.png',
    badge: data.badge || './assets/badge-falcao.png',
    tag: data.tag || 'falconbot-venda',
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: data.url || './' },
  };
  if (data.image) options.image = data.image;
  if (Array.isArray(data.actions)) options.actions = data.actions;

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        if ('focus' in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

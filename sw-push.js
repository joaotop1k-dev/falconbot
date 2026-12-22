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
  const raw = (event.notification.data && event.notification.data.url) || './';
  let url;
  try { url = new URL(raw, self.location.origin).href; } catch (e) { url = new URL('./', self.location.origin).href; }
  event.waitUntil((async () => {
    const lista = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    let mesmaOrigem = null;
    for (const c of lista) {
      let cUrl;
      try { cUrl = new URL(c.url); } catch (e) { continue; }
      if (cUrl.href === url && 'focus' in c) return c.focus();
      if (!mesmaOrigem && 'focus' in c && cUrl.origin === new URL(url).origin) mesmaOrigem = c;
    }
    if (mesmaOrigem) {
      // aba já aberta em outra página do painel: leva para a página da notificação
      const focado = await mesmaOrigem.focus();
      const alvo = focado && 'navigate' in focado ? focado : mesmaOrigem;
      if ('navigate' in alvo) {
        try { const nav = await alvo.navigate(url); if (nav) return nav; } catch (e) { /* navegação bloqueada: só foca */ }
      }
      return alvo;
    }
    if (clients.openWindow) return clients.openWindow(url);
  })());
});

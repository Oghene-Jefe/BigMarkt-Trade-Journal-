// Shows BigMarkt's pop-up notifications. Nothing is cached, so pages always
// come from the network.
self.addEventListener("push", (event) => {
  let m = {};
  try {
    m = event.data.json();
  } catch {}
  event.waitUntil(
    self.registration.showNotification(m.title || "BigMarkt", {
      body: m.body || "You have a new message.",
      icon: "/icon-192.png",
      data: { url: "/notifications" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data.url;
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then(async (tabs) => {
      for (const tab of tabs) {
        try {
          await tab.focus();
          return await tab.navigate(url);
        } catch {}
      }
      return self.clients.openWindow(url);
    }),
  );
});

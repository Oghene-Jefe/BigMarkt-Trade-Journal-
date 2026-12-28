// The email version of an admin announcement.
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function announcementEmail(m: { title: string; body: string; link?: string }, unsubscribeUrl: string) {
  const text = [m.body, m.link, "—", "Replies to this email aren't read. Message us from Support in the app or website.", "You're getting this because you have a BigMarkt account.", `Unsubscribe: ${unsubscribeUrl}`]
    .filter(Boolean)
    .join("\n\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,sans-serif;color:#18181b">
<div style="max-width:560px;margin:0 auto;padding:24px">
<p style="font-size:18px;font-weight:bold;margin:0 0 16px">BigMarkt</p>
<div style="background:#ffffff;border:1px solid #e4e4e7;border-radius:8px;padding:24px">
<h1 style="font-size:20px;margin:0 0 12px">${esc(m.title)}</h1>
<p style="font-size:15px;line-height:1.6;margin:0;white-space:pre-line">${esc(m.body)}</p>
${m.link ? `<p style="margin:24px 0 0"><a href="${esc(m.link)}" style="background:#D4AF37;color:#000000;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:6px;display:inline-block">Open</a></p>` : ""}
</div>
<p style="font-size:12px;color:#71717a;line-height:1.6">Replies to this email aren't read. Message us from Support in the app or website.<br>You're getting this because you have a BigMarkt account.<br><a href="${esc(unsubscribeUrl)}" style="color:#71717a">Unsubscribe from these emails</a></p>
</div></body></html>`;
  return { subject: m.title, text, html };
}

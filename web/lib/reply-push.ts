// Asks the server to pop up a saved support reply on the person's phone. The
// reply is already sent, so a failure here is ignored.
export function pushSupportReply(messageId: string) {
  void fetch("/api/support/reply-push", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message_id: messageId }),
    keepalive: true, // still goes out if they leave the page
  }).catch(() => {});
}

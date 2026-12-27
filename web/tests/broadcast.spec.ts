import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { announcementBody, sendAnnouncement, splitAnnouncementLink } from "@/lib/broadcast";

type Row = Record<string, unknown>;

function fakeDb(people: number, fail: { read?: boolean; insertAfter?: number } = {}) {
  const ids = Array.from({ length: people }, (_, i) => `u${i}`);
  const rows: Row[] = [];
  let inserts = 0;
  const db = {
    from: (table: string) =>
      table === "profiles"
        ? {
            select: () => ({
              order: () => ({
                range: async (a: number, b: number) =>
                  fail.read
                    ? { data: null, error: { message: "read failed" } }
                    : { data: ids.slice(a, b + 1).map((id) => ({ id })), error: null },
              }),
            }),
          }
        : {
            insert: async (r: Row | Row[]) => {
              if (fail.insertAfter !== undefined && inserts++ >= fail.insertAfter) return { error: { message: "insert failed" } };
              rows.push(...[r].flat());
              return { error: null };
            },
          },
  };
  return { db: db as unknown as SupabaseClient, rows };
}

const message = { title: "Hello", body: "Text" };
// Columns that exist on the live table. `link` once broke every send.
const COLUMNS = ["user_id", "type", "title", "body", "read"];

describe("sendAnnouncement", () => {
  it("reaches everyone exactly once, past one page", async () => {
    for (const n of [0, 29, 500, 1201]) {
      const { db, rows } = fakeDb(n);
      expect(await sendAnnouncement(db, message)).toEqual({ sent: n, error: null });
      expect(new Set(rows.map((r) => r.user_id)).size).toBe(n);
      expect(rows.length).toBe(n);
    }
  });

  it("writes only columns the table has", async () => {
    const { db, rows } = fakeDb(1);
    await sendAnnouncement(db, message);
    expect(Object.keys(rows[0]).sort()).toEqual([...COLUMNS].sort());
    expect(rows[0].type).toBe("announcement");
  });

  it("sends only to the people chosen, and to nobody when none are", async () => {
    const { db, rows } = fakeDb(29);
    expect((await sendAnnouncement(db, message, [])).error).toBeTruthy();
    expect(rows).toEqual([]);
    expect((await sendAnnouncement(db, message, ["me", "u3"])).sent).toBe(2);
    expect(rows.map((r) => r.user_id)).toEqual(["me", "u3"]);
  });

  it("sends to nobody if people can't be read, and reports a partial send", async () => {
    const a = fakeDb(29, { read: true });
    expect((await sendAnnouncement(a.db, message)).error).toBeTruthy();
    expect(a.rows).toEqual([]);
    const b = fakeDb(1201, { insertAfter: 1 });
    expect(await sendAnnouncement(b.db, message)).toMatchObject({ sent: 500, error: { message: "insert failed" } });
  });
});

describe("announcement link", () => {
  it("round-trips, and ignores anything but a final https line", () => {
    expect(splitAnnouncementLink(announcementBody("Hi\nthere", "https://bigmarkt.co/a"))).toEqual({ text: "Hi\nthere", link: "https://bigmarkt.co/a" });
    for (const body of ["Hi", "Hi\njavascript:alert(1)", "Hi\nhttp://x.co", "see https://x.co now"]) {
      expect(splitAnnouncementLink(body)).toEqual({ text: body, link: null });
    }
  });
});

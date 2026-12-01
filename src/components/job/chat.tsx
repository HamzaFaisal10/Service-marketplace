"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip } from "lucide-react";
import { Avatar, cx } from "../ui";
import { Photo } from "../art";
import { uploadFile } from "../uploader";
import { sendMessageAction } from "@/app/(customer)/actions";

type Msg = { id: string; senderId: string | null; body: string; imageUrl: string | null; system: boolean; createdAt: string; readAt: string | null };

const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London" });
const time = (d: string) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

export function Chat({
  jobId, me, other, initial, initialStatus, disabled,
}: { jobId: string; me: string; other: { name: string; hue: number; sub: string }; initial: Msg[]; initialStatus: string; disabled?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const statusRef = useRef(initialStatus);
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Real-time via short polling: works on any host with no extra service.
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}/messages`, { cache: "no-store" });
        if (res.ok) {
          const j = (await res.json()) as { messages: Msg[]; status: string };
          if (!stop) {
            setMsgs((cur) => (cur.length !== j.messages.length || cur.at(-1)?.id !== j.messages.at(-1)?.id ? j.messages : cur));
            if (j.status !== statusRef.current) {
              statusRef.current = j.status;
              router.refresh();
            }
          }
        }
      } catch {}
    };
    const id = setInterval(tick, 3000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [jobId, router]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs.length]);

  const send = (body: string, imageUrl?: string) => {
    const temp: Msg = { id: `tmp-${Date.now()}`, senderId: me, body, imageUrl: imageUrl ?? null, system: false, createdAt: new Date().toISOString(), readAt: null };
    setMsgs((m) => [...m, temp]);
    setText("");
    start(async () => {
      const r = await sendMessageAction(jobId, body, imageUrl);
      if (r.error) {
        setErr(r.error);
        setMsgs((m) => m.filter((x) => x.id !== temp.id));
      }
    });
  };

  let lastDay = "";
  return (
    <section className="flex min-h-[560px] min-w-0 flex-col rounded-[18px] bg-white" aria-label="Messages">
      <div className="flex items-center gap-3 border-b border-line px-5 py-4">
        <Avatar name={other.name} hue={other.hue} size={40} />
        <div className="flex flex-col">
          <b>{other.name}</b>
          <span className="text-[13px] text-muted">{other.sub}</span>
        </div>
      </div>
      <div ref={scroller} className="flex max-h-[620px] min-h-[380px] flex-1 flex-col gap-3.5 overflow-y-auto bg-[#FAFCFB] p-5">
        {msgs.length === 0 && <p className="m-auto max-w-xs text-center text-sm text-muted">No messages yet. Say hello, share access details or ask a question.</p>}
        {msgs.map((m) => {
          const d = day(m.createdAt);
          const showDay = d !== lastDay;
          lastDay = d;
          const mine = m.senderId === me;
          return (
            <div key={m.id} className="contents">
              {showDay && <span className="self-center rounded-full bg-mist px-2.5 py-1 text-xs text-subtle">{d}</span>}
              {m.system ? (
                <span className="self-center rounded-full bg-amber-50 px-3 py-1.5 text-center text-[13px] font-semibold text-amber-800">
                  {m.body} · {time(m.createdAt)}
                </span>
              ) : (
                <div className={cx("flex max-w-[78%] flex-col gap-1", mine ? "items-end self-end" : "self-start")}>
                  {m.imageUrl && (
                    <span className="block h-[140px] w-[210px] overflow-hidden rounded-2xl">
                      <Photo src={m.imageUrl} alt="Photo in chat" />
                    </span>
                  )}
                  {m.body && (
                    <span className={cx("whitespace-pre-wrap px-3.5 py-3 text-[15px] leading-snug", mine ? "rounded-[16px_16px_4px_16px] bg-brand text-white" : "rounded-[16px_16px_16px_4px] border border-line bg-white")}>{m.body}</span>
                  )}
                  <span className="text-xs text-subtle">
                    {mine ? "You" : other.name.split(" ")[0]} · {time(m.createdAt)}
                    {mine && m.readAt ? " · Read" : ""}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {disabled ? (
        <p className="border-t border-line px-5 py-4 text-sm text-muted">{disabled}</p>
      ) : (
        <form
          className="flex items-center gap-2.5 border-t border-line px-4 py-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) send(text.trim());
          }}
        >
          <button type="button" aria-label="Attach a photo" onClick={() => fileRef.current?.click()} className="flex h-11 w-11 flex-none items-center justify-center rounded-xl border border-line text-ink">
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <Paperclip size={18} />}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setUploading(true);
              try {
                const up = await uploadFile(f, "chat");
                send("", up.url);
              } catch (x) {
                setErr((x as Error).message);
              } finally {
                setUploading(false);
              }
            }}
          />
          <label className="sr-only" htmlFor={`msg-${jobId}`}>
            Message
          </label>
          <input id={`msg-${jobId}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" className="min-w-0 flex-1 rounded-xl border border-line-2 px-3.5 py-3 outline-none focus:border-brand" />
          <button disabled={pending || !text.trim()} className="rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-60">
            Send
          </button>
        </form>
      )}
      {err && <p className="px-5 pb-3 text-sm font-semibold text-red-700">{err}</p>}
    </section>
  );
}

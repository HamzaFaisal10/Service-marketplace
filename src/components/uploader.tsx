"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, X } from "lucide-react";
import { cx } from "./ui";

async function compress(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 350_000) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
}

export async function uploadFile(file: File, folder: string) {
  const f = await compress(file);
  const body = new FormData();
  body.set("file", f);
  body.set("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error ?? "Upload failed");
  return j as { url: string; name: string; sizeKb: number };
}

/** Image picker that uploads immediately and submits the URLs as a JSON hidden field. */
export function PhotoUploader({ name, folder, max = 6, initial = [], label = "+ Add" }: { name: string; folder: string; max?: number; initial?: string[]; label?: string }) {
  const [urls, setUrls] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      <div className="flex flex-wrap gap-2.5">
        {urls.map((u, i) => (
          <span key={i} className="relative h-20 w-24 overflow-hidden rounded-[10px] bg-mist">
            {u.startsWith("data:application/pdf") || u.endsWith(".pdf") ? (
              <span className="flex h-full items-center justify-center"><FileText aria-hidden="true" /></span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
            )}
            <button type="button" aria-label="Remove photo" onClick={() => setUrls(urls.filter((_, j) => j !== i))} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white">
              <X size={14} />
            </button>
          </span>
        ))}
        {urls.length < max && (
          <button type="button" onClick={() => ref.current?.click()} disabled={busy} className={cx("flex h-20 w-24 items-center justify-center rounded-[10px] border-[1.5px] border-dashed border-brand-200 bg-white font-bold text-brand", busy && "opacity-60")}>
            {busy ? <Loader2 className="animate-spin" size={20} /> : label}
          </button>
        )}
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []).slice(0, max - urls.length);
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          setErr("");
          try {
            const up: string[] = [];
            for (const f of files) up.push((await uploadFile(f, folder)).url);
            setUrls((cur) => [...cur, ...up]);
          } catch (x) {
            setErr((x as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      {err && <span className="text-sm font-semibold text-red-700">{err}</span>}
    </div>
  );
}

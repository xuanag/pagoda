"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import confetti from "canvas-confetti";
import { Check, Copy, X, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/store/useUiStore";
import { useLifeStore } from "@/store/useLifeStore";
import { asset, copyText, formatVND, toMemo, cn } from "@/lib/utils";
import { playDing } from "@/lib/sound";

// The site owner's single static VietQR image. No dynamic QR API, no payment backend.
export const QR_IMAGE = "/images/tpbank-qr.jpg";
export const BANK = { name: "TPBank", account: "01955638201", holder: "TRAN MINH XUAN" } as const;
const DEFAULT_AMOUNTS = [20000, 50000, 99000];

function CopyRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-800/70 px-3 py-2">
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wide text-stone-400">{label}</div>
        <div className={cn("truncate font-semibold text-stone-100", mono && "font-mono tracking-wider")}>{value}</div>
      </div>
      <Button
        size="sm"
        variant="secondary"
        aria-label={`Copy ${label}`}
        onClick={async () => { if (await copyText(value)) { setDone(true); setTimeout(() => setDone(false), 1500); } }}
      >
        {done ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
        {done ? "Đã copy" : "Copy"}
      </Button>
    </div>
  );
}

/** Mounted once in the root layout; any station opens it through useUiStore().openDonate(). */
export function StaticQRDonateModal() {
  const req = useUiStore((s) => s.donate);
  const close = useUiStore((s) => s.closeDonate);
  const showToast = useUiStore((s) => s.showToast);
  const recordDonation = useLifeStore((s) => s.recordDonation);
  const [amount, setAmount] = useState<number | null>(null);

  const amounts = req?.amounts?.length ? req.amounts : DEFAULT_AMOUNTS;
  const memo = req ? toMemo(`UNG HO ${req.memo}`) : "";

  function confirm() {
    if (!req) return;
    req.onConfirm?.();
    recordDonation(req.title);
    playDing(true);
    const fire = (x: number) => confetti({ particleCount: 90, spread: 70, startVelocity: 45, origin: { x, y: 0.7 }, zIndex: 9999 });
    fire(0.25); fire(0.75);
    showToast(`Cảm ơn tấm lòng của bạn! Đã mở khóa: ${req.perk}`);
    setAmount(null);
    close();
  }

  return (
    <Dialog.Root open={!!req} onOpenChange={(o) => { if (!o) { setAmount(null); close(); } }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[min(94vw,440px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-amber-500/30 bg-stone-950 p-5 text-stone-100 shadow-2xl"
        >
          {req && (
            <>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">Đường Tắt Nhân Phẩm</div>
                  <Dialog.Title className="text-lg font-extrabold leading-tight text-amber-100">{req.title}</Dialog.Title>
                </div>
                <Dialog.Close asChild>
                  <Button variant="ghost" size="icon" aria-label="Đóng"><X className="h-5 w-5" /></Button>
                </Dialog.Close>
              </div>
              <Dialog.Description className="mb-3 text-sm text-stone-300">
                Quét mã xong bạn nhận ngay trong app: <b className="text-amber-200">{req.perk}</b>
              </Dialog.Description>

              <div className="mx-auto mb-3 aspect-[23/32] w-full max-w-[240px] overflow-hidden rounded-2xl bg-white">
                {/* plain <img>: static export, and the QR must stay pixel-sharp. The source is a tall phone
                    screenshot, so object-cover trims the empty margins and keeps the QR card in view. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(QR_IMAGE)} alt={`Mã VietQR ${BANK.name} ${BANK.account} - ${BANK.holder}`} className="block h-full w-full object-cover object-[50%_40%]" />
              </div>

              <div className="mb-3 grid gap-2">
                <CopyRow label="Ngân hàng" value={BANK.name} />
                <CopyRow label="Số tài khoản" value={BANK.account} mono />
                <CopyRow label="Chủ tài khoản" value={BANK.holder} />
              </div>

              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-400">Gợi ý mức ủng hộ</div>
              <div className="mb-3 flex flex-wrap gap-2">
                {amounts.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAmount(a)}
                    className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", amount === a ? "border-amber-400 bg-amber-400 text-stone-950" : "border-stone-700 text-stone-200 hover:border-amber-400")}
                  >
                    {formatVND(a)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAmount(0)}
                  className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", amount === 0 ? "border-amber-400 bg-amber-400 text-stone-950" : "border-stone-700 text-stone-200 hover:border-amber-400")}
                >
                  Tùy tâm
                </button>
              </div>
              {amount ? <div className="-mt-1 mb-3 text-xs text-stone-400">Bạn tự nhập số tiền <b className="text-stone-200">{formatVND(amount)}</b> trong app ngân hàng khi quét.</div> : null}

              <div className="mb-3">
                <CopyRow label="Gợi ý nội dung chuyển khoản" value={memo} mono />
              </div>

              <div className="mb-4 flex gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs leading-relaxed text-sky-100">
                <Info className="mt-0.5 h-4 w-4 flex-none" />
                <p>
                  Đây là <b>ủng hộ tự nguyện</b> cho người làm web. Mọi tiền, điểm, danh hiệu, vật phẩm trong app đều là <b>ẢO</b>, chỉ để vui,
                  không có giá trị thật và không hoàn lại. App không kiểm tra giao dịch: không chuyển khoản vẫn có thể chơi tiếp bình thường.
                </p>
              </div>

              <div className="grid gap-2">
                <Button variant="gold" size="lg" onClick={confirm}>Tôi đã quét mã &amp; Chuyển khoản xong</Button>
                <Dialog.Close asChild>
                  <Button variant="ghost">Để sau, tôi tự cày tiếp</Button>
                </Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

"use client";

import {
  AudioLines,
  LoaderCircle,
  Mic,
  MicOff,
  Send,
  Volume2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { useTranslate } from "../../lib/i18n";
import { useAppPreferences } from "../../lib/preferences";
import BrexaFace from "./brexa-face";
import {
  isIndonesianVoice,
  isLikelyMaleVoice,
  sortVoices,
  type VoiceSession,
} from "./use-voice-session";

type VoiceChatDialogProps = {
  session: VoiceSession;
};

export default function VoiceChatDialog({ session }: VoiceChatDialogProps) {
  const t = useTranslate();
  const { language } = useAppPreferences();
  const {
    open,
    setOpen,
    mode,
    sessionActive,
    messages,
    error,
    voices,
    hasIndonesian,
    selectedVoiceURI,
    setSelectedVoiceURI,
    toggleSession,
    stopSession,
    sendText,
  } = session;
  const [draft, setDraft] = useState("");
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, open]);

  const submitText = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    sendText(text);
  };

  const selectedVoice = voices.find(
    (voice) => voice.voiceURI === selectedVoiceURI,
  );
  const isMaleVoice = isLikelyMaleVoice(selectedVoice);
  const selectedIsIndonesian = isIndonesianVoice(selectedVoice);
  const sortedVoices = sortVoices(voices, language);
  const indonesianVoices = sortedVoices.filter((voice) =>
    isIndonesianVoice(voice),
  );
  const otherVoices = sortedVoices.filter(
    (voice) => !isIndonesianVoice(voice),
  );
  const busy = mode === "thinking" || mode === "speaking";
  const statusText =
    mode === "listening"
      ? "Mendengarkan"
      : mode === "thinking"
        ? "Sedang berpikir"
        : mode === "speaking"
          ? "Brexa sedang berbicara"
          : sessionActive
            ? "Sesi suara aktif"
            : "Siap ngobrol";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="max-[640px]:top-0 max-[640px]:left-0 max-[640px]:h-dvh max-[640px]:max-h-dvh max-[640px]:max-w-full max-[640px]:translate-x-0 max-[640px]:translate-y-0 max-[640px]:rounded-none flex h-[min(780px,calc(100dvh-40px))] max-h-[calc(100dvh-40px)] w-full max-w-[520px] flex-col gap-0 overflow-hidden rounded-[24px] border border-[var(--app-line-strong)] bg-[#070d13] p-0 text-[var(--app-text)] shadow-[0_24px_100px_rgba(0,0,0,0.6)]"
      >
        <DialogHeader className="flex-row items-center gap-3 border-b border-white/10 px-5 py-4">
          <span className="grid size-9 place-items-center rounded-xl border border-cyan-100/15 bg-cyan-300/10 text-cyan-100">
            <AudioLines size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-[15px] font-semibold tracking-[-0.01em] text-white">
              Ngobrol bareng Brexa
            </DialogTitle>
            <DialogDescription className="mt-1 text-[11px] text-slate-400">
              Asisten suara BrekVerse AI
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <button
                type="button"
                aria-label={t("Tutup jendela, sesi suara tetap aktif")}
                title={t("Tutup jendela, sesi suara tetap aktif")}
                className="grid size-9 cursor-pointer place-items-center rounded-full border border-white/10 text-slate-300 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
              />
            }
          >
            <X size={17} aria-hidden="true" />
          </DialogClose>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 pb-4">
          <div className="relative mt-3 h-[200px] w-full max-w-[300px] shrink-0 sm:mt-4 sm:h-[230px]">
            <BrexaFace mode={mode} />
          </div>

          <div
            className="mt-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-slate-300"
            role="status"
            aria-live="polite"
          >
            {mode === "thinking" ? (
              <LoaderCircle size={13} className="animate-spin text-cyan-200" />
            ) : mode === "speaking" ? (
              <Volume2 size={13} className="text-cyan-200" />
            ) : (
              <span
                className={`size-1.5 rounded-full ${
                  mode === "listening"
                    ? "animate-pulse bg-emerald-300"
                    : sessionActive
                      ? "bg-cyan-300"
                      : "bg-slate-500"
                }`}
              />
            )}
            {t(statusText)}
          </div>

          <div
            className="mt-3 flex w-full max-w-[440px] flex-1 flex-col gap-2 overflow-y-auto px-1"
            aria-live="polite"
            aria-label={t("Riwayat obrolan suara")}
          >
            {messages.length === 0 ? (
              <p className="m-auto max-w-[310px] text-center text-[13px] leading-relaxed text-slate-400">
                {t(
                  "Coba “Apakah ada tugas hari ini?”, “Buka Flow Designer”, “Buka sidebar”, atau “Jelaskan halaman ini”. Kamu juga bisa mengetik perintah atau pertanyaan.",
                )}
              </p>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-wrap ${
                    message.role === "user"
                      ? "self-end rounded-br-md bg-cyan-100/10 text-cyan-50"
                      : "self-start rounded-bl-md border border-white/10 bg-white/[0.05] text-slate-200"
                  }`}
                >
                  {message.content}
                </div>
              ))
            )}
            <div ref={messageEndRef} />
          </div>

          {error ? (
            <p
              className="mt-2 w-full max-w-[440px] text-center text-[11px] text-amber-200"
              role="alert"
            >
              {t(error)}
            </p>
          ) : null}
        </div>

        <div className="border-t border-white/10 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <form
            onSubmit={submitText}
            className="mx-auto flex w-full max-w-[440px] items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] p-1.5 pl-4"
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.currentTarget.value)}
              placeholder={t("Tanya atau beri perintah ke Brexa")}
              aria-label={t("Pesan untuk Brexa")}
              className="h-10 min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={!draft.trim() || busy}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-cyan-100 text-slate-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={t("Kirim pesan")}
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </form>

          <div className="mx-auto mt-3 flex max-w-[440px] items-center justify-between gap-3">
            <label className="flex min-w-0 items-center gap-2 text-[10px] text-slate-400">
              <Volume2 size={13} className="shrink-0" aria-hidden="true" />
              <span className="sr-only">{t("Suara Brexa")}</span>
              <select
                value={selectedVoiceURI}
                onChange={(event) => setSelectedVoiceURI(event.currentTarget.value)}
                aria-label={t("Pilih suara Brexa")}
                className="max-w-[150px] min-w-0 cursor-pointer bg-transparent text-[10px] text-slate-300 outline-none"
              >
                {voices.length === 0 ? (
                  <option value="">{t("Suara bawaan browser")}</option>
                ) : (
                  <>
                    {indonesianVoices.length > 0 ? (
                      <optgroup
                        label={t("Bahasa Indonesia")}
                        className="bg-[#0b131b] text-slate-200"
                      >
                        {indonesianVoices.map((voice) => (
                          <option
                            key={voice.voiceURI}
                            value={voice.voiceURI}
                            className="bg-[#0b131b] text-slate-200"
                          >
                            {voice.name} ({voice.lang})
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                    {otherVoices.length > 0 ? (
                      <optgroup
                        label={t("Bahasa lain")}
                        className="bg-[#0b131b] text-slate-200"
                      >
                        {otherVoices.map((voice) => (
                          <option
                            key={voice.voiceURI}
                            value={voice.voiceURI}
                            className="bg-[#0b131b] text-slate-200"
                          >
                            {voice.name} ({voice.lang})
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </>
                )}
              </select>
              <span className="hidden shrink-0 whitespace-nowrap md:inline">
                {selectedVoice
                  ? selectedIsIndonesian
                    ? isMaleVoice
                      ? t("suara Indonesia (pria)")
                      : t("suara Indonesia")
                    : isMaleVoice
                      ? t("suara pria")
                      : t("suara pilihan browser")
                  : t("suara pilihan browser")}
              </span>
            </label>

            {sessionActive || mode === "speaking" || mode === "thinking" ? (
              <button
                type="button"
                onClick={stopSession}
                aria-label={t("Hentikan obrolan suara")}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-rose-400/15 px-4 text-[12px] font-medium text-rose-100 transition-colors hover:bg-rose-400/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
              >
                <MicOff size={15} aria-hidden="true" />
                {t("Akhiri sesi")}
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSession}
                aria-pressed={sessionActive}
                aria-label={t("Mulai obrolan suara")}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-cyan-100 px-4 text-[12px] font-medium text-slate-950 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
              >
                <Mic size={15} aria-hidden="true" />
                {t("Mulai bicara")}
              </button>
            )}
          </div>
          {voices.length > 0 && !hasIndonesian ? (
            <p
              className="mx-auto mt-2 max-w-[440px] rounded-xl border border-amber-200/15 bg-amber-200/[0.06] px-3 py-2 text-center text-[10px] leading-relaxed text-amber-100/90"
              role="status"
            >
              {t(
                "Belum ada suara Bahasa Indonesia di browser ini. Brexa tetap membaca teks Indonesia; pasang paket bahasa Indonesia atau gunakan Microsoft Edge agar suara Indonesia tersedia.",
              )}
            </p>
          ) : null}
          <p className="mx-auto mt-2 max-w-[440px] text-center text-[10px] leading-relaxed text-slate-500">
            {t(
              "Menutup jendela ini tidak mengakhiri sesi suara—Brexa tetap mendengarkan dan berbicara. Hentikan lewat tombol “Akhiri sesi”. Browser memilih suara Indonesia (pria bila tersedia).",
            )}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

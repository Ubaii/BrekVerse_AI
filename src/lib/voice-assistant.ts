import type { CalendarEventItem, TaskItem } from "./api/backend";

export type AssistantLanguage = "id" | "en";

export type VoiceViewId =
  | "chat"
  | "dashboard"
  | "tasks"
  | "calendar"
  | "notes"
  | "flow"
  | "integrations"
  | "settings";

export const VOICE_VIEW_LABELS: Record<
  VoiceViewId,
  { id: string; en: string }
> = {
  chat: { id: "Chat", en: "Chat" },
  dashboard: { id: "Dashboard", en: "Dashboard" },
  tasks: { id: "Tugas", en: "Tasks" },
  calendar: { id: "Kalender", en: "Calendar" },
  notes: { id: "Catatan", en: "Notes" },
  flow: { id: "Flow Designer", en: "Flow Designer" },
  integrations: { id: "Integrasi", en: "Integrations" },
  settings: { id: "Pengaturan", en: "Settings" },
};

export type NavigationTarget = VoiceViewId | "sidebar";

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!.,;:"'“”‘’]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const NAVIGATION_TARGETS: Array<[RegExp, VoiceViewId]> = [
  [/\b(flow\s*designer|flowchart|flow chart|diagram(?:\s+alur)?|use\s*case|alur(?:\s+kerja)?|flow)\b/, "flow"],
  [/\b(dashboard|beranda|ringkasan)\b/, "dashboard"],
  [/\b(tugas|task|assignment|deadlines?)\b/, "tasks"],
  [/\b(kalender|jadwal|agenda)\b/, "calendar"],
  [/\b(catatan|notes?)\b/, "notes"],
  [/\b(integrasi|integrations?)\b/, "integrations"],
  [/\b(pengaturan|settings?)\b/, "settings"],
  [/\b(chat|obrolan)\b/, "chat"],
];

const SIDEBAR_TARGET =
  /\b(sidebar|menu(?:\s+(?:samping|navigasi|utama))?|navigasi|navigation(?:\s+menu)?)\b/;

const NAV_COMMAND =
  /^(?:(?:tolong|please|brexa|coba)\s+)*(?:buka(?:kan)?|tampilkan|pergi ke|masuk ke|pindah ke|arahkan ke|open|show|go to|navigate to|switch to|take me to)\s+(?:(?:halaman|fitur|menu|page|the)\s+)?(.+)$/i;

/** Mengenali perintah navigasi seperti "buka tugas" atau "open flow designer". */
export function findNavigationTarget(text: string): NavigationTarget | null {
  const command = NAV_COMMAND.exec(text.trim());
  if (!command) return null;
  const target = normalizeText(command[1]);
  if (!target) return null;
  if (SIDEBAR_TARGET.test(target)) return "sidebar";
  return NAVIGATION_TARGETS.find(([pattern]) => pattern.test(target))?.[1] ?? null;
}

export function isExplainCurrentView(text: string): boolean {
  return /\b(jelasin|jelaskan|terangkan|apa fungsi|apa kegunaan|tentang halaman|coba jelasin|explain this|explain this page|what is this page|describe this)\b/i.test(
    text,
  );
}

export type VoiceDataIntentKind =
  | "tasks-day"
  | "calendar-day"
  | "tasks-list"
  | "calendar-upcoming"
  | "day-briefing";

export type VoiceDataIntent = {
  kind: VoiceDataIntentKind;
  /** 0 = hari ini, 1 = besok. */
  dayOffset: number;
};

const TASK_WORDS =
  /\b(tugas|tugasku|task|tasks|assignment|assignments|deadline|deadlines|tenggat|pr|pekerjaan rumah)\b/;
const SCHEDULE_WORDS =
  /\b(jadwal|jadwalnya|agenda|kalender|calendar|schedule|event|events|acara|kegiatan|kelas|kuliah)\b/;
const TODAY_WORDS = /\b(hari ini|today)\b/;
const TOMORROW_WORDS = /\b(besok|tomorrow)\b/;
const UPCOMING_WORDS =
  /\b(terdekat|mendatang|berikutnya|upcoming|next|minggu ini|this week|nanti)\b/;
const QUESTION_WORDS =
  /\b(apa|apakah|ada|berapa|kapan|daftar|list|tunjuk|lihat|cek|periksa|ringkas|ringkasan|info|bagaimana|gimana|mana|saja|punya|what|any|show|check|brief|summary)\b/;

/** Mendeteksi pertanyaan tentang data pengguna (tugas, deadline, jadwal). */
export function detectDataIntent(rawText: string): VoiceDataIntent | null {
  const text = normalizeText(rawText);
  if (!text) return null;

  const asksTasks = TASK_WORDS.test(text);
  const asksSchedule = SCHEDULE_WORDS.test(text);
  if (!asksTasks && !asksSchedule) return null;

  const dayOffset = TOMORROW_WORDS.test(text) ? 1 : 0;
  const asksDay = TODAY_WORDS.test(text) || TOMORROW_WORDS.test(text);
  const asksUpcoming = UPCOMING_WORDS.test(text);
  const isQuestion = QUESTION_WORDS.test(text) || asksUpcoming || asksDay;

  // "buka tugas" dan sejenisnya ditangani sebagai navigasi lebih dulu.
  if (!isQuestion) return null;

  if (asksTasks && asksSchedule && asksDay) {
    return { kind: "day-briefing", dayOffset };
  }
  if (asksTasks && asksDay) {
    return { kind: "tasks-day", dayOffset };
  }
  if (asksSchedule && asksDay) {
    return { kind: "calendar-day", dayOffset };
  }
  if (asksTasks) {
    if (asksUpcoming) return { kind: "tasks-list", dayOffset };
    return { kind: "tasks-list", dayOffset };
  }
  return { kind: "calendar-upcoming", dayOffset };
}

type VoiceData = {
  tasks: TaskItem[];
  events: CalendarEventItem[];
};

function parseIso(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function dayWindow(now: Date, offset: number) {
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset,
    0,
    0,
    0,
    0,
  );
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset + 1,
    0,
    0,
    0,
    0,
  );
  return { start, end };
}

function localeFor(lang: AssistantLanguage) {
  return lang === "en" ? "en-US" : "id-ID";
}

function formatDay(date: Date, lang: AssistantLanguage): string {
  return date.toLocaleDateString(localeFor(lang), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatClock(date: Date, lang: AssistantLanguage): string {
  return date.toLocaleTimeString(localeFor(lang), {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMoment(date: Date, lang: AssistantLanguage): string {
  const day = formatDay(date, lang);
  const clock = formatClock(date, lang);
  return lang === "en" ? `${day} at ${clock}` : `${day} pukul ${clock}`;
}

function dayWord(offset: number, lang: AssistantLanguage): string {
  if (lang === "en") return offset === 1 ? "tomorrow" : "today";
  return offset === 1 ? "besok" : "hari ini";
}

function isActiveTask(task: TaskItem): boolean {
  return task.status !== "done";
}

function sortByDue(tasks: TaskItem[]): TaskItem[] {
  return [...tasks].sort((left, right) => {
    const leftDue = parseIso(left.due_at)?.getTime() ?? Number.POSITIVE_INFINITY;
    const rightDue = parseIso(right.due_at)?.getTime() ?? Number.POSITIVE_INFINITY;
    return leftDue - rightDue;
  });
}

function describeTask(
  task: TaskItem,
  lang: AssistantLanguage,
  now: Date,
): string {
  const due = parseIso(task.due_at);
  const course = task.course?.trim();
  const coursePart = course
    ? lang === "en"
      ? `, course ${course}`
      : `, mata kuliah ${course}`
    : "";
  if (!due) {
    return lang === "en"
      ? `"${task.title}"${coursePart}, no due date set`
      : `"${task.title}"${coursePart}, tanpa tanggal deadline`;
  }
  const overdue = due.getTime() < now.getTime();
  if (lang === "en") {
    return `"${task.title}"${coursePart}, ${overdue ? "was due" : "due"} ${formatMoment(due, lang)}`;
  }
  return `"${task.title}"${coursePart}, ${overdue ? "sudah lewat deadline" : "deadline"} ${formatMoment(due, lang)}`;
}

function describeEvent(event: CalendarEventItem, lang: AssistantLanguage): string {
  const start = parseIso(event.starts_at);
  if (!start) return `"${event.title}"`;
  const location = event.location?.trim();
  const locationPart = location
    ? lang === "en"
      ? ` at ${location}`
      : ` di ${location}`
    : "";
  if (event.all_day) {
    return lang === "en"
      ? `"${event.title}" all day on ${formatDay(start, lang)}${locationPart}`
      : `"${event.title}" sepanjang hari pada ${formatDay(start, lang)}${locationPart}`;
  }
  return lang === "en"
    ? `"${event.title}" on ${formatMoment(start, lang)}${locationPart}`
    : `"${event.title}" pada ${formatMoment(start, lang)}${locationPart}`;
}

function sentenceList(parts: string[], lang: AssistantLanguage): string {
  if (parts.length <= 1) return parts.join("");
  if (parts.length === 2) {
    return lang === "en"
      ? `${parts[0]} and ${parts[1]}`
      : `${parts[0]} dan ${parts[1]}`;
  }
  const head = parts.slice(0, -1).join(", ");
  return lang === "en"
    ? `${head}, and ${parts[parts.length - 1]}`
    : `${head}, dan ${parts[parts.length - 1]}`;
}

function listTasks(tasks: TaskItem[], lang: AssistantLanguage, now: Date, max = 4) {
  const shown = tasks.slice(0, max).map((task) => describeTask(task, lang, now));
  const rest = tasks.length - shown.length;
  const more =
    rest > 0
      ? lang === "en"
        ? `, plus ${rest} more`
        : `, dan ${rest} lainnya`
      : "";
  return `${sentenceList(shown, lang)}${more}`;
}

function listEvents(events: CalendarEventItem[], lang: AssistantLanguage, max = 4) {
  const shown = events.slice(0, max).map((event) => describeEvent(event, lang));
  const rest = events.length - shown.length;
  const more =
    rest > 0
      ? lang === "en"
        ? `, plus ${rest} more`
        : `, dan ${rest} lainnya`
      : "";
  return `${sentenceList(shown, lang)}${more}`;
}

function eventsInWindow(
  events: CalendarEventItem[],
  start: Date,
  end: Date,
): CalendarEventItem[] {
  return events
    .filter((event) => {
      const eventStart = parseIso(event.starts_at);
      const eventEnd = parseIso(event.ends_at) ?? eventStart;
      if (!eventStart || !eventEnd) return false;
      return eventEnd.getTime() > start.getTime() && eventStart.getTime() < end.getTime();
    })
    .sort(
      (left, right) =>
        (parseIso(left.starts_at)?.getTime() ?? 0) -
        (parseIso(right.starts_at)?.getTime() ?? 0),
    );
}

function upcomingEvents(
  events: CalendarEventItem[],
  from: Date,
): CalendarEventItem[] {
  return events
    .filter((event) => {
      const starts = parseIso(event.starts_at);
      const ends = parseIso(event.ends_at) ?? starts;
      if (!starts || !ends) return false;
      return ends.getTime() >= from.getTime();
    })
    .sort(
      (left, right) =>
        (parseIso(left.starts_at)?.getTime() ?? 0) -
        (parseIso(right.starts_at)?.getTime() ?? 0),
    );
}

function tasksInWindow(
  tasks: TaskItem[],
  start: Date,
  end: Date,
): TaskItem[] {
  return sortByDue(
    tasks.filter((task) => {
      if (!isActiveTask(task)) return false;
      const due = parseIso(task.due_at);
      if (!due) return false;
      return due.getTime() >= start.getTime() && due.getTime() < end.getTime();
    }),
  );
}

function buildTasksDayReply(
  intent: VoiceDataIntent,
  data: VoiceData,
  now: Date,
  lang: AssistantLanguage,
): string {
  const offset = intent.dayOffset;
  const word = dayWord(offset, lang);
  const { start, end } = dayWindow(now, offset);
  const active = data.tasks.filter(isActiveTask);
  const dueInDay = tasksInWindow(active, start, end);
  const eventsToday = eventsInWindow(data.events, start, end);
  const parts: string[] = [];

  if (dueInDay.length > 0) {
    parts.push(
      lang === "en"
        ? `There ${dueInDay.length === 1 ? "is" : "are"} ${dueInDay.length} task${dueInDay.length === 1 ? "" : "s"} due ${word}: ${listTasks(dueInDay, lang, now)}.`
        : `Ada ${dueInDay.length} tugas yang deadline-nya ${word}: ${listTasks(dueInDay, lang, now)}.`,
    );
  } else {
    const upcoming = sortByDue(
      active.filter((task) => {
        const due = parseIso(task.due_at);
        return due !== null && due.getTime() >= now.getTime();
      }),
    );
    const overdue = sortByDue(
      active.filter((task) => {
        const due = parseIso(task.due_at);
        return due !== null && due.getTime() < now.getTime();
      }),
    ).reverse();

    if (active.length === 0 && data.tasks.length > 0) {
      parts.push(
        lang === "en"
          ? `No tasks are due ${word}. All your saved tasks are already done.`
          : `Belum ada tugas yang deadline-nya ${word}. Semua tugas yang tersimpan sudah selesai.`,
      );
    } else if (active.length === 0) {
      parts.push(
        lang === "en"
          ? `No tasks are due ${word}. You haven't saved any tasks yet.`
          : `Belum ada tugas yang deadline-nya ${word}. Belum ada tugas yang tersimpan di akunmu.`,
      );
    } else {
      parts.push(
        lang === "en"
          ? `No tasks are due ${word}.`
          : `Belum ada tugas yang deadline-nya ${word}.`,
      );
      if (upcoming.length > 0) {
        const next = upcoming[0];
        parts.push(
          lang === "en"
            ? `The nearest deadline you set is ${describeTask(next, lang, now)}.`
            : `Deadline terdekat yang kamu atur adalah ${describeTask(next, lang, now)}.`,
        );
        if (upcoming.length > 1) {
          const second = upcoming[1];
          parts.push(
            lang === "en"
              ? `After that: ${describeTask(second, lang, now)}.`
              : `Berikutnya: ${describeTask(second, lang, now)}.`,
          );
        }
      } else if (overdue.length > 0) {
        parts.push(
          lang === "en"
            ? `The latest recorded deadline has passed: ${describeTask(overdue[0], lang, now)}.`
            : `Deadline terakhir yang tercatat sudah lewat: ${describeTask(overdue[0], lang, now)}.`,
        );
      }
    }
  }

  if (eventsToday.length > 0) {
    parts.push(
      lang === "en"
        ? `On your schedule ${word}: ${listEvents(eventsToday, lang)}.`
        : `Agenda ${word}: ${listEvents(eventsToday, lang)}.`,
    );
  } else {
    const nextEvent = upcomingEvents(data.events, offset === 1 ? end : now)[0];
    if (nextEvent) {
      parts.push(
        lang === "en"
          ? `Nothing on your schedule ${word}. The nearest event is ${describeEvent(nextEvent, lang)}.`
          : `Tidak ada agenda ${word}. Agenda terdekat: ${describeEvent(nextEvent, lang)}.`,
      );
    } else if (data.events.length === 0) {
      parts.push(
        lang === "en"
          ? "You haven't added any calendar events yet."
          : "Belum ada agenda yang tersimpan di kalendermu.",
      );
    } else {
      parts.push(
        lang === "en"
          ? `Nothing on your schedule ${word}.`
          : `Tidak ada agenda ${word}.`,
      );
    }
  }

  return parts.join(" ");
}

function buildCalendarDayReply(
  intent: VoiceDataIntent,
  data: VoiceData,
  now: Date,
  lang: AssistantLanguage,
): string {
  const offset = intent.dayOffset;
  const word = dayWord(offset, lang);
  const { start, end } = dayWindow(now, offset);
  const eventsToday = eventsInWindow(data.events, start, end);
  if (eventsToday.length > 0) {
    return lang === "en"
      ? `You have ${eventsToday.length} event${eventsToday.length === 1 ? "" : "s"} ${word}: ${listEvents(eventsToday, lang)}.`
      : `Ada ${eventsToday.length} agenda ${word}: ${listEvents(eventsToday, lang)}.`;
  }
  const nextEvent = upcomingEvents(data.events, offset === 1 ? end : now)[0];
  if (nextEvent) {
    return lang === "en"
      ? `There are no events ${word}. The nearest event is ${describeEvent(nextEvent, lang)}.`
      : `Tidak ada agenda ${word}. Agenda terdekat: ${describeEvent(nextEvent, lang)}.`;
  }
  return lang === "en"
    ? `There are no events ${word}, and nothing is scheduled after that yet.`
    : `Tidak ada agenda ${word}, dan belum ada agenda lain yang tersimpan.`;
}

function buildTasksListReply(
  data: VoiceData,
  now: Date,
  lang: AssistantLanguage,
): string {
  const active = sortByDue(data.tasks.filter(isActiveTask));
  if (active.length === 0) {
    return data.tasks.length > 0
      ? lang === "en"
        ? `All ${data.tasks.length} saved tasks are already done.`
        : `Semua ${data.tasks.length} tugas yang tersimpan sudah selesai.`
      : lang === "en"
        ? "You haven't saved any tasks yet."
        : "Belum ada tugas yang tersimpan di akunmu.";
  }
  const dueNow = active.filter((task) => parseIso(task.due_at) !== null);
  const sorted = [...dueNow, ...active.filter((task) => parseIso(task.due_at) === null)];
  return lang === "en"
    ? `You have ${active.length} active task${active.length === 1 ? "" : "s"}: ${listTasks(sorted, lang, now, 5)}.`
    : `Ada ${active.length} tugas aktif: ${listTasks(sorted, lang, now, 5)}.`;
}

function buildCalendarUpcomingReply(
  data: VoiceData,
  now: Date,
  lang: AssistantLanguage,
): string {
  const events = upcomingEvents(data.events, now);
  if (events.length === 0) {
    return lang === "en"
      ? "You have no upcoming calendar events saved."
      : "Belum ada agenda mendatang yang tersimpan di kalendermu.";
  }
  return lang === "en"
    ? `Upcoming events: ${listEvents(events, lang, 5)}.`
    : `Agenda mendatang: ${listEvents(events, lang, 5)}.`;
}

function greetingWord(date: Date, lang: AssistantLanguage): string {
  const hour = date.getHours();
  if (lang === "en") {
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

/**
 * Jawaban instan untuk obrolan ringan yang tidak perlu memanggil model AI,
 * sehingga sesi suara terasa responsif tanpa menunggu gateway.
 */
export function detectLocalReply(
  rawText: string,
  lang: AssistantLanguage,
  now: Date = new Date(),
): string | null {
  const text = normalizeText(rawText);
  if (!text) return null;
  const words = text.split(" ").filter(Boolean).length;
  const en = lang === "en";

  if (/\b(apa kabar|gimana kabar|how are you)\b/.test(text) && words <= 8) {
    return en
      ? "I'm doing well, thanks for asking! How about you?"
      : "Aku baik, terima kasih sudah bertanya! Kamu gimana?";
  }

  if (
    /^(?:halo|hai|hi|hello|hey|hallo|pagi|siang|sore|malam|assalamualaikum|assalamu alaikum|selamat (?:pagi|siang|sore|malam)|good (?:morning|afternoon|evening))(?: brexa)?$/.test(
      text,
    ) ||
    (words <= 5 &&
      /\b(halo|hai|hello|hi|assalamualaikum|selamat (?:pagi|siang|sore|malam)|good (?:morning|afternoon|evening))\b/.test(
        text,
      ) &&
      !/\b(buka|open|tugas|task|jadwal|agenda|kalender|catatan|flow)\b/.test(
        text,
      ))
  ) {
    const greet = greetingWord(now, lang);
    return en
      ? `${greet}! I'm Brexa, ready to help.`
      : `${greet}! Aku Brexa, siap bantu.`;
  }

  if (
    /\b(terima kasih|makasih|makasi|thanks|thank you)\b/.test(text) &&
    words <= 6
  ) {
    return en
      ? "You're welcome! Just let me know if you need anything else."
      : "Sama-sama! Kalau ada yang perlu dibantu, bilang saja.";
  }

  if (/\b(siapa (?:kamu|kau|anda)|kamu siapa|who are you)\b/.test(text)) {
    return en
      ? "I'm Brexa, the BrekVerse AI voice assistant. I can open pages, read your tasks and schedule, and answer quick questions."
      : "Aku Brexa, asisten suara BrekVerse AI. Aku bisa membuka halaman, membaca tugas dan jadwalmu, serta menjawab pertanyaan singkat.";
  }

  if (
    /\b(apa (?:yang )?bisa (?:kamu|anda) lakukan|bisa bantu apa|apa yang bisa kamu bantu|what can you do)\b/.test(
      text,
    )
  ) {
    return en
      ? "I can open pages like tasks or calendar, check your tasks and schedule, and answer short questions. Try saying open tasks or do I have tasks today."
      : "Aku bisa membuka halaman seperti tugas atau kalender, mengecek tugas dan jadwalmu, serta menjawab pertanyaan singkat. Coba bilang buka tugas atau apakah ada tugas hari ini.";
  }

  if (
    /\b(jam berapa|sekarang jam berapa|pukul berapa|what time is it)\b/.test(
      text,
    )
  ) {
    return en
      ? `It is ${formatClock(now, lang)}.`
      : `Sekarang pukul ${formatClock(now, lang)}.`;
  }

  if (
    /\b(hari apa (?:sekarang|ini)|hari ini hari apa|tanggal berapa|hari ini tanggal berapa|what day is (?:it|today)|what(?:'s| is) the date)\b/.test(
      text,
    )
  ) {
    return en
      ? `Today is ${formatDay(now, lang)}.`
      : `Hari ini ${formatDay(now, lang)}.`;
  }

  return null;
}

/** Menyusun jawaban suara dari data tugas & kalender milik pengguna. */
export function buildDataReply(
  intent: VoiceDataIntent,
  data: VoiceData,
  now: Date,
  lang: AssistantLanguage,
): string {
  switch (intent.kind) {
    case "tasks-day":
      return buildTasksDayReply(intent, data, now, lang);
    case "calendar-day":
      return buildCalendarDayReply(intent, data, now, lang);
    case "tasks-list":
      return buildTasksListReply(data, now, lang);
    case "calendar-upcoming":
      return buildCalendarUpcomingReply(data, now, lang);
    case "day-briefing": {
      const { start, end } = dayWindow(now, intent.dayOffset);
      const dueToday = tasksInWindow(data.tasks.filter(isActiveTask), start, end);
      const eventsToday = eventsInWindow(data.events, start, end);
      if (dueToday.length === 0 && eventsToday.length === 0) {
        return buildTasksDayReply(
          { ...intent, kind: "tasks-day" },
          data,
          now,
          lang,
        );
      }
      const word = dayWord(intent.dayOffset, lang);
      const parts: string[] = [];
      if (dueToday.length > 0) {
        parts.push(
          lang === "en"
            ? `Tasks due ${word}: ${listTasks(dueToday, lang, now)}.`
            : `Tugas yang deadline-nya ${word}: ${listTasks(dueToday, lang, now)}.`,
        );
      } else {
        parts.push(
          lang === "en"
            ? `No tasks are due ${word}.`
            : `Tidak ada tugas yang deadline-nya ${word}.`,
        );
      }
      if (eventsToday.length > 0) {
        parts.push(
          lang === "en"
            ? `On your schedule ${word}: ${listEvents(eventsToday, lang)}.`
            : `Agenda ${word}: ${listEvents(eventsToday, lang)}.`,
        );
      } else {
        parts.push(
          lang === "en"
            ? `Nothing on your schedule ${word}.`
            : `Tidak ada agenda ${word}.`,
        );
      }
      return parts.join(" ");
    }
  }
}

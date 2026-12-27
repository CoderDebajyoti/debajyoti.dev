export const calendars = {
  personal: { name: "Personal", color: "#ef5961" },
  work: { name: "Work", color: "#3488f5" },
  projects: { name: "Projects", color: "#9a68df" },
} as const;

export type CalendarId = keyof typeof calendars;
export type CalendarEvent = {
  id: string;
  title: string;
  calendar: CalendarId;
  start: string;
  end: string;
  allDay: boolean;
  notes: string;
};

export const calendarIds = Object.keys(calendars) as CalendarId[];
const storageKey = "debajyoti_portfolio_calendar_events";
const changeEvent = "portfolio-calendar-change";

export function subscribeEvents(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changeEvent, callback);
  };
}

export function getEventsSnapshot() {
  try { return localStorage.getItem(storageKey) ?? "[]"; } catch { return "[]"; }
}

export function saveEvents(events: CalendarEvent[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(events));
    window.dispatchEvent(new Event(changeEvent));
    return true;
  } catch { return false; }
}

export function parseEvents(raw: string): CalendarEvent[] {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CalendarEvent =>
      item && typeof item.id === "string" && typeof item.title === "string" &&
      calendarIds.includes(item.calendar) && typeof item.start === "string" &&
      typeof item.end === "string" && typeof item.allDay === "boolean" &&
      typeof item.notes === "string" && Number.isFinite(new Date(item.start).getTime()) &&
      Number.isFinite(new Date(item.end).getTime()));
  } catch { return []; }
}

export function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function addDays(date: Date, count: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
}

export function addMonths(date: Date, count: number) {
  const first = new Date(date.getFullYear(), date.getMonth() + count, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), last));
}

export function weekStart(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function eventsOnDay(events: CalendarEvent[], date: Date) {
  const start = addDays(date, 0).getTime();
  const end = addDays(date, 1).getTime();
  return events.filter((event) => new Date(event.start).getTime() < end &&
    new Date(event.end).getTime() > start).sort((a, b) =>
    Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start));
}

export function newEvent(date: Date): CalendarEvent {
  const day = dateKey(date);
  return {
    id: "", title: "", calendar: "personal", start: day + "T09:00",
    end: day + "T10:00", allDay: false, notes: "",
  };
}

const parse = (iso: string) => new Date(iso.length === 10 ? iso + "T00:00:00" : iso);

export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  parse(iso).toLocaleDateString("en-US", opts);

export const formatDateLong = (iso: string) =>
  parse(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

export const formatTime = (iso: string) =>
  parse(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const isoDay = (iso: string) => iso.slice(0, 10);

export const formatToday = (d = new Date()) => ({
  weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
  date: d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  iso: d.toISOString().slice(0, 10),
});

export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 5) return "Working late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

export const uid = (prefix = "id") => `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;

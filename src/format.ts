import type { Employment, Workplace } from "./types";

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}

export function formatPosted(iso: string): { date: string; time: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  return {
    date: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(date),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(date),
  };
}

export function workplaceLabel(value: Workplace): string {
  if (value === "on-site") return "On-site";
  if (value === "hybrid") return "Hybrid";
  return "Remote";
}

export function employmentLabel(value: Employment): string {
  if (value === "full-time") return "Full-time";
  if (value === "part-time") return "Part-time";
  return "Contract";
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const TONES = ["#0E3A5D", "#14556A", "#1A4A62", "#243044", "#1E4D5C", "#0F3F4C", "#2A4560", "#16324A"];

export function tone(id: string): string {
  let n = 0;
  for (let i = 0; i < id.length; i += 1) n = (n + id.charCodeAt(i) * (i + 1)) % TONES.length;
  return TONES[n] ?? TONES[0];
}

export function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

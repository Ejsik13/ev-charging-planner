import type { Reservation } from "../types/api";

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildReservationsCsv(reservations: Reservation[]): string {
  const header = [
    "ID",
    "Charger Code",
    "Charger Name",
    "Location",
    "Power (kW)",
    "Start (ISO)",
    "End (ISO)",
    "Status",
    "Note",
  ];

  const rows = reservations.map((res) => [
    res.id,
    res.charger.code,
    res.charger.name,
    res.charger.location,
    String(res.charger.powerKw),
    res.startTime,
    res.endTime,
    res.status,
    res.note ?? "",
  ]);

  const lines = [header, ...rows].map((cols) =>
    cols.map(escapeCsvCell).join(","),
  );
  return "\uFEFF" + lines.join("\r\n");
}

function formatIcsUtc(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function buildReservationsIcs(reservations: Reservation[]): string {
  const nowStamp = formatIcsUtc(new Date().toISOString());

  const events = reservations
    .filter((res) => res.status === "ACTIVE")
    .map((res) => {
      const summary = `EV Charging - ${res.charger.name} (${res.charger.code})`;
      const description = res.note
        ? `Power: ${res.charger.powerKw} kW (${res.charger.connector}). Note: ${res.note}`
        : `Power: ${res.charger.powerKw} kW (${res.charger.connector})`;

      return [
        "BEGIN:VEVENT",
        `UID:${res.id}@ev-charging-planner`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${formatIcsUtc(res.startTime)}`,
        `DTEND:${formatIcsUtc(res.endTime)}`,
        `SUMMARY:${escapeIcsText(summary)}`,
        `LOCATION:${escapeIcsText(res.charger.location)}`,
        `DESCRIPTION:${escapeIcsText(description)}`,
        "END:VEVENT",
      ].join("\r\n");
    });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EV Charging Planner//Codibly//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

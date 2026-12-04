const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `2024-03` → `Mar 2024`, `2024` → `2024`. */
export function formatDate(date: string): string {
  const [year, month] = date.split("-");
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

/** `Mar 2021 – Present`. A missing end means the role is ongoing. */
export function formatPeriod(start: string, end?: string): string {
  return `${formatDate(start)} – ${end ? formatDate(end) : "Present"}`;
}

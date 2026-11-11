export function dateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function parseStudyDate(value: string): Date {
  const iso = /^\d{2}\/\d{2}\/\d{4}$/.test(value)
    ? value.split("/").reverse().join("-")
    : value.slice(0, 10);
  return new Date(`${iso}T12:00:00`);
}
export function displayDate(
  value: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = parseStudyDate(value);
  return Number.isNaN(date.getTime())
    ? "Data não informada"
    : date.toLocaleDateString("pt-BR", options);
}

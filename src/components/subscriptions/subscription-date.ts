const formatter = new Intl.DateTimeFormat("en-RW", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Kigali",
});

export function formatSubscriptionDate(value: string) {
  return formatter.format(new Date(value));
}

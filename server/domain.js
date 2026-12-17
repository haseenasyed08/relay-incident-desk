export const statuses = ["Investigating", "Monitoring", "Resolved"];
export const severities = ["Critical", "Major", "Minor"];
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export function clean(value, name, max, min = 1) {
  check(
    typeof value === "string" &&
      value.trim().length >= min &&
      value.trim().length <= max,
    name + " must contain " + min + "–" + max + " characters.",
  );
  return value.trim();
}
export function incident(input, now = new Date()) {
  check(severities.includes(input.severity), "Choose a valid severity.");
  return {
    title: clean(input.title, "Title", 100, 4),
    service: clean(input.service, "Service", 40),
    owner: clean(input.owner, "Owner", 40),
    severity: input.severity,
    status: statuses[0],
    createdAt: now,
    updatedAt: now,
    version: 0,
    events: [
      {
        owner: input.owner.trim(),
        note: clean(input.note, "Description", 600),
        status: statuses[0],
        at: now,
      },
    ],
  };
}

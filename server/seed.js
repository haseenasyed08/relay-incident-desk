import { client, records } from "./db.js";
import { incident, statuses } from "./domain.js";
const rows = [
  [
    "Elevated latency on checkout requests",
    "Payments API",
    "Maya Roy",
    0,
    0,
    6,
    "Checkout p95 exceeded 2 seconds after the latest release.",
  ],
  [
    "Delayed delivery of password resets",
    "Email worker",
    "Noah Kim",
    1,
    1,
    18,
    "The outbound queue is growing.",
  ],
  [
    "Stale product images in EU region",
    "Edge CDN",
    "Ira Shah",
    2,
    0,
    38,
    "Updated assets still return yesterday’s version.",
  ],
  [
    "Intermittent failures on token refresh",
    "Auth service",
    "Leo Chen",
    1,
    1,
    72,
    "Mobile clients reported occasional 401 responses.",
  ],
  [
    "Scheduled exports stuck in queue",
    "Data pipeline",
    "Maya Roy",
    1,
    2,
    145,
    "Reports did not arrive on schedule.",
  ],
  [
    "Missing metrics for worker nodes",
    "Telemetry",
    "Ira Shah",
    2,
    2,
    230,
    "Dashboard has gaps in CPU metrics.",
  ],
  [
    "Timeouts during invoice generation",
    "Billing",
    "Noah Kim",
    1,
    2,
    510,
    "Large accounts hit the request deadline.",
  ],
];
try {
  if (await records.findOne({}))
    console.log("Skipped seed because the collection contains records.");
  else
    await records.insertMany(
      rows.map(([title, service, owner, s, state, minutes, note]) => {
        const at = new Date(Date.now() - minutes * 60000);
        const item = incident(
          {
            title,
            service,
            owner,
            severity: ["Critical", "Major", "Minor"][s],
            note,
          },
          new Date(+at - (state ? 900000 : 0)),
        );
        if (state) {
          item.updatedAt = at;
          item.status = statuses[state];
          item.version++;
          item.events.push({
            owner,
            status: item.status,
            at,
            note:
              state === 1
                ? "Rolled back the deployment. Watching error rates."
                : "Verified recovery after restarting the affected workers.",
          });
        }
        return item;
      }),
    );
} finally {
  await client.close();
}

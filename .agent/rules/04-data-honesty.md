---
trigger: always_on
---

# Data honesty

- Do not invent real Ramgarh businesses, people, product origins, block/village names, PIN codes, testimonials, reviews, endorsements or analytics.
- Demo data: `is_demo = true`, name suffix "(Demo)", placeholder images, policy text marked `[[REPLACE BEFORE LAUNCH]]`. See `docs/08-seed-data.md`.
- Product origin labels render only when `origin_locality_id` is set by an admin.
- Dashboards show empty states when there is no data. Never draw placeholder chart series.
- When reporting progress, say what was verified by running it. Say what was skipped or failed.

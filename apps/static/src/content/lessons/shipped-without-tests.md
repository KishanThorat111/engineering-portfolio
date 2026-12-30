---
title: 'I shipped a hospital-production system without an automated test suite'
whatHappened: >-
  The housekeeping platform went into daily use at a NABH-accredited hospital with no unit
  tests, no integration tests, and no test runner configured at all. Not a thin suite — none
  (as of Jul 2026).
why: >-
  It worked, and it was needed. Every feature was verified by hand as it was built, the
  hospital had a problem that a working system solved, and writing tests would have delayed
  something people were waiting for. Each individual decision to defer was defensible. The
  accumulation was not.
cost: >-
  As of Jul 2026, I checked changes by hand. The pipeline checked the freshness of deployed
  assets, but I had no automated way to catch regressions in the hospital workflows.
  By Oct 2026, I had tests for role-based access and per-hospital isolation.
ruleChanged: >-
  On the electrical maintenance platform, I made tenant-isolation tests part of the
  pre-launch checks. The Nov 2026 audit recorded 681 passing API tests and 236 passing
  browser tests. As of Dec 2026, the platform was still pre-launch.
crossLink:
  label: 'See the readiness programme that came out of it'
  href: '/systems/electrical-platform/#operations'
source:
  document: 'KB:WTMS'
  ref: '§14 and §15, July baseline. CV, KLE contract and electrical audit, Oct–Dec 2026'
order: 1
---

# 0003. Capture first, then redirect to LinkedIn
- Status: proposed
- Date: 2026-11-27
- Spec: §3.3, §4.3

## Context
LinkedIn gives third parties no real-time "new connection" event. The DMA snapshot only carries a date and can lag by up to 2 days.

## Decision
The app is the entry point at the moment of meeting: it scans the other person's LinkedIn QR code, stores who, when and where, then opens the profile in the LinkedIn app to connect. LinkedIn data is used afterwards only to enrich and reconcile.

## Consequences
- + Exact time and place; works anywhere; no API dependency for the core feature.
- − Only works if the user scans through our app. Covered by the reconcile suggestions (§3.7).

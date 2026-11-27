# 0004. DMA personal token + CSV fallback for LinkedIn data
- Status: proposed
- Date: 2026-11-27
- Spec: §4.4, §4.5

## Context
The official Connections API is partner-only. The DMA Member Data Portability (Member) product is self-serve and instant for members whose profile is in the EU/EEA/CH. The (3rd Party) variant needs business verification, a company page and a review, and needs a backend for the token exchange.

## Decision
v1: the user creates their own DMA app with LinkedIn's "Member Data Portability (Member) Default Company" page, generates a token in the developer portal and pastes it into Settings. The token is stored in secure storage. CSV import of `Connections.csv` works for anyone.

## Consequences
- + No backend, no review process, works for Onni today.
- − Setup is technical (the in-app guide helps); EU/EEA/CH only; no refresh token, so re-paste on expiry.
- v2: 3rd-Party product with a backend for public users.

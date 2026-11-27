# Gotchas

Append-only. One bullet per trap: **what bites**, then **what to do**. Add yours at the bottom with the date and task id.

- (2026-11-27, spec) The DMA endpoints accept only `LinkedIn-Version: 202312`; any other version returns 426. Don't "upgrade" it.
- (2026-11-27, spec) DMA `paging.total` is unreliable. Page until there are no elements or a 404.
- (2026-11-27, spec) LinkedIn's Connections.csv starts with "Notes" lines before the header. Find the header row by name, not by line number.
- (2026-11-27, spec) `expo-share-intent` doesn't work in Expo Go. Guard the import so the app still runs there (SPEC §5.6).
- (2026-11-27, spec) Host checks: parse the URL and compare host suffixes. `includes('linkedin.com')` lets `linkedin.com.evil.io` through.

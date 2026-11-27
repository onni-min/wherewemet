# 0005. No scraping or unofficial LinkedIn APIs
- Status: proposed
- Date: 2026-11-27
- Spec: §4.6

## Decision
Never scrape linkedin.com, call undocumented endpoints, automate the LinkedIn app or web, or read the LinkedIn app's data. The only LinkedIn network calls are the documented DMA GETs and short-link redirect resolution.

## Why
It breaks LinkedIn's terms, gets accounts restricted and is fragile. The product works without it.

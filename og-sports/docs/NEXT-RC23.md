# NEXT after RC23 (16.12.2026)

State: `feat/og-sports-web`, draft PR. Preview worker `og-sports-preview` (noindex) carries RC23.

Done in RC23
- Official OG SPORTS logo set in use: favicon, SVG icon, apple-touch, web manifest, all from the brand kit (hash-tested in `tests/legal.test.mjs`). Link-preview image `site/icons/og-sports-link-preview.png` is shipped but not referenced: `og:image` needs an absolute URL, add it once the domain is live.
- Impressum dialog: OG Sports GmbH in Gründung, seat, business address, managing director, line of business, register court with "registration applied for" — only facts from the Firmenbuch filing.
- Codex (RC23b): hero without kicker and frame line, temple head = one heading, footer = copyright line, notes dialog without design-review wording.

Open before go-live
1. Contact e-mail in the Impressum (§ 5 ECG) — needs the domain or a forwarding address.
2. Firmenbuch number once registered; then drop "in Gründung" / "i. G.".
3. CI: `ubuntu-latest` is now 26.04 and Playwright 1.55 cannot install Chromium there. Pin `runs-on: ubuntu-24.04` in `.github/workflows/og-sports-review.yml` (needs a token with `workflow` scope). Browser suite is green locally (site 8/8, artefacts 2/2).
4. Impressum reachable only through a JS dialog; consider a no-JS fallback or anchor.
5. Kit decisions for Fabi (umbrella brand, pillar name OG FASTR vs FASTR, micro mark as favicon, trademark filing).

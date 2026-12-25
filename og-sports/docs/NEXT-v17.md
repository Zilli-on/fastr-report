# OG SPORTS v17: Stand und Übergabe (25.12.2026)

v17 ist gebaut, gemessen und auf der Vorschau: Das silberne Logo schmilzt unter dem Finger, reißt in Fäden und Tropfen und fließt träge ins exakte Logo zurück. Der Komet ist 27 % kleiner.
Technik: `V17_LAVA.md`. Messwerte und Noten: `V17_ABNAHME.md`. Bildfolgen: `docs/qa/v17/`.

- **Vorschau:** https://og-sports-preview.fdambock.workers.dev (noindex in Header und Meta), Version `7d088c33-3145-4e38-8a8f-3cff75d7fdb8`
- **Worker-Ordner:** `C:/Users/Fabien/og-sports-sources/worker-v17/`: `site` = v17, `site-before-v17` = v16 (vorher per SHA gegen live geprüft, 20 von 20).
- **Ausliefern:** im Worker-Ordner `wrangler deploy -c wrangler.json`, danach `py -3.12 vergleich.py site`. Zurück auf v16: `site` durch `site-before-v17` ersetzen, dieselben Schritte.
- Alle Einzelbilder: `C:/Users/Fabien/og-sports-sources/v17-work/` (`film-pc`, `film-handy`, `live`).

## Offen, nach Wirkung

1. **Echtes iPhone:** Gefühl, Tempo und Wärme hat dort noch niemand geprüft. Die Flüssigkeit rechnet auf dem Prozessor; am belasteten PC waren es rund 9 ms je Bild.
2. **Die Noten sind Selbsturteile.** Fabis Eindruck entscheidet.
3. **Beim Schließen** sind manche Kanten für wenige Bilder ausgefranst. Hebel: Schwelle und Tempo von `molten` in `skin`, Platztausch in `flow`.
4. **Innere G-Spitze:** feine Punktlinie bei starker Vergrößerung, unverändert aus v16.
5. **Kontakt** ist weiter nur ein Entwurf im Browser.

## Stellschrauben (`lava.js`)

| Wirkung | Wert |
|---|---|
| wie lange es flüssig bleibt | `T -= DT * .46`, Obergrenze 2,2 |
| wie stark es in Tropfen zerfällt | `CELL` |
| wie rund und fest es zusammenhält | `PULL` |
| wie breit die Hand schmilzt | `palm()`, Faktor 3,4 in `flow` |
| wie zäh es ist | `q * .26` in `flow` |

## Fallen

- `film.py` läuft Schritt für Schritt. Wer im Prüfmodus mehrere Sekunden in einem Aufruf vorspult, zeichnet dazwischen nicht, und die Haut hinkt nach.
- Nach dem Zwei-Finger-Test kann die Seite gezoomt sein; dann liegen Messpunkte daneben.
- `docs/NEXT-RC22-BRIEF.md` ist fremd und wurde nicht angefasst.

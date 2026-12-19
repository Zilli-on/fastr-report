# OG SPORTS v6 — Die Box (19.12.2026)

Anlass: Fabi zu v5 (F233, 17.12.): „ist cool, aber … viel professioneller, mit viel mehr Effort, interaktiver —
wie eine eigene Holo-Box, die mir das Gefühl gibt, dass mein PC einen eigenen Space hat … der Bildschirm ist eine
Seite der Box und man blickt hinein ins Innere, wo die OG-Sports-Welt existiert."

## Idee

Der Bildschirm ist die Vorderwand einer Box. Dahinter liegt ein dunkler Raum (Nacht `#0a0a0a`) mit Boden, Decke,
zwei Seitenwänden und Rückwand; feine Lavendel-Rasterlinien und Kanten machen ihn lesbar, Nebel dunkelt jede
Wand nach hinten ab. Im Raum schwebt die v5-Welt: vorn der Satz „Wir verbinden Sport.", am Boden läuft der rote
Faden (die Lavendel-Linie aus v5) in die Tiefe, auf ihm stehen Menschen · Marken · Sportler, echte Assets (zwei
eigene Aufnahmen, STICK-Produktvisualisierung) hängen gestaffelt im Raum, das OG-Zeichen (weiß, Kit-Original)
sitzt an der Rückwand. Beim Scrollen fährt die Einstiegswelt auf einen zu; die Stationen tauchen aus der Tiefe auf
und schweben vor dem Raum, der als fester Hintergrund bleibt.

## Technik

- **Reines CSS 3D**, kein WebGL, kein Canvas: `perspective` + `transform-style: preserve-3d`. Schrift bleibt
  echter DOM-Text (lesbar, übersetzbar, durchsuchbar). Canvas-UI-Gate: nicht verwendet (CSS reicht).
- **Kopfgekoppelte Perspektive (Annäherung):** `perspective-origin` ist das Auge. Maus (Desktop) bzw.
  `deviceorientation` (Android, ohne Berechtigungsdialog) verschieben es; ohne Eingabe driftet es langsam.
  Von rechts gesehen wird die linke Wand größer — wie beim Blick durch ein Fenster.
- **Ruhige Fassung:** `prefers-reduced-motion` → kein Drift, keine Kopplung, kein Schweben, kein Fahrt-Effekt;
  die Box steht still. Ohne JS: Box statisch, alle Inhalte sichtbar.
- Schwebende Ebene und Raum sind `aria-hidden`; jedes schwebende Bild trägt sichtbar seine Kennzeichnung.

## Messung (19.12., lokal)

| Punkt | Wert |
|---|---|
| fps Desktop (Chrome, Intel HD 530) | 59,9 Leerlauf · 59,7 Maus · 59,9 Scroll |
| Handy-LCP (390×844, Slow 4G, CPU 4×) | 0,90–0,96 s (LCP = Satz), 339 kB |
| Überlauf / abgeschnitten | 0 bei 1440×900 und 390×844 |

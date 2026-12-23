# V12 Feldrecherche: Was macht ein reaktives 3D-Objekt in der Mitte "fun"?

Stand: 2026-12-23. Anlass: Vier Versionen wurden als "no fun" verworfen, weil die Masse immer das Logo war. Frage: Was macht echte Seiten mit einem reaktiven Objekt im Zentrum in den ersten 5 Sekunden spaßig?

## Methode und Grenzen (bitte zuerst lesen)

- Selbst bedient: 18 Seiten, jeweils mit Python Playwright, installiertem Chrome (`channel="chrome"`, headless, `--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11`), Viewport 1440x900. Ablauf je Seite: laden, 5 s warten, Foto; Zeiger langsam und schnell durch die Mitte, 1,5 s Stopp, Klick in die Mitte, 2 Viewports scrollen, je mit Foto. Dazu rAF-fps über 5 s (Leerlauf) und über 3 s bei bewegtem Zeiger.
- **Reaktionsverzögerung ist nicht messbar.** Ein Foto dauert in dieser Umgebung rund 0,9 bis 1,0 s (gemessene Zeitstempel der Foto-Serie: 892, 951, 1031 ms und so weiter). Feiner als "sichtbar innerhalb der ersten Sekunde" kann ich nichts sagen. Wo die Tabelle "Verzögerung" nennt, ist es eine Beobachtung aus Fotos (Trägheit, Nachlauf), keine Millisekundenmessung.
- **fps:** Headless-Chrome auf Desktop-GPU (GTX 970), kein Telefon. Werte um 60 sind die Obergrenze der Messung (rAF/VSync), keine Reserve. Aussagekräftig sind nur Werte deutlich unter 60.
- **Technik:** "beobachtet" = per Skript in der Seite gelesen (Canvas-Anzahl, `getContext`-Typen, `window.__THREE__`, Skriptnamen, WebGPU-Adapteranfrage). "angenommen" = meine Schlussfolgerung aus dem Bild, nicht belegt.
- Schwellenwerte "Zeiger-Differenz" (Mittel der Pixeldifferenz im Mittelbereich, 0 bis 255) habe ich nur als Hilfsmaß genutzt: Leerlauf-Differenz (Bewegung ohne Zeiger) gegen Differenz nach Zeigersprung. Ein Wert nahe dem Leerlaufwert heißt: keine messbare Zeigerreaktion.
- Nicht umgangen: Bot-Prüfungen, Logins, Formulare. Cookie-Banner wurden abgelehnt, wo ein "Reject/Decline"-Knopf gefunden wurde (14islands, The One Ring, Active Theory). Bei Cyera und Shopify blieb das Banner sichtbar und ungeklickt.
- Rohmaterial (Fotos, Kontaktbögen, Skript, JSON je Seite) liegt lokal in `og-sports-sources/v12-research/` und gehört nicht ins Repo (Fremdmaterial).

## 1. Tabelle der bedienten Seiten

Schlüssel: Seitentyp B = Marken-/Studioseite, D = reine Demo. Fotos: `<ordner>/01_load` bis `07_scroll`, Kontaktbogen `sheet_<ordner>.jpg`.

| Seite (Ordner) | Typ | Reiz der ersten 5 s | Zeiger / Klick / Scroll (beobachtet) | Material | Technik (beobachtet; angenommen markiert) | fps Leerlauf / Zeiger |
|---|---|---|---|---|---|---|
| Lusion, https://lusion.co/ (`lusion`) | B | Großer Haufen glänzender weißer, blauer, schwarzer Kreuzteile in einer Karte unter der Headline, sofort in Bewegung | Zeiger: Haufen verschiebt/dreht sich sichtbar. **Schneller Zug: ein gläsernes, schillerndes Schmierfilm-Overlay verzerrt die Szene** (`04_fast`). Klick: Farbwechsel blau zu grün (`06_click` gegenüber `05_stop`). Scroll 1800 px: Seite bleibt oben (scrollY 0), Karte schrumpft | Glänzender Kunststoff mit Spiegelung, Refraktionsfilm | 3 Canvas, webgl2, three r158 (`__THREE__`), ein Bundle `hoisted.*.js`. Refraktions-/Post-Pass angenommen | **18,8 / 20,0** |
| Oryzo, https://oryzo.ai/ (`oryzo`) | B | Korkuntersetzer auf grüner Schneidematte, Foto-realistisch, schön, aber still | Zeiger: keine messbare Reaktion (Differenz 0,4 bis 0,7 gegen Leerlauf 0,5). Klick: nichts. Scroll: Text unschärft, Untersetzer größer | Kork, Matte, Holz | 6 Canvas, webgl2, three r178 "modified by Lusion", `SplatsWorker` (Splat-Rendering angenommen) | 60,2 / 60,3 |
| Lando Norris, https://landonorris.com/ (`landonorris`) | B | Porträt mit gläsernem Helm; sofort lesbar | **Zeiger: an der Zeigerposition öffnen sich Streifen/Scheiben des Helms mit Sponsoren-Aufklebern und folgen dem Zeiger** (`02_slow_a`, `03_slow_b`, `04_fast`). Klick: keine sichtbare Änderung. Scroll: dunkler Textabschnitt | Foto plus Glas-/Sticker-Schichten | 21 Canvas, webgl2 + 2d, three r174, p5, jQuery, Draco | 43,2 / 44,7 |
| Active Theory, https://activetheory.net/ (`activetheory2`, erster Lauf `activetheory`) | B | **Erster Lauf (5 s): weißer Bildschirm plus Cookie-Hinweis, keine Szene.** Zweiter Lauf (15 s Wartezeit, "Reject Cookies" geklickt): dunkle Szene, Glasring mit Logomarke, Band, Partikel | Zeiger: Partikel treiben, Farbbogen am Ring wandert (`05_stop`). Klick: Ring leuchtet cyan (`06_click`). Scroll: neue Szene mit Funken/Trümmern | Glas, Partikel, Glow | 1 Canvas, webgl2, eigene Engine ("hydra-thread", kein `THREE`-Global) | 60,0 / 60,7 |
| Igloo Inc, https://igloo.inc/ (`igloo`) | B | Drahtgitter-Ladebild, dann ein Iglu aus Steinen im Schnee | **Steine in Zeigernähe lösen sich, kippen und leuchten innen weiß** (`02_slow_a`, `03_slow_b`, `04_fast`); bei ruhender Maus in der Mitte bleiben sie noch verschoben (`05_stop`, `06_click`), daher wahrscheinlich Zeigerbezug, aber die erste Phase mischt Intro-Animation (Leerlauf-Differenz 45) und Zeiger. Scroll: Iglu geschlossen, Kamera anders | Frostiger Stein, innere Lichtkante, Nebel | webgl2, three r165, Draco, Basis, EXR-Worker, `App3D` | 59,8 / 60,3 |
| Unseen Studio, https://unseen.co/ (`unseen`) | B | Vorschaltseite: zwei Comic-Augen, "Enter" | **Augen folgen dem Zeiger; schneller Zug: Augen wechseln zu Sonnenbrille/Schlitzen** (`04_fast`). Klick in die Mitte: nichts (der Knopf ist darunter). Hinter der Schranke nicht getestet | 2D-Comic, flach | webgl/webgl2/2d, three r143 | 60,2 / 60,7 |
| 14islands, https://14islands.com/ (`14islands`) | B | Reine Text-Hero, kein Zentralobjekt | Zeiger/Klick: keine sichtbare Reaktion. Scroll: Projektkacheln, darin irisierende Blob-Visuals (`05_stop`, `06_click` unten) | Typografie | 1 Canvas (webgl/webgl2), three r156, Next.js | 60,2 / 60,3 |
| Cyera AI Guardian, https://secure-the-unknown.cyera.com/ (`cyera`) | B | Illustrierter Weltraum, Astronaut, Brocken, Headline mittig | Zeiger: Brocken und Kristalle verschieben sich leicht (Parallaxe, Differenz 4 bis 10). Klick/Scroll: keine Änderung. Cookie-Banner blieb offen | Flache Illustration mit Tiefe | 2 Canvas, webgl2, `theatrejs`, `flicking` | 60,2 / 60,7 |
| Shopify Editions Winter 26, https://www.shopify.com/editions/winter2026 (`shopify`) | B | Gemälde-Collage, springende Figuren, Textkasten | Zeiger: kaum sichtbar (Differenz steigt, im Foto nicht erkennbar). Scroll: nächster Abschnitt mit Figur | Collage/Gemälde | 2 Canvas, webgl/webgl2, three r181, Rive. Cookie-Banner blieb offen | 60,0 / 60,7 |
| Zero, https://why.zero.university/ (`zero`) | B | Grünes, glibberiges Handmodell auf Eisfläche, "Draw a zero"-Ring | **Der erhobene Finger der Hand folgt dem Zeiger mit sichtbarer Trägheit** (`02_slow_a` bis `04_fast`); der Ring läuft als Fortschritt mit. Klick/Scroll: kaum Änderung | Organisch, nass-glasiger Grünton, Eistextur | 1 Canvas, webgl2, three r160, Draco, Basis | 60,2 / 60,7 |
| The One Ring, https://onering.be/ (`onering`) | B | Ladebild (dunkle Landschaft), dann Hinweiskarte "Explore the map" über unscharfer 3D-Karte | Zeiger: keine Reaktion; bedient wird per Ziehen. Hinweiskarte blieb stehen | Karte, Tiefenunschärfe | 2 Canvas, webgl2, three r167, OrbitControls | **21,4 / 19,0** |
| Bruno Simon, https://bruno-simon.com/ (`brunosimon`) | B (Portfolio) | Kleines leuchtendes Diorama mit Auto, "Click to start" | Zeiger: Diorama kippt leicht (Differenz 5). **Klick: startet die fahrbare Welt** (`06_click`). Scroll: nichts | Stilisiert, Low-Poly mit Glow | webgpu-Kontext, three r187, Rapier-Physik, Draco | **21,2 / 21,3** |
| Shader Dev Studio, https://shader.se/ (`shader`) | B | Retro-Computer, dessen Bildschirm selbst durch Inhalte wechselt und leuchtet | Zeiger: Bildschirmleuchten/Inhalt wechselt, Zusammenhang mit Zeiger nicht sauber trennbar (Leerlauf-Differenz 5, nach Sprung 12 bis 18). Scroll: Filmstreifen-Karussell | Beige Plastik, Bildschirm-Glow, Nebel | webgpu-Kontext, three r186, Next/turbopack | **38,4 / 38,3** |
| Noomo Storytelling, https://storytelling.noomoagency.com/ (`noomo`) | B | Irisierende Feder-/Flügeloberfläche, Riesenschrift, Cursor "Click to start" | **Zeiger zieht eine funkelnde Spur; schneller Zug: weiße Wolke überdeckt die Szene** (`04_fast`). Klick: Intro-Übergang startet. Scroll: Flügelszene | Irisierend, Glitzer, Wolke | 1 Canvas, webgl2, three r179, Draco | 33,2 / 38,7 |
| EverSwap, https://everswap.com/ (`everswap`) | B | Gemalter Berg, Riesenschrift | Zeiger: leichte Parallaxe (Differenz 9 bis 11). Klick: nichts. Scroll 1800 px: Bild unverändert (Scroll evtl. abgefangen, nicht weiter geprüft) | Gemalt | 1 Canvas, webgl2, three r179 | 58,4 / 58,7 |
| Phia Games, https://phiahe.github.io/ (`phiahe`) | B (kleines Studio) | Dunkler, nasser Klumpen rechts, Wellenoberfläche, Headline links | Zeiger: kleiner Ring-Cursor, Klumpen wellt leicht (Differenz 4 bis 7); keine Fäden, kein Zerreißen. Klick: nichts. Scroll: Klumpen bleibt stehen. **Silhouette treppig (niedrige Renderauflösung)** (`03_slow_b`) | Dunkel, feucht-glänzende Bumps | 1 Canvas, nur webgl (WebGL1), eigener Bundle; Raymarching laut Suchtreffer (angenommen, Quelltext nicht gelesen) | 60,0 / 60,3 |
| Liquid Intelligence, https://liquid.sujitkoji.com/ (`sujitkoji`) | D | Schwarz, große Headline | **Zeiger zieht einen leuchtenden blau-magenta Fleck mit Schweif; schneller Zug: heller, kleiner, magenta (`04_fast`); nach 1,5 Stopp verblasst er zu grauen Schlieren (`05_stop`).** Klick/Scroll: nichts Sichtbares | Lichtfleck, kein Körper | 1 Canvas, webgl2, three r183 | 60,0 / 60,7 |
| Lava Lamp 3D, https://yunusemrevurgun.com/slop/lava-lamp (`lavalamp3d`) | D | Fotorealistische Lavalampe, Wachsblasen steigen und teilen sich von selbst | Zeiger: keine messbare Reaktion auf Hover (Differenz 1,8 bis 2,3, Leerlauf 4,7). **Klick auf die Lampe: Wachs kühlt ab, Licht aus** (`06_click`). Scroll: Kamera zoomt zurück | Wachs mit Glas, Bloom, warmer Sockelglow | 1 Canvas, webgl2, three r160, `MarchingCubes.js`, `UnrealBloomPass` (alles Skriptnamen, beobachtet) | 60,0 / 60,7 |

### Nicht testbar (nicht geraten, ersetzt)

| Kandidat | Grund |
|---|---|
| CodePen: haljasala, onirenaud, TC5550 (je `.../full/...`) | Cloudflare-Prüfung "Sicherheitsüberprüfung wird durchgeführt", nicht umgangen. Kontaktbögen `sheet_haljasala/onirenaud/tc5550.jpg` |
| stephinliji.github.io/portfolio-2.0, koji014.github.io/interactive-droplets, geoffmyers.github.io/lava-lamp, kircherv.github.io/metaballs, webglsamples.org/metaballs | GitHub-Pages-404 unter den von mir geratenen Adressen. Die Repos selbst existieren laut Suchtreffern, die Live-Adresse konnte ich nicht belegen |
| chipsa.com | Domain steht zum Verkauf, keine Studioseite |
| reactbits.dev Meta Balls | Werbe-Modal überdeckt die Seite; nicht weiter bedient |

Ehrliche Lücke: **Echte Metaball-/Blob-Körper als Marken-Hero habe ich nur zwei gefunden und bedient** (Lava Lamp 3D als Demo, Phia Games als kleines Studio). Dazu zwei "flüssig-organische" Fälle (Zero, Liquid Intelligence). Reale Agenturseiten mit reaktivem Flüssigkörper waren per Suche nicht auffindbar; die Treffer waren Komponenten und Demos.

## 2. Was Spaß macht (übertragbare Muster)

1. **Lokale Reaktion statt Ganzkörperdrehung.** Der Körper reagiert dort, wo der Zeiger ist; der Rest bleibt ruhig. Gesehen bei Lando Norris (Helmstreifen am Zeiger), Igloo (Steine in Zeigernähe), Zero (Finger folgt), Noomo (Spur am Zeiger). Für die Masse: Körper in Zeigernähe teilen/strecken, Rest nur leicht mitziehen.
2. **Geschwindigkeit ändert die Antwort.** Langsam und schnell fühlen sich verschieden an. Lusion: schneller Zug wirft einen gläsernen Schmierfilm über die Szene; Noomo: weiße Wolke; Liquid Intelligence: Fleck wird heller und kleiner; Unseen: Augen kneifen/Sonnenbrille. Für die Masse: Schnell durchfahren reißt Fäden und schleudert Tropfen, langsam zieht Fäden.
3. **Der Klick hat eine Folge, die man sieht.** Lusion (Farbwechsel), Bruno Simon (Welt startet), Lava Lamp (Licht aus, Wachs kühlt), Noomo (Intro), Active Theory (Ring leuchtet). Für die Masse: Klick = Platzen in Tropfen oder Farbumschlag, der zurückfließt.
4. **Das Objekt hat Aufmerksamkeit (blickt/zeigt auf dich).** Unseen (Augen), Zero (Finger). Wirkt in unter 2 s lebendig, auch ohne Stoffgefühl. Für die Masse: ein Körper oder Auge, das dem Zeiger folgt, ohne das Logo zu sein.
5. **Trägheit und Nachlauf, dann Rückkehr.** Liquid Intelligence verblasst nach dem Stopp in Schlieren; Zero folgt mit Verzögerung; Igloo-Steine bleiben nach dem Zeiger noch kurz verschoben. Für die Masse: Fäden ziehen nach, Tropfen fließen mit sichtbarer Dauer zurück.
6. **Lebt ohne Eingabe.** Lava Lamp (Wachsblasen steigen selbst), Shader (Bildschirm wechselt), Igloo/Active Theory (Partikel). Leerlauf-Differenz bei den lebendigen Seiten deutlich über null (Lava Lamp 4,7; Shader 5,0; Lusion 25,9) gegen Oryzo 0,5. Für die Masse: nie stehen, ständiges langsames Wabern.
7. **Materialhinweise statt Flachfarbe.** Spiegelung/Glanz (Lusion), Innenleuchten an Fugen (Igloo), Glas mit Lichtkante (Active Theory), Bloom plus warmer Sockelglow plus Glas (Lava Lamp). Alle haben Rand-/Innenlicht und Durchsicht oder Spiegelung. Für die Masse: Randlicht, Innenleuchten, Specular, Dichteunterschiede.
8. **Eine Handlungsaufforderung in den ersten Sekunden.** "Click to start" (Bruno, Noomo), "Draw a zero" (Zero), Lampenhinweis "Click the lamp to switch it off". Der Besucher weiß, was er tun darf.
9. **Das Objekt ist ein Ding, nicht das Logo.** In keiner der 18 Seiten ist der reaktive Körper das Logo; Markenname und Text stehen daneben (Lusion Headline über dem Haufen, Phia links, Lando). Einzige Nähe: Active Theory trägt die Logomarke im Glasring, reagiert aber über Ring und Partikel. Das passt zur Kundenkritik.

## 3. Was keinen Spaß macht

1. **Schöne, aber stille Objekte.** Oryzo (Zeiger-Differenz im Rauschen), EverSwap, Shopify (nur Parallaxe), Cyera (Parallaxe). Gut anzusehen, aber keine Antwort auf den Zeiger.
2. **Zu schwer, deshalb zäh.** Lusion 19 bis 20 fps, The One Ring 19 bis 21, Bruno Simon 21, Shader 38 auf dieser Maschine. Trifft Bewegung auf niedrige fps, geht der Nassgefühl-Effekt verloren. Gilt nur für diese Testumgebung, auf Telefonen ist die Aussage nicht geprüft.
3. **Wände und Ladezeit in den ersten 5 s.** Active Theory: im ersten Lauf nach 5 s weißer Bildschirm plus Cookie-Hinweis, Szene erst nach längerer Wartezeit. Igloo zeigt nach 5 s noch das Ladebild. The One Ring: Ladebild, dann Hinweiskarte über der Szene. Cookie-Banner bei Cyera und Shopify bleiben im Bild.
4. **Reaktion ohne Körper oder Körper ohne Reaktion.** Liquid Intelligence ist ein Lichtfleck ohne Körper (Klick/Scroll nichts); Phia Games hat einen feuchten Körper, aber nur leichtes Wellen und eine treppige Silhouette; Lava Lamp ist schön, aber Hover bleibt ohne Antwort.
5. **Text und Objekt konkurrieren, oder es gibt kein Objekt.** 14islands (nur Text, Kacheln erst beim Scrollen), Shopify (Textkasten vor Collage), Cyera (Headline über der Szene).

## 4. Die drei Referenzen für den Blindvergleich

Pfade lokal unter `og-sports-sources/v12-research/` (nicht im Repo).

| Rolle | Seite | Begründung | Foto |
|---|---|---|---|
| **Spaß** | Lusion | Zeiger bewegt den Haufen, schneller Zug erzeugt gläsernen Schmierfilm, Klick wechselt Farbe. Alles sichtbar innerhalb von 1 s | `lusion/04_fast.png` (Kontaktbogen `sheet_lusion.jpg`) |
| **Textur** | Lava Lamp 3D | Einzige echte Metaball-Wachs-Referenz: nasses, warmes Glühen, Glas, Bloom. Hover-Reaktion fehlt, daher als Materialreferenz, nicht als Verhaltensreferenz | `lavalamp3d/02_slow_a.png` (`sheet_lavalamp3d.jpg`) |
| **Lebendigkeit** | Zero | Organischer, glibbriger Körper, dessen Finger dem Zeiger mit Trägheit folgt, plus Aufgabe "Draw a zero" | `zero/04_fast.png` (`sheet_zero.jpg`) |

Ersatzkandidaten, falls eine Referenz nicht trägt: Igloo für Textur und Lokalreaktion (`igloo/04_fast.png`), Noomo für schnelle Zeigerzüge (`noomo/04_fast.png`).

## 5. Technische Quellen (Metaballs, Raymarching, Fluid, Marching Cubes)

Kennzeichnung: **[gelesen]** = ich habe die Seite abgerufen, **[Auszug]** = nur Suchtreffer-Auszug, Quelle selbst nicht geprüft. Hinweis: Handfeste Messungen auf Mobil-GPUs habe ich in keiner dieser Quellen gefunden; die Zahlen sind Einstellungen oder Desktop-Werte.

1. Codrops, "How to Create Interactive, Droplet-like Metaballs with Three.js and GLSL" (Juni 2025): https://tympanus.net/codrops/2025/06/09/how-to-create-interactive-droplet-like-metaballs-with-three-js-and-glsl/ **[gelesen]**. Fakt: Raymarching-Schleife mit höchstens 16 Schritten (`ITR = 16`), 15 Kugeln in der Zeigerspur, `smoothMin`-Faktor k = 7. Zur Leistung oder zu Mobilgeräten steht dort nichts.
2. Quilez, "smooth minimum": https://iquilezles.org/articles/smin/ **[Auszug]**. Fakt laut Auszug: Smooth-Min bewahrt die Distanzfunktion nicht; Überschätzen der Distanz ist gefährlich, Unterschätzen bremst nur. Die quadratische Polynomvariante gilt als schnellste gängige.
3. mikekappel, SDF-Raymarching-Report: https://mikekappel.com/reports/python-mysql-ai-pipelines/sdf-raymarching-rendering-research/ **[gelesen]**. Fakt: mittlere Stufe (Mainstream-Mobil) 96 bis 128 Schritte bei 75 % Auflösung, niedrige Stufe (Mali/Adreno) 64 Schritte bei 50 % mit Schachbrett-Interlacing. Blog-Report ohne eigene Messreihe, als Richtwert zu lesen.
4. kircherv/metaballs (WebGL2-Raymarcher): https://github.com/kircherv/metaballs **[Auszug]**. Fakt laut Auszug: 1 bis 16 Bälle; README sagt, nicht für Mobil-GPUs optimiert; langsame Frames senken die Auflösung bis auf die Hälfte; Strahlen, die eine Hüllkugel verfehlen, werden übersprungen.
5. three.js Beispiel `webgl_marchingcubes`: https://github.com/mrdoob/three.js/blob/master/examples/webgl_marchingcubes.html **[Auszug]**. Fakt: Beispiel nutzt Auflösung 28, Feldfüllung und Polygonisierung laufen auf der CPU, die Kosten wachsen mit der dritten Potenz der Auflösung. Die bedienbare Lava-Lamp-Demo oben lädt `MarchingCubes.js` (beobachtet) und lief auf dem Desktop mit 60 fps (Obergrenze).
6. sjpt/metaballsWebgl (Marching Cubes im Shader): https://github.com/sjpt/metaballsWebgl **[Auszug]**. Fakt laut Auszug: 10 000 Kugeln auf einem 100³-Gitter mit 60 fps bei 33 % Last einer 1080-GPU (Desktop, nicht Mobil).
7. Babylon.js, Fluid-Renderer, technische Umsetzung: https://doc.babylonjs.com/features/featuresDeepDive/particles/fluid_renderer/fluid_implementation **[Auszug]**. Fakt laut Auszug: Der bilaterale Filter wird in eine X- und eine Y-Stufe getrennt, mathematisch nicht korrekt, aber meist akzeptabel; ein volles 2D-Filter wäre zu teuer.
8. Oliveira et al., "Narrow-Band Screen-Space Fluid Rendering" (Computer Graphics Forum 2022): https://onlinelibrary.wiley.com/doi/10.1111/cgf.14510 **[Auszug]**. Fakt laut Auszug: im Schnitt 2,4-mal schneller als Screen-Space-Rendering mit demselben Narrow-Range-Filter, 44 % weniger Speicher; Messungen auf Desktop.

Nicht verwendet: ein WebGPU-Marching-Cubes-Repo (n1khy/marching-cubes-wgsl), dessen eigene Zahlen sich widersprechen (0,8 ms gegen 74,1 ms für 64³).

## Technikvergleich und Entscheidung

Gemessen ist nur der gewählte Weg. Die übrigen Zeilen sind eine Einschätzung aus v8 bis v11 und den Quellen oben,
**keine eigenen Messungen**. Auf einem Handy ist noch keiner der Wege gemessen.

| Weg | Fäden, Reißen, Zusammenfließen | Kosten auf schwacher GPU | Urteil |
|---|---|---|---|
| Raymarching-SDF mit Smooth-Union | weiche Hälse ja, Fäden und Risse müssten einzeln gebaut werden | steigt mit Pixeln × Schritten × Körpern (v9 mit 10 Tropfen: rund 49 fps auf HD 530 unter Fremdlast) | nein |
| Metaballs mit Marching Cubes | verschmelzen ja, Fäden kaum | feines Gitter nötig, sonst sichtbare Facetten | nein |
| Rauschverformung einer Kugel | nein, bleibt ein Körper | gering | nein |
| **Teilchenfluid (CPU) + Screen-Space-Fläche (GPU)** | entsteht aus der Simulation | **gemessen: HD 530 59,3 fps, GTX 970 59,8 fps** (1440×900, 20 s mit Maus, nur die Masse) | **gewählt** |

**Entscheidung:** Teilchenfluid mit Screen-Space-Fläche, `site/lava.js`. Durchgleiten, Fäden, Reißen und Zusammenfließen
sind Fabis Kernwunsch, und nur hier sind sie Verhalten statt gezeichneter Effekt. Preis: Die Masse ist ein Höhenfeld,
Körper können sich nicht voreinander schieben.

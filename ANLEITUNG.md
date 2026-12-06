# Trainerbank als App installieren

Dieser Ordner ist die Trainerbank als installierbare Web-App (PWA). Sie läuft nach der Installation wie eine normale App mit eigenem Symbol, im Vollbild und auch ohne Internet am Spielfeldrand.

## 1. Online stellen (einmalig, kostenlos, ca. 2 Minuten)
Eine App braucht eine https-Adresse. Am einfachsten:
1. https://app.netlify.com/drop öffnen.
2. Die Datei `trainerbank-app.zip` entpacken und den Ordner `app` auf die Seite ziehen.
3. Netlify zeigt eine Adresse wie `https://xyz.netlify.app`. Für eine dauerhafte Adresse kostenlos ein Konto anlegen.
Alternative: GitHub Pages oder jeder andere Webspace mit https.

## 2. Installieren
- **iPhone/iPad (Safari):** Adresse öffnen, Teilen-Symbol, „Zum Home-Bildschirm“.
- **Android (Chrome):** Adresse öffnen, Knopf „App installieren“ oben in der App oder Menü ⋮, „App installieren“.
- **PC/Mac (Chrome oder Edge):** Adresse öffnen, Installieren-Symbol rechts in der Adressleiste oder Knopf „App installieren“.

## 3. Daten übernehmen
Die App speichert auf dem jeweiligen Gerät. Bisherige Daten aus der Claude-Version holst du so:
In der alten Version unter „Alle Spiele“ → „Sicherung herunterladen“, in der App → „Sicherung laden“.
Tipp: Regelmäßig eine Sicherung herunterladen, falls das Handy verloren geht.

## Updates
Neue Version von `index.html` hochladen und in `sw.js` die Zeile `VERSION` hochzählen (z. B. `trainerbank-v2`). Beim nächsten Öffnen mit Internet holt sich die App die neue Version.

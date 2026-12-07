# Trainerbank 2 (Neubau)

Neu aufgebaute Version der Trainerbank als installierbare Web-App (PWA). Läuft parallel zur bisherigen Version unter
`https://kerlermario.github.io/trainerbank/neu/` und kann deren Daten auf demselben Gerät übernehmen.

## Aufbau
- `index.html`: Rahmen (Kopfzeile, Navigation, Dialog)
- `css/app.css`: Gestaltung, hell/dunkel, Druckansicht für den PDF-Bericht
- `js/model.js`: Fachlogik (Formationen, Spielzeit, Statistik, Aufstellungsgenerator, Wechselvorschlag)
- `js/store.js`: Speichern in IndexedDB, Übernahme aus der alten Version, Sicherungen
- `js/views/*.js`: Bildschirme (Spiele, Spiel, Kader, Taktik, Statistik, Einstellungen)
- `sw.js`: Offline-Cache. **Bei jeder Änderung `VERSION` hochzählen**, dann erscheint in der App „Neue Version verfügbar“.

Kein Build-Schritt, keine externen Bibliotheken oder Schriften: die Dateien werden so wie sie sind von GitHub Pages ausgeliefert.

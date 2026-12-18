@echo off
rem Startet die Seite lokal zum Testen (braucht installiertes Python).
rem Danach im Browser: http://localhost:8080  (zum Beenden dieses Fenster schliessen)
cd /d "%~dp0"
start "" http://localhost:8080
python -m http.server 8080

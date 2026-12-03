# appscesebility

Przytulny (cozy) launcher z Pasjansem – duże przyciski i czytelny tekst („babcia friendly”). Aplikacja Electron na macOS.

- Kafelki: WP.pl, Tygodnik (adres do zmiany ✏️), TikTok, Pasjans, własne skróty.
- Wyszukiwarka: adres strony otwiera stronę, inne hasło szuka w DuckDuckGo; ostatnie wyszukiwania jako przyciski.
- Motywy ☕ Poranna Kawa / 🔥 Wieczorny Kominek, rozmiary Normalny / Duży / Bardzo duży.
- Strony otwierają się w środku aplikacji i zostają w pamięci (szybki powrót), przycisk „← Wróć do Launchera” albo Esc, notatnik i licznik wizyt dla każdej strony.
- Cozy Pasjans (Klondike): klik, przeciąganie, podwójny klik, Cofnij, Podpowiedź, Nowa gra.

## Pobieranie
Release → `appscesebility-arm64.dmg` (Mac z Apple M1/M2/M3/M4) albo `appscesebility-x64.dmg` (Mac z Intelem).
Aplikacja nie jest podpisana przez Apple: przy pierwszym uruchomieniu kliknij ją prawym przyciskiem → Otwórz
(albo Ustawienia systemowe → Prywatność i ochrona → „Otwórz mimo to”).

## Rozwój
```
npm install
npm test        # testy silnika pasjansa
npm start       # uruchom
npm run dist    # zbuduj .dmg (tylko na macOS)
```
DMG buduje GitHub Actions (`.github/workflows/build-dmg.yml`) przy każdym pushu na `main`.

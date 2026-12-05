# Wytyczne wydań

Jak powstają wersje i paczki aplikacji.

- **Wersje z tagów:** numeracja 0.MINOR.PATCH, a źródłem wersji jest ostatni tag `vX.Y.Z`. Workflow wydania liczy kolejny numer z tego tagu i rodzaju wydania (`/release`, `/release minor`, `/release major`) i wpisuje go do `package.json` tylko na czas budowania, a `tauri.conf.json` czyta go stamtąd.
- Na `main` nie ma commitów z wersją, więc wydanie działa także z rulesetem bez wyjątków. W repo `package.json` ma wersję `0.0.0`, a pierwsze wydanie dostaje 0.1.0.
- **Wydanie uruchamia właściciel komendą `/release`.** Fabryka sprawdza, kto pisze, i uruchamia `release.yml`, który:
  - liczy wersję z ostatniego tagu i zakłada nowy tag `vX.Y.Z`;
  - buduje `.dmg` na runnerze macOS i podpisany APK;
  - publikuje GitHub Release z listą scalonych PR.
- **Paczki powstają tylko przy wydaniu.** Po merge'u do `main` nic się nie buduje; PR sprawdza CI taśmy.
- **Pilna poprawka** to zwykły PR i nowe wydanie, bez gałęzi wydań.

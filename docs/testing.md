# Wytyczne testów

Jak testujesz kod aplikacji i czym dowodzisz zmian.

## TypeScript

- Vitest i React Testing Library na happy-dom. Testy leżą obok kodu jako `*.test.ts` albo `*.test.tsx`.
- Logika w `src/lib/` i w adapterach fabryki zawsze ma testy jednostkowe.
- Komponenty funkcji testujesz przez to, co widzi użytkownik: tekst i stan przycisków, a nie szczegóły implementacji.

## E2E

- Playwright na froncie uruchomionym przez Vite.
- Wywołania Rusta podmienia `mockIPC` z `@tauri-apps/api/mocks` (`src/mocks/ipc.ts`).
- Odpowiedzi GitHuba pochodzą z fikcyjnych plików w `e2e/fixtures/github/`.
- Testy nie używają sieci ani prawdziwego tokenu.
- Każdy ekran ma co najmniej jeden scenariusz z kryteriów specu.

## Rust

- Testy są w osobnym pliku `tests.rs`, dołączonym przez `#[cfg(test)] mod tests;`. Fabryka liczy test w pliku kodu jak kod.
- Pęk kluczy jest za traitem, a w testach działa wersja w pamięci.
- Zapytania idą do lokalnego serwera testowego, nie do GitHuba.
- Listę dozwolonych endpointów sprawdza tabela przypadków: co przechodzi, a co jest odrzucane.

## Zrzuty ekranu

Jedna komenda (`npm run screenshots`) renderuje w Playwright, przy 390 i 1280 px:

- ekrany aplikacji z fikcyjnych danych jako `<ekran>@<szerokość>.png`;
- makiety z `design/<ekran>.html` jako `<ekran>@<szerokość>.ref.png`;
- stronę `/patterns` bez wzorca; taśma porównuje ją z gałęzią główną.

Ekrany i makiety renderuje ta sama przeglądarka, więc różnica na zrzutach to różnica wyglądu, a nie renderowania.

**Bez stałych testów pikselowych w repo.** Brak zmian wyglądu dowodzi porównanie zrzutów, które robi taśma.

- Odpowiedzi GitHuba dla nowego stanu ekranu dopisujesz w nowym pliku w `e2e/fixtures/github/`: jeden plik na repo i jeden na zadanie. Istniejących plików innych ekranów nie rozbudowujesz, żeby zadania o różnych ekranach nie czekały na siebie w kolejce.
- Nowy projekt w fiksturach dostaje tylko endpointy swojego repo. Na listę projektów dopisujesz go tylko wtedy, gdy zadanie zmienia ekran projektów, żeby inne zrzuty się nie zmieniały.
- Fikstury ekranu odtwarzają dane makiety na tyle, żeby na zrzucie był widoczny każdy element makiety objęty zadaniem (plakietki, stopki, koszty). Treść, której zadanie nie dotyczy, może być zastępcza.

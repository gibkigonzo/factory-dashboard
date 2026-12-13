# factory-dashboard

Aplikacja do prowadzenia projektów fabryki oprogramowania: tablica zadań taśmy, decyzje właściciela, komendy, koszty i stan taśmy we wszystkich projektach. Tauri 2 na macOS i Androida, front w Reakcie 19 z Vite i TypeScriptem, bez serwera, ze stanem w GitHubie.

## Fabryka

Zmiany w tym repo robi taśma fabryki: issue z etykietą `ready` → plan → PR z gałęzi `factory/*` → recenzja → ocena ryzyka.

Reguły fabryki i jej skille (np. `spec-writer`) dostaje każda sesja z hooka startu `.claude/hooks/factory.sh`, w wersji fabryki z workflowu taśmy; projekt nie trzyma ich kopii. Pomysłów i zmian nie implementujesz sam w sesji, chyba że właściciel wprost o to poprosi.

## Architektura

- **Rust (`src-tauri/`) robi tylko cztery rzeczy:**
  - logowanie do GitHuba kodem urządzenia;
  - token w systemowym pęku kluczy. Token nigdy nie trafia do JavaScriptu;
  - jedną komendę do API GitHuba z listą dozwolonych endpointów i metod;
  - cache ETag, bo odpowiedź 304 nie zużywa limitu zapytań.

  Wszystko inne jest w TypeScripcie. Nowy endpoint to zmiana listy dozwolonych, czyli strefa security.

- **Stan taśmy aplikacja czyta z formatów fabryki** opisanych w jej README (sekcja „Formaty dla narzędzi”): etykiety i gałęzie zadań, komentarz z werdyktem, bloki kosztów, `journal.json`. Odczyt formatów i reguły (kolumna zadania na tablicy, które komendy mają sens) leżą w `src/lib/factory/`, z testami na przykładowych danych. Zasady komend są takie jak w workflowie komend fabryki; taśma i tak sprawdza je po komentarzu.
- **Dane z GitHuba trzyma TanStack Query:** odpytywanie, cache i odświeżanie w tle, bez własnego mechanizmu odpytywania. Biblioteka stanu globalnego dopiero wtedy, gdy pojawi się stan, którego nie obsłużą Query ani stan komponentu. Taki przypadek planer opisuje w założeniach. Zapis do GitHuba (komentarz z komendą, etykieta) to mutacja w hooku w `src/lib/github/`. Reguła, kiedy akcja ma sens, leży w `src/lib/factory/commands.ts`, także dla akcji, które nie są komentarzem, np. wznowienia etykietą `ready`.
- **Ekrany obsługuje React Router** (`react-router`), jedna leniwie ładowana trasa na ekran.
- **Bez serwera i bez webhooków:** stan jest w GitHubie, a aplikacja go odpytuje.
- **Zależności:**
  - nowe pakiety npm i skrzynie Rusta wpisuje planer;
  - instaluje je workflow po `/approve` właściciela, w dokładnych wersjach;
  - `Cargo.lock` jest przypięty, a komendy Rusta działają z `--locked`, więc skrzynia dopisana ręcznie do `Cargo.toml` nie przejdzie CI.

## Struktura katalogów

```
src/features/<funkcja>/   ekrany i komponenty funkcji z testami: projects, board, task, new-task, costs, auth
src/components/ui/        komponenty shadcn/ui: wspólne elementy z biblioteki
src/components/           własne wspólne elementy aplikacji, np. RiskBadge, VerdictButtons
src/styles/theme.css      motyw z makiet: jedyne źródło tokenów wyglądu
src/lib/github/           klient GitHuba nad komendą Rusta: odczyty (fetchX.ts) i hooki Query odczytu i zapisu (useX.ts, np. useTask, useSendCommand)
src/lib/factory/          odczyt formatów fabryki, kolumny tablicy i reguły komend
src/mocks/ipc.ts          odpowiedzi komend Rusta dla e2e i zrzutów (VITE_MOCK_IPC)
src/features/patterns/    strona /patterns z przykładami wspólnych elementów, tylko w dev
src/router/               trasy ekranów
src-tauri/src/auth/       logowanie kodem urządzenia i pęk kluczy
src-tauri/src/github/     komenda zapytań: lista dozwolonych endpointów i metod, ETag
e2e/                      testy e2e ekranów (Playwright) i skrypt zrzutów
e2e/fixtures/             fikcyjne odpowiedzi API GitHuba dla testów i zrzutów
design/                   makiety: HTML ekranów, motyw i wytyczne wyglądu
docs/                     wytyczne testów i wydań
scripts/android.sh        build APK debug, pomijany bez zmian w Ruście i zależnościach
```

- Funkcje w `src/features/` nie importują od siebie nawzajem. Formater albo helper potrzebny w drugiej funkcji przenosisz do `src/lib/` w tym samym PR: tekst z formatu fabryki do `src/lib/factory/`, ogólny do `src/lib/`.

## Konwencje kodu

- **Nazwy w kodzie po angielsku:** pliki, komponenty, zmienne, funkcje, atrybuty `data-*`, nazwy testów i komentarze. Teksty widoczne w aplikacji są po polsku i stoją wprost w komponentach, bez biblioteki tłumaczeń.
- **React:** komponenty funkcyjne w plikach `.tsx` z nazwanym eksportem, jeden komponent ekranu albo elementu na plik. Nazwy komponentów w PascalCase, hooki jako `useX.ts`.
- **Rust:** nazewnictwo i formatowanie według `rustfmt`.
- **Testy** leżą obok kodu (`*.test.ts`, `*.test.tsx`), a w Ruście w osobnym `tests.rs`; szczegóły w `docs/testing.md`.
- **Styl:**
  - TypeScript w trybie `strict`;
  - ESLint z regułami TypeScriptu i hooków Reacta oraz Prettier do formatowania;
  - typy sprawdza `tsc`;
  - w Ruście `rustfmt` z domyślnymi ustawieniami i `clippy`, w którym ostrzeżenie jest błędem.

## Wygląd

- **Styl definiuje Design System aplikacji w Claude Design:** kolory, typografię, odstępy i komponenty z wytycznymi zmienia w nim właściciel, a potem trafiają do motywu w repo.
- **Wzorcem ekranów są makiety w `design/`:** HTML złożony z tokenów i komponentów systemu oraz motyw. Makiety robi Claude w sesji Claude Code, a właściciel akceptuje je na zrzutach. Ekran ma wyglądać jak makieta przy 390 i 1280 px. W specu „Agent może zmienić” dotyczy tylko tego, czego makieta nie pokazuje.

## Testy i dowody

Vitest z React Testing Library, Playwright z `mockIPC` dla e2e i `cargo test`, bez sieci i prawdziwego tokenu. Brak zmian wyglądu dowodzi porównanie zrzutów taśmy, a nie testy pikselowe w repo.

## Wydania

Trunk-based: `main` to jedyna stała gałąź, a gałęzie `factory/*` żyją do merge'u. Każdy PR zostawia działający `main`, a niegotowy ekran ukrywasz w nawigacji. Wydanie uruchamia właściciel komendą `/release`; zadania nie zmieniają wersji.

## Wytyczne

Szczegóły są w plikach wytycznych. Taśma podaje je agentom według ścieżek z `guidelines` w `factory.yml`, a w sesji czytasz je przed pracą na tych ścieżkach. Mają pierwszeństwo przed ogólnymi zasadami.

| Plik                   | Czego dotyczy                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `design/guidelines.md` | wygląd i UI: tokeny, wspólne elementy, układ, semantyka, cele dotyku, wymiary komponentów |
| `docs/testing.md`      | testy TypeScriptu, e2e, Rusta i zrzuty ekranu                                             |
| `docs/releases.md`     | wersje, tagi i workflow wydania                                                           |

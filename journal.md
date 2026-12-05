**Bramka 1: jeszcze nie.** trafne Low: 0, potrzeba co najmniej 8.

## Metryki

- PR z werdyktem fabryki: 23, z Twoją oceną: 21
- Zgodność: 95% (20 z 21)
- Fałszywe Low: 0
- Okno Bramki 1 (ostatnie 20 PR z oceną): 20 PR, zgodność 95% (19 z 20), fałszywe Low: 0, trafne Low: 0, od #14
- Średnio rund poprawek: 2,0
- Mediana czasu od `ready` do merge'u: 21,3 h

**Próg pewności recenzentów (0,8)**, zakończone PR-y według najniższej pewności w panelu:
- pewność ≥ 0,8: 20 PR, przyjętych 100%
- pewność < 0,8: 2 PR, przyjętych 100%
- Za mało danych, żeby ocenić próg: potrzeba co najmniej 5 zakończonych PR w każdej grupie.

## Koszt

Równowartość cen API. Przy subskrypcji pokazuje, ile taśma waży w limitach.

- PR z pomiarem: 24, średnio 4,61 USD i 63 212 tokenów wyjścia na PR
- Etapy, średnio na PR: plan 0,85 USD · implementacja 0,98 USD · recenzja 2,62 USD · ocena ryzyka 0,17 USD
- Recenzenci, średnio na PR: security 0,75 USD · tests 0,44 USD · ux-visual 0,42 USD · spec 0,42 USD · accessibility-web 0,41 USD · correctness 0,39 USD · maintainability 0,32 USD
- Wyjście (znaki): rozumowanie 0% · tekst 10% · narzędzia, w tym kod 90%
- Zadania bez PR (blokada, podział, odrzucenie, czekające): 3, razem 2,17 USD
- Razem wszystkie zadania: 112,83 USD

## Problemy taśmy

Zgłoszenia agentów o kłopotach z narzędziami i komendami projektu, a nie z samym zadaniem: 8. Taśma się przez nie nie zatrzymuje; gdy problem wraca, zatrzymaj ją komendą `/stop <powód>` i zleć naprawę.

- 2026-12-03 · implementacja (#54, PR #62): Sandbox taśmy blokuje `rm` i `base64` na plikach w katalogu projektu bez zatwierdzenia, więc nie da się usunąć pliku tymczasowego ani policzyć base64 do fikstur.
- 2026-12-02 · implementacja (#40, PR #49): Sesja nie pozwala na `rm`, więc e2e/tmp-debug.spec.ts (plik debugowy) zostaje jako pusty plik z komentarzem `export {}`; trzeba go usunąć przez `git rm`.
- 2026-11-29 · implementacja (#12): `npm test` kończy się kodem 101: `apple-native-keyring-store` 1.0.3 (dodany do `src-tauri/Cargo.toml` przez workflow bez `features`) nie kompiluje się na macOS; cargo wymaga cechy `keychain` albo `protected`.
- 2026-11-29 · plan (#12): Kontrakt komend nie ma osobnej komendy dla testów Rusta. Plan zakłada, że `npm test` albo `npm run lint` uruchamia `cargo test --locked` i `clippy`; jeśli nie, dowody z `tests.rs` nie wykonają się w taśmie.
- 2026-11-29 · plan (#12): Schemat `dependencies` i komenda `cargo add` z `factory.yml` nie przyjmują docelowej platformy (`--target 'cfg(...)'`). Dlatego zależności tylko dla macOS albo Androida implementer musi ręcznie przenieść do sekcji `[target.…]` w `Cargo.toml`.
- 2026-11-23 · plan (#11): W `commands` z `factory.yml` nie ma osobnej komendy testów Rusta (np. `cargo test --manifest-path src-tauri/Cargo.toml --locked`). Jeśli `npm test` jej nie wywołuje, implementer nie może sam uruchomić testów Rusta jako dowodu.
- 2026-11-22 · implementacja (#10): Nie dotyczy: `npm run lint` pada na formatowaniu moich plików, a nie na problemie taśmy.
- 2026-11-17 · implementacja (#3, PR #4): `npm run lint` kończy się kodem 1: `prettier --check .` zgłasza pliki .factory/work/config.json, issue.md i prompt.md (poza zakresem zadania), więc kroki cargo fmt i clippy się nie wykonują.

## PR-y fabryki

- #83 Ekran zadania: trasa, nagłówek, karta „Zadanie” z linkami i karta „Spec” · High, do Ciebie · bez oceny · otwarty · 3,34 USD
- #74 Szczegóły kart tablicy i kolumna „Zrobione” według makiety · High, do Ciebie · 👍 · scalony · 10,91 USD
- #73 Ekran tablicy zadań: kolumny, menu kolumn i nagłówek · High, do Ciebie · 👍 · scalony · 8,16 USD
- #71 Dane tablicy zadań projektu · High, do Ciebie · 👍 · scalony · 6,20 USD
- #64 Ekran listy projektów według makiety · High, do Ciebie · 👍 · scalony · 9,38 USD
- #62 Dane listy projektów z GitHuba · High, do Ciebie · 👍 · scalony · 7,16 USD
- #57 Stan karty projektu: Bramka 1, stan taśmy, liczniki i kolejność · High, do Ciebie · 👍 · scalony · 5,55 USD
- #52 Przyciski ekranu logowania według Design Systemu · High, do Ciebie · 👍 · scalony · 4,75 USD
- #51 Testy e2e: odpowiedzi testowe przed sprawdzeniem logowania · High, do Ciebie · bez oceny · scalony · 3,31 USD
- #49 Szkielet ekranów po zalogowaniu według makiet · High, do Ciebie · 👍 · scalony · 4,29 USD
- #48 Pytanie taśmy i werdykt „do podziału” w kolumnie „Twoja decyzja” · High, do Ciebie · 👍 · scalony · 4,23 USD
- #36 Ekran logowania według makiety · bez werdyktu · scalony · 2,67 USD
- #35 Logowanie do GitHuba kodem urządzenia i token w pęku kluczy · High, do podziału · 👎 · scalony · 13,26 USD
- #32 Uruchamianie tylko workflowu taśmy z gałęzi main · High, poprawki bramek · 👍 · scalony · 1,68 USD
- #27 Cache ETag dla odczytów z GitHuba · High, do Ciebie · 👍 · scalony · 2,42 USD
- #26 Bloki fabryki tylko z komentarzy konta taśmy · High, do Ciebie · 👍 · scalony · 3,34 USD
- #24 Komenda zapytań do GitHuba z listą dozwolonych operacji · High, do Ciebie · 👍 · scalony · 3,07 USD
- #23 Kolumny tablicy zadań i dostępność komend · High, do Ciebie · 👍 · scalony · 5,38 USD
- #21 Uprawnienia Androida sprawdzane w zbudowanym APK · High, do Ciebie · 👍 · scalony · 1,88 USD
- #18 Odczyt dziennika taśmy z journal.json · High, do Ciebie · 👍 · scalony · 2,14 USD
- #17 Projekt Androida i APK debug w CI · High, do Ciebie · 👍 · scalony · 1,32 USD
- #15 Odczyt werdyktu trybu cienia, oceny i kosztów z komentarzy · High, do Ciebie · 👍 · scalony · 2,01 USD
- #14 Ścisłe CSP i uprawnienia aplikacji · High, do Ciebie · 👍 · scalony · 2,41 USD
- #4 Odczyt zadań, projektu fabryki i zatrzymania taśmy z danych GitHuba · High, do Ciebie · 👍 · scalony · 1,77 USD

Wszystkie zadania z kosztem na etap i recenzenta oraz Twoimi ocenami: [journal.csv](https://github.com/gibkigonzo/factory-dashboard/blob/factory-journal/journal.csv) (tabela) i [journal.json](https://github.com/gibkigonzo/factory-dashboard/blob/factory-journal/journal.json); problemy taśmy: [problemy.csv](https://github.com/gibkigonzo/factory-dashboard/blob/factory-journal/problemy.csv).

Progi Bramki 1: 20 ostatnich ocenionych PR (starsze wypadają z okna), w nich zgodność co najmniej 90%, fałszywych Low najwyżej 0 i trafnych Low co najmniej 8. Fałszywe Low to werdykt „scaliłaby”, który oceniłeś 👎, PR zamknięty bez merge'u albo merge cofnięty w ciągu 7 dni. Trafne Low to „scaliłaby” z Twoim 👍. Przyjęty PR to scalony i niecofnięty.

_Aktualizacja: 2026-12-05 19:24 UTC. Dziennik prowadzi workflow fabryki; nie edytuj go ręcznie._

## Metryki

- PR z oceną: 47 · Low: 4 · Medium: 9 · High: 34
- Średnio rund poprawek: 1,6
- Mediana czasu od `ready` do merge'u: 16,0 h

## Koszt

Równowartość cen API. Przy subskrypcji pokazuje, ile taśma waży w limitach.

- PR z pomiarem: 49, średnio 4,45 USD i 57 347 tokenów wyjścia na PR
- Etapy, średnio na PR: plan 0,99 USD · implementacja 0,86 USD · recenzja 2,45 USD · ocena ryzyka 0,16 USD
- Recenzenci, średnio na PR: security 0,67 USD · ux-visual 0,42 USD · tests 0,41 USD · spec 0,39 USD · correctness 0,36 USD · accessibility-web 0,30 USD · maintainability 0,30 USD
- Wyjście (znaki): rozumowanie 0% · tekst 9% · narzędzia, w tym kod 91%
- Zadania bez PR (blokada, podział, odrzucenie, czekające): 8, razem 5,57 USD
- Razem wszystkie zadania: 223,69 USD

## Kolejka

- Oczekiwania na wspólne pliki: 4 (zadań: 4), razem 262,9 h, teraz czeka: 2
Pliki, które najdłużej zatrzymywały kolejkę (przegląd architektury proponuje ich podział):
- `docs/testing.md`: 124,8 h, oczekiwań 1, zadań 1
- `src/lib/factory/plan.ts`: 112,7 h, oczekiwań 1, zadań 1
- `src/features/task/PlanCard.test.tsx`: 15,7 h, oczekiwań 1, zadań 1
- `src/features/task/RiskCard.test.tsx`: 15,7 h, oczekiwań 1, zadań 1
- `src/features/task/SpecCard.test.tsx`: 15,7 h, oczekiwań 1, zadań 1

## Problemy taśmy

Zgłoszenia agentów o kłopotach z narzędziami i komendami projektu, a nie z samym zadaniem: 13. Taśma się przez nie nie zatrzymuje; gdy problem wraca, zatrzymaj ją komendą `/stop <powód>` i zleć naprawę.

- 2026-12-13 · plan (#121): Format bloku `factory:follow-up` opisuje README fabryki („Formaty dla narzędzi”), którego nie ma w repo projekcie ani w `.claude/factory`, więc planer przyjął nazwy pól z założeń. Warto dawać agentom opis formatów w `.claude/factory`.
- 2026-12-10 · implementacja (#101, PR #118): Przez pomyłkę utworzyłem pusty-w-treści plik `src/lib/factory/taskCost.snippet` (treść „x”) i nie mogłem go usunąć, bo `rm` i `git clean` wymagają zatwierdzenia; trzeba go usunąć przed commitem.
- 2026-12-06 · implementacja (#77, PR #84): Skrypt zrzutów (`npm run screenshots`) nie robi zrzutów ekranu zadania, więc karta „Plan” nie ma zrzutu ani wzorca do porównania.
- 2026-12-06 · plan (#77): Kontrakt planu w README fabryki („Formaty dla narzędzi”) obejmuje tylko `decision` i `dependencies` w `factory:plan-data`, więc narzędzia muszą czytać podsumowanie, szacunek i decyzje z bloku JSON z wyjściem agenta, który kontraktem nie jest. Warto dopisać te pola do `factory:plan-data`.
- 2026-12-06 · plan (#78): README fabryki w sekcji „Formaty dla narzędzi” nie ma kontraktu dla oceny ryzyka: raport `factory:report` ma reguły tylko w Markdownie, bez bloku danych i bez najważniejszego powodu. Spece aplikacji, które się na ten format powołują, nie dadzą się zaplanować.
- 2026-12-03 · implementacja (#54, PR #62): Sandbox taśmy blokuje `rm` i `base64` na plikach w katalogu projektu bez zatwierdzenia, więc nie da się usunąć pliku tymczasowego ani policzyć base64 do fikstur.
- 2026-12-02 · implementacja (#40, PR #49): Sesja nie pozwala na `rm`, więc e2e/tmp-debug.spec.ts (plik debugowy) zostaje jako pusty plik z komentarzem `export {}`; trzeba go usunąć przez `git rm`.
- 2026-11-29 · implementacja (#12): `npm test` kończy się kodem 101: `apple-native-keyring-store` 1.0.3 (dodany do `src-tauri/Cargo.toml` przez workflow bez `features`) nie kompiluje się na macOS; cargo wymaga cechy `keychain` albo `protected`.
- 2026-11-29 · plan (#12): Kontrakt komend nie ma osobnej komendy dla testów Rusta. Plan zakłada, że `npm test` albo `npm run lint` uruchamia `cargo test --locked` i `clippy`; jeśli nie, dowody z `tests.rs` nie wykonają się w taśmie.
- 2026-11-29 · plan (#12): Schemat `dependencies` i komenda `cargo add` z `factory.yml` nie przyjmują docelowej platformy (`--target 'cfg(...)'`). Dlatego zależności tylko dla macOS albo Androida implementer musi ręcznie przenieść do sekcji `[target.…]` w `Cargo.toml`.
- …i 3 starszych (pełna lista w problemy.csv)

## PR-y fabryki

- #155 Testy treści kart zadania obok kart zamiast w TaskPage.test.tsx · High · otwarty · 3,34 USD
- #154 Wspólne pobieranie dziennika i otwartych PR w kliencie GitHuba · Low · otwarty · 1,42 USD
- #153 Wspólny helper odmiany liczebników · Low · otwarty · 1,12 USD
- #152 Wspólny nagłówek panelu logowania · Low · otwarty · 1,76 USD
- #151 Zarchiwizowane repo i test kolejności na liście projektów · Low · scalony · 1,41 USD
- #150 Fikstury GitHuba w plikach per projekt i zadanie · Medium · otwarty · 6,90 USD
- #149 Wspólny szkielet karty sekcji ekranu zadania · High, do podziału · zamknięty bez merge'u · 3,35 USD
- #146 Wspólny pomocnik QueryClienta do testów · Medium · scalony · 1,62 USD
- #145 Wspólny kontekst komend zadania i reguła o zapisach do GitHuba · High · scalony · 2,01 USD
- #139 Formater kosztu wspólny dla funkcji i reguła importów · High · scalony · 1,67 USD
- #138 Numer pytania przy „Inna odpowiedź” · bez oceny · scalony · 0,60 USD
- #137 Karta „Uwagi recenzentów” na ekranie zadania · Medium · scalony · 2,42 USD
- #136 Karta „Plan” z kontraktu factory:plan-data · Medium · scalony · 1,56 USD
- #135 Komponenty i ekran zadania według Design Systemu i makiet okien · Medium · scalony · 4,64 USD
- #127 Wznowienie zablokowanego zadania i zatwierdzenie planu z ekranu zadania · High · scalony · 10,37 USD
- #124 Odpowiedź na pytanie taśmy z ekranu zadania · High · scalony · 8,98 USD
- #123 Karta „Twoja decyzja” na ekranie zadania · Medium · scalony · 4,77 USD
- #120 Wysyłanie komend z ekranu zadania: „Poproś o zmianę” i „Odrzuć” w PR · High · scalony · 5,33 USD
- #118 Etap, koszt i log w karcie „Zadanie” przy pytaniu i blokadzie · Medium · scalony · 7,02 USD
- #113 Lista projektów bez Bramki 1 i dziennik bez werdyktów · High · scalony · 4,98 USD
- #109 Ocena z komentarza factory:ready i poziom na karcie zadania · High · scalony · 5,96 USD
- #104 Link z tablicy do ekranu zadania i zrzuty trzech stanów według makiet · Medium · scalony · 7,92 USD
- #100 Pytanie taśmy i powód blokady na ekranie zadania · Medium · scalony · 7,57 USD
- #95 Karta „Ryzyko” na ekranie zadania · High · scalony · 6,34 USD
- #84 Karta „Plan” na ekranie zadania · High · scalony · 4,38 USD
- #83 Ekran zadania: trasa, nagłówek, karta „Zadanie” z linkami i karta „Spec” · High · scalony · 3,34 USD
- #74 Szczegóły kart tablicy i kolumna „Zrobione” według makiety · High · scalony · 10,91 USD
- #73 Ekran tablicy zadań: kolumny, menu kolumn i nagłówek · High · scalony · 8,16 USD
- #71 Dane tablicy zadań projektu · High · scalony · 6,20 USD
- #64 Ekran listy projektów według makiety · High · scalony · 9,38 USD
- #62 Dane listy projektów z GitHuba · High · scalony · 7,16 USD
- #57 Stan karty projektu: Bramka 1, stan taśmy, liczniki i kolejność · High · scalony · 5,55 USD
- #52 Przyciski ekranu logowania według Design Systemu · High · scalony · 4,75 USD
- #51 Testy e2e: odpowiedzi testowe przed sprawdzeniem logowania · High · scalony · 3,31 USD
- #49 Szkielet ekranów po zalogowaniu według makiet · High · scalony · 4,29 USD
- #48 Pytanie taśmy i werdykt „do podziału” w kolumnie „Twoja decyzja” · High · scalony · 4,23 USD
- #36 Ekran logowania według makiety · bez oceny · scalony · 2,67 USD
- #35 Logowanie do GitHuba kodem urządzenia i token w pęku kluczy · High, do podziału · scalony · 13,26 USD
- #32 Uruchamianie tylko workflowu taśmy z gałęzi main · High, poprawki bramek · scalony · 1,68 USD
- #27 Cache ETag dla odczytów z GitHuba · High · scalony · 2,42 USD
- #26 Bloki fabryki tylko z komentarzy konta taśmy · High · scalony · 3,34 USD
- #24 Komenda zapytań do GitHuba z listą dozwolonych operacji · High · scalony · 3,07 USD
- #23 Kolumny tablicy zadań i dostępność komend · High · scalony · 5,38 USD
- #21 Uprawnienia Androida sprawdzane w zbudowanym APK · High · scalony · 1,88 USD
- #18 Odczyt dziennika taśmy z journal.json · High · scalony · 2,14 USD
- #17 Projekt Androida i APK debug w CI · High · scalony · 1,32 USD
- #15 Odczyt werdyktu trybu cienia, oceny i kosztów z komentarzy · High · scalony · 2,01 USD
- #14 Ścisłe CSP i uprawnienia aplikacji · High · scalony · 2,41 USD
- #4 Odczyt zadań, projektu fabryki i zatrzymania taśmy z danych GitHuba · High · scalony · 1,77 USD

Wszystkie zadania z poziomem i kosztem na etap i recenzenta: [journal.csv](https://github.com/gibkigonzo/factory-dashboard/blob/factory-journal/journal.csv) (tabela) i [journal.json](https://github.com/gibkigonzo/factory-dashboard/blob/factory-journal/journal.json); problemy taśmy: [problemy.csv](https://github.com/gibkigonzo/factory-dashboard/blob/factory-journal/problemy.csv).

_Aktualizacja: 2026-12-19 10:05 UTC. Dziennik prowadzi workflow fabryki; nie edytuj go ręcznie._

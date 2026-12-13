# Wytyczne wyglądu

Zasady wyglądu i interfejsu dla ekranów, wspólnych elementów i makiet. Wymiary i komponenty pochodzą z Design Systemu aplikacji w Claude Design: zmienia je właściciel w systemie, a do repo trafiają razem z motywem i makietami. Makiety (`app.css`) i komponenty w `src/components/ui/` stosują je tak samo.

## Tokeny

- Motyw z makiet (zmienne CSS shadcn) leży w jednym pliku `src/styles/theme.css` i jest jedynym źródłem kolorów, promieni i czcionki.
- Komponenty używają tokenów przez klasy Tailwinda.
- Kolorów nie zapisujesz wprost (`#hex`, `rgb()`, `hsl()`). Jedynym kolorem sygnałowym jest `destructive`.

## Wspólne elementy

- `src/components/ui/`: komponenty shadcn/ui. Zmieniasz je tylko przez nowy wariant w samym komponencie (`cva`). Nie nadpisujesz ich wyglądu w miejscu użycia przez `!important`, skopiowane klasy ani własne wymiary obok klas komponentu.
- `src/components/`: własne wspólne elementy aplikacji, np. `RiskBadge` i `VerdictButtons`, zbudowane z komponentów `ui`.
- Każdy wspólny element ma przykład na trasie `/patterns`, dostępnej tylko w buildzie deweloperskim.
- Ikony: `lucide-react` (Lucide).

## Tryby i układ

- Tryby jasny i ciemny działają według ustawień systemu i oba korzystają z tokenów. Wzorcem do porównań jest tryb jasny.
- Układ jest mobile-first: telefon ma dolny pasek nawigacji, a od `lg` (1024 px) działa układ desktopowy z bocznym panelem.
- Sprawdzane szerokości to 390 i 1280 px.

## Semantyka i dostępność

- Przycisk to `<button type="button">`.
- Przejście to `<a>` albo `Link` z React Routera, także gdy na razie nic nie robi.
- `span` ani `div` nie udają przycisku ani linku.
- Na desktopie wszystko działa z klawiatury, z widocznym fokusem.
- Kolejność elementów w kodzie to kolejność czytania: od najważniejszego, czyli najpierw decyzja, potem szczegóły. CSS (`order`, `grid-area`) może przestawić tylko całe kolumny albo sekcje układu, np. boczną kartę decyzji na desktopie. Wewnątrz jednej sekcji kolejność wizualna jest taka jak w kodzie, bo klawiatura i czytnik ekranu idą za kodem.

## Cele dotyku

- Element interaktywny ma na telefonie cel dotyku co najmniej 44 px, ale **nie rośnie wizualnie**. Obszar trafienia powiększa niewidoczny pseudo-element: w makietach `::after` z `inset: -0.375rem`, w kodzie wariant `hitArea="extended"` przycisku (domyślny).
- Od `lg` (1024 px) powiększenia nie ma, bo desktop obsługuje mysz i klawiatura.
- Cel 32 px z `hitArea` spełnia wymaganie 44 px. Nie dodajesz wariantów ani klas, które podnoszą wysokość przycisku dla dotyku.

## Button

- Wysokość 32 px (`size="default"`), odstęp poziomy 10 px, odstęp ikona–tekst 6 px, promień `--radius-lg`, czcionka 500.
- Warianty wyglądu: `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`, `back`.
- Przycisk z samą ikoną: 32 × 32 px (`size="icon"`) i `aria-label`.
- Ikona na telefonie, ikona z etykietą od `lg` (`size="icon-label"`), np. „Odśwież” w nagłówku ekranu: na telefonie 32 × 32 px, od `lg` szerokość z treści.
- Fokus: obrys `--ring` i pierścień 3 px `--ring` 50%.
- `destructive`: tekst `destructive` na tle `destructive` 10%, przy najechaniu 20%; w ciemnym motywie 20% i 30%. Tylko dla akcji, której nie da się cofnąć, np. „Odrzuć” z ikoną `x`. Fokus jak w każdym Button.
- Przyciski decyzji w karcie (VerdictButtons) stoją jeden pod drugim na pełną szerokość karty, co 8 px, główny pierwszy. Po wysłaniu komendy wszystkie są nieaktywne (50% krycia), a link „Scal na GitHubie” dostaje `aria-disabled` bez `href`. Pod nimi jedna linia stanu (CommandNotice): wysłano w `muted-foreground`, błąd w `destructive`.

## Textarea

- Obrys `--input`, promień `--radius-lg`, odstęp 10 × 8 px, fokus jak w Button.
- Najmniej 3 linie tekstu (`min-h-[calc(3lh+1.125rem)]`): 90 px na telefonie (tekst 16 px), 78 px od `md` (14 px).
- Etykieta (14 px, 500) nad polem, odstęp 8 px.

## Dialog

- Nakładka czarna 10% z rozmyciem 4 px; okno na środku: tło `popover`, promień `--radius-xl`, obrys foreground 10%, odstęp 16 px.
- Szerokość ekranu minus 32 px, od 640 px najwyżej 384 px.
- Nagłówek: tytuł 16 px (500) i opis 14 px `muted-foreground`. Przycisk zamknięcia: ghost z ikoną `x` w prawym górnym rogu, etykieta „Zamknij”.
- Stopka: pas `muted` 50% nad linią `border`. Na telefonie przyciski jeden pod drugim, główny na górze; od 640 px w rzędzie do prawej, główny ostatni.
- Wzorce: okno z formularzem („Poproś o zmianę”, makieta `task-change.html`) i potwierdzenie nieodwracalnej akcji z przyciskiem `destructive` („Odrzucić zadanie?”, `task-reject.html`).

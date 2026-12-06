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

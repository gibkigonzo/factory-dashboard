# Wytyczne komponentów

Wytyczne komponentów Design Systemu aplikacji z Claude Design: wymiary, stany i zachowanie, których nie widać w samym motywie. Zmienia je właściciel w systemie, a do repo trafiają razem z motywem i makietami. Makiety (`app.css`) i komponenty w `src/components/ui/` stosują je tak samo.

## Cele dotyku

- Element interaktywny ma na telefonie cel dotyku co najmniej 44 px, ale **nie rośnie wizualnie**. Obszar trafienia powiększa niewidoczny pseudo-element: w makietach `::after` z `inset: -0.375rem`, w kodzie wariant `hitArea="extended"` przycisku (domyślny).
- Od `lg` (1024 px) powiększenia nie ma, bo desktop obsługuje mysz i klawiatura.
- Cel 32 px z `hitArea` spełnia wymaganie 44 px. Nie dodawaj wariantów ani klas, które podnoszą wysokość przycisku dla dotyku.

## Button

- Wysokość 32 px (`size="default"`), odstęp poziomy 10 px, odstęp ikona–tekst 6 px, promień `--radius-lg`, czcionka 500.
- Warianty wyglądu: `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`, `back`.
- Przycisk z samą ikoną: 32 × 32 px (`size="icon"`) i `aria-label`.
- Ikona na telefonie, ikona z etykietą od `lg` (`size="icon-label"`), np. „Odśwież” w nagłówku ekranu: na telefonie 32 × 32 px, od `lg` szerokość z treści.
- Fokus: obrys `--ring` i pierścień 3 px `--ring` 50%.

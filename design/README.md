# Makiety

Wzorzec wyglądu aplikacji. Makiety są złożone z tokenów i komponentów Design Systemu aplikacji w Claude Design i nie dodają niczego, czego system nie ma. Robi je Claude w sesji Claude Code, a do repo trafiają po akceptacji właściciela (strefa `shared`).

- `<ekran>.html`: makieta jednego ekranu, np. `projects.html` albo `board.html`. Nazwa ekranu jest taka sama jak w `e2e/screenshots/screens.spec.ts`.
- `theme.css`: motyw makiet ze zmiennymi CSS shadcn. Ten sam motyw trafia do `src/styles/theme.css`.
- `<ekran>.css`: układ wspólny dla makiet jednego ekranu w kilku stanach, np. `login.css` dla `login.html` (start) i `login-code.html` (kod wygenerowany).
- `<ekran>-<stan>.html`: dodatkowy stan ekranu, np. `projects-empty.html`, `projects-loading.html` i `projects-error.html`. Wzorcem zrzutu jest `<ekran>.html`.
- `guidelines.md`: wytyczne wyglądu (tokeny, wspólne elementy, układ, semantyka, cele dotyku, wymiary komponentów), wspólne dla makiet i kodu.
- `app.css`: szkielet ekranów po zalogowaniu (dolny pasek na telefonie, boczny panel od 1024 px, nagłówek ekranu) i wspólne elementy: Button, Card, Badge, Progress, Skeleton. Ekrany go nie kopiują.
- Czcionkę `theme.css` bierze z `node_modules`, tak jak aplikacja, więc makiety wymagają `npm ci`.
- Makieta ma stałe dane, bez losowości i bieżącej daty, a szerokość ustawia okno przeglądarki.

Wzorce `<ekran>@390.ref.png` i `<ekran>@1280.ref.png` renderuje `npm run screenshots` w tej samej przeglądarce co ekrany aplikacji, więc obrazów z Claude Design nie trzymamy w repo.

# E-STO

Сайт київського автосервісу E-STO: українська версія в `/`, російська в `/ru/`.

```sh
npm ci
npm run dev      # розробка
npm run build    # готовий сайт у dist/
```

- `src/content.js`: усі тексти, ціни, телефон, посилання
- `src/scene.js`: 3D-двері (Three.js, модель побудована кодом)
- `src/template.js`, `src/style.css`, `src/main.js`: розмітка, стилі, поведінка
- `public/img`: фото

Форма нічого не зберігає: вона відкриває WhatsApp із готовим повідомленням.

## Фото

Роботи сервісу, лампи й механізми взято з e-sto.com.ua. З Unsplash (Unsplash License):
`engine` (photo-1486262715619), `wheel` (photo-1613214149922), `lift` (photo-1625047509168), `hands` (photo-1619642751034).
Шрифт Sofia Sans: SIL Open Font License, див. `src/fonts`.

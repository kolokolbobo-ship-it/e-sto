# E-STO

Сайт київського автосервісу E-STO: українська версія в `/`, російська в `/ru/`. Кожна послуга має свою сторінку.

```sh
npm ci
npm run dev      # розробка
npm run build    # готовий сайт у dist/
```

- `src/pages.js`: сторінки послуг: адреса, заголовок для Google, опис, тексти, запитання. Там само `ORIGIN`, адреса сайту: змініть її після переїзду на свій домен
- `src/articles`: статті, по файлу на мову (`cost.uk.html`, `cost.ru.html`). Назви й адреси в `list.json`. `href="@cost"` веде на іншу сторінку за її `id`, `{{w-fix}}` підставляє ціну
- `src/content.js`: ціни, телефон, спільні тексти. Ціна міняється в `PRICES` і оновлюється на всіх сторінках, ціна ремкомплекту в `KIT`
- `src/car.js`: 3D-авто, камера за прокруткою, фарбування, двері, колесо (Three.js)
- `src/regulator.js`: склопідйомник у дверях, побудований кодом
- `src/template.js`, `src/style.css`, `src/main.js`: розмітка, стилі, поведінка
- `public/img`: фото

Форма нічого не зберігає: вона відкриває WhatsApp із готовим повідомленням.

## Авторство

- Фото робіт, ламп і механізмів: e-sto.com.ua.
- 3D-авто `public/car.glb`: [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), © 2024 Darmstadt Graphics Group GmbH, CC BY 4.0, на основі CC0-моделі Unity Fan. Змінено: прибрано логотипи й частину текстур, спрощено геометрію, інші матеріали. Посилання в підвалі сайту потрібне за ліцензією.
- Шрифт Geologica: SIL Open Font License.

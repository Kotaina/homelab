# dash — страница запуска сервисов

Статическая страница-лаунчер: плитки сервисов, ставится как PWA, закрыта
от индексации. Живёт на Cloudflare Workers (static assets) — ни NAS, ни
VPS не задействованы.

## Раскладка

```
dash/
├── src/             исходники страницы (в гите, с плейсхолдерами)
│   ├── index.html               страница + список сервисов
│   ├── manifest.webmanifest     PWA
│   ├── sw.js                    офлайн-оболочка
│   ├── robots.txt               запрет поисковикам и AI-краулерам
│   ├── _headers                 X-Robots-Tag, security-заголовки
│   └── icon-*.png, apple-touch-icon.png, favicon-32.png
├── build.mjs        подстановка значений: src/ -> dist/
├── wrangler.jsonc   конфиг воркера, assets.directory: ./dist
├── package.json     wrangler запинен на версию, не latest
├── .env.example     форма конфигурации (в гите)
├── .env             реальные значения (НЕ в гите)
└── dist/            результат сборки (НЕ в гите)
```

build.mjs` падает, если `DOMAIN` не задан, и отдельно — если в `dist/`
остался незаполненный плейсхолдер. Лучше красный билд, чем выкаченная
страница с `__DOMAIN__` в ссылках.

## Правка списка сервисов

Только массив `SERVICES` в начале `<script>` в `src/index.html`:

```js
{
  name:   "Grafana",
  desc:   "Метрики",
  url:    "https://grafana.__DOMAIN__:__PORT__",
  icon:   "chart",          // flow folder server vpn proxy globe terminal chart
  accent: "#f6c177"         // цвет иконки и подсветки плитки
}
```

Иконки — оригинальные SVG внутри файла, без внешних запросов. Нужен новый
тип — добавь запись в объект `ICONS`.
## Деплой

```sh
cd dash
cp .env.example .env     # один раз, вписать реальные значения
npm install
npm run deploy           # build.mjs + wrangler deploy
```
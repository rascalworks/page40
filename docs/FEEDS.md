# Feed endpoints

The code holds no URLs (ADR-0001). Each endpoint is a variable in `.dev.vars` (local) or the
`vars` block of the gitignored `wrangler.jsonc` (production). `npm run setup -- --fill` copies the
values in the table below into both files when they are created.

All of these are public and need no API key. Each was checked to return HTTP 200 with items on
2026-11-29.

| Variable | Value | Pages |
|---|---|---|
| `FEED_NEWS_UK` | https://feeds.bbci.co.uk/news/uk/rss.xml | 101, 103-111 |
| `FEED_NEWS_WORLD` | https://feeds.bbci.co.uk/news/world/rss.xml | 102, 112-120 |
| `FEED_TECH` | https://feeds.bbci.co.uk/news/technology/rss.xml | 150-155 |
| `FEED_SCIENCE` | https://feeds.bbci.co.uk/news/science_and_environment/rss.xml | 156-160 |
| `FEED_BUSINESS` | https://feeds.bbci.co.uk/news/business/rss.xml | 200, 202-220 |
| `FEED_SPORT` | https://feeds.bbci.co.uk/sport/rss.xml | 300, 303-312 |
| `FEED_FOOTBALL` | https://feeds.bbci.co.uk/sport/football/rss.xml | 301, 313-322 |
| `FEED_F1` | https://feeds.bbci.co.uk/sport/formula1/rss.xml | 302, 323-330 |
| `FEED_ENTERTAINMENT` | https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml | 500-519 |
| `OPEN_METEO_URL` | https://api.open-meteo.com/v1/forecast | 400-408 |
| `FX_URL` | https://api.frankfurter.dev/v1/latest?base=GBP&symbols=USD,EUR,JPY,CHF,CAD,AUD | 201 |
| `CRYPTO_URL` | https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=gbp&include_24hr_change=true | 201 |

Notes

- `OPEN_METEO_URL` is the forecast endpoint only; the Worker adds the query (six cities, current
  conditions, five-day daily forecast, Europe/London time zone).
- `FX_URL` must return `{ base, date, rates: { CODE: number } }` (Frankfurter, ECB reference rates,
  updated once per working day). `CRYPTO_URL` must return CoinGecko `simple/price` JSON in GBP.
  Both are optional: without them P201 shows a "temporarily unavailable" page.
- Story pages show the RSS headline and summary only, with a "Source: BBC News/Sport" credit.
  PAGE40 does not scrape article bodies. Check the BBC's RSS terms before running this publicly:
  <https://www.bbc.co.uk/news/10628494>.
- Open-Meteo's free API is for non-commercial use: <https://open-meteo.com/en/terms>.

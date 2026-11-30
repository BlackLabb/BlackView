# TradingPai

Personal chart terminal for **crypto** and **US stocks** — a TradingView-lite experience.

**Product name:** TradingPai  
**Repository:** BlackView (`BlackLabb/BlackView`)  
**License:** MIT (open source from day one)

---

## Phase roadmap

| Phase | Status | Scope |
|-------|--------|--------|
| **1 — MVP** | ✅ Done | Symbols, timeframes, live crypto + polled stocks, volume, OHLC, dark theme, candle colors |
| **1.5 — Themes** | ✅ Done | Full color controls, collapsible settings, preset themes |
| **2 — Drawings** | ✅ Done | Trend / H-line / rectangle / Fib; select, move, delete; localStorage |
| **3 — Indicators** | ✅ Done | SMA, EMA, RSI, MACD, Bollinger; toggles/params; panes; localStorage |
| **4 — Watchlist** | ✅ This branch | Mixed watchlist, symbol search, loading/error polish |
| 5 | Planned | Multi-chart / layouts / broader markets |

### Phase 1 features

- **Symbols:** Crypto `BTCUSDT`, `ETHUSDT` · Stocks `AAPL`, `TSLA`, `NVDA`
- **Timeframes:** `1m` `5m` `15m` `1h` `4h` `1d` `1w` `1M`
- **Crypto:** Binance market-data REST (`data-api.binance.vision`) + WebSocket live updates (`data-stream.binance.vision`)
- **Stocks:** Alpha Vantage free tier with polling (no WebSocket)
- **Volume** histogram under candles
- **OHLC + change %** readout
- **Dark theme** primary
- **Candle colors** (up/down) apply live and persist in `localStorage`
- **Data layer** abstracts crypto vs stocks so the UI uses one API

### Phase 1.5 features

- **Adjustable colors:** candle up/down body, border, wick; volume up/down; chart background; grid; text & axis
- **Collapsible settings panel** with sections (Presets / Candles / Volume / Chart chrome)
- **Preset themes:** Default Dark (green up), Red Up (CN/HK style), Midnight (cyan/amber on navy)
- All theme settings **live-apply** and persist in `localStorage` (`tradingpai.settings.v2`, migrates v1)

### Phase 2 features

- **Drawing tools:** trend line, horizontal line, rectangle, Fibonacci retracement
- **Edit:** select, move (drag), delete (toolbar or Delete/Backspace); Clear all per symbol
- Drawings persist in `localStorage` (`tradingpai.drawings.v1`) keyed by symbol — same logic for crypto and stocks
- Esc cancels an in-progress drawing and returns to Select

### Phase 3 features

- **Indicators:** SMA, EMA, Bollinger Bands (price overlays); RSI, MACD (separate panes)
- Toggle each on/off; adjustable periods (and BB StdDev / MACD fast·slow·signal)
- Line colors adjustable; MACD histogram uses up/down colors
- Indicator settings persist in `localStorage` (`tradingpai.indicators.v1`)

### Phase 4 features

- **Watchlist** mixing crypto + US stocks; add/remove; persists in `localStorage` (`tradingpai.watchlist.v1`)
- **Symbol search** over an extended catalog (keyboard navigable); select opens chart and adds to watchlist
- **Loading / errors:** spinner + source hint; retry on failure; light refresh chip when reloading same chart
- News block skipped for now (would need extra/paid APIs)

---

## Stack

- React + Vite + TypeScript
- [lightweight-charts](https://tradingview.github.io/lightweight-charts/)
- Tailwind CSS v4
- React state only (Zustand later)
- No backend / no auth
- Settings in `localStorage`
- No API keys hardcoded

---

## Install & run

```bash
# clone
git clone https://github.com/BlackLabb/BlackView.git
cd BlackView

# install
npm install

# env (stocks only)
cp .env.example .env
# edit .env and set VITE_ALPHA_VANTAGE_API_KEY

# dev
npm run dev

# production build
npm run build
npm run preview
```

Crypto charts work without an API key. Stock charts need Alpha Vantage.

---

## Alpha Vantage API key

1. Open [Alpha Vantage free API key](https://www.alphavantage.co/support/#api-key)
2. Request a key (email signup)
3. Put it in `.env`:

```env
VITE_ALPHA_VANTAGE_API_KEY=your_key_here
```

4. Restart `npm run dev` after changing env vars (Vite embeds them at build time)

### Caveats (free tier)

- **Tight rate limits** (requests per minute / day). Switching symbols/timeframes quickly can exhaust the quota.
- Responses may include a `Note` / `Information` field when throttled — the UI surfaces that error.
- **No native 4h series** — TradingPai aggregates 60-minute bars into 4h candles.
- Intraday coverage and history depth are limited vs paid plans.
- Data is delayed / not exchange-grade — fine for a personal open-source terminal, not for automated trading.

Binance public market data needs no key. TradingPai uses the public `*.binance.vision` market-data hosts (works in regions where `api.binance.com` is geo-blocked).

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_ALPHA_VANTAGE_API_KEY` | For stocks | Free Alpha Vantage key |

See `.env.example`. Never commit `.env`.

---

## Project layout

```
src/
  data/           # symbols, timeframes, provider abstraction
    providers/    # binance (REST+WS), alphaVantage (REST+poll)
  hooks/          # useMarketData — unified candle stream
  components/     # Chart, watchlist, search, drawings, indicators, OHLC, settings
  lib/            # settings + drawings + indicators + watchlist (localStorage)
```

---

## License

MIT © BlackLabb / BlackChan — see [LICENSE](./LICENSE).

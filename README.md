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
| **4 — Watchlist** | ✅ Done | Mixed watchlist, symbol search, loading/error polish |
| **5 — Polish** | ✅ Done | 1/2 chart layout, PNG export, hardened errors, cleanup |
| **UI — Terminal chrome** | ✅ Latest | TradingView-inspired layout (original branding; no TV marks) |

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
- Theme settings **live-apply** and persist in `localStorage` (`tradingpai.settings.v2`, migrates v1)

### Phase 2 features

- **Drawing tools:** trend line, horizontal line, rectangle, Fibonacci retracement
- **Edit:** select, move (drag), delete (toolbar or Delete/Backspace); Clear all per symbol
- Drawings persist in `localStorage` (`tradingpai.drawings.v1`) keyed by symbol — same path for crypto and stocks
- Esc cancels an in-progress drawing and returns to Select

### Phase 3 features

- **Indicators:** SMA, EMA, Bollinger Bands (price overlays); RSI, MACD (separate panes)
- Toggle each on/off; adjustable periods (BB StdDev; MACD fast/slow/signal with fast < slow guard)
- Line colors adjustable; MACD histogram uses up/down colors
- Persist in `localStorage` (`tradingpai.indicators.v1`)

### Phase 4 features

- **Watchlist** mixing crypto + US stocks; add/remove; `tradingpai.watchlist.v1` (+ last active symbol)
- **Symbol search** over an extended catalog (keyboard navigable)
- **Loading / errors:** spinner + source hint; Retry; refresh chip when reloading the same chart
- News block skipped (would need extra/paid APIs)

### Phase 5 features

- **Layout:** simple **1 chart** or **2 charts** side-by-side (persisted); click a pane to focus drawings / export / watchlist targeting
- **Export PNG** of the focused chart (composites drawing overlay when possible)
- Hardened provider/empty-data handling; code cleanup
- Open-source boilerplate: `LICENSE` (MIT), `.gitignore`, `.env.example` — **no API keys hardcoded**

### Terminal UI (TradingView-inspired)

- Dense dark chrome: top symbol/timeframe bar, left vertical drawing rail, right watchlist + indicators, bottom status
- Chart fills the remaining workspace; OHLC/change overlays the chart top-left
- **TradingPai** brand wordmark in the top bar — no TradingView logos/trademarks/assets

---

## Stack

- React + Vite + TypeScript
- [lightweight-charts](https://tradingview.github.io/lightweight-charts/)
- Tailwind CSS v4
- React state only (Zustand later)
- No backend / no auth
- Preferences in `localStorage`
- No API keys in source — stocks use `VITE_ALPHA_VANTAGE_API_KEY` from `.env`

---

## Install & run

```bash
git clone https://github.com/BlackLabb/BlackView.git
cd BlackView

npm install

cp .env.example .env
# edit .env and set VITE_ALPHA_VANTAGE_API_KEY (stocks only)

npm run dev

npm run build
npm run preview
```

Crypto charts work without an API key. Stock charts need Alpha Vantage.

---

## Alpha Vantage API key

1. Open [Alpha Vantage free API key](https://www.alphavantage.co/support/#api-key)
2. Request a key (email signup)
3. Put it in `.env` (never commit this file):

```env
VITE_ALPHA_VANTAGE_API_KEY=your_key_here
```

4. Restart `npm run dev` after changing env vars (Vite embeds them at build time)

### Caveats (free tier)

- **Tight rate limits** (requests per minute / day). Switching symbols/timeframes quickly can exhaust the quota.
- Throttle responses may include `Note` / `Information` — the UI surfaces them with Retry.
- **No native 4h series** — TradingPai aggregates 60-minute bars into 4h candles.
- Intraday coverage and history depth are limited vs paid plans.
- Data is delayed / not exchange-grade — fine for a personal open-source terminal, not for automated trading.

Binance public market data needs no key. TradingPai uses the public `*.binance.vision` market-data hosts (works where `api.binance.com` is geo-blocked).

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_ALPHA_VANTAGE_API_KEY` | For stocks | Free Alpha Vantage key |

See [`.env.example`](./.env.example). `.gitignore` excludes `.env` and local overrides.

---

## Project layout

```
src/
  data/           # symbols, timeframes, provider abstraction
    providers/    # binance (REST+WS), alphaVantage (REST+poll)
  hooks/          # useMarketData — unified candle stream + retry
  components/     # Chart pane(s), watchlist, search, drawings, indicators, settings
  lib/            # localStorage helpers, indicator math, export, layout
```

---

## License

MIT © BlackLabb / BlackChan — see [LICENSE](./LICENSE).

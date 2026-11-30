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
| **UI — Terminal chrome** | ✅ Done | TradingView-inspired layout (original branding; no TV marks) |
| **Data — Finnhub realtime** | ✅ Latest | US stocks via Finnhub REST candles + trade WebSocket |

### Phase 1 features

- **Symbols:** Crypto `BTCUSDT`, `ETHUSDT` · Stocks `AAPL`, `TSLA`, `NVDA`
- **Timeframes:** `1m` `5m` `15m` `1h` `4h` `1d` `1w` `1M`
- **Crypto:** Binance market-data REST (`data-api.binance.vision`) + WebSocket live updates (`data-stream.binance.vision`)
- **Stocks:** Finnhub free tier — REST historical candles + WebSocket trades updating the forming candle (all TFs, including aggregated `4h`)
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

### Finnhub realtime (stocks)

- **Primary:** Finnhub REST `/stock/candle` for history; WebSocket trades update the forming candle on every timeframe (including `4h` aggregated from 60m, and `1d`/`1w`/`1M`)
- **Crypto unchanged:** Binance REST + kline WebSocket
- Free-tier friendly: REST paced under ~60 req/min; shared WS hub soft-capped near ~50 symbols
- Clear UI error when `VITE_FINNHUB_API_KEY` is missing
- **Optional fallback:** if Finnhub key is unset but `VITE_ALPHA_VANTAGE_API_KEY` is set, stocks use Alpha Vantage polling

---

## Stack

- React + Vite + TypeScript
- [lightweight-charts](https://tradingview.github.io/lightweight-charts/)
- Tailwind CSS v4
- React state only (Zustand later)
- No backend / no auth
- Preferences in `localStorage`
- No API keys in source — stocks use `VITE_FINNHUB_API_KEY` from `.env`

---

## Install & run

```bash
git clone https://github.com/BlackLabb/BlackView.git
cd BlackView

npm install

cp .env.example .env
# edit .env and set VITE_FINNHUB_API_KEY (stocks)

npm run dev

npm run build
npm run preview
```

Crypto charts work without an API key. Stock charts need a Finnhub key (or optional Alpha Vantage fallback).

---

## Finnhub API key

1. Open [Finnhub register](https://finnhub.io/register) and create a free account
2. Copy your API key from the dashboard
3. Put it in `.env` (never commit this file):

```env
VITE_FINNHUB_API_KEY=your_key_here
```

4. Restart `npm run dev` after changing env vars (Vite embeds them at build time)

### Caveats (free tier)

- **~60 REST calls / minute** — TradingPai paces requests and backs off on HTTP 429
- **~50 WebSocket symbols** — a shared hub ref-counts subscriptions and skips new symbols past the soft cap
- **No native 4h series** — 60-minute bars are aggregated into 4h candles
- Candle history depth / plan entitlements vary; auth or plan errors surface in the chart with Retry
- Data is for personal charting — not for automated trading

### Optional Alpha Vantage fallback

If `VITE_FINNHUB_API_KEY` is empty but `VITE_ALPHA_VANTAGE_API_KEY` is set, stocks fall back to Alpha Vantage REST + polling (no trade WebSocket).

```env
VITE_ALPHA_VANTAGE_API_KEY=your_av_key_here
```

Binance public market data needs no key. TradingPai uses the public `*.binance.vision` market-data hosts (works where `api.binance.com` is geo-blocked).

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_FINNHUB_API_KEY` | For stocks (primary) | Free Finnhub key — REST candles + trade WebSocket |
| `VITE_ALPHA_VANTAGE_API_KEY` | Optional | Fallback stock provider if Finnhub key is unset |

See [`.env.example`](./.env.example). `.gitignore` excludes `.env` and local overrides.

---

## Project layout

```
src/
  data/           # symbols, timeframes, provider abstraction
    providers/    # binance (REST+WS), finnhub (REST+WS), alphaVantage (optional)
  hooks/          # useMarketData — unified candle stream + retry
  components/     # Chart pane(s), watchlist, search, drawings, indicators, settings
  lib/            # localStorage helpers, indicator math, export, layout
```

---

## License

MIT © BlackLabb / TradingPai — see [LICENSE](./LICENSE).

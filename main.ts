import { runBars } from './vendor/makefun-bars.ts';
/* Vol-Scaled True-Anchor Washout Sniper V106-24h — BTC race 24h (btc-race-24h-20261130-0200) */
/* Latch arming, staged entry satu chunk per bar, fill match client_id, SL positif. */
const MIC = 1000000n;
const KV = 3.7, OFF = 76, TP = 246, SL = 143, CHUNK = 251n * MIC, STAGES = 3, TWAIT = 8, REB = 20, TARM = 130, TGIVE = 80, CD = 120, LO = 60, HI = 1350, L5BAR = 1436, MICRO = 1500000n;
let SYM = 'CBBTC';
const closes: number[] = [];
let open0 = 0, armed = false, trough = 0, troughBar = -1, entered = false, shots = 0, lastExit = -10000, stage = 0, trigBar = -1, stageEnd = -1, lastFillBar = -1, peak = 0, trades = 0;
let pend: { cid: string; bar: number; st: number } | null = null;
function sma(n: number): number { let s = 0; const a = closes.slice(-n); for (const v of a) s += v; return s / a.length; }
function mx(n: number): number { let m = 0; const a = closes.slice(-n); for (const v of a) if (v > m) m = v; return m; }
function ret(k: number): number { const n = closes.length; return (closes[n - 1] - closes[n - 1 - k]) / closes[n - 1 - k] * 10000; }
function vol60(): number { const n = closes.length, m = Math.min(120, n - 1); let s = 0; for (let k = 1; k <= m; k++) { const r = (closes[n - k] - closes[n - k - 1]) / closes[n - k - 1] * 10000; s += r * r; } return Math.sqrt(s / m) * 7.745966692414834; }
function buy(cid: string) { return { side: 'buy' as const, symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: 30, client_id: cid }; }
await runBars({
  onHello(state: any) { const s0 = state.hello.symbols && state.hello.symbols[0]; if (s0 && s0.symbol) SYM = s0.symbol; },
  onBatch(state: any, batch: any) {
    const i = state.seq - state.warmupBars;
    const bar = batch.bars && batch.bars[0];
    if (!bar) return [];
    const c = Number(bar.c);
    if (closes.length === 0) open0 = Number(bar.o);
    closes.push(c);
    if (state.warmingUp) return [];
    const n = closes.length;
    if (n < 50) return [];
    for (const f of batch.fills) {
      if (f.status !== 'filled') { if (pend && f.client_id === pend.cid) pend = null; continue; }
      trades++;
      if (f.side === 'buy' && pend && f.client_id === pend.cid) { stage = pend.st; lastFillBar = i; if (stage === 1) shots++; pend = null; }
      if (f.side === 'sell') { armed = false; trough = 0; troughBar = -1; entered = false; stage = 0; pend = null; peak = 0; lastExit = i; }
    }
    const held = state.positions.get(SYM);
    const val = held ? state.value(SYM, held.qty) : 0n;
    const holding = val >= MIC;
    if (holding && held) {
      const gain = (Number(val) - Number(held.cost)) / Number(held.cost) * 10000;
      if (gain > peak) peak = gain;
      if (gain <= -SL || gain >= TP || (peak >= TARM && gain <= peak - TGIVE)) return [{ side: 'sell' as const, symbol: SYM, qty: held.qty, max_slippage_bps: 100, client_id: 'x' + i }];
    }
    if (holding && stage >= 1 && stage < STAGES && !pend && i > lastFillBar && i <= stageEnd && state.cash >= CHUNK) { const cid = 'c' + i + 's' + (stage + 1); pend = { cid, bar: i, st: stage + 1 }; return [buy(cid)]; }
    if (entered && stage === 0 && !holding && i > stageEnd) { entered = false; armed = false; trough = 0; troughBar = -1; }
    const anchor = Math.min(open0, sma(360));
    const dropHi = (1 - c / mx(480)) * 10000;
    const dynDip = Math.max(130, KV * vol60());
    if (!armed && shots < 2 && i >= LO && i <= HI && i - lastExit >= CD && dropHi >= dynDip && c <= anchor * (1 - OFF / 10000)) { armed = true; trough = c; troughBar = i; }
    if (armed && c < trough) { trough = c; troughBar = i; }
    if (armed && !holding && !entered && shots < 2 && i - troughBar >= TWAIT && (c - trough) / trough * 10000 >= REB && ret(5) > 0 && ret(30) >= -40 && state.cash >= CHUNK) {
      entered = true; trigBar = i; stageEnd = i + 10;
      const cid = 'c' + i + 's1'; pend = { cid, bar: i, st: 1 }; return [buy(cid)];
    }
    if (entered && stage === 0 && !holding && !pend && i <= stageEnd && state.cash >= CHUNK) { const cid = 'c' + i + 's1'; pend = { cid, bar: i, st: 1 }; return [buy(cid)]; }
    if (i === L5BAR && trades === 0 && state.cash >= 2000000n) return [{ side: 'buy' as const, symbol: SYM, notional_quote_units: MICRO, max_slippage_bps: 30, client_id: 'm' + i }];
    return [];
  },
});

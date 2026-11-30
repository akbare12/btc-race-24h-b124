# Vol-Scaled True-Anchor Washout Sniper V106-24h — BTC race bot (btc-race-24h-20261130-0200)

Bot trading BTC untuk make.fun BTC race 24h. Arsitektur 5 lapis: L1 vol-scaled dip (vol60 RMS 120 return, dyn_dip = max(130 bps, k_vol × vol60), drop dari max close 480 bar), L2 true-anchor arming (anchor = min(open0, SMA360), latch sampai trigger), L3 trough + rebound (trough+8, rebound ≥ +20 bps, r5 > 0, r30 ≥ −40), L4 staged entry/exit (3 stage @ $251/bar, satu chunk per bar, fill match pakai client_id, buy slippage 30, TP +246 / SL −143, trailing +130/80), L5 guardrail insurance (bar 1436, micro-buy $1.50 kalau 0 trade).

Parameter kunci: k_vol 3.7, anchor offset −76, TP +246, SL −143, chunk $251/bar, stages 3, trough 8, rebound +20, trailing +130/80, cooldown 120, window 60–1350. Arming di-latch (reset hanya saat sell fill); satu arming satu entry (guard entered).

Jalankan via kit make.fun: `makefun grade-local --kit <kit> --bot . --driver process`.

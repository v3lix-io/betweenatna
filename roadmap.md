# Tasks
- [x] Simplify the private control page: maintenance switch, AI selector, ping/cleanup and refresh/preview; preserve PIN verification.
- [x] Polish the full game's presentation: small-screen spacing, readable answers/results, safe areas and reduced-motion-aware transitions; keep gameplay rules unchanged.
- [x] Verify control interactions and game presentation across phone and desktop sizes.
- [x] Pair notebook live full-match/rematch verification: a real 5-round match saved 6 claims, 2 confessions and the final result under one match file, and the rematch rotated to a new match file for both players.
- [ ] Outage detection when the primary provider is throttled or quota-exhausted (429) and the fallback cannot serve: the game must not stay open with no working AI.
- [x] A player is no longer left waiting when the partner leaves the lobby or round 1 fails to generate.

- [x] Apply the full-match embarrassing question mix and evidence-based sharp verdicts, with contextual non-explicit romantic teasing; live round-one question checked.
- [x] Repair truncated final analysis, ensure a valid score, and verify saving and recovery: 88 tests pass, live final analysis returns valid JSON, mocked two-player browser save/reload checks pass.
- [x] Add private five-tap owner cheat with PIN-protected activation and match-only public favoritism; mocked lobby activation checked, private Cloud access and rematch clearing verified.
- [x] Make appeals evidence-aware and comparative, with bounded and fenced one-at-a-time processing; mocked two-player display checked, simultaneous live requests verified, 95 tests pass.
- [x] Protect verdict restoration and cancelled/stale room requests; show a persistent partner-left screen.
- [x] Verify host/guest verdict reload, shared next-round advance, host quit, guest notice reload/exit and transient connection retry with mocked browser requests; 101 tests pass.

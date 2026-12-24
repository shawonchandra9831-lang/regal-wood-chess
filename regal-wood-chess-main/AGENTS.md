# Project architecture

- Keep fractional remaining time in `useGameClock` and charge elapsed wall-clock time at turn boundaries; short AI turns must not be free.
- Keep same-device offline chat in the page's session state and online chat in `public.match_messages`; offline messages must never require sign-in or an internet connection.
- Merge online chat history, insertion results, and realtime events by message ID; unique subscription names and reconnect reloads prevent duplicates and missed messages.
- Use Vitest with jsdom for logic regressions and mock the Cloud client in frontend tests; tests must not write live data.
- Separate-device offline chat uses host-only WebRTC candidates with manually exchanged offer/answer codes; no internet signaling or relay is required, and it does not synchronize chess boards.
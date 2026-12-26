# Krikbuzz Live
Real-time cricket match centre: live score, ball-by-ball feed, predictions, leaderboard, fan chat and "Ask the match".

Live link: <https://krikbuzz-live-jyh5.onrender.com>

## Setup (Node 22.13+)
    npm install
    cp .env.example .env   # then set the values and export them
    npm start              # http://localhost:3000
    npm test

## Test logins
- Fan: fan@demo.test / Fan@1234
- Admin: admin@demo.test / Admin@1234 (needed for POST /api/matches/demo/simulate)

## Feature status
| Item | Status |
|---|---|
| M1 Auth and roles | Done |
| M2 Live feed and scoreboard | Done |
| M3 Realtime and reconnect replay | Done (50-client test included in app.test.js) |
| M4 Predictions and leaderboard | Done |
| M5 Chat, rate limit, moderation | Done |
| M6 AI commentary and Ask the match | Done; needs GROQ_API_KEY, otherwise fallbacks |
| M7 UI quality | Basic |
| G1 Redis scaling | Not done |
| G2 Innings summary | Not done |
| Bonus | Not done |

## AI usage log
- Claude (Anthropic) generated the first version of the code, the tests and these docs.
- I tested login, predictions, chat and Ask the match on the live site on 23 Dec.
- The app calls a Groq model for commentary, moderation and question classification.

## How it works
- A simulator adds one ball every 2.5 seconds to the database and broadcasts it over WebSockets.
- When a fan reconnects, the client sends its last ball number (`since`). The server sends every missed ball first, then live ones.
- Predictions are open only for the next over. They lock when that over starts, and points are given when it ends.
- "Ask the match" uses the AI only to pick a question type. The numbers are always calculated by code from stored balls.

## Known limitations
- SQLite and the in-memory rate limiter work with one server instance only. Several instances would need Postgres, Redis pub/sub and a shared rate limiter.
- AI commentary is generated only for wickets and boundaries, at most once every 12 seconds, because the free Groq key allows 10 requests per minute. Other balls use a template line made from the same ball data.
- The Render free instance can sleep and restart, which resets the database. A paid instance with a disk would fix this.
- The UI is basic. There is no offline mode and no push notifications.

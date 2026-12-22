# Architecture

```
Browser (public/index.html)
   | REST (auth, predictions, chat, ask)      | WebSocket /ws?matchId&since
   v                                          v
Express API  ---------------------------  ws hub (broadcast to all clients)
   |                  |                        ^
   |                  +-- Ball simulator -------+  (one ball every BALL_MS, loops forever)
   v
SQLite: users, balls, preds, chat      Groq LLM (optional): commentary, moderation, question type
```

## Data model
- users(id, email, name, hash, role) with role `fan` or `admin`, checked on the server.
- balls(seq, innings, over, runs, extra, wicket, batter, bowler, comm). `seq` is the increasing ball number.
- preds(user, innings, over, bucket, points) with UNIQUE(user, innings, over), so no double predictions.
- chat(id, name, text).

## Key decisions
- **Replay:** the WebSocket handler sends every ball after `since` synchronously, so no live ball can slip in between replay and live.
- **Scoreboard:** computed from stored balls. Only legal balls (not wides or no-balls) count towards overs.
- **Predictions:** only the next unstarted over is open. A prediction after that over starts is rejected. Scoring happens when the over ends: 10 for the right bucket, 3 for an adjacent one.
- **AI never blocks the feed:** the ball is broadcast first; commentary follows as a separate message. Commentary containing digits is dropped.
- **No invented stats:** the LLM only chooses a question type. Code computes the numbers. Unknown questions are refused.
- **Moderation:** word list plus LLM check; blocked messages get HTTP 422. Rate limit is 5 messages per 10 seconds per user.

## Trade-offs and limits
- SQLite and in-memory rate limits mean one server instance only. At 100,000 fans the single process breaks first; the fix is several WebSocket instances with Redis pub/sub, Postgres and a shared rate limiter.
- Tokens are HMAC-signed and valid for 24 hours, with no refresh or revocation.

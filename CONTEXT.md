# Actor's Audition (演员找戏) — Project Context

## Game Overview
A 4-8 player social deduction + bidding board game. Players are actors competing for roles across 10 rounds. Each player has a secret identity card and secret mission cards. At the end, players guess each other's identities.

**Core loop each round:**
1. Host reveals 3 genre cards (physical cards) and enters them into app
2. All players vote anonymously for a genre using the app (5 valid votes per player, global)
3. Host selects the scene card (physical) in the app; app shows ABCD roles
4. Host runs auction for each role A→B→C→D; records winner + tokens spent in app
5. Players may play mission cards at any time before round ends
6. Round ends → next round, next host in rotation

**After 10 rounds:**
- All players submit identity guesses simultaneously
- App reveals winner

---

## Tech Stack
- **Frontend:** React + Vite
- **Styling:** Tailwind CSS v3
- **Realtime DB:** Firebase Realtime Database
- **i18n:** react-i18next (Chinese + English)
- **Deployment:** GitHub Pages (target)
- **No backend server** — all game logic runs in frontend JS; Firebase only for sync

---

## Project Structure
```
src/
  components/
    Home.jsx          ✅ Create/join room
    Lobby.jsx         ✅ Wait for players, host starts game
    Setup.jsx         ✅ Each player selects identity + 3 mission cards from physical deck
    Game.jsx          ✅ Main game shell (top bar, phase routing)
    VotingPhase.jsx   🔲 Voting UI
    BiddingPhase.jsx  🔲 Bidding UI (host records results)
    RoundEnd.jsx      🔲 End of round, advance to next
    FinalScoring.jsx  🔲 Identity guessing + final results
  lib/
    firebase.js       ✅ Firebase config + db export
    gameData.js       ✅ All static data (identity cards, mission cards, scene cards, genres)
    gameLogic.js      ✅ Pure scoring functions (no Firebase dependency)
    i18n.js           ✅ Chinese + English translations
  App.jsx             ✅ Phase routing + Firebase listener
  main.jsx            ✅ Entry point
```

---

## Firebase Data Model
```
games/
  {roomCode}/
    meta/
      phase: 'lobby' | 'setup' | 'game' | 'finalScoring'
      roundPhase: 'voting' | 'bidding' | 'roundEnd'
      createdAt: timestamp
      creatorId: playerId
      totalRounds: 10
      currentRound: 1
      hostOrder: [playerId, ...]   # rotation order, fixed at game start
      currentHost: playerId

    players/
      {playerId}/
        id: string
        name: string
        identityCard: 'alpha-ceo' | ...   # identity card id
        missionCards: [instanceId, ...]   # 3 kept mission card instance ids
        validVotes: 5                     # remaining valid votes (global)
        bidTokens: 20                     # remaining bid tokens (global)
        currentScore: 0                   # realtime score (partial, excl. held missions)
        setupDone: boolean

    rounds/
      {roundNumber}/
        genre: '爱情' | ...
        sceneCardId: 'scene-01' | ...
        voteAttempt: 1 | 2              # 1 = first vote, 2 = redraw vote
        votes/
          {playerId}: [1, 2] | []       # options voted for; empty = abstain
        voteRevealed: boolean
        directorGenre: null | string    # if Director card played
        castings/
          A: { playerId, bidAmount, forced: bool }
          B: { playerId, bidAmount, forced: bool }
          C: ...
          D: ...
        playedCards/
          {timestamp}/
            playerId: string
            revealed: false             # hidden until final scoring
            # for open cards (rewrite/director):
            # revealed: true, cardId: string

    finalScoring/
      guesses/
        {guesserId}/
          {targetPlayerId}: identityCardId
      revealed: boolean
      winnerId: null | playerId
```

---

## Identity Cards (10)
| id | 中文 | English | Genres | Gender | Role |
|----|------|---------|--------|--------|------|
| alpha-ceo | 霸总 | Alpha CEO | 爱情, 职场 | 男 | 主角 |
| sweetheart | 傻白甜 | The Sweetheart | 爱情, 古装 | 女 | 主角 |
| brooding-artist | 文青男大 | The Brooding Artist | 爱情, 校园 | 男 | 主角 |
| boss-lady | 女强人 | The Boss Lady | 职场, 家庭 | 女 | 主角 |
| mean-girl | 绿茶 | The Mean Girl | 古装, 校园 | 女 | 配角 |
| gossip | 吃瓜群众 | The Gossip | 职场, 悬疑 | 男 | 配角 |
| veteran | 老戏骨 | The Veteran Performer | 悬疑, 年代 | 无 | 主角 |
| comedian | 搞笑担当 | The Comedian | 家庭, 喜剧 | 无 | 配角 |
| anti-social | 社恐 | The Anti-Social | 校园, 恐怖 | 无 | 配角 |
| stunt-double | 武打替身 | The Stunt Double | 古装, 动作 | 无 | 配角 |

---

## Mission Cards (29 total)
| id | 中文 | English | Type | Count |
|----|------|---------|------|-------|
| role-reversal | 升/降咖挑战 | Role Reversal | Play Hidden | 6 |
| gender-swap | 反串挑战 | Gender Swap | Play Hidden | 6 |
| solo-star | 独角兽 | Solo Star | Play Hidden | 1 |
| retro | 时代情缘 | Retro Enthusiast | Play Hidden | 1 |
| comedy-king | 喜剧之王 | Comedy King | Play Hidden | 1 |
| action-hero | 动如脱兔 | Action Hero | Play Hidden | 1 |
| fright-night | 惊魂夜 | Fright Night | Play Hidden | 1 |
| scifi-buff | 星辰大海 | Sci-Fi Buff | Play Hidden | 1 |
| documentary-buff | 幕后真相 | Documentary Buff | Play Hidden | 1 |
| role-hoarder | 戏霸 | Role Hoarder | Play Hidden | 1 |
| rewrite | 改剧本 | Rewrite the Script | Play Open | 2 |
| director | 导演 | The Director | Play Open | 1 |
| genre-enthusiast | 电影学家 | Genre Enthusiast | Held | 1 |
| villain-expert | 反派专业户 | Villain Expert | Held | 1 |
| hero-expert | 正派专业户 | Hero Expert | Held | 1 |
| on-screen-couple | 炒CP | On-Screen Couple | Held | 1 |
| spotlight | 保持热度 | Stay in the Spotlight | Held | 1 |
| eagle-eye | 火眼金睛 | Eagle Eye | Held | 1 |

**Play Hidden:** placed face-down during bidding, revealed at final scoring
**Play Open:** revealed immediately when played (Rewrite triggers new scene selection, Director triggers genre selection)
**Held:** never played, tallied at final scoring

---

## Scoring Rules

### Per Round (tallied at final scoring)
- Genre match: +2 (identity preferred genre matches round genre)
- Gender match: +2 (gendered identity); +1 (genderless identity always)
- Cross-gender penalty: gender score = 0 (unless Gender Swap played)
- Role position match: +2 (Lead/Supporting matches identity)
- Performance bonus: +1 (won at least one role this round)
- Multiple roles: each role scored separately, then summed

### Mission Card Scoring
- Role Reversal (hidden): role position score = +2 regardless
- Gender Swap (hidden): cross-gender counts as match (+2)
- Solo Star (hidden): +2 if Solo Scene
- Genre bonus cards (hidden): +2 if performed in matching genre
- Role Hoarder (hidden): +2 if won 2+ roles in non-Solo Scene
- Director (open/held): if NOT played → +2 at final scoring
- Genre Enthusiast (held): +0.5 per distinct genre performed in
- Villain Expert (held): +1 per round performed as Evil role
- Hero Expert (held): +1 per round performed as Good role
- On-Screen Couple (held): +1 per round performed as ❤ role
- Stay in the Spotlight (held): longest consecutive performance streak - 1
- Eagle Eye (held): +1 extra per correct identity guess (stacks to +3)

### Final Scoring
- Correct identity guess: +2 per player (Eagle Eye: +3)
- Being guessed correctly: -2 (once only even if multiple guess correctly)

---

## Scene Cards (32 total)
- 14 Duo Scenes (双人戏)
- 6 Solo Scenes (独角戏)
- 12 Ensemble Scenes (群像戏, fixed 4 roles A/B/C/D)

Each role has: position (主角/配角), gender (男/女), alignment (正/邪/灰), cp (bool)
9 couples (❤) across scene cards (~22% of roles)

---

## Genres (12)
爱情 Romance · 古装 Costume Drama · 校园 Campus · 职场 Workplace · 家庭 Family · 悬疑 Mystery · 年代 Historical · 喜剧 Comedy · 动作 Action · 恐怖 Horror · 科幻 Sci-Fi · 纪录片 Documentary

---

## Voting Rules
- Each player has 5 valid votes for the whole game (not per round)
- Each round: 3 genre cards → vote for 1/2/3 (multi-select allowed) or abstain
- Genre with most valid votes wins; ties → draw lots
- All abstain (1st time): discard 3 genre cards, redraw 3 new ones, vote again (same round, attempt 2)
- All abstain (2nd time): draw lots from the 3 new cards
- Director card can be played before voting to skip it and declare genre directly

---

## Bidding Rules
- Each player starts with 20 bid tokens (global, no refill)
- Roles auctioned A→B→C→D; all players may bid on any role (can win multiple)
- Strictly ascending bids; winner pays, others pay nothing
- No bids → random player forced to perform (no payment)
- Host rotates each round in join order (hostOrder array)
- Host records winner + amount spent in app; visible to all

---

## Mission Card Playing Rules
- Play Hidden: during bidding phase, any time before round ends; others see "X played a card" but not which one
- Play Open (Rewrite): after scene card revealed; triggers new scene selection for host
- Play Open (Director): before voting; triggers genre selection for host, skips vote
- Held: never played; app tallies automatically at final scoring
- All played hidden cards revealed at final scoring

---

## Current Progress
### ✅ Done
- Project setup (Vite + React + Tailwind + Firebase + i18n)
- Home.jsx: create/join room
- Lobby.jsx: player list, host starts game
- Setup.jsx: select identity card + 3 mission cards (from physical deck)
- Game.jsx: top status bar, phase routing, my identity display
- gameData.js: all static data
- gameLogic.js: scoring pure functions
- i18n.js: zh/en translations (partially complete)

### 🔲 To Do
1. **VotingPhase.jsx** — genre input (host), voting UI, reveal logic, Director card trigger
2. **BiddingPhase.jsx** — scene card selection (host), role auction recording, mission card playing
3. **RoundEnd.jsx** — summary, advance to next round or final scoring
4. **FinalScoring.jsx** — identity guessing, reveal, final score calculation + winner
5. **i18n cleanup** — replace all `isZh ? ... : ...` with `t()` calls
6. **Score calculation** — wire up gameLogic.js to Firebase writes
7. **GitHub Pages deployment**

### Known Issues / Notes
- All game logic runs client-side; host's app triggers phase transitions to avoid race conditions
- `isZh ? ... : ...` pattern used in some components instead of `t()` — needs cleanup
- Genre names stored in Chinese internally; use GENRE_NAMES map for English display
- Physical cards used for identity/mission/scene/genre cards; app is for voting, bidding records, scoring

---

## Key Design Decisions
- **No server** — Firebase Realtime DB for sync; game logic in frontend JS
- **Host as referee** — phase transitions triggered by host's client to avoid race conditions
- **Hidden missions** — played cards stored in Firebase but cardId hidden until final scoring
- **Physical + digital hybrid** — physical cards for identity/mission/scene/genre; app handles voting, bidding records, score tracking
- **Partial scoring** — players see current score in real time (excludes held missions + identity guessing)

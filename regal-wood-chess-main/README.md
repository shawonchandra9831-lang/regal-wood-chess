# Luxury Chess

Luxury Chess is a responsive, browser-based chess application built as a final project. It combines a complete local chess engine with AI and two-player modes, configurable board settings, timed games, match chat, online matches, player statistics, achievements, and Lichess public-data integration.

The application is designed as a Progressive Web App (PWA), with local chess and same-device chat available without a server, and separate-device offline chat supported through direct WebRTC connections.

## Main Features

### Chess Gameplay

- Standard chess board with piece movement and captured-piece tracking
- Legal-move highlighting and best-move hints
- Check, checkmate, stalemate, resignation, and draw handling
- Pawn promotion
- Move history with undo and redo
- Board flipping
- 5-minute, 10-minute, and unlimited time controls
- Automatic clock handling
- Move, capture, and click sounds
- Multiple board themes and piece styles

### Game Modes

- **Solo mode:** play against a built-in AI opponent with selectable difficulty levels
- **Local friends mode:** play two players on the same device
- **Online matches:** create or join an authenticated match through the application backend
- **Spectator mode:** view an online match and join match chat

### Chat

- Same-device local chat in session state
- Separate-device local chat through a manually paired WebRTC data channel
- Online match chat through Supabase database inserts and realtime subscriptions
- Message history, message de-duplication, reconnection handling, and 500-character limits

### Accounts and Statistics

- Email/password sign-in and sign-up
- Google OAuth sign-in
- Editable display name
- Win, loss, draw, streak, checkmate, and match-length statistics
- Unlockable achievements
- Match-history and saved-game views

### Lichess Integration

- Public top-10 Blitz player leaderboard
- Public player search
- Public player profiles with Blitz, Rapid, and Bullet ratings
- Public match and win/loss/draw counts

## Technologies Used

- React 18
- TypeScript
- Vite
- React Router
- Material UI (MUI) and MUI Icons
- Radix UI and shadcn-style components
- Tailwind CSS
- Supabase authentication, database, and realtime features
- Vite PWA plugin and Workbox
- WebRTC data channels for offline device-to-device chat
- Vitest and React Testing Library
- ESLint

## Installation

### Prerequisites

- Node.js 18 or newer
- npm
- A configured Supabase project for authentication, online matches, chat, saved games, and profile features

### Setup

```bash
# Clone the repository
git clone <repository-url>

# Enter the project directory
cd regal-wood-chess-main

# Install dependencies
npm install
```

Configure the application's existing backend connection using the environment settings expected by the Supabase integration. Do not commit service keys or credentials to the repository.

Start the development server:

```bash
npm run dev
```

The Vite development server is configured for port `8080`.

## Development and Production Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run build:dev` | Create a development-mode Vite build |
| `npm run preview` | Serve the production build locally for verification |
| `npm run lint` | Run ESLint across the project |
| `npm run test` | Run the Vitest test suite once |

Example production workflow:

```bash
npm run build
npm run preview
```

Deploy the contents of `dist/` to a static host that supports SPA routes. The host must rewrite unknown paths, such as `/profile`, `/search`, and `/match/:id`, to `index.html`.

## Lichess Public API Integration

Luxury Chess uses public Lichess API endpoints without requiring a Lichess account or API token:

- `GET https://lichess.org/api/player/top/10/blitz`
- `GET https://lichess.org/api/user/{username}`

The leaderboard retrieves the top 10 players for the Blitz category. Player search validates usernames and requests public profile data, including ratings and aggregate game counts.

No Lichess credentials or private API methods are used. Data availability depends on Lichess service status and rate limits. HTTP 429 responses are treated as rate-limited requests and HTTP 404 responses are displayed as players not found.

## Material UI and Navigation

The interface combines MUI, MUI Icons, Tailwind CSS, and Radix/shadcn-style components.

MUI provides the application theme, layout containers, cards, typography, buttons, text fields, alerts, avatars, progress indicators, bottom navigation, and related components. The global theme uses a dark brown and gold palette.

React Router provides client-side navigation for these routes:

- `/` - game setup and chess board
- `/auth` - account sign-in and sign-up
- `/profile` - authenticated player profile and achievements
- `/match/:id` - authenticated online match
- `/leaderboard` - Lichess Blitz leaderboard
- `/search` - Lichess username search
- `/player/:username` - public Lichess player details
- `*` - not-found page

A fixed bottom navigation bar provides quick access to Play, Ranks, Search, and Profile.

## PWA Installation and Offline Use

The PWA is configured in `vite.config.ts` with `vite-plugin-pwa` and Workbox. The manifest declares:

- Application name: Luxury Chess
- Standalone display mode
- 192 px and 512 px icons
- A fixed start URL at `/`
- Automatic service-worker updates

After the app has been served from HTTPS or localhost, supported browsers can offer installation through their **Install App** or **Add to Home Screen** menu. Installation availability depends on the browser and host.

Once installed and loaded, the service worker caches production assets and supports offline loading of the installed application shell. The chess game, settings, move logic, clocks, AI mode, and same-device friends chat are local client-side features and do not require a sign-in or backend connection.

Separate devices can pair through the **Connect another device** chat panel. The app uses host-only WebRTC ICE candidates with no STUN, TURN, signaling server, or public relay. The host creates an invite code, the friend creates a reply code, and the host finishes pairing. The devices can exchange chat while on a network that permits direct device-to-device connections. This pairing connects chat only; it does not synchronize chess boards or games.

## Online and Offline Limitations

### Offline

- The PWA shell and local chess features can work after a successful initial load and service-worker cache.
- Same-device local multiplayer and chat need no internet connection.
- The WebRTC offline chat flow requires the two devices to open the app, exchange manually generated offer and answer codes, and establish a direct local connection.
- Some browsers do not support the required WebRTC API or restrict device-to-device networking.
- Offline chat does not synchronize moves, clocks, game state, or histories.
- Refreshing or closing the browser does not preserve the local chat state in persistent storage.
- Lichess data, Supabase authentication, saved games, online matches, realtime chat, profiles, achievements, and online statistics require network access.
- The service worker does not guarantee first-load offline access before the application has been opened and cached.

### Online

- Online matches, accounts, match chat, saved games, and achievements require the configured Supabase backend.
- Online match access requires authentication.
- Match play and chat depend on realtime database availability and a working network connection.
- Lichess features depend on public endpoint availability and applicable Lichess rate limits.
- Local chess AI turns and local friends games remain available independently of online services.

## Project Folder Structure

```text
regal-wood-chess-main/
├── public/
│   ├── favicon.ico
│   ├── pwa-192.png
│   ├── pwa-512.png
│   ├── placeholder.svg
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── ui/                 # Reusable Radix/shadcn-style components
│   │   ├── ChessBoard.tsx
│   │   ├── MatchChat.tsx
│   │   ├── LocalChatPairing.tsx
│   │   ├── Navigation.tsx
│   │   └── ...                 # Game controls, dialogs, panels, and settings
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   └── GameSettingsContext.tsx
│   ├── hooks/
│   │   ├── useChessGame.ts
│   │   ├── useGameClock.ts
│   │   └── useLocalChatConnection.ts
│   ├── integrations/
│   │   ├── lovable/
│   │   └── supabase/
│   ├── lib/
│   │   ├── achievements.ts
│   │   └── utils.ts
│   ├── pages/
│   │   ├── Index.tsx
│   │   ├── Auth.tsx
│   │   ├── Profile.tsx
│   │   ├── OnlineMatch.tsx
│   │   ├── Leaderboard.tsx
│   │   ├── PlayerSearch.tsx
│   │   ├── PlayerDetails.tsx
│   │   └── NotFound.tsx
│   ├── test/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
├── supabase/
│   ├── config.toml
│   └── migrations/
├── index.html
├── vite.config.ts
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## Testing

The project includes Vitest and jsdom tests for chess clocks, local chat connection behavior and parsing, and match chat behavior.

Run the test suite with:

```bash
npm run test
```

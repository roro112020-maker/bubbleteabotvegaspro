# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a Discord protection bot with PostgreSQL database.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Discord library**: discord.js v14
- **Database**: PostgreSQL + Drizzle ORM
- **Build**: esbuild (CJS bundle)

## Discord Bot (`@workspace/discord-bot`)

Protection bot for Discord servers with the following features:

### Commands (11 slash commands)
- `/ban`, `/kick`, `/unban`, `/clear` — Moderation
- `/blacklist add/remove/list/check` — Blacklist system with DB persistence
- `/ticket create/close/add/remove/panel` — Ticket system
- `/backup create/list/load/delete` — Server backup & restore
- `/settings antinuke/antiraid/logs/tickets/autobackup/view` — Bot configuration
- `/serverinfo`, `/userinfo`, `/help` — Information commands

### Protection Systems
- **Anti-Nuke**: Detects mass channel/role deletion, mass bans/kicks. Auto-bans the nuker.
- **Anti-Raid**: Detects mass joins within a time window. Auto-kicks new accounts.
- **Blacklist**: Auto-bans blacklisted users when they rejoin.
- **Auto-Backup**: Periodic server backups (roles, channels, emojis).

### Database Tables
- `blacklist` — Blacklisted users per guild
- `tickets` — Active/closed tickets per guild
- `backups` — Server backup snapshots (JSON)
- `guild_settings` — Per-guild bot configuration

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/discord-bot run dev` — run Discord bot locally

## Environment Variables

- `DISCORD_BOT_TOKEN` — Discord bot token (secret)
- `DATABASE_URL` — PostgreSQL connection string (auto-managed)

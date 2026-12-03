*This project has been created as part of the 42 curriculum by amabbadi, fbenalla, hettahir, jbahmida.*

# NexusCampus

## Description

NexusCampus is a student study workspace built for the `ft_transcendence` curriculum at 1337 Khouribga. Its goal is to bring study planning and collaboration into one web app.

Key features include secure accounts, a personal dashboard, Markdown notes , an AI study copilot and roadmap builder, task scheduling, and realtime group and private chat. It also includes friends and presence, profile and language settings, data export and account deletion, and an admin status page.

## Instructions

### Prerequisites

- Docker with  Docker Compose.
- GNU Make.
- Port `8443` available on your machine.

### Setup and run

```sh
git clone https://github.com/repo nexuscampus
cd nexuscampus
cp .env.example .env
```

Before starting, replace the example passwords and secrets in `.env` with local values.

Start and build the application:

```sh
make
```

Open [https://localhost:8443](https://localhost:8443). The browser may warn about the local development certificate. Signup emails are captured locally by Mailpit at [https://localhost:8443/mailpit/](https://localhost:8443/mailpit/). Stop the application with:

```sh
make down
```

## Team Information

| Member |  login | Role(s) | Responsibilities |
|---|---|---|---|
| Amine Abbadi | `amabbadi` | Product Owner | Study service (notes and AI), user seeder, status service, and monitoring. |
| Fahd Benallal | `fbenalla` | Project Manager | Authentication (email, OAuth, and 2FA) and the nginx gateway. |
| Hassan Ettahiri | `hettahir` | Developer | Database, migrations, PgBouncer, schedule service, and dashboard settings. |
| Jassim Bahmida | `jbahmida` | Tech Lead | Chat service, Kafka, realtime gateway, collectives, and friends. |

## Project Management

- **Work tracking and task distribution:** GitHub Issues and Projects. work is divided by service and feature ownership.
- **Code collaboration:** Git branches and pull requests from forks, teammates review changes that affect shared routes or database schemas.
- **Coordination:** Discord and in person meetings. Regular team syncs are used to plan work and resolve blockers.
- **Shared development setup:** Docker Compose and `make` provide a common way to build and run the services.

## Technical Stack

| Area | Technologies | Reason for choice |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | Component based UI development, typed code, and a fast development build. |
| Backend | NestJS with TypeScript; Go with Fiber and Go's standard library for smaller internal services | NestJS provides a consistent modular structure for the APIs, Go keeps the seeder and status services lightweight. |
| Database | PostgreSQL, Prisma, PgBouncer | PostgreSQL supports relational data and schemas/roles for service isolation; Prisma provides typed database access and migrations; PgBouncer pools connections. |
| Realtime and cache | WebSockets, Apache Kafka, Redis | WebSockets provide live chat and presence; Kafka carries chat events; Redis supports caching and online status. |
| AI |  Google Gemini API | Streaming copilot responses and structured roadmap generation. |
| Gateway and operations | nginx, Docker Compose, Prometheus, Grafana, Loki, Grafana Alloy | nginx is the public HTTPS entry point, Compose runs the services, the monitoring stack collects metrics and logs. |

## Database Schema

The application uses one PostgreSQL database with separate schemas and restricted database roles for its services. Each service accesses its own schema through PgBouncer. The `migrator` role applies schema changes. User copies in separate schemas are associated by the shared `user_tag_id` text value; this is an application-level link, not a cross-schema foreign key.

| Schema | Main tables and key fields | Relationships |
|---|---|---|
| `auth` | `users` (`user_id` integer, `user_tag_id`, username, email); `accounts`, `sessions`, `auth_tokens`, `two_factors`, `two_factor_challenges` | Authentication records reference `users.user_id`; a user can have multiple accounts, sessions, tokens, and challenges, and one 2FA record. |
| `chat` | `user`, `guild`, `channel`, `member`, `role`, `message`, `file`, `reaction`, `invite`, `guild_ban`, `friendship`, `friend_request`, `block`, `direct_channel`, `direct_channel_member` | Guild membership links users and guilds; channels belong to guilds messages belong to a room or direct channel and have authors files and reactions reference messages. |
| `study` | `users`, `Folder`, `Note`, `NoteLink`, `Roadmap`, `AiConversation`, `AiConversationMessage`, `AiDailyUsage` | Folders form parent-child trees and contain notes conversations contain messages. Roadmap steps are JSON data. |
| `schedule` | `users`, `schedules` (`date` timestamp, `duration` integer, `status` enum) | Each schedule belongs to a user. |
| `settings` | `users`, `settings` (`theme`, `language`, notification and 2FA booleans) | A user has at most one settings record. |
| `seeder` | `audit` | Records user synchronization and deletion operations. |

Key field types include `auth.users.user_id` (integer) and `user_tag_id` (text); chat entity and relation IDs (`BigInt`), text IDs in study, schedule, and settings, schedule dates (timestamp), durations (integer), and status (enum);,settings flags (boolean), and roadmap steps (JSON). Timestamps are used for created/updated and expiry fields.

## Features List

| Feature | Functionality | Contributors |
|---|---|---|
| Accounts and authentication | Email/password sign-up and sign-in, email verification and change, sessions, OAuth 2.0 (GitHub, Google, 42), and 2FA with backup codes. | Fahd |
| Gateway | HTTPS routing, rate limits, and authentication checks for protected routes. | Fahd |
| Privacy and account controls | Export personal data as JSON, CSV, or PDF; request account deletion with email confirmation. | Fahd |
| Notes and AI study tools | Markdown notes and folders, an AI copilot that can use the current note as context, saved AI conversations, and AI-generated or hand-built roadmaps. | Amine |
| User synchronization | Copies user identity data between service schemas and handles account deletion across them. | Amine |
| Chat and collaboration | Collectives, rooms, private messages, invites, replies, reactions, file attachments, member moderation, friends, and blocking. | Jassim |
| Real-time updates | WebSocket chat events, presence, typing indicators, and Kafka event handling. | Jassim |
| Schedule | Tasks with date, start time, duration, and status; day, week, and month views; CSV and JSON import/export. | Hassan |
| Dashboard and settings | Personal activity summaries, profile and avatar, theme, language, and account settings. | Hassan |
| Administration and operations | Admin user list and role management (promote, demote, and delete), service status and health checks, metrics, logs, and scheduled backups. | Amine |
| Localization | English, French, and Arabic, including RTL layout for Arabic. | Hassan |

## Modules

Major modules are worth 2 points and Minor modules are worth 1 point.

| Module | Type | Points | Status | Implementation and contributors |
|---|---:|---:|---|---|
| Use a framework for both the frontend and backend | Major | 2 | Mandatory | React frontend and NestJS backend services. Whole team. |
| Implement realtime features using WebSockets or similar technology | Major | 2 | Mandatory | WebSocket gateway delivers chat events, presence, and typing updates. Jassim. |
| Allow users to interact with other users | Major | 2 | Mandatory | Room and private chat, profiles, friend requests, and friends list. Jassim. |
| Standard user management and authentication | Major | 2 | Mandatory | Account authentication, profile management, friendships, and presence across the auth, settings, and chat services. Fahd, Hassan, and Jassim. |
| An organization system | Major | 2 | Mandatory | Collectives with rooms, invites, membership management, and moderation. Jassim. |
| Implement a complete LLM system interface | Major | 2 | Mandatory | Streaming AI copilot with saved conversations and per-user usage limits. Amine. |
| Use an ORM for the database | Minor | 1 | Mandatory | Prisma schemas and database access in the NestJS services. Hassan. |
| Implement a complete 2FA system for the users | Minor | 1 | Mandatory | Authenticator app TOTP, setup QR code, backup codes, and verification lockout. Fahd. |
| Monitoring system with Prometheus and Grafana | Major | 2 | Bonus | Prometheus metrics and probes, alert rules, and Grafana dashboards for metrics and logs. Amine. |
| Advanced permissions system | Major | 2 | Bonus | Admin-only user management with role checks on the page and API. Amine. |
| Module of choice: PgBouncer pooling and per service database roles | Major | 2 | Bonus | PgBouncer transaction pooling and restricted roles/schemas isolate service database access. Hassan. |
| File upload and management system | Minor | 1 | Bonus | Chat attachments stored in a Docker volume and served through the API. Jassim. |
| Right-to-left (RTL) language support | Minor | 1 | Bonus | Arabic localization switches the interface to right to left layout. Hassan. |
| User activity analytics and insights dashboard | Minor | 1 | Bonus | Dashboard summarizes tasks, notes, peers, rooms, and upcoming tasks. Hassan. |
| Data export and import functionality | Minor | 1 | Bonus | Schedule data imports and exports CSV/JSON; account data can be exported as JSON/CSV/PDF. Hassan and Fahd. |
| Module of choice: AI roadmap generator | Minor | 1 | Bonus | Gemini generates structured learning steps and tasks from a goal users can edit the roadmap or create one manually. Amine. |
| GDPR compliance features | Minor | 1 | Bonus | Personal data export and email confirmed account deletion. Fahd. |
| Implement remote authentication with OAuth 2.0 | Minor | 1 | Bonus | OAuth sign-in through GitHub, Google, and 42. Fahd. |
| Health check and status page system with automated backups | Minor | 1 | Bonus | Container health checks, an admin status page, and scheduled database/file backups with seven day retention. Amine. |
| Support for multiple languages (at least 3 languages) | Minor | 1 | Bonus | English, French, and Arabic translations. Hassan. |

**Points:** Mandatory claimed modules: 14 points. Bonus modules listed: 15 points.

### Module of choice notes

- **Major:  PgBouncer and per service database roles:** Chosen to isolate service data while sharing one PostgreSQL instance. Services use dedicated schemas and restricted roles, connect through PgBouncer, and rely on a separate migration role for schema changes.
- **Minor: AI roadmap generator:** Chosen as a structured planning feature distinct from AI chat. The service validates generated roadmap data before saving it, and users can edit generated roadmaps or make their own.

## Individual Contributions

| Member | Contributions | Challenge addressed |
|---|---|---|
| Amine Abbadi | Notes, AI copilot and roadmaps, user seeder, status service, monitoring, and backups. | Kept user identity consistent across service schemas using `user_tag_id` and the seeder. |
| Fahd Benallal | Authentication, email flows, OAuth, 2FA, privacy/account controls, and nginx gateway. | Brought multiple sign in and protected route flows together behind the shared authentication service. |
| Hassan Ettahiri | Database schemas and migrations, PgBouncer, schedule service, dashboard, and settings. | Isolated service database access with separate schemas and roles while maintaining a shared PostgreSQL deployment. |
| Jassim Bahmida | Chat API, WebSocket gateway, Kafka integration, collectives, friends, and presence. | Coordinated chat events and live updates across the API, message broker, and WebSocket gateway. |

## Resources

### References

- [React documentation](https://react.dev/)
- [NestJS documentation](https://docs.nestjs.com/)
- [Prisma documentation](https://www.prisma.io/docs/)
- [PostgreSQL documentation](https://www.postgresql.org/docs/16/)
- [PgBouncer configuration](https://www.pgbouncer.org/config.html)
- [Docker Compose documentation](https://docs.docker.com/compose/)
- [Apache Kafka documentation](https://kafka.apache.org/documentation/)
- [Redis documentation](https://redis.io/docs/)
- [nginx documentation](https://nginx.org/en/docs/)
- [Prometheus documentation](https://prometheus.io/docs/)
- [Grafana documentation](https://grafana.com/docs/)
- [OAuth 2.0 — RFC 6749](https://datatracker.ietf.org/doc/html/rfc6749)
- [TOTP — RFC 6238](https://datatracker.ietf.org/doc/html/rfc6238)

### Use of AI

AI tools were used as a learning and research aid: to find relevant resources and explain concepts while the team studied frontend and backend frameworks, database design, authentication, and realtime systems. They supported learning and technical research; the features and implementation described above were built and reviewed by the team.
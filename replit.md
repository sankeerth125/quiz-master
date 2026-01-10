# Quiz Platform MVP

## Overview

This is a production-ready MVP for an online quiz and mock test platform. The application allows administrators to create paid mock tests organized under namespaces, while users can purchase, schedule, and take timed exams with basic anti-cheat functionality (tab-switch detection).

**Core Features:**
- Namespace-based organization for exam categories (e.g., "Deloitte NLA", "Standard Exams")
- Mock test creation with MCQ and NAT (Numerical Answer Type) questions
- Paid access via Cashfree payment integration (INR only)
- Scheduled exam system with timed exam engine
- Basic proctoring with Page Visibility API for tab-switch detection
- Role-based access (admin vs user)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework:** React with Vite as the build tool
- **Routing:** Wouter for client-side routing (lightweight alternative to React Router)
- **State Management:** TanStack Query (React Query) for server state management
- **UI Components:** shadcn/ui component library built on Radix UI primitives
- **Styling:** Tailwind CSS with CSS variables for theming (dark mode support)
- **Animations:** Framer Motion for page transitions and layout animations

### Backend Architecture
- **Runtime:** Node.js with Express.js
- **Language:** TypeScript throughout (shared types between client and server)
- **API Design:** RESTful API endpoints under `/api/*` prefix
- **Build System:** Custom build script using esbuild for server, Vite for client

### Data Storage
- **Database:** PostgreSQL via Drizzle ORM
- **Schema Location:** `shared/schema.ts` (main tables) and `shared/models/auth.ts` (auth tables)
- **Migrations:** Drizzle Kit with `db:push` command for schema synchronization

### Authentication & Authorization
- **Auth System:** Replit Auth (OpenID Connect) with Passport.js
- **Session Storage:** PostgreSQL-backed sessions via connect-pg-simple
- **Role System:** Two roles - "admin" and "user" stored in users table
- **First User Policy:** First registered user automatically becomes admin

### Key Data Models
- **Namespaces:** Organizational containers for mock sets
- **Mock Sets:** Individual tests with price, duration, and questions
- **Questions:** MCQ or NAT type with options and correct answers
- **Purchases:** Payment records linking users to mock sets
- **Schedules:** User-scheduled exam sessions
- **Attempts:** Active exam sessions with start time and status
- **Answers:** Individual question responses within an attempt

### Project Structure
```
├── client/           # React frontend
│   └── src/
│       ├── components/  # UI components (shadcn/ui)
│       ├── hooks/       # Custom React hooks
│       ├── pages/       # Page components
│       └── lib/         # Utilities
├── server/           # Express backend
│   ├── replit_integrations/  # Auth integration
│   └── storage.ts    # Database access layer
├── shared/           # Shared types and schemas
│   ├── schema.ts     # Drizzle table definitions
│   ├── routes.ts     # API route definitions with Zod schemas
│   └── models/       # Auth models
└── migrations/       # Database migrations
```

## External Dependencies

### Database
- **PostgreSQL:** Primary database (connection via `DATABASE_URL` environment variable)
- **Drizzle ORM:** Type-safe database queries and schema management

### Authentication
- **Replit Auth:** OpenID Connect provider for user authentication
- **Required Secrets:** `SESSION_SECRET`, `ISSUER_URL` (defaults to Replit OIDC)

### Payment Processing
- **Cashfree:** Payment gateway for mock set purchases (INR currency only)
- **Required Secrets:** `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY` (optional - simulated if not provided)
- **Payment Flow:** Creates order via Cashfree API → User completes payment → Redirect to `/payment-callback` → Server verifies via Cashfree API

### Key NPM Packages
- `express` - Web server framework
- `drizzle-orm` + `drizzle-zod` - Database ORM with Zod schema generation
- `@tanstack/react-query` - Server state management
- `wouter` - Client-side routing
- `zod` - Runtime type validation
- `passport` - Authentication middleware
- `cashfree-pg` - Cashfree payment gateway integration

### Development Tools
- `tsx` - TypeScript execution for development
- `vite` - Frontend build tool with HMR
- `esbuild` - Server bundling for production
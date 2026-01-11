# Quiz Master

A production-ready MVP for an online quiz and mock test platform built with React, TypeScript, and Node.js.

## Overview

Quiz Master allows administrators to create paid mock tests organized under namespaces, while users can purchase, schedule, and take timed exams with basic anti-cheat functionality (tab-switch detection).

### Core Features

- **Namespace-based Organization**: Organize exam categories (e.g., "Deloitte NLA", "Standard Exams")
- **Mock Test Creation**: Create tests with MCQ (Multiple Choice Questions) and NAT (Numerical Answer Type) questions
- **Paid Access**: Integrated with Razorpay payment gateway (INR only)
- **Scheduled Exam System**: Users can schedule and take timed exams
- **Basic Proctoring**: Tab-switch detection using Page Visibility API
- **Role-based Access**: Admin and user roles with different permissions
- **Exam Review**: Review completed exams and performance

## Tech Stack

### Frontend
- **React** with **Vite** as build tool
- **TypeScript** for type safety
- **Wouter** for lightweight client-side routing
- **TanStack Query** for server state management
- **shadcn/ui** component library built on Radix UI
- **Tailwind CSS** with dark mode support
- **Framer Motion** for animations

### Backend
- **Node.js** with **Express.js**
- **TypeScript** throughout
- **RESTful API** endpoints under `/api/*`
- **Custom build system** using esbuild for server

### Database & Auth
- **PostgreSQL** with **Drizzle ORM**
- **Replit Auth** (OpenID Connect) with Passport.js
- **Session storage** via connect-pg-simple

### Payments
- **Razorpay** integration for payment processing

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- Razorpay account (for payments)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd quiz-master
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:

Create a `.env` file in the root directory with the following variables:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/quizmaster
SESSION_SECRET=your-session-secret-here
ISSUER_URL=https://replit.com/auth/meta
RAZORPAY_KEY_ID=your-razorpay-key-id
RAZORPAY_KEY_SECRET=your-razorpay-key-secret
```

### Database Setup

1. Push the database schema:
```bash
npm run db:push
```

2. (Optional) Seed the database with initial data:
```bash
# Run the seed script if available
npm run seed
```

### Development

Start the development server:
```bash
npm run dev
```

This will start both the backend server and frontend development server with hot reload.

### Production Build

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components (shadcn/ui)
│   │   ├── hooks/          # Custom React hooks
│   │   ├── pages/          # Page components
│   │   └── lib/            # Utilities
│   └── public/             # Static assets
├── server/                 # Express backend
│   ├── replit_integrations/# Auth integration
│   └── *.ts                # Server files
├── shared/                 # Shared types and schemas
│   ├── schema.ts           # Drizzle table definitions
│   ├── routes.ts           # API route definitions
│   └── models/             # Auth models
├── docs/                   # Documentation
└── script/                 # Build scripts
```

## API Documentation

The API endpoints are defined in `shared/routes.ts` with Zod schemas for validation.

Key endpoints:
- `/api/auth/*` - Authentication routes
- `/api/namespaces/*` - Namespace management
- `/api/mock-sets/*` - Mock test management
- `/api/exams/*` - Exam functionality
- `/api/payments/*` - Payment processing

## Authentication

The application uses Replit Auth for user authentication. The first registered user automatically becomes an admin.

## Payment Integration

Payments are handled through Razorpay. The flow:
1. User initiates purchase
2. Server creates Razorpay order
3. Frontend opens Razorpay checkout popup
4. User completes payment
5. Server verifies payment signature
6. Purchase is recorded in database

## Proctoring Features

Basic anti-cheat functionality includes:
- Tab-switch detection using Page Visibility API
- Timed exams with automatic submission

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run check` - Type check with TypeScript
- `npm run db:push` - Push database schema changes

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and type checking
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For questions or issues, please open an issue on the GitHub repository.
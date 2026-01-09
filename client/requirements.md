## Packages
framer-motion | Page transitions and layout animations
date-fns | Date formatting for schedules and timestamps
recharts | Visualizing exam scores and performance
lucide-react | Icons for the interface (already in base, but listing for completeness)
clsx | Utility for conditional classes
tailwind-merge | Utility for merging tailwind classes

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  display: ["var(--font-display)"],
  body: ["var(--font-body)"],
}

Payment Integration:
Razorpay flow simulated on frontend if key not present.
Needs script tag for Razorpay checkout if implementing real payments.

Proctoring:
Uses Page Visibility API to detect tab switching.

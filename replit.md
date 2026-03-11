# overlap.today - Travel Tracker

## Overview
A travel tracking application where users authenticate, add friends, post travel updates with free-text location input (powered by LocationIQ autocomplete), and discover overlaps through expandable friend groups. The app uses geographic proximity detection (50km radius via haversine formula) combined with date overlap to highlight when users will be in the same place. Features dark theme with sunflower yellow accent (#FFD700) and mobile-first responsive design.

## Recent Changes
- **2025-11-07**: Forgot Password Feature - Email-Based Password Reset ✅
  - **Password Reset Flow**: Complete forgot password implementation
    - "Forgot Password?" link on Landing page below login form
    - `/forgot-password` page: email input form with branded dark theme
    - `/reset-password` page: new password + confirm password form
    - Email sent via Resend with password reset link (1-hour expiration)
  - **Backend Endpoints**:
    - `POST /api/auth/request-reset` - Request password reset email (silent success prevents email enumeration)
    - `POST /api/auth/reset-password` - Reset password with token validation
    - `POST /api/dev/reset-token` - Dev-only endpoint for E2E testing (creates valid reset tokens)
  - **Database**: New `password_reset_tokens` table
    - Stores SHA-256 hashed tokens (32-byte cryptographically secure random)
    - 1-hour token expiration
    - Single-use tokens (marked as `used_at` after consumption)
  - **Email Integration**: Resend API for password reset emails
    - Professional branded email template with reset link
    - Normalized URL handling for production deployment
    - Secure API key management via Replit Secrets
  - **Security Features**:
    - SHA-256 token hashing before database storage
    - Generic success messages prevent email enumeration attacks
    - Token expiration and single-use enforcement
    - Password validation (8+ characters with letter + number)
  - **User Experience**:
    - Clear success/error messages with toast notifications
    - Auto-redirect to login after successful password reset (3-second countdown)
    - "Back to Login" button on forgot password page
    - Branded dark theme consistent with app design
  - **Testing**: E2E tests passed ✅
    - Complete flow: request reset → receive token → reset password → login with new password
    - Email enumeration prevention verified
    - Invalid/expired token handling tested
    - Dev endpoint allows automated testing without email delivery

- **2025-11-07**: Account Management MVP - Profile Settings & Trip Editing ✅
  - **Settings Page**: New `/settings` page accessible from user dropdown menu
    - **Profile Update Form**: Edit first name, last name, and email
    - **Password Change Form**: Change password with current password verification
    - All forms use react-hook-form with Zod validation
    - Proper loading states and error handling
    - Success/error toast notifications
  - **Trip Edit/Delete**: Enhanced trip management
    - Edit button (Pencil icon) on each trip card (only visible for current user's trips)
    - Delete button (Trash2 icon) for immediate trip removal
    - Edit opens pre-filled TravelUpdateForm dialog
    - Clean payload fix ensures only valid schema fields sent to backend
    - Proper cache invalidation after mutations
  - **Backend Endpoints**:
    - `PATCH /api/user/profile` - Update user profile with email uniqueness check
    - `PATCH /api/user/password` - Change password (requires current password verification)
    - `PATCH /api/travel-updates/:id` - Update trip details (owner-only access)
    - `DELETE /api/travel-updates/:id` - Delete trip (owner-only access)
  - **Security**: 
    - All endpoints require authentication
    - Users can only edit/delete their own trips
    - Password changes require current password verification
    - Email uniqueness enforced on updates
  - **Testing**: E2E tests passed ✅
    - Profile update verified (name change reflected in UI)
    - Password change successful
    - Trip create/edit/delete flows working correctly
    - All backend endpoints returning expected status codes

- **2025-11-07**: Major Redesign - Removed Map, Added LocationIQ Autocomplete ✅
  - **Map Removal**: Removed MapView component entirely from Home page
    - Replaced split-view layout with centered single-column list (max-w-4xl)
    - Focus shifted to expandable friend groups instead of geographic visualization
  - **LocationIQ Integration**: Free-text location search with autocomplete
    - New `LocationAutocomplete.tsx` component with debounced search (300ms)
    - Backend proxy endpoint `/api/geocode/autocomplete` for secure API calls
    - Users can search any city globally (not limited to dropdown)
    - Auto-fills location name, latitude, longitude from selected suggestion
    - API key stored in Replit Secrets: `LOCATIONIQ_API_KEY`
  - **Expandable Friend Groups**: New collapsible layout
    - Each user shown as expandable card with avatar, name, trip count
    - ChevronRight icon rotates when expanded
    - Auto-expands for current user and users with overlaps
    - Yellow border + "• Overlap" badge for overlapping trips
    - Current user always shown first, filtered friends below
  - **Upgraded Overlap Detection**: Haversine distance formula
    - Proper geographic distance calculation (Earth's curvature)
    - 50km radius threshold (configurable via `OVERLAP_DISTANCE_KM`)
    - Replaced simple Euclidean distance with great-circle distance
    - Still requires both geographic proximity AND date overlap
  - **Fixed Filtering**: All tabs work with new grouped layout
    - "All Friends" shows everyone
    - "Overlapping" shows only users with overlaps
    - "Current Trips" shows only currently traveling users
  - **Form Improvements**: LocationAutocomplete is controlled component
    - Syncs with react-hook-form value prop (handles reset properly)
    - Shows up to 5 suggestions with MapPin icons
    - Loading spinner during fetch
    - Click-outside-to-close functionality
  - **Testing**: E2E tests passed ✅
    - Registration and travel update submission verified
    - LocationIQ autocomplete returns suggestions correctly
    - Form submits multiple trips successfully
    - Trip counts and details display properly
    - Expandable sections work as expected

- **2025-11-06**: Landing Page Redesign - Authentication CTAs ✅
  - **Waitlist Removal**: Replaced email collection waitlist with authentication flow
    - Removed waitlist email input form and submission logic
    - Removed form validation and success/error states
    - No longer collecting emails for pre-launch
  - **Header Addition**: Added navigation header to root landing page (`/`)
    - "overlap.today" title on the left
    - "Log In" button (ghost variant) navigates to /landing
    - "Sign Up" button (default variant, yellow) navigates to /landing
  - **Share Trips CTA**: Added primary call-to-action button
    - Large "Share trips" button in hero section (size="lg")
    - Navigates to /landing for authentication
    - Positioned as the main conversion point
  - **Navigation Flow**: All CTAs lead to authentication
    - Share trips → /landing (registration/login)
    - Sign Up → /landing
    - Log In → /landing
    - Users authenticate and redirect to /home
  - **Login/Signup Page Branding** (`/landing`): Updated to dark theme
    - Changed from orange gradient to dark city aerial background
    - Semi-transparent card with backdrop blur (bg-white/5)
    - Yellow logo background (bg-primary) instead of orange
    - Dark themed form inputs (bg-white/10, border-white/20)
    - Yellow buttons (primary variant) instead of blue
    - Yellow feature icons (text-primary) instead of orange/blue
    - White text for headings, gray for labels and descriptions
  - **Design Compliance**: Removed all styling overrides
    - No custom button padding/height or color overrides
    - No custom hover states on buttons
    - Uses built-in Shadcn Button variants and sizes
    - Complies with design guidelines
  - **Maintained Features**: Dark theme and marketing content
    - City aerial background with dark overlay across all pages
    - Hero heading and description
    - Feature highlights grid (Interactive Map, Travel Plans, Auto-Detect Overlaps)
    - Responsive layout
  - **Testing**: E2E tests passed ✅
    - All navigation flows verified
    - Button interactions working correctly
    - Dark theme styling verified on login/signup page
    - No styling violations

## User Preferences
- Prefers modern, clean design with generous spacing (not cramped)
- Likes card-based layouts with large rounded corners
- Values visual feedback for interactions (overlaps, hover states)
- Orange and blue color scheme preference
- Clean, spacious aesthetic similar to modern SaaS products

## System Architecture
The application features a mobile-first responsive design, adapting layouts for mobile and desktop views. The UI/UX emphasizes a modern, clean aesthetic with a dark theme (sunflower yellow accent on a dark navy background) or an alternative vibrant orange and blue color scheme, generous spacing, and card-based layouts with large rounded corners. Key design elements include city aerial background overlays, backdrop blur effects, and high contrast for accessibility.

Technical implementations include:
- **User Authentication**: Email/password authentication using Passport.js with a Local Strategy, bcrypt for password hashing, and session-based authentication stored in PostgreSQL. Includes forgot password flow with secure token-based password reset via email.
- **Password Reset**: Token-based password reset with SHA-256 hashed tokens, 1-hour expiration, single-use enforcement, and email delivery via Resend API. Includes email enumeration prevention and dev-only testing endpoint.
- **Friendship System**: A social networking-style friendship system allowing users to add friends by email with a request workflow (pending/accepted/rejected statuses).
- **Travel Update System**: Users can post their own travel plans, including location, dates, and notes. The system automatically detects current vs. upcoming trips and highlights when friends are in the same location.
- **Location Search**: LocationIQ autocomplete integration for free-text city search globally, with backend proxy for secure API key management.
- **Overlap Detection**: Haversine formula calculates geographic distance (50km radius) combined with date overlap to identify when users will be in the same place.
- **Expandable Groups**: Collapsible user cards showing trip counts, auto-expanding for current user and overlapping trips with visual badges.
- **Responsive Layout**: Mobile-first single-column centered layout (max-w-4xl) with expandable sections.
- **Design System**: Strict adherence to a design system that defines color schemes, spacing, typography, and component styling (e.g., Shadcn UI defaults, no custom hover states). All interactive elements are screen reader friendly and touch-friendly.

The project structure separates client-side components (LocationAutocomplete, TravelUpdateForm, Home, Landing pages, authentication hooks), server-side logic (database, storage, routes, authentication, Express server), and shared TypeScript schemas.

## External Dependencies
- **Frontend**: React, TypeScript, TailwindCSS, Shadcn UI
- **Backend**: Express.js, Passport.js
- **Database**: PostgreSQL (Neon-backed Replit database), Drizzle ORM
- **Session Storage**: PostgreSQL with connect-pg-simple
- **Validation**: Zod (for both frontend and backend validation)
- **Icons**: Lucide-react
- **Geocoding**: LocationIQ API (10,000 free requests/day)
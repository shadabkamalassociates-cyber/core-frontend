# Admin Panel Documentation

This admin panel provides a comprehensive interface for managing properties, localities, blogs, and inquiries.

## Features

- **Properties Management**: Create, edit, delete, and list properties
- **Localities Management**: Manage property localities
- **Blogs Management**: Create and edit blogs with rich text editor (TipTap)
- **Inquiries Management**: View and manage property inquiries
- **Authentication**: Secure login with cookie-based authentication

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
API_BASE_URL=http://localhost:8000/api
```

### 3. Run Development Server

```bash
npm run dev
```

The admin panel will be available at `http://localhost:3000/admin`

## Tech Stack

- **Next.js 16** - React framework
- **Redux Toolkit** - State management
- **TipTap** - Rich text editor for blogs
- **Shadcn UI** - UI component library
- **React Hook Form** - Form management
- **Zod** - Schema validation
- **Axios** - HTTP client
- **TypeScript** - Type safety

## Project Structure

```
src/
├── app/
│   ├── admin/
│   │   ├── layout.tsx          # Admin layout with sidebar
│   │   ├── page.tsx             # Dashboard
│   │   ├── properties/
│   │   ├── localities/
│   │   ├── blogs/
│   │   ├── inquiries/
│   │   └── login/
│   ├── providers.tsx            # Redux provider
│   └── layout.tsx               # Root layout
├── components/
│   ├── admin/                   # Admin-specific components
│   └── ui/                      # Shadcn UI components
├── lib/
│   └── api.ts                   # API client and endpoints
├── store/
│   ├── slices/                  # Redux slices
│   ├── store.ts                 # Redux store configuration
│   └── hooks.ts                 # Typed Redux hooks
└── middleware.ts                # Route protection middleware
```

## API Integration

The admin panel communicates with the backend API using the URL set in `API_BASE_URL` (e.g. `http://localhost:8000/api`). All API calls are configured to:
- Send cookies automatically (for authentication)
- Handle errors gracefully
- Redirect to login on 401 errors

## Authentication

- Login page: `/admin/login`
- Protected routes: All `/admin/*` routes except `/admin/login`
- Authentication is handled via HTTP-only cookies set by the backend

## Usage

### Properties

1. Navigate to **Properties** from the sidebar
2. Click **Add Property** to create a new property
3. Fill in the required fields (marked with *)
4. Select amenities from the checklist
5. Click **Create** to save

### Localities

1. Navigate to **Localities** from the sidebar
2. Click **Add Locality** to create a new locality
3. Fill in the name and optional details
4. Click **Create** to save

### Blogs

1. Navigate to **Blogs** from the sidebar
2. Switch between **Blogs** and **Categories** tabs
3. Create categories first, then create blogs
4. Use the rich text editor to format blog content
5. Add images, links, and format text using the toolbar

### Inquiries

1. Navigate to **Inquiries** from the sidebar
2. View all inquiries in a table
3. Click the eye icon to view full details
4. Delete inquiries as needed

## Notes

- The backend API must be running and `API_BASE_URL` in `.env` must point to it
- Cookies are automatically handled by the browser
- All forms include validation using Zod schemas
- Toast notifications provide user feedback for all actions

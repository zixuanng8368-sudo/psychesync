# PsycheSync — Design System & UI Specification (DESIGN.md)

> **Owner:** Product Design & Design Systems  
> **Target Audience:** Coding Agents, UI Designers, Frontend Engineers  
> **Status:** Active Canonical Design Standard  
> **Scope:** All user-facing web interfaces (`/admin`, `/dashboard`, `/portal`, `/auth`)

---

## 1. Purpose and Scope

- **Product Name:** PsycheSync
- **Purpose:** Enterprise mental healthcare and clinical counselling platform connecting clinic administrators, mental health practitioners (counsellors/psychologists), and clients (patients).
- **Scope:** Defines authoritative UI rules, layout structures, token usages, component constraints, accessibility standards, and interaction patterns across all three authenticated workspaces and public authentication surfaces.
- **Enforcement:** Any agent or engineer generating code must adhere strictly to the rules and tokens in this document. Do not invent custom colors, spacing multipliers, or unapproved utility classes.

---

## 2. Product and User Principles

### Target Users:

1. **Clients (Patients):** Individuals seeking mental health consultations, resources, and session booking. Often navigating the platform under emotional distress, cognitive fatigue, or anxiety.
2. **Practitioners (Therapists):** Clinicians managing multiple cases, recording session notes, conducting voice consultations, and publishing educational resources. Need high information clarity, rapid task completion, and zero cognitive friction.
3. **Administrators:** Clinic managers configuring services, managing practitioner credentials, auditing invoices, and reviewing operational logs.

### Core Product Principles:

- **Calm by Default:** The UI must convey emotional safety, clarity, and reliability. Avoid high-saturation decorative accents, abrasive transitions, or alarming red states for non-critical alerts.
- **Unambiguous State & Feedback:** Clinical interactions (session booking, cancellations, payment confirmations, message transmission) must provide immediate, deterministic visual feedback via Sonner toasts or inline alerts.
- **Patient Privacy as a Physical Barrier:** Never display patient cross-references, unassigned client lists, or communal messaging surfaces. 1-on-1 therapist-client boundaries must be physically reflected in the navigation structure.
- **Zero Ambiguity in Action Outcomes:** Destructive actions (deleting resources, canceling sessions, terminating credentials) require explicit confirmation dialogs with clear statement of consequences.

### Brand Personality & Tone:

- **Tone:** Empathetic, clinical, grounded, dignified, precise.
- **Microcopy Voice:** Objective and supportive. Never patronizing, flippant, or artificially cheerful.

---

## 3. Visual Hierarchy and Layout Rules

### Shell Layout Structures:

- **Authenticated Shell (`/admin`, `/dashboard`, `/portal`):**
  - Uses `SidebarProvider` with collapsible `Sidebar` (variant: `"inset"`, collapsible: `"icon"`).
  - Header: Fixed `h-16 shrink-0` containing `SidebarTrigger` and breadcrumbs/title context.
  - Viewport Container: `<main className="w-full flex flex-col p-6">` (or `space-y-6`). Use a full-width canvas across all authenticated workspaces; do not center main content with `max-w-7xl mx-auto`.
- **Public / Auth Shell (`/auth/*`):**
  - Centered single-column card layout on subtle neutral background: `min-h-screen flex items-center justify-center p-4 bg-muted/40`.
  - Form Card Container: `w-full max-w-md rounded-xl border bg-card p-6 shadow-sm md:p-8`.

### Layout Grids:

- **Dashboard Overview Grids:** `grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4`.
- **Settings & Profile Cards:** `grid grid-cols-1 gap-6 md:grid-cols-2`.
- **Resource & Service Catalogs:** `grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3`.
- **Detail Split Panes (Telehealth/Case):** `grid grid-cols-1 gap-6 lg:grid-cols-3` (2 cols content, 1 col metadata/actions).

---

## 4. Token and Visual-System Guidance

All styling must reference Tailwind CSS variables mapped from `app/globals.css`. Never use raw hex or arbitary oklch values in components.

### 4.1. Color System (OKLCH Mapped CSS Variables)

| Token Name               | Light Value                 | Dark Value                  | Directive Usage                                    |
| :----------------------- | :-------------------------- | :-------------------------- | :------------------------------------------------- |
| `--background`           | `oklch(1 0 0)`              | `oklch(0.145 0 0)`          | Page canvas base                                   |
| `--foreground`           | `oklch(0.145 0 0)`          | `oklch(0.985 0 0)`          | Primary high-contrast typography                   |
| `--card`                 | `oklch(1 0 0)`              | `oklch(0.205 0 0)`          | Elevated surfaces, dialogs, cards                  |
| `--card-foreground`      | `oklch(0.145 0 0)`          | `oklch(0.985 0 0)`          | Card typography                                    |
| `--primary`              | `oklch(0.205 0 0)`          | `oklch(0.922 0 0)`          | Primary actions, CTA buttons, active sidebar nodes |
| `--primary-foreground`   | `oklch(0.985 0 0)`          | `oklch(0.205 0 0)`          | Typography on top of primary surfaces              |
| `--secondary`            | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          | Secondary buttons, subtle pills                    |
| `--secondary-foreground` | `oklch(0.205 0 0)`          | `oklch(0.985 0 0)`          | Typography on secondary elements                   |
| `--muted`                | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          | Disabled states, table headers, code blocks        |
| `--muted-foreground`     | `oklch(0.556 0 0)`          | `oklch(0.708 0 0)`          | Supporting captions, helper text, labels           |
| `--accent`               | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          | Hover backgrounds on interactive items             |
| `--accent-foreground`    | `oklch(0.205 0 0)`          | `oklch(0.985 0 0)`          | Foreground on hovered items                        |
| `--destructive`          | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | Irreversible actions, error alerts, failed badges  |
| `--border`               | `oklch(0.922 0 0)`          | `oklch(1 0 0 / 10%)`        | Borders on cards, inputs, separators               |
| `--input`                | `oklch(0.922 0 0)`          | `oklch(1 0 0 / 15%)`        | Form input field perimeter border                  |
| `--ring`                 | `oklch(0.708 0 0)`          | `oklch(0.556 0 0)`          | Accessible keyboard focus outline ring             |

### 4.2. Status Badge Specific Color Overrides (Semantic Standard)

- **Confirmed / Success:** `bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20`
- **Draft / In-Progress:** `bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20`
- **Pending / Scheduled:** `bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20`
- **Cancelled / Rejected / Danger:** `bg-destructive/10 text-destructive border-destructive/20`
- **Archived / Void / Neutral:** `bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20`

### 4.3. Typography

- **Font Sans:** `var(--font-sans)` (Geist Sans fallback to system sans-serif).
- **Font Mono:** `var(--font-geist-mono)` (Geist Mono for identifiers, session tokens, transaction codes).
- **Scale & Line Heights:**
  - `text-3xl font-bold tracking-tight`: Primary page titles (H1).
  - `text-2xl font-bold`: Sub-page headers and prominent section titles (H2).
  - `text-lg font-semibold`: Card titles and dialog headers (H3).
  - `text-sm font-medium`: Form field labels, table headers, interactive navigation items.
  - `text-sm text-muted-foreground`: Body descriptions, explanations, form help copy.
  - `text-xs text-muted-foreground`: Metadata, timestamps, footnote tags.

### 4.4. Radius & Elevation

- **Base Radius:** `--radius: 0.625rem` (10px).
- **Radius Scale:**
  - `rounded-sm`: Form controls, inner chip badges (`calc(var(--radius) * 0.6)` = 6px).
  - `rounded-md`: Dropdown menus, buttons, inputs (`calc(var(--radius) * 0.8)` = 8px).
  - `rounded-lg`: Modals, cards, popovers (`var(--radius)` = 10px).
  - `rounded-xl`: Sidebar containers, dashboard summary blocks (`calc(var(--radius) * 1.4)` = 14px).
  - `rounded-full`: Avatars, status indicator dots, pill badges.
- **Elevation / Shadows:**
  - Flat base: `border border-border bg-card`.
  - Default card: `shadow-sm`.
  - Interactive hover state: `hover:shadow-md transition-shadow duration-200`.
  - Popover / Dialog: `shadow-lg border border-border`.

---

## 5. Component Selection and Usage Rules

Use verified components from `@/components/ui/` and standard composite components.

### 5.1. Buttons (`@/components/ui/button`)

- **`default` (Primary):** Use for single primary page action (e.g., "Book Appointment", "Create Resource"). Limit to **one** per screen view.
- **`outline`:** Secondary actions, filter buttons, date range pickers.
- **`secondary`:** Tertiary neutral triggers inside dialog footers (e.g., "Cancel", "Back").
- **`ghost`:** Icon buttons (e.g., table row action triggers, sidebar expanders).
- **`destructive`:** Irreversible confirmations (e.g., "Delete Practitioner", "Cancel Appointment").

### 5.2. Form Inputs (`@/components/ui/input`, `textarea`, `switch`)

- **Standard Input Component:** Always use `<Input>` from `@/components/ui/input` for text, email, tel, password, date, search, and visible file fields instead of raw `<input>` elements. (Hidden file-picker triggers inside custom `<label>` buttons and native checkboxes are the only exceptions.)
- **Required Fields:** All forms must use `react-hook-form` paired with a `zod` schema validator via `@hookform/resolvers/zod`.
- **Field Placement:** Wrap inside `<div className="space-y-2">` containing `<label className="text-sm font-medium">`, `<Input />`, and conditional `<p className="text-xs text-destructive">{error.message}</p>`.
- **Password Input:** Must use `@/app/auth/_components/password-input` (which wraps `<Input>` from `@/components/ui/input` with a visibility toggle).
- **Search Inputs:** Must use `@/components/searchbar` (built with `<Input>` from `@/components/ui/input`) with client/URL-debounced parameter updates (`use-debounce`).

### 5.3. Tables (`@/components/ui/table`)

- Wrap tables in `<div className="w-full overflow-x-auto rounded-lg border border-border bg-card">`.
- Header rows (`TableHeader`): `bg-muted/50 text-xs font-semibold uppercase text-muted-foreground`.
- Cells (`TableCell`): `py-3.5 px-4 text-sm align-middle`.
- Loading State: Must use `Skeleton` table rows matching column counts. Do not use generic full-page spinners.

### 5.4. Dialogs & Alerts (`@/components/ui/dialog`)

- Confirmations must have clear title: `<DialogTitle>` (e.g., "Delete Practitioner?").
- Explicit explanation: `<DialogDescription>` detailing what data will be removed or altered.
- Footer alignment: `<DialogFooter className="gap-2 sm:gap-0">` with Cancel on left/top and Confirm on right/bottom.

### 5.5. Empty States

- Whenever lists, tables, or search filters yield 0 results:
  - Container: `flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 p-8 text-center`.
  - Icon: Centered muted icon (`h-10 w-10 text-muted-foreground/60 mb-3`).
  - Title: `text-lg font-semibold`.
  - Description: `text-sm text-muted-foreground max-w-sm mt-1`.
  - Action CTA: Primary or outline button to clear filter or create first record.

---

## 6. Interaction States and Behavior

### States:

- **Default:** Clean border, standard background.
- **Hover:** Subtle tint (`hover:bg-accent hover:text-accent-foreground`). No jerky transitions (`transition-colors duration-150`).
- **Focus Visible:** All focusable elements MUST trigger `outline-none ring-2 ring-ring ring-offset-2 ring-offset-background`.
- **Active / Pressed:** Subtle scale `active:scale-[0.98]` on buttons.
- **Disabled:** `disabled:pointer-events-none disabled:opacity-50 cursor-not-allowed`.
- **Loading:**
  - Submit buttons must set `disabled={loading}` and display `<Loader2 className="mr-2 h-4 w-4 animate-spin" />` while preserving button dimensions.

### Notification Pattern:

- Use Sonner (`import { toast } from "sonner"`).
  - Success: `toast.success("Practitioner created successfully.")`.
  - Failure: `toast.error("Unable to save changes. Please try again.")`.
  - Loading / Async: `toast.promise(...)` for multi-step mutations.

---

## 7. Content and Microcopy Guidance

- **Direct Action Verbs:** Labels must specify the direct object. Use "Save Practitioner", not "Save"; use "Cancel Appointment", not "Cancel".
- **Date & Time Formatting:**
  - Always use `@/util/formatter.ts`.
  - Date format: `MMM D, YYYY` (e.g., "Oct 22, 2026").
  - Time format: `h:mm A` (e.g., "2:30 PM").
  - Currency format: `formatPrice(amount)` -> `RM 150.00` (or configured currency).
- **Names:** Use `formatFullName(first, last, middle)` to prevent orphan spaces or null displays.
- **Error Messages:** State what failed, why, and what action to take:
  - _Prohibited:_ "An error occurred."
  - _Required:_ "Unable to load appointments. Please verify your connection and reload."

---

## 8. Accessibility Requirements

- **Standard:** WCAG 2.1 Level AA compliance across all workflows.
- **Color Contrast:** Minimum 4.5:1 ratio for normal body copy; minimum 3:1 for large headers and interactive borders.
- **Keyboard Navigation:**
  - All interactive elements must be focusable via `Tab` / `Shift+Tab`.
  - Modals and sheets must trap focus and release upon `Escape`.
  - Dropdown and popover menus must support `ArrowUp` / `ArrowDown` navigation.
- **Form Labels:** Every `<Input>` or `<Textarea>` must have an associated `<label>` with `htmlFor` or `aria-label`.
- **Screen Reader Announcements:** Dynamic content changes (realtime chat arrivals, toast alerts) must use `aria-live="polite"`.

---

## 9. Responsive Behavior

### Breakpoints:

- `sm`: `640px` (Compact mobile / small tablet)
- `md`: `768px` (Tablet / collapsed sidebar trigger)
- `lg`: `1024px` (Small desktop / expanded sidebar view)
- `xl`: `1280px` (Standard desktop workspace)
- `2xl`: `1536px` (Wide monitors)

### Responsive Rules:

- **Navigation:**
  - Desktop (`>= md`): Permanent vertical sidebar (`AppSidebar`).
  - Mobile (`< md`): Collapsed to off-canvas `Sheet` triggered via `SidebarTrigger` in top header bar.
- **Tables on Mobile:** Tables must scroll horizontally inside an overflow container or collapse into structured cards on screens `< sm`.
- **Form Actions:** Dialog action buttons stack vertically on mobile (`flex-col-reverse sm:flex-row`).
- **Touch Targets:** All interactive triggers on mobile must meet minimum `44x44px` bounding box.

---

## 10. Clinical & Realtime UI Patterns

### 10.1. Realtime 1-on-1 Inbox

- **Conversation List:** Left pane (30% desktop, full-width mobile) with avatar, client name, timestamp, and unread pill.
- **Active Thread Header:** Displays participant name, role badge (`PRACTITIONER` or `CLIENT`), and online/status indicator.
- **Message Bubbles:**
  - Sent by Current User: `bg-primary text-primary-foreground ml-auto rounded-2xl rounded-tr-sm`.
  - Received: `bg-muted text-foreground mr-auto rounded-2xl rounded-tl-sm`.
- **Message Input:** Sticky bottom bar with `autoFocus`, `Enter` to submit, `Shift+Enter` for multiline break.

### 10.2. In-Appointment WebRTC Voice Consultation

- **Call State Panel:** Dark-themed clinical enclosure (`bg-zinc-950 text-white rounded-2xl p-6`).
- **Active Indicators:**
  - Dynamic audio waveform or pulsing ring around avatar indicating active speaker.
  - Call timer showing elapsed session time versus booked duration.
- **Control Bar:** Floating dock at viewport bottom:
  - Microphone toggle (`Mute` / `Unmute` with state color).
  - Audio output device selector.
  - Prominent red "End Consultation" button (`bg-destructive hover:bg-destructive/90`).

---

## 11. Anti-Patterns and Prohibited Choices

- ❌ **NO Invented Palette Classes:** Never write `bg-blue-600`, `text-gray-900`, or arbitrary colors for standard surfaces. Use `bg-primary`, `text-foreground`, `bg-muted`, etc.
- ❌ **NO External Google Meet Links:** Do not render Google Meet buttons or URLs. Telehealth sessions use native in-app WebRTC call rooms.
- ❌ **NO Client Cross-Exposure:** Never present patient rosters or directory lookups to users authenticated as `CLIENT`.
- ❌ **NO Unhandled Empty States:** Never allow empty tables or search lists to render blank white voids.
- ❌ **NO Full-Screen Blocking Spinners:** Use component-level `<Skeleton />` loaders to prevent layout shifts.
- ❌ **NO Raw Object or JSON Dumps:** Never leave debug `<pre>{JSON.stringify(...)}</pre>` blocks in user routes.
- ❌ **NO Multi-Clickable Overlaps:** Card containers wrapping clickable links must not contain nested `<button>` or `<a>` tags without `e.stopPropagation()`.

---

## 12. Canonical Design References

- **Design System Style:** `radix-nova` base style (`components.json`).
- **Base Color Profile:** `neutral` CSS variables with custom OKLCH adjustments (`app/globals.css`).
- **Icon Set:** Lucide React (`lucide-react`).
- **Rich Text Standards:** Tiptap v3 with `@tailwindcss/typography` prose classes (`components/tiptap-editor/`).
- **Toast Notifications:** Sonner (`components/ui/sonner.tsx`).
- **Figma / Wireframe Reference:** [NEEDS TEAM INPUT]
- **Storybook URL:** [NEEDS TEAM INPUT]

---

## 13. Preflight Checklist Before Generating UI

Before submitting UI code, verify:

- [ ] Are all color classes using semantic tokens (`bg-card`, `text-foreground`, `border-border`)?
- [ ] Is form validation governed by a strict Zod schema matching database constraints?
- [ ] Does the page handle all 3 states: **Loading** (`Skeleton`), **Empty** (`EmptyState`), and **Error** (`destructive` alert)?
- [ ] Is keyboard focus visible and tested with `ring-ring`?
- [ ] Is responsive behavior verified at mobile (`< 640px`) and desktop (`> 1024px`)?
- [ ] Are all dates, currencies, and names routed through `@/util/formatter.ts`?
- [ ] Is role protection (`requireRole`) validated before rendering role-specific actions?

---

## 14. Final UI QA Checklist

- [ ] Dark mode toggle does not introduce unreadable text or invisible borders.
- [ ] Touch targets on mobile screens are at least `44x44px`.
- [ ] Dialogs close on `Escape` key and click-outside.
- [ ] Button spinners show during async mutation without altering button width.
- [ ] Destructive actions prompt for confirmation before mutating state.
- [ ] All table columns have fixed or proportional widths preventing horizontal layout breakages.
- [ ] Sonner toasts trigger upon mutation success and failure with clear corrective copy.

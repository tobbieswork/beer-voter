# 🏆 Golden Rules for AI Agents & Developers

This document serves as the mandatory engineering specification and best-practice standard for any AI Agent or developer contributing to the **Beer-Voter** codebase.

---

## 1. 🛡️ TypeScript & Type Safety Rules

### Rule 1.1: Absolute Zero Tolerance for `any`

- **Never** use `any` in any file (`: any`, `as any`, `<any>`).
- **Never** use `eslint-disable` comments for `@typescript-eslint/no-explicit-any`.
- All database models, API payloads, WebSocket frames, and state objects must use explicit types defined in:
  - Frontend: [`src/types/index.ts`](file:///Users/tobbiesng/Code/beer-voter/src/types/index.ts)
  - Backend DB: [`server/db/types.ts`](file:///Users/tobbiesng/Code/beer-voter/server/db/types.ts)
  - Backend Storage Adapter: [`server/db/adapters/StorageAdapter.ts`](file:///Users/tobbiesng/Code/beer-voter/server/db/adapters/StorageAdapter.ts)

### Rule 1.2: Never Disable Linter or Compiler Warnings

- **Prohibited**:
  ```ts
  // ❌ STRICTLY FORBIDDEN
  /* eslint-disable ... */
  // eslint-disable-next-line ...
  // @ts-ignore
  // @ts-nocheck
  // @ts-expect-error
  ```
- If ESLint or `tsc` reports an error or warning, **fix the underlying architectural cause**, do not suppress the diagnostic.

### Rule 1.3: No Dangerous Double Casts or Incomplete Assertions

- Avoid `as unknown as TargetType`. Create proper schema interfaces or union types that accurately reflect the data structure.
- Avoid casting partial objects into complete entities (e.g., `fields as DBUser`). If a record is being created or merged, use a dedicated `upsertUser(user: DBUser)` or explicit default field mappings.

---

## 2. ⚛️ React 19 Frontend Architecture Rules

### Rule 2.1: No Synchronous State Updates Inside `useEffect` (`react-hooks/set-state-in-effect`)

React 19’s compiler and ESLint rules strictly flag synchronous `setState` calls inside effects because they cause cascading renders and performance bottlenecks.

- **Derive State Instead of Syncing**:
  If a value can be computed from existing state, props, or URL parameters, compute it directly during rendering:

  ```tsx
  // ❌ BAD: Storing derived state in useState and setting it in useEffect
  const [showPinModal, setShowPinModal] = useState(false);
  useEffect(() => {
    setShowPinModal(currentEventData?.hasPin && !hasPinToken && !isCreator);
  }, [currentEventData, hasPinToken, isCreator]);

  // ✅ GOOD: Derive directly during render
  const showPinModal = Boolean(
    currentEventId && (needsPinModal || (isPinProtected && !hasPinToken && !isCreator))
  );
  ```

- **Initialize State with Computation Function**:
  If modal or component state depends on initial route parameters, initialize it with a function:
  ```tsx
  // ✅ GOOD: Initial state computed once on mount
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(() =>
    Boolean(currentEventId && !getInitialUser())
  );
  ```
- **Asynchronous Data Loading in Effects**:
  When fetching data inside `useEffect`, define an async loader inside the effect with a cancellation guard:
  ```tsx
  useEffect(() => {
    let isCancelled = false;
    const loadData = async () => {
      try {
        const response = await fetch('/api/endpoint');
        if (isCancelled) return;
        if (response.ok) {
          const data = await response.json();
          setData(data);
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
    return () => {
      isCancelled = true;
    };
  }, [dependency]);
  ```

### Rule 2.2: Craft Pollen Design System (Material Design 3) & Tokens

- **Authoritative Specification**: All UI implementations must strictly adhere to [`design.md`](file:///Users/tobbiesng/Code/beer-voter/design.md).
- **Design System**: **Craft Pollen** light theme featuring warm cream canvas (`#FFF8F6`), amber primary fill (`#A35700`), amber text (`#8E4A00`, class `text-gold-text`), and rounded pill architecture. Values and contrast rules are in `design.md` §1.
- **Styling Standards**:
  - Use Tailwind CSS v4 `@theme` design tokens defined in [`src/index.css`](file:///Users/tobbiesng/Code/beer-voter/src/index.css):
    - Colors: `bg-bg-primary`, `bg-bg-secondary`, `bg-bg-card`, `bg-bg-card-hover`, `bg-gold`, `text-gold`, `text-text-primary`, `text-text-secondary`, `border-glass`, etc.
    - Radii: `rounded-full`, `rounded-glass` (18px), `rounded-[24px]`.
    - Shadows: `shadow-glass`, `shadow-gold`.
  - **Shared Primitives**: Prefer using shared components in [`src/components/ui/`](file:///Users/tobbiesng/Code/beer-voter/src/components/ui) (`Button`, `Card`, `Modal`, `Badge`, `Chip`).
  - **Zero Tolerance for Color Drift**: Never use arbitrary hardcoded hex codes (`#xxxxxx`) in TSX, and avoid raw non-token Tailwind palettes (`stone-*`, `gray-*`, `amber-*`) in application components.

---

## 3. 🖥️ Backend Architecture & Express Rules

### Rule 3.1: Modular File Organization

Backend code is organized into modular directories under `server/`:

- [`server/index.ts`](file:///Users/tobbiesng/Code/beer-voter/server/index.ts): Express server bootstrapper, security middlewares (`helmet`, `rateLimit`, `cors`), WebSocket server init, and static asset fallback.
- [`server/routes/`](file:///Users/tobbiesng/Code/beer-voter/server/routes): Express REST route controllers (`auth.ts`, `events.ts`).
- [`server/db/`](file:///Users/tobbiesng/Code/beer-voter/server/db): In-memory cache layer, persistence mappers, and migration scripts.
- [`server/websocket/`](file:///Users/tobbiesng/Code/beer-voter/server/websocket): WebSocket connections and action handlers (`handlers.ts`, `server.ts`).
- [`server/utils/`](file:///Users/tobbiesng/Code/beer-voter/server/utils): JWT signing/verification (`jwt.ts`) and Google OAuth token verification (`auth.ts`).

### Rule 3.2: Dual-Mode Persistence & In-Memory Cache

- The backend uses an in-memory `cacheDB` front:
  - **Supabase**: If `SUPABASE_URL` and `SUPABASE_KEY` are provided, mutations persist to relational Supabase tables (`users`, `events`, `options`, `votes`, `comments`).
  - **Local File**: If running offline/standalone, mutations persist to `server/db.json`.
- Always use dedicated mutation functions (`insertEvent`, `insertOptions`, `upsertUser`, `updateUser`, `deleteVote`, etc.) from [`server/db/store.ts`](file:///Users/tobbiesng/Code/beer-voter/server/db/store.ts) to guarantee both memory cache and persistence stay synchronized.

### Rule 3.3: Top-Level Imports Only

- All `import` statements must remain at the very top of each file.
- Never place imports mid-file or at the bottom.
- Line 1 of [`server/index.ts`](file:///Users/tobbiesng/Code/beer-voter/server/index.ts) must retain `/* global process */` for environment variable recognition.

---

## 4. 🔄 Mandatory Verification Protocol

Before completing any task or opening a pull request, run the following commands **in strict sequential order**:

```bash
# 1. Check lint rules across both frontend and backend
npm run lint

# 2. Check TypeScript types (strict mode, noEmit)
npx tsc --noEmit

# 3. Check code formatting
npm run format:check
```

If formatting issues exist, auto-format using:

```bash
npm run format
```

Finally, verify production bundle compilation:

```bash
npm run build
```

**Quality Gate Requirement**:

- `npm run lint` must output 0 errors. Warnings are allowed only from the spec 003 UI guards (`no-alert`, `no-restricted-syntax`) while the migration runs, and their count must not go up: `npm run ui:audit` must pass. Every other warning must be fixed.
- `npx tsc --noEmit` must output no errors.
- `npm run format:check` must output `All matched files use Prettier code style!`.
- `npm run build` must succeed without warnings or chunk compilation errors.

# Frontend Issues Found

Static analysis of the frontend source. Issues are grouped by file. DO NOT fix without reviewing this list first.

---

## src/main.tsx

1. **No `React` import** (line 26) — JSX used without importing `React`. Relies entirely on the automatic JSX transform being configured in Vite/`tsconfig.json`. Silently breaks if that config changes.
2. **`.tsx` extension in import** (line 2) — `import App from './App.tsx'` includes the file extension. Non-standard; TypeScript expects extension-less imports.
3. **Broad error suppression** (lines 9-22) — The `unhandledrejection` handler suppresses errors via `String(event.reason)`. If `event.reason` is an `Error` object, `String()` may produce `"Error: ..."` or `"[object Object]"`, potentially missing intended matches or suppressing unrelated errors.

---

## src/App.tsx

4. **`useState` unused** (line 2) — imported but never used.
5. **`useEffect` unused** (line 2) — imported but never used.
6. **`SettingsManager` imported but unused** (line 12) — `SystemSettings` is used in routes instead.
7. **`location` variable unused** (line 70) — `useLocation()` called, result stored, but `location` is never read.
8. **Duplicate route** (lines 96-97) — Both `"/"` and `"/dashboard"` render `<Dashboard />`. `handleNavigate` maps `'dashboard'` to `""` (root), making `/dashboard` redundant.
9. **Import order** (lines 1-2) — `AuthProvider` imported before `React`; misleading given the class component below uses `React.Component`.
10. **Debug logs in production** (lines 72, 79, 91, 112) — Four `console.log` calls exposing auth state (`user`, `authenticated`, `loading`) on every render cycle.

---

## src/config/api.ts

11. **Dual export of `API_CONFIG`** (lines 51 & 198) — exported as both a named export and the default export. All consumers use the named import; the default export is redundant.
12. **Inconsistent env-var check order in `getWsUrl`** (lines 31-48) — checks `typeof window === 'undefined'` before `VITE_WS_URL`, causing early return that silently ignores the env override in SSR/test environments. `getBaseUrl()` does the correct order (env var first).
13. **`getAuthHeaders` exported but never directly imported** (line 144) — only used internally by `createFetchOptions`.
14. **`isValidAudioFile` exported but never directly imported** (line 165) — only used internally by `validateAudioFile`.
15. **`isValidFileSize` exported but never directly imported** (line 172) — only used internally by `validateAudioFile`.
16. **`FEATURES.ENABLE_MOCK_FALLBACK` never read** (line 128) — defined but no consumer reads it.
17. **`FEATURES.ENABLE_AUDIO_ANALYSIS` never read** (line 129) — defined but no consumer reads it.
18. **`ENDPOINTS.AUTH` entirely unused** (lines 58-63) — `apiService.ts` uses its own `API_ENDPOINTS` for all auth calls.
19. **`ENDPOINTS.USERS` entirely unused** (lines 84-89) — same issue.
20. **`ENDPOINTS.STREAMS` entirely unused** (lines 92-97) — same issue.
21. **`ENDPOINTS.ALERTS.CREATE/UPDATE/DELETE/ACKNOWLEDGE/RESOLVE` unused** (lines 68-73) — only `LIST` is consumed by `AlertManager.tsx`.
22. **`ENDPOINTS.AI.SEGMENTATION` and `ENDPOINTS.AI.AUDIO_PROCESS` unused** (lines 79-80) — no hook or component references them.

---

## src/context/AuthContext.tsx

23. **`signUp` never consumed** (line 96) — implemented and exposed via context but no component in the codebase calls `useAuth().signUp`. No registration UI exists.
24. **`refreshAuth` never consumed** (line 141) — implemented and exposed via context but no component calls it.
25. **Dead `localStorage` key** (line 133) — `localStorage.removeItem('mock_auth_enabled')` removes a key that is never set anywhere in the codebase. Leftover from removed mock-auth feature.
26. **Bug: failed sign-out leaves UI authenticated** (lines 126-139) — `setUser(null)` and `setAuthenticated(false)` are inside the `try` block after `await authService.logout()`. If the API call throws, both state resets are skipped and the user remains visually authenticated with a broken session. They should be unconditional or in `finally`.

---

## src/lib/supabase.ts

27. **Misleading filename** — Named `supabase.ts` but contains zero Supabase code. It is a plain REST API config and type definition file.
28. **Debug `console.log` in module scope** (lines 5-6) — Two logs fire on every page load in production, leaking the internal API URL.
29. **`WS_ENDPOINT` hardcoded** (line 77) — hardcoded to `ws://localhost:3002/audio/stream` with no env var support. Will always point to localhost in production.
30. **Mismatched API version on login** (line 12) — `auth.login` uses `/api/v2/auth/login` while every other auth endpoint uses the non-versioned `/api/auth/...` path.
31. **Redundant duplicate string values** (lines 26-27, 34-35, 42-43, 49-50, 59-60) — `users`, `alerts`, `keywords`, `streams`, and `settings` each define `list`/`create` (or `get`/`update`) keys with identical string values.
32. **`ai` endpoint group entirely unused** (lines 69-73) — `analyze`, `models`, `pipeline` are never referenced anywhere in the codebase.
33. **`LoginRequest` type dead** (lines 88-91) — defined and re-exported but never imported by any consumer.
34. **`AuthResponse` type misleading and dead** (lines 93-96) — never imported; does not match the actual backend response shape (real login uses `tokens.accessToken`, not a flat `token` field).
35. **`DashboardStats` type dead** (line 201) — defined and re-exported but never imported outside `apiService.ts`'s re-export block.

---

## src/lib/apiService.ts

36. **Bug: `WS_ENDPOINT` used but not imported — runtime ReferenceError** (line 360) — `WebSocketService.connect()` uses `WS_ENDPOINT` directly but the import on line 1 only pulls in `API_BASE_URL`, `API_ENDPOINTS`, and `ApiResponse`. Results in `ReferenceError: WS_ENDPOINT is not defined` at runtime whenever a WebSocket connection is attempted.
37. **Six service classes never consumed** (lines 219-421) — `AlertService`, `KeywordService`, `StreamService`, `DashboardService`, `SettingsService`, `UserService`, and `WebSocketService` are exported but no component or hook imports any of them. Only `authService` is ever imported.
38. **Seven singleton instances exported but unused** (lines 425-431) — `alertService`, `keywordService`, `streamService`, `dashboardService`, `settingsService`, `userService`, `wsService` are all instantiated and exported; none are imported anywhere.
39. **Duplicate user profile endpoints** (lines 165 & 347) — `AuthService.getProfile()` hits `/api/auth/profile` and `UserService.getUserProfile()` hits `/api/users/profile`. Two methods for fetching the same resource hitting different URLs.
40. **`AuthService.refreshToken()` never called** (line 189) — no component or context invokes it.
41. **`Function` type in event listener map** (line 355) — `Map<string, Set<Function>>` uses the banned broad `Function` type, bypassing all callback type checking.
42. **Dead re-exports** (lines 442-443) — `LoginRequest` and `AuthResponse` are re-exported but no file imports them from here.
43. **Duplicate interface definitions across codebase** — `SecurityAlert`, `SecurityKeyword`, and `AudioStream` are exported from `supabase.ts` and re-exported here, yet `AlertManager.tsx` (line 17), `KeywordManager.tsx` (line 18), and `StreamManager.tsx` (line 36) each define their own local copies instead of importing the shared types. Three parallel definitions per type.
44. **Two parallel endpoint systems** — `API_CONFIG.ENDPOINTS` in `config/api.ts` and `API_ENDPOINTS` in `supabase.ts` define overlapping routes with no single source of truth.

---

## src/components/LoginPage.tsx

45. **`Wifi`, `Zap`, `Video` imported but unused** (line 2) — imported from `lucide-react` but rendered nowhere.
46. **"Remember me" checkbox non-functional** (lines 329-336) — no `onChange` handler, no state binding. Purely decorative.
47. **"Contact your system administrator" button non-functional** (line 400) — no `onClick` handler. Clicking does nothing.
48. **Split auth responsibility** (lines 4 & 26) — `authService.sendLoginVerification` is called directly (bypassing the auth context) for step 1, while `signIn` from `useAuth()` is used for step 2. Step 1 loading/error state is managed locally, not in `AuthContext`.
49. **Debug log in production** (line 28) — `console.log('✅ Verification code sent successfully')` fires on every successful verification send.
50. **`err: any` unsafe type** (line 29) — bypasses TypeScript's error narrowing.

---

## src/components/Layout.tsx

51. **`useEffect` imported but unused** (line 1).
52. **`Eye`, `TrendingUp`, `Zap` imported but unused** (lines 17-19) — imported from `lucide-react` but rendered nowhere.
53. **Hardcoded `http://localhost:3002` URL** (line 135) — `fetchUserProfile` ignores `API_BASE_URL`/`API_CONFIG.BASE_URL`. Fails in any non-local environment.
54. **Direct `localStorage.getItem('token')` call** (line 134) — duplicates token management already in `TokenManager`, adding a third independent token read path.
55. **`userProfileData` typed as `any`** (line 41) — the `User` type is already defined and exported from `supabase.ts`.
56. **`onNavigate` prop type missing `'diarization'`** (line 32) — the union type excludes `'diarization'` but a nav item with that `id` exists at line 67.
57. **`as any` cast masking type error** (line 125) — `onNavigate?.(id as any)` suppresses the type mismatch from issue 56 and allows any arbitrary string to pass silently.
58. **"Alerts" sidebar button non-functional** (line 310) — no `onClick` handler in expanded sidebar.
59. **Bell icon button non-functional** (line 348) — no `onClick` handler in collapsed sidebar.
60. **"Edit Profile" button non-functional** (line 554) — no `onClick` handler in user profile modal.
61. **Layout bug: absolute dot without relative ancestor** (line 237) — the green status dot uses `absolute -top-1 -right-1` but its parent `div` (line 235) has no `relative` class; the dot renders relative to a higher ancestor.
62. **Duplicate icon for two nav items** (lines 69 & 76) — both `'diarization'` and `'user-management'` use the `Users` icon, making them visually indistinguishable in the sidebar.
63. **Hardcoded static alert badge** (line 85) — the alerts nav badge is hardcoded to `'4'` and never reflects the actual alert count.

---

## Summary

| Category | Count |
|---|---|
| Bugs (runtime errors / incorrect behaviour) | 13 (issues 26, 36, 46, 47, 61, 114, 137, 138, 144, 145, 165, 171, 172) |
| Non-functional UI (dead buttons/inputs/stubs) | 17 (issues 46, 47, 58, 59, 60, 117, 122, 123, 140, 141, 142, 143, 148, 149, 159, 178, 187) |
| Unused imports / missing imports (TS errors) | 15 (issues 4, 5, 6, 7, 13, 14, 15, 45, 51, 52, 86, 102, 155, 176, 181) |
| Dead code (unused exports, classes, instances) | 17 (issues 16-22, 23, 24, 37, 38, 39, 40, 42, 120, 149, 156) |
| Hardcoded values / config leaks | 12 (issues 28, 29, 30, 53, 63, 91, 97, 98, 109, 150, 151, 157) |
| Type safety issues | 13 (issues 34, 41, 50, 55, 57, 100, 137, 138, 139, 155, 174, 176, 182) |
| Duplicate / parallel systems | 8 (issues 11, 31, 43, 44, 118, 133, 163, 170) |
| Debug logs left in | 12 (issues 10, 28, 49, 65, 66, 95, 112, 113, 125, 173) |
| window.alert() used for UI feedback | 4 (issues 79, 122, 123, 124) |
| Misleading / fake metrics displayed | 6 (issues 63, 91, 97, 110, 154, 158) |
| Accessibility issues | 4 (issues 168, 169, 177, 179) |
| Fragile CSS / styling issues | 8 (issues 100, 160, 161, 162, 165, 166, 189, 190) |
| Code duplication (large-scale) | 2 (issues 188, copy-paste across components) |
| Security / auth logic issues | 3 (issues 80, 180, 186) |

*Last updated: 2026-03-05. Files analysed so far: main.tsx, App.tsx, config/api.ts, context/AuthContext.tsx, lib/supabase.ts, lib/apiService.ts, components/LoginPage.tsx, components/Layout.tsx, components/Dashboard.tsx, components/AdminDashboard.tsx, components/EnhancedAdminDashboard.tsx, components/LiveDashboard.tsx, components/AlertManager.tsx, components/UserManagement.tsx, components/LandingShowcase.tsx, components/AlertBanner.tsx, hooks/useAlerts.ts, components/VerificationScreen.tsx, components/PasswordResetScreen.tsx, components/TranscriptionDashboard.tsx, components/DiarizationDashboard.tsx, components/AudioVisualizer.tsx, components/StreamManager.tsx, components/KeywordManager.tsx*

---

## src/hooks/useAlerts.ts

170. **`Alert.severity` type is incompatible with `SecurityAlert.severity`** (line 7) — `Alert` defines severity as `'critical' | 'warning' | 'info'`. The backend and `AlertManager.tsx`'s `SecurityAlert` use `'low' | 'medium' | 'high' | 'critical'`. The two alert systems in the same app use completely different severity scales. `AlertBanner` receives `Alert[]` from this hook — a `severity: 'info'` alert renders as the same yellow urgent "WARNING" banner as `severity: 'warning'`.

171. **Bug: WebSocket reconnect timeout fires after component unmount** — The `useEffect` cleanup (lines 70-71) calls `wsRef.current.close()` and `clearTimeout(reconnectTimeoutRef.current)`. However, `ws.close()` triggers `onclose` asynchronously. Inside `onclose` (line 56), `reconnectTimeoutRef.current = setTimeout(connect, 5000)` is set — but this runs **after** the cleanup's `clearTimeout` has already been called. The new timer is never registered for cleanup. Five seconds after unmount, `connect` fires, creates a new WebSocket, and `setAlerts` is called on an unmounted component.

172. **Bug: Auto-dismiss `setTimeout` IDs are not tracked and cannot be cancelled** (lines 81-83) — The return value of `setTimeout(() => dismissAlert(...), dismissTime)` is discarded. If the component unmounts before a dismiss timer fires, the timer cannot be cleared. It will still fire post-unmount and call `setAlerts`. If a user manually dismisses an alert, the timer fires anyway and calls `dismissAlert` redundantly (no-op, but still wasted work).

173. **Three debug `console.log` calls left in production** (lines 23, 28, 54) — The WebSocket URL, successful connection, and disconnection messages log on every connect/reconnect cycle in production. Reconnects can be frequent (every 5s if the server is unavailable), flooding the browser console.

174. **`details?: any` unsafe type** (line 11) — Same pattern as issue #50. Alert details from the server are typed as `any`, bypassing all type checking on that field.

175. **Client-generated alert ID prevents server-side deduplication on reconnect** (line 37) — `id: \`alert-${Date.now()}-${Math.random()}\`` ignores any server-assigned alert ID that might be in the WebSocket payload. When the WebSocket reconnects, the server may replay recent alerts; each replay gets a brand-new client ID and is shown as a fresh alert, creating duplicates in the banner.

---

## src/components/VerificationScreen.tsx

176. **No `React` import but `React.ClipboardEvent` and `React.FormEvent` referenced** — Import on line 1 is `{ useState, useRef, KeyboardEvent }`. Lines 40 and 61 annotate parameters as `React.ClipboardEvent` and `React.FormEvent`, which reference the `React` namespace that is not in scope. This is a TypeScript compilation error, same as issue #155.

177. **Label text reads "Verify Password" instead of "Verify Code"** (line 110) — The `<label>` above the OTP digit inputs says "Verify Password". The screen is for entering an email verification code, not a password. This is incorrect copy.

178. **"Resend code" button has no `onClick` handler** (line 155) — The "Didn't receive the code? Resend code" button renders with styling but no `onClick`. Clicking does nothing. Same pattern as issues #47, #159.

179. **`animate-scale-in` is a non-standard Tailwind class** (line 72) — Same issue as #160. If the keyframe is absent from the global stylesheet, the entry animation does not play (or the element may start invisible if the keyframe defines `opacity: 0`).

---

## src/components/PasswordResetScreen.tsx

180. **Gmail-only restriction blocks all non-Gmail users from resetting their password** (line 23) — `if (!email.includes('@gmail.com'))` — identical to issues #29 and #80. Every corporate, government, university, and custom-domain email address is rejected with "Only Gmail addresses are allowed". The placeholder also hardcodes `"your.email@gmail.com"` (line 591). The check is trivially bypassed by any address containing the substring `@gmail.com` (e.g. `user@gmail.com.attacker.com`).

181. **No `React` import but `React.FormEvent` and `React.KeyboardEvent` referenced** — Import at line 1 is only `{ useState }`. Lines 21, 41, 68 (`e: React.FormEvent`) and line 130 (`e: React.KeyboardEvent<HTMLInputElement>`) reference the `React` namespace. TypeScript compilation error. Same as issues #155 and #176.

182. **`err: any` in three catch blocks** (lines 34, 61, 98) — All three async handlers use `catch (err: any)`. Unsafe type; same pattern as issue #50.

183. **OTP code inputs have no digit-only validation in `handleCodeChange`** (lines 115-128) — Unlike `VerificationScreen.tsx` which rejects non-digits via `!/^\d*$/.test(value)`, `handleCodeChange` here applies no character validation. Users can enter letters and symbols into the code boxes.

184. **OTP focus management uses `document.getElementById` instead of React refs** (lines 125, 132) — `document.getElementById(\`code-${index + 1}\`)` and `document.getElementById(\`code-${index - 1}\`)` bypass React's ref system. If multiple instances of this component exist on the page, the IDs would collide. `VerificationScreen.tsx` handles the identical pattern correctly with `useRef`; this component should do the same.

185. **`confirmPassword` field `minLength={6}` is inconsistent with the 8-character policy** (line 457) — The new password input uses `minLength={8}` (line 428) and JS validation requires `>= 8` characters (line 77). The confirm password field has `minLength={6}`, so the browser's built-in constraint validation accepts a 6-character confirmation before the JS comparison runs. Both fields should be `minLength={8}`.

186. **`resetToken` stores the raw 6-digit user-entered code instead of a server-returned token** (lines 54-57) — `authService.verifyResetToken(verificationCode)` is called and only `response.success` is checked. Any cryptographic reset token the server may return in `response.data` is silently discarded. The raw 6-digit code is stored as `resetToken` and later sent to `resetPassword` (line 96). If the backend issues a proper one-time token, it is being ignored.

187. **"Resend code" button in the code step has no `onClick` handler** (line 335) — Same pattern as issue #178. The code verification step also renders a "Resend code" button that does nothing when clicked.

188. **Massive JSX duplication across all four step branches** — The full-screen background decoration (three radial gradient `div`s, three floating blob `div`s, one SVG grid `div`, one floating particles `div`, and the card wrapper `div`) is copy-pasted near-identically across all four step renders (`'email'`, `'code'`, `'newPassword'`, `'success'`). This is ~80 lines of JSX repeated four times, making the file ~645 lines. The four copies differ only in SVG `pattern id` and minor colour variations.

189. **Non-standard Tailwind animation classes throughout all four steps** — `animate-float`, `animate-float-delayed`, `animate-float-slow`, `animate-fade-in-up`, `animate-scale-in`, `animate-shake`, `animate-bounce-gentle` appear across all steps. Same issue as #160. If keyframes are absent, step content may be permanently invisible or static.

190. **`bg-blue-400/8` and `bg-green-400/8` non-standard Tailwind opacity values** (lines 147, 224, 359, 514) — `8` is not in Tailwind's default opacity scale. Same issue as #162 — these classes are silently ignored by Tailwind's compiler.

---

## src/components/AlertManager.tsx

118. **`SecurityAlert` interface locally redefined** (lines 17-69) — Fourth copy of this type in the codebase (issues #43, #81, #84 document the same pattern). This version adds extra audit trail fields (`slaBreached`, `escalated`, `confirmed`, etc.) that are absent from the other copies, creating a permanent divergence.

119. **Empty `AlertManagerProps` interface** (lines 71-73) — `interface AlertManagerProps {}` has no members. The comment inside even notes the prop was removed. The interface serves no purpose and can be deleted.

120. **`getAlertStatus` is a trivial passthrough with no logic** (lines 85-87) — Returns `alert.status` unchanged every time. Called repeatedly instead of just accessing `alert.status` directly. Appears to be a vestigial function left over from when it computed something.

121. **`avgResponseTime` is permanently hardcoded to `0`** (line 273) — Declared as `const avgResponseTime = 0` with a comment saying "if available, otherwise 0". The "Avg Response" stat card always displays `"0m"` regardless of real data, presenting a fake metric as a KPI.

122. **Stub `handleEditAlert` shows `window.alert()` to the user** (lines 183-187) — The Edit button (Edit3 icon) is visible on every alert card. Clicking it calls `window.alert('Edit functionality will be implemented in the next phase')`. This is a production-visible TODO that explicitly tells users the feature is not built.

123. **`handleViewAlert` uses `window.alert()` for alert detail display** (lines 189-193) — Alert details (title, severity, description, source) are shown in a blocking `window.alert()` dialog. Content cannot be selected or copied, the call blocks the main thread, and it is inaccessible to screen readers. Should use an inline modal.

124. **`window.alert()` used for mutation error feedback** — `handleAcknowledgeAlert` (lines 146, 150) and `handleResolveAlert` (lines 175, 179) both call `window.alert()` on failure. Same issues as #79: blocks the UI, suppressible by browsers in iframes, inaccessible.

125. **Four debug `console.log` calls left in production** — Line 141 (`'Alert acknowledged successfully'`), line 170 (`'Alert resolved successfully'`), line 184 (`'Edit alert: <id>'`), and line 190 (`'View alert details: <id>'`) fire on every user action in production.

126. **Stray JavaScript comment renders as visible text in JSX** (line 335) — `<Download className="w-5 h-5" /> // Using RefreshCw icon temporarily or need to import Download`. In JSX text content `//` is not a comment — the full string `// Using RefreshCw icon temporarily or need to import Download` is rendered inside the "Export CSV" button and is visible to all users.

127. **`'false_positive'` status unhandled in `getStatusColor`** (lines 251-266) — The `SecurityAlert.status` union (line 24) includes `'false_positive'` but `getStatusColor` has no `case` for it. False-positive alerts fall through to the default grey style, indistinguishable from `'closed'` alerts.

128. **Status filter dropdown omits `'false_positive'`** (lines 433-439) — The filter `<select>` lists only `open`, `acknowledged`, `in_progress`, `resolved`, `closed`. Alerts with `status === 'false_positive'` can never be filtered to in the UI.

129. **Alert type filter dropdown omits `'manual_report'` and `'threat_intelligence'`** (lines 458-464) — The `alertType` union (line 21) includes both these values but they are absent from the filter `<select>`. Alerts of these types can never be filtered to.

130. **`handleExportAlerts` reuses the page-level `loading` state** (line 283) — Calling `setLoading(true)` triggers the early-return guard at line 275, which replaces the entire alert list with a full-page spinner for the duration of the export. Users cannot see their alerts while the CSV downloads. A separate `isExporting` state is needed.

131. **`handleExportAlerts` declared after an early `return`** (lines 275, 281) — The function is a `const` arrow function defined at line 281, after the `if (loading) return` on line 275. `const` declarations are not hoisted; in a future edit where any code before line 281 references this function, it would be `undefined` at that point. Poor code organisation that creates a latent risk.

132. **Direct `localStorage.getItem('token')` in four places** (lines 92, 131, 156, 284) — Bypasses `TokenManager`, adding more independent token-read paths. Same problem as issues #55 and #75.

---

## src/components/EnhancedAdminDashboard.tsx

84. **`User` interface locally redefined** (lines 10-20) — third copy of this type in the codebase (also in `supabase.ts` and `AdminDashboard.tsx`). This version omits the `'Locked'` status variant present in `supabase.ts`.
85. **`UserStats` interface locally redefined** (lines 22-27) — duplicated again, already defined identically inside `AdminDashboard.tsx`.
86. **11 unused lucide-react imports** (lines 3-7) — `Shield`, `Filter`, `UserPlus`, `MoreVertical`, `UserX`, `AlertCircle`, `Download`, `Upload`, `User`, `Calendar`, `Clock` are all imported but rendered nowhere in the JSX.
87. **`actionDropdown` state permanently dead** (line 62) — `const [actionDropdown, setActionDropdown]` is declared but `setActionDropdown` is never called. The table only has an Eye/view button; there is no dropdown at all in this component.
88. **Invite modal can never be opened** — `setShowInviteModal(true)` is never called anywhere. The only button in the header renders a `RefreshCw` with no `onClick`. `showInviteModal` stays `false` forever; the modal is unreachable.
89. **Invite modal form is completely non-functional** (lines 670-704) — the `<form>` has no `onSubmit` handler; the email `<input>` and role `<select>` have no `value` or `onChange` binding; the "Send Invite" submit button does nothing. A purely decorative form.
90. **Refresh button has no `onClick`** (line 244) — renders `<RefreshCw>` and the text "Refresh" but clicking does nothing.
91. **Hardcoded fake initial `SystemMetrics` state** (lines 46-53) — `cpuUsage: 45, memoryUsage: 68, activeStreams: 12, alertsToday: 8` are shown as real data on first render until the first fetch completes. Users see plausible-looking fake numbers.
92. **`setStats` called from two racing sources** — `fetchUsers` (lines 117-131) and `fetchSystemMetrics` (lines 184-189) both call `setStats` independently. They run concurrently; whichever resolves last silently overwrites the other's data.
93. **Polling interval coupled to filter-change `useEffect`** (line 74) — `fetchSystemMetrics` starts a 5-second `setInterval` inside the effect whose dependencies are `[searchTerm, roleFilter, statusFilter, currentPage]`. Every keystroke in the search box kills and recreates the polling interval, resetting the 5-second timer unnecessarily.
94. **Mixed hardcoded hosts** (lines 89 & 157) — `fetchUsers` uses `http://127.0.0.1:3002` while `fetchSystemMetrics` uses `http://localhost:3002`. Both bypass `API_BASE_URL`; the inconsistent hostnames can cause CORS differences in some environments.
95. **Debug `console.log` left in with explicit comment** (line 98) — `console.log('Fetched users data:', data); // Debug log`.
96. **Commented-out debug log not removed** (line 166) — `// console.log('System metrics:', result);`.
97. **Hardcoded stat labels** (lines 261, 278) — `"+12% this month"` and `"75% active"` are static strings embedded in the stats cards. They never reflect real data.
98. **"Last Admin Login: 2 hours ago" hardcoded** (line 391) — static string, never updates.
99. **"System Uptime: 99.9%" hardcoded** (line 395) — static string, never updates.
100. **`getStatusColor` output parsed to determine dot colour** (lines 495, 601) — `getStatusColor(user.status).includes('green')` and `.includes('red')` parse a CSS class string to decide which colour dot to render. If the CSS class names ever change, the dots silently break. The status string is already available directly.
101. **Search triggers API fetch on every keystroke — no debounce** (line 74 useEffect) — same pattern as issue #82.

---

## src/components/UserManagement.tsx

133. **`User` interface locally redefined** (lines 19-38) — Fifth copy of this type in the codebase (issues #43, #81, #84, #118 document prior instances). This version adds `userType` and `roleEntity` fields. The `role` field (`'Admin' | 'Analyst' | 'Viewer'`) and `userType` field (`'SystemAnalyst' | 'Viewer' | 'Admin' | 'SecurityOfficer' | 'SecurityAnalyst' | 'SecuritySupervisor'`) overlap with no defined mapping between them.

134. **Empty `UserManagementProps` interface** (line 40) — `interface UserManagementProps {}` has no members. Same dead-interface pattern as issues #72 and #119.

135. **Hardcoded `http://localhost:3002` URL** (line 86) — `fetchUsers` calls `'http://localhost:3002/api/direct/users-direct'` directly, bypassing `API_BASE_URL`. Fails in any non-local environment. Same issue as #53, #74, #94.

136. **Direct `localStorage.getItem('token')` call** (line 78) — Bypasses `TokenManager`, same issue as #55, #75, #132.

137. **Table row `key` uses non-existent property `user.id`** (line 562) — The `User` interface defines `userId` not `id`. Every row gets `key={undefined}`, breaking React's list reconciliation entirely. The same non-existent `id` is also rendered as "ID:" in the Department column (line 586) and in the View Details modal (line 964).

138. **Six properties rendered in JSX that do not exist on the `User` interface** — `user.location` (line 576), `user.department` (line 585), `user.accountAge` (line 588), `user.loginCount` (line 611), `user.joinDate` (lines 938, 968), and the snake_case `user.user_id`/`user.created_at` (line 972) are all absent from the `User` type definition. All render as `undefined` / blank at runtime. TypeScript should flag these as errors.

139. **`'Pending'` status referenced throughout but absent from the `User` type** — `getStatusIcon` handles `'Pending'` (line 194), the status filter dropdown offers `'Pending'` (line 536), and the "Pending Invites" stat card filters on `u.status === 'Pending'` (lines 473, 478). The `User.status` union is `'Active' | 'Inactive' | 'Suspended' | 'Locked'`. `'Pending'` never appears, so the count is always `0` and the filter never matches.

140. **`handleResendInvitation` is a non-functional stub** (lines 210-221) — Makes no real API call. Uses `await new Promise(resolve => setTimeout(resolve, 1500))` to fake a delay, then calls `alert()`. The invitation is never actually resent.

141. **`confirmDeleteUser` is a non-functional stub** (lines 228-243) — Makes no real API call (`setTimeout` simulation). The modal closes and the user appears deleted, but no backend deletion occurs. `fetchUsers()` is not called afterward, so the "deleted" user remains in the table. The UI lies about the outcome.

142. **`handleSaveEditUser` is a non-functional stub** (lines 245-263) — Makes no real API call. User data is never persisted to the backend. `fetchUsers()` is not called, so the table continues showing stale data. The UI lies about having saved changes.

143. **`handleSendInvitation` is a non-functional stub** (lines 369-396) — Makes no real API call. Logs the form data with `console.log` instead of sending it to the backend. No user is created. `alert()` is used for the success message.

144. **Bug: Edit form validation always fails due to `startDate` check** — `handleSaveEditUser` calls `validateForm()` (line 246). `validateForm` requires `newUserForm.startDate` to be non-empty and ≥ today (lines 319-323). `handleEditUser` pre-populates `startDate` as `''` (line 167). The edit modal renders no start date field. Result: **every edit attempt immediately fails validation on a field the user cannot see or fill in.**

145. **Bug: Edit form validation always fails due to username uniqueness check** — `validateForm` calls `isUsernameUnique(newUserForm.username)` (line 311). `handleEditUser` pre-populates `username` with the user's current username (line 162). `isUsernameUnique` checks if any existing user has that name — the current user does — so it returns `false`. The edit modal has no username field. Result: **every edit attempt also fails with "username already exists" for a field that is invisible.**

146. **`validateForm` and `isFormValid` duplicate the same validation logic** (lines 287-339) — Two nearly-identical functions verify the same constraints. `isFormValid` drives the submit button's disabled state; `validateForm` drives actual submission. Any divergence between them will cause the button to enable for a form that then rejects on submit, or vice versa.

147. **`isFormValid()` runs expensive uniqueness scans on every render** (line 884) — `isFormValid()` is called twice inline in JSX (in `disabled` and `className`). It calls `isEmailUnique` and `isUsernameUnique`, each iterating the entire `users` array. With many users, two full `.some()` scans run on every keystroke and re-render.

148. **Export button in the filter bar has no `onClick` handler** (line 539) — The "Export" button renders a `<Download />` icon and the text "Export" but has no `onClick`. Clicking does nothing.

149. **`handleViewUser` is dead code** (lines 154-157) — Defines a function that sets `selectedUser` and opens the view modal. The actual table button calls `handleViewDetails` (line 624), which does the identical thing. `handleViewUser` is never called.

150. **`"+17% this month"` hardcoded stat label** (line 442) — Static string in the "Total Users" card. Same issue as #97 — never reflects real data.

151. **"Last Admin Login: Oct 12, 2025" and "2 hours ago" fully hardcoded** (lines 491-494) — The entire stat card including the date is a static string baked into JSX. Same issue as #98.

152. **Avatar initials generated from `username` not `fullName`** (lines 570, 933) — `user.username.split(' ').map(n => n[0]).join('')`. Usernames are typically single words (e.g. `"johndoe"`), so splitting by space gives one element and the avatar always shows a single character. `user.fullName` should be used for multi-word initials.

153. **"Account Age" in View Details modal always displays `'N/A'`** (line 972) — `users.find(u => u.user_id === selectedUser.user_id)` uses snake_case `user_id` and `created_at` (not in the `User` interface; the interface uses camelCase `userId` / `createdAt`). The find always returns `undefined`, so the expression always evaluates to `'N/A'`.

154. **"Online in last 24h" subtitle is misleading** (line 464) — The "Active Users" stat card shows "Online in last 24h" as context, but the count is simply `u.status === 'Active'`. An `Active` status flag has no relation to recent login activity or timestamps.

---

## src/components/LandingShowcase.tsx

155. **`React.ReactNode` referenced without importing `React`** — `FeatureCardProps.icon` and `StatCardProps.icon` are typed as `React.ReactNode`, but the file only imports `{ useState, useEffect }` from `'react'`. The `React` namespace is not in scope. This should be a TypeScript error (`Cannot find name 'React'`). If the project builds without complaint, a loose tsconfig setting is masking it.

156. **`activeDemo` tab toggle has no effect on page content** — The header toggle switches `activeDemo` between `'dashboard'` and `'admin'` and changes the active button's style. However, no section of the page renders differently based on `activeDemo` — the hero, statistics, features, and CTA are always identical. The toggle is purely cosmetic.

157. **All statistics are hardcoded fake values** — `"12"` Active Cameras, `"99.9%"` System Uptime, `"47"` Events Today, `"3"` Active Alerts are static strings in JSX, never fetched from the backend. Same class of issue as #91, #97, #109, #121, #150, #151.

158. **`showStats` 500ms delay adds a layout shift for no reason** — `showStats` is set `true` after 500ms via `useEffect` solely to trigger a delayed appearance of the stats grid. Since all stats are hardcoded (issue #157), no async data is being awaited. The delay causes an unnecessary layout shift on every page load with zero benefit.

159. **"Explore Dashboard" CTA button has no `onClick` handler** — The primary call-to-action button at the bottom of the page does nothing when clicked. Same pattern as issues #47, #90, #117, #148.

160. **Non-standard Tailwind animation classes may silently fail or hide content** — `animate-fade-in-up`, `animate-scale-in`, `animate-float`, `animate-float-delayed`, `animate-float-slow` are not built-in Tailwind utilities. If their `@keyframes` definitions are absent from the global stylesheet, elements using `animate-fade-in-up` or `animate-scale-in` may be permanently invisible (if the keyframes start from `opacity: 0`) or simply not animate. There is no fallback.

161. **`gradient.replace('bg-gradient-to-r', 'bg-gradient-to-br')` fragile string manipulation** — Both `FeatureCard` and `StatCard` derive the icon's inner gradient class by string-replacing `'bg-gradient-to-r'` with `'bg-gradient-to-br'` on the `gradient` prop. If any caller passes a gradient that doesn't contain `'bg-gradient-to-r'` exactly (e.g. `'bg-gradient-to-b'`), the `replace` is a silent no-op and the icon gets the wrong gradient direction. A dedicated prop would be safer.

162. **`bg-violet-400/3` is not a valid Tailwind opacity modifier** — The third floating background element uses `bg-violet-400/3`. Tailwind's default opacity scale does not include `3`; the built-in values go `0, 5, 10, 25, 50, 75, 100`. Without a custom config entry or the arbitrary syntax `bg-violet-400/[3%]`, Tailwind's JIT compiler does not generate this class and it is silently ignored.

163. **Duplicate feature card themes** — Two of the six feature cards describe overlapping concepts: "Advanced Security" ("multi-layered security monitoring with real-time threat detection") and "Enhanced Security" ("two-factor authentication, encrypted communications, and advanced access controls"). The duplication suggests a copy-paste that was never differentiated.

---

## src/components/AlertBanner.tsx

164. **CSS injected via `<style>` tag inside render output** (lines 59-70) — A `<style>` block is embedded directly in JSX. Every mounted instance of `AlertBanner` inserts a style tag into the DOM, and React processes it on every render. The correct approach is a global stylesheet, Tailwind plugin, or CSS module. If multiple banners are shown simultaneously, duplicate `@keyframes` rules are injected per instance.

165. **`animate-pulse-subtle` keyframe conflicts with Tailwind's `translate-y-0` class** — The banner wrapper `div` applies Tailwind's `translate-y-0` class which compiles to `transform: translateY(0)`. The `pulse-subtle` keyframe also sets `transform: scale(1.02)`. CSS `transform` is not composable — the keyframe's declaration replaces the `translateY`, causing critical-severity banners to jump vertically as they pulse.

166. **`animate-bounce-subtle` silently depends on Tailwind's internal `bounce` keyframe** — The `.animate-bounce-subtle` rule sets `animation: bounce 1s infinite`, referencing the `bounce` identifier by name. This only works if Tailwind has injected `@keyframes bounce` into the global stylesheet before this `<style>` tag is parsed. The dependency is implicit and will silently break if Tailwind's keyframe injection is scoped, deferred, or renamed.

167. **Binary severity handling — non-critical severities are visually identical** — The component only distinguishes `severity === 'critical'` from everything else. `'low'`, `'medium'`, and `'high'` alerts all receive the same yellow/orange gradient with the same "WARNING" title and `<AlertTriangle>` icon. Users cannot distinguish a low-priority informational alert from a high-severity security warning without reading the full message text.

168. **Dismiss button has no accessible label** — The `<button>` on lines 50-55 contains only an `<X>` icon with no `aria-label`, `aria-describedby`, or visible text. Screen readers announce it as an unlabelled button with no indication it dismisses the alert.

169. **No `role="alert"` or `aria-live` region on the banner container** — Critical and warning security alerts rendered as banners are time-sensitive announcements. Without `role="alert"` or `aria-live="assertive"` on the container, assistive technologies will not interrupt their current reading queue to announce newly appeared alerts.

---

## src/components/LiveDashboard.tsx

102. **17 unused lucide-react imports** (lines 5-33) — `Pause`, `Volume2`, `Settings`, `CheckCircle`, `Hash`, `Camera`, `BarChart3`, `Radio`, `MicOff`, `Zap`, `Eye`, `Heart`, `Brain`, `Shield`, `Maximize2`, `TrendingUp`, `TrendingDown` are imported but rendered nowhere.
103. **`DetectionEvent` interface defined but never used** (lines 55-64) — no state, ref, prop, or function uses this type anywhere in the file.
104. **`onNavigate` prop accepted but never called** (line 91) — the component accepts `onNavigate?` but never invokes it. The prop union type is also missing `'transcription'` and `'diarization'` which exist as routes in `App.tsx`.
105. **`isConnected` state permanently stuck at `true`** (line 95) — `setIsConnected` is never called and `isConnected` is never referenced in the JSX. Completely dead state.
106. **`isSpeaking` state written but never read in JSX** (line 104) — `setIsSpeaking` is called inside the `requestAnimationFrame` loop at up to 60 times/second, but `isSpeaking` is never used in the render output. Causes up to 60 unnecessary re-renders per second.
107. **`audioData` state written but never read in JSX** (line 118) — `setAudioData(waveformData)` is called in the animation loop but `audioData` is never referenced in JSX. The canvas rendering calls `drawWaveform(waveformData)` directly with the local variable. Same 60 re-renders/second problem as issue #106.
108. **`streamQuality` is unmutable state with hardcoded mock values** (lines 125-129) — no setter is destructured (`const [streamQuality] = useState(...)`), so it can never change. `latency` and `packetLoss` fields are never rendered. Should be a `const` outside the component.
109. **`alerts` is unmutable state with a single hardcoded mock entry** (lines 131-143) — same pattern: no setter, static data presented as real live alerts. Should be a `const`.
110. **CPU and storage metrics are randomly simulated** (lines 163-164) — `Math.random() * 30 + 20` (CPU) and `Math.random() * 20 + 30` (storage) are labeled as real system metrics in the UI. Users see random numbers changing every 2 seconds.
111. **Memory and network also fall back to `Math.random()`** (lines 155-160) — when `performance.memory` or `navigator.connection` APIs are unavailable (most browsers block these), random values are displayed as real metrics.
112. **16+ debug `console.log` calls throughout the audio pipeline** (lines 259, 273, 279, 284, 293, 298, 304, 346, 368, 534, 595, 598, 602, 604, 608, 612) — emoji-prefixed logs fire in production on every start/stop/toggle action.
113. **Probabilistic `console.log` inside `drawWaveform`** (lines 449-451) — `if (Math.random() < 0.005)` fires approximately 18 times per minute during active streaming at 60fps.
114. **Bug: `drawWaveform` reads stale `frequencyPeaks` from closure** (lines 513-522) — `drawWaveform` captures `frequencyPeaks` from the render-time closure but is called inside the `requestAnimationFrame` loop started by `startAudioAnalysis`, which runs long after that closure was formed. The frequency bars drawn on canvas always reflect the `frequencyPeaks` value at the moment streaming started, not the live value being updated by `setFrequencyPeaks`.
115. **Silent empty `catch` block swallows MediaRecorder restart errors** (line 333) — `catch (e) { }` silently discards any error during recorder restart, making failures invisible.
116. **All System Health Indicators are hardcoded** (lines 1042-1058) — "AI Engine", "Database", "Stream API" are always green; "Cache" is always yellow. None are driven by real data.
117. **Refresh button has no `onClick`** (line 679) — renders `<RefreshCw>` and "Refresh" text but clicking does nothing.

---

## src/components/Dashboard.tsx

64. **`Users`, `AlertTriangle`, `Activity` imported but unused** (line 1) — imported from `lucide-react` but rendered nowhere. Only `CheckCircle` is used.
65. **Debug log on every render** (line 14) — `console.log('Dashboard rendering - User:', user, 'Loading:', loading)` fires on every render cycle in production, exposing auth state.
66. **Debug log on every admin load** (line 57) — `console.log('Rendering admin dashboard for user:', user.username)` fires every time an admin lands on the dashboard.
67. **Empty interface** (lines 6-8) — `DashboardProps` has no members. The destructure `{ }` on line 10 is noise.
68. **Redundant optional chaining after null guard** (lines 56, 65, 81) — `user` is already confirmed non-null by the `if (!user) return` guard on line 45. All subsequent `user?.role`, `user?.fullName`, `user?.username` uses are unnecessary.
69. **Non-admin roles get no usable UI** (line 75) — Analyst and Viewer roles receive only a "contact administrator" message. No functionality is exposed for these roles despite them existing in the type system and the nav items being visible.

---

## src/components/AdminDashboard.tsx

70. **Entire file is dead code — component never imported** — `AdminDashboard` is not imported by any file. `Dashboard.tsx` routes admin users to `EnhancedAdminDashboard` instead. This entire component and its `InviteUserModal` sub-component are unreachable.
71. **`Edit`, `AlertCircle`, `Download`, `Upload` imported but unused** (lines 4-5) — imported from `lucide-react` but rendered nowhere in the JSX.
72. **`onBack` prop declared but never used** (line 29) — `AdminDashboardProps` defines `onBack?: () => void`, it is accepted in the function signature but no back button is rendered and the prop is never called.
73. **`selectedUser` state permanently null** (line 47) — `setSelectedUser` is never called anywhere. The state is initialised to `null` and stays `null` for the entire lifetime of the component.
74. **Hardcoded `http://localhost:3002` in five places** (lines 66, 91, 114, 141, 610) — none use `API_BASE_URL` or `API_CONFIG.BASE_URL`. All five calls will fail in any non-local environment.
75. **Direct `localStorage.getItem('token')` in five places** (lines 57, 90, 113, 140, 609) — bypasses `TokenManager`, adding yet more parallel token read paths.
76. **Bug: role toggle only cycles between Admin and Viewer** (line 491) — `user.role === 'Admin' ? 'Viewer' : 'Admin'` cannot assign 'Analyst'. Worse, if an Analyst's action button is clicked, they get promoted to Admin (since they are not `'Admin'`, the else branch fires). The 'Analyst' role is effectively inaccessible from this UI.
77. **Bug: status toggle only cycles between Active and Inactive** (line 503) — `user.status === 'Active' ? 'Inactive' : 'Active'` cannot assign 'Suspended'. The status filter dropdown offers 'Suspended' as an option, and the `User` type includes it, but it can never be set via this component.
78. **Bug: user row status dot is always green** (line 446) — `bg-green-500` is hardcoded on the avatar dot for every row regardless of the user's actual status. Inactive and Suspended users appear to have a green active indicator.
79. **`window.confirm()` used for destructive action** (line 135) — blocks the main thread, is suppressed by some browsers in cross-origin iframes, and provides no accessible alternative.
80. **Gmail-only restriction in invite modal** (line 600) — `!email.includes('@gmail.com')` blocks all corporate, government, and other legitimate email domains. Also, the check is trivially bypassed by any address containing the substring `@gmail.com` (e.g. `x@gmail.com.evil.com`).
81. **`User` interface locally redefined** (lines 9-19) — duplicates the `User` type already exported from `supabase.ts` (issue #43 pattern). The two definitions are not identical: this local copy omits `avatarUrl` from supabase's definition and uses `'Suspended'` not `'Locked'` in the status union.
82. **Search triggers API call on every keystroke** (line 52) — `searchTerm` is a `useEffect` dependency with no debounce. Every character typed fires a new fetch request.
83. **Action dropdown has no click-outside handler** — once a `MoreVertical` dropdown is opened it remains visible until the user clicks another action or triggers a mutation. There is no `useEffect` blur/click-outside listener to dismiss it.

---

## src/components/TranscriptionDashboard.tsx

191. **Triple "Recording state" comment artifact** (lines 22-25) — The state block contains `// Recording state` written three times consecutively before the three recording-related `useState` declarations. This is not harmful but indicates the block was assembled by copy-pasting comment lines and was never cleaned up.

192. **`analyserRef` set up but its data is never consumed** — `audioContextRef` and `analyserRef` are created and connected in `startRecording` (`fftSize` set, source connected), but `.getFloatTimeDomainData()` / `.getByteFrequencyData()` are never called anywhere in the component. The visualizer reads from `streamAudioData` provided by `useAudioStream` instead. The entire local `AudioContext`/`AnalyserNode` pipeline is dead code.

193. **`AudioContext` (`audioContextRef`) is never closed** — `stopRecording` calls `mediaRecorder.stop()` but never calls `audioContextRef.current.close()`. The `useEffect` cleanup also does not close it. Every recording session leaks an `AudioContext` instance. Browsers impose a limit (typically 6) on open `AudioContext` instances per page; repeated start/stop cycles will eventually fail silently or throw `NotSupportedError`.

194. **`window.alert()` used for microphone permission error** (line 91) — If `navigator.mediaDevices.getUserMedia` is denied, the error handler calls `alert('Microphone access denied. Please allow microphone access to use recording features.')`. Blocks the main thread; inaccessible to screen readers; suppressed in some iframe contexts. Should display an inline error state.

195. **`window.alert()` used for transcription API failure** (line 155) — `catch` block calls `alert('Transcription failed. Please try again.')`. This duplicates the error state already rendered via `transcriptionError` at lines 395-415. The user sees two simultaneous error reports: a blocking dialog AND the inline error panel.

196. **Sentiment classification treats `'NEUTRAL'` as negative** (lines 185-191) — The sentiment renderer checks `sentiment === 'POSITIVE'` for a green smile and falls through to a red frown for everything else. `'NEUTRAL'` and `'NEGATIVE'` receive identical red-frown treatment, making neutral transcriptions appear threatening.

197. **`downloadTranscription` clicks a detached anchor element** (lines 221-228) — A new `<a>` element is created and `.click()` is called without ever appending it to `document.body`. Firefox requires the element to be in the DOM for the download to trigger. The pattern works in Chromium today but may silently fail cross-browser. Compare with `AlertManager.handleExportAlerts` which correctly calls `appendChild` / `removeChild`.

198. **Independent WebSocket connections per component instance** — `useAlerts()` and `useAudioStream()` are each instantiated within `TranscriptionDashboard`. Each hook opens its own WebSocket connection to the server. If multiple dashboard components are mounted simultaneously (e.g. in different tabs or during hot-reload), the server receives duplicate connection pairs. There is no shared connection or context provider.

---

## src/components/DiarizationDashboard.tsx

199. **Two silent empty `catch` blocks swallow all errors** (lines 111, 120) — `performDiarization` has `catch (error) { }` and `handleFileUpload` also has `catch (error) { }`. Any API failure, network error, or JSON parse error during diarization or file upload is silently discarded with no user feedback, no console warning, and no state update. Users see the loading spinner stop with no explanation.

200. **`analyserRef` set up but never consumed** — Same pattern as issue #192 in `TranscriptionDashboard`. `AudioContext` and `AnalyserNode` are created and connected in `startRecording`, but no code ever calls `.getFloatTimeDomainData()` or `.getByteFrequencyData()` on the analyser. The pipeline is dead code.

201. **`AudioContext` never closed** — Same resource leak as issue #193. `audioContextRef.current.close()` is never called in `stopRecording` or the cleanup `useEffect`. Repeated recording sessions accumulate unclosed `AudioContext` instances.

202. **`window.alert()` used for microphone permission error** (line 81) — Identical to issue #194 in `TranscriptionDashboard`. Blocks the main thread; inaccessible; suppressible.

203. **`getSpeakerColorHex` function defined but never called** (lines 48-56) — This function maps speaker indices to hex colour strings (e.g. `'#3B82F6'`). It is defined at the module level but never referenced in JSX or in any other function within the file. Dead code.

204. **Visual bug: dynamic Tailwind class construction makes all timeline segments transparent/invisible** (line 298) — Speaker timeline segments use `` `${getSpeakerColor(seg.speaker)}/80` `` to build a class like `'bg-blue-500/80'`. Because Tailwind's JIT compiler scans source for static class name strings, dynamically concatenated class names are not included in the generated stylesheet. Every timeline segment renders with no background colour — the entire timeline visualisation is invisible. This is the same class of bug as issue #162.

205. **`downloadDiarization` clicks a detached anchor** — Same pattern as issue #197. A `<a>` element is created and clicked without being appended to `document.body`, which may silently fail in Firefox.

206. **`parseInt(e.target.value)` with no NaN guard** — The speaker count `<input type="number">` change handler calls `diarizeAudio(parseInt(e.target.value))`. If the input is cleared, `parseInt('')` returns `NaN`. `NaN` is passed as the speaker count to the API call with no validation, potentially causing a backend error or unexpected behaviour.

---

## src/components/AudioVisualizer.tsx

207. **Dead `typeof` branch — `else` clause returning `0` is unreachable** — The canvas drawing loop checks `typeof audioData[i] === 'number' ? audioData[i] : 0`. Both `Float32Array` elements and plain `number[]` elements always satisfy `typeof x === 'number'`. The `: 0` fallback can never execute regardless of which type is passed.

208. **`<canvas>` element has no accessible alternative** — The canvas has no `aria-label`, `role="img"`, or visually-hidden caption describing its purpose. Screen readers encounter a completely opaque element. For a security monitoring tool, this means visually impaired operators cannot tell the audio waveform is present or what it represents.

209. **`useEffect` re-runs on every `audioData` reference change** — The effect that redraws the canvas lists `audioData` as a dependency. If the parent component passes a new array reference on every render (which is common when state is updated), the canvas is cleared and fully redrawn on every parent render cycle. The component relies entirely on parent memoisation (`useMemo`/`useCallback`) to avoid excessive redraws, but enforces no such contract.

---

## src/components/StreamManager.tsx

210. **13 unused lucide-react imports** (lines near the top) — `Pause`, `ArrowLeft`, `LogOut`, `Bell`, `Users`, `Activity`, `MoreHorizontal`, `ChevronDown`, `Filter`, `Volume2`, `Wifi`, `Server`, `MapPin` are all imported but never referenced in JSX or any function. This significantly inflates the bundle when tree-shaking is absent or misconfigured.

211. **`AudioStream` interface locally redefined** — Sixth copy of this type in the codebase. Previous copies are in `supabase.ts`, `AdminDashboard.tsx`, `EnhancedAdminDashboard.tsx`, `UserManagement.tsx` (as `User`), and `AlertManager.tsx`. The `metadata: { [key: string]: any }` index signature is an unsafe escape hatch.

212. **Hardcoded `http://127.0.0.1:3002` URL** (line 98) — `fetchStreams` ignores `API_BASE_URL` / `API_CONFIG.BASE_URL`. Fails in any non-local or production environment. Same issue as #53, #74, #94, #135.

213. **Direct `localStorage.getItem('token')`** (line 90) — Bypasses `TokenManager`. Same issue as #55, #75, #132, #136.

214. **`user` from `useAuth()` destructured but never referenced** — `const { user } = useAuth()` appears at the top of the component but `user` is not used anywhere in the JSX or any handler function.

215. **Refresh button has no `onClick` handler** (line 261) — The "Refresh" button renders a `<RefreshCw>` icon and text but has no `onClick`. Clicking does nothing. Same pattern as issues #90, #117.

216. **"Add Stream" button sets `showCreateModal` to `true` but no modal JSX exists** — `setShowCreateModal(true)` is called in the button's `onClick`, but no conditional render of a create-stream modal appears anywhere in the component's JSX. The state is set but nothing responds to it visually.

217. **All per-stream action buttons have no `onClick` handlers** — The Play/Stop toggle button, the Settings (gear) button, the Eye/View button, and the Delete (trash) button on each stream card are all rendered without any `onClick` prop. Clicking any stream action does nothing.

218. **`getStatusColor` handles `'connecting'` which is not in the `AudioStream.status` type union** — The function has a case for `'connecting'`, but the `status` field type is `'active' | 'inactive' | 'error'`. Additionally, `'reconnecting'` and `'maintenance'` have no case and fall through to the default grey, making them visually indistinguishable from `'inactive'`.

219. **`getQualityColor` function defined but never called** (lines 224-235) — Maps quality strings to CSS classes but is not referenced anywhere in the JSX or other functions. Dead code.

220. **`formatDate` function defined but never called** (lines 237-240) — Formats a date string but is not referenced anywhere. Dead code.

221. **"Stream Sources" stat card always equals "Total Streams"** — The card displays `rtspStreams + websocketStreams` which always equals `totalStreams` because every stream is either RTSP or WebSocket. The card is therefore always identical in value to the first stat card "Total Streams", providing zero additional information.

222. **Empty `StreamManagerProps` interface** — `interface StreamManagerProps {}` has no members. Same dead-interface pattern as issues #72, #119, #134.

223. **`Filter` icon imported but `getQualityColor` / `formatDate` are the dead functions** — Beyond issue #210's broader unused-import problem, the `Filter` icon specifically is imported and never used even though a filter UI section exists in the component (it uses a plain `<select>` with no icon).

---

## src/components/KeywordManager.tsx

224. **`SecurityKeyword` interface locally redefined** — Another local copy of the keyword type, adding `alertMetadata?: any` which is an unsafe escape hatch. The `alertMetadata` field exists nowhere else in the codebase, making it impossible for any backend response to ever populate it.

225. **Hardcoded `http://127.0.0.1:3002` URL** (line 80) — Same issue as #53, #74, #94, #135, #212.

226. **Direct `localStorage.getItem('token')`** (line 72) — Same issue as #55, #75, #132, #136, #213.

227. **`user` from `useAuth()` destructured but never referenced** — Same issue as #214 in `StreamManager`.

228. **Category filter dropdown options do not match `SecurityKeyword.category` type union** — The filter `<select>` offers `'Violence'`, `'Emergency'`, `'Security'`, `'General'` as options. The `SecurityKeyword.category` field is typed as `'threat_indicator' | 'sensitive_data' | 'compliance_violation' | 'behavioral_pattern' | 'system_command' | 'custom'`. None of the dropdown values match any valid category string. Selecting any category filter always returns an empty list regardless of what keywords exist in the database.

229. **"Add Keyword" button sets `showAddKeyword` to `true` but no modal JSX exists** — Same pattern as issue #216. `setShowAddKeyword(true)` is called but the component's JSX contains no conditional render for an add-keyword modal.

230. **Edit button calls `setSelectedKeyword` but no edit modal renders** — `setSelectedKeyword(keyword)` is called in the edit button's handler, but there is no modal or inline edit form that reads `selectedKeyword` to render. The state is set with no visual consequence.

231. **Power toggle button has no `onClick` handler** — The enable/disable toggle button on each keyword card is rendered without an `onClick` prop. Toggling keyword activation is impossible from this UI.

232. **Delete button has no `onClick` handler** — The delete icon button on each keyword card has no `onClick`. Keywords cannot be deleted from this component.

233. **Export button has no `onClick` handler** — The "Export" button in the filter bar has no `onClick`. Same pattern as issue #148.

234. **Division by zero: `Math.round((keywordStats.active / keywordStats.total) * 100)` when `total === 0`** — The "Active Rate" stat card computes this expression directly in JSX. When no keywords exist, `keywordStats.total` is `0`, producing `0 / 0 = NaN`. The card displays `"NaN%"` to the user.

235. **`keyword.category.replace('_', ' ')` only replaces the first underscore** — `String.prototype.replace` with a string argument replaces only the first occurrence. `'compliance_violation'` correctly becomes `'compliance violation'` in this case, but `'behavioral_pattern'` also works. However, the pattern is fragile: if a future category contains two underscores (e.g. `'system_admin_command'`), it would display as `'system admin_command'` with a residual underscore. A global replace (`/\_/g` or `replaceAll`) would be safer.

236. **`Filter` icon imported but never used in JSX** — `Filter` is imported from `lucide-react` but the component's search/filter area uses only text inputs and `<select>` dropdowns; the icon is never rendered.

237. **`'info'` severity keywords show an `AlertTriangle` icon instead of an informational icon** — The severity icon renderer only distinguishes `'critical'` (red `ShieldAlert`) from all other values. `'low'`, `'medium'`, and `'info'` severity keywords all receive the same orange `AlertTriangle` icon. An `Info` or `Bell` icon would be appropriate for non-urgent keywords and would help operators visually triage the keyword list.

---

## Summary Table

| Category | Issue Count | Example Issues |
|---|---|---|
| Dead / unused code (imports, functions, state, props) | 62 | #4–5, #13–17, #67, #71, #86–87, #103, #192, #200, #203, #207, #210, #219–220, #223, #236 |
| Non-functional UI (buttons/actions with no handler) | 31 | #47, #90, #117, #148, #159, #178, #187, #215–217, #229–233 |
| Hardcoded / fake data presented as real metrics | 22 | #91, #97–99, #109–110, #121, #150–151, #157, #231 |
| Type safety violations (`any`, missing types, wrong types) | 20 | #50, #137–138, #182, #211, #224 |
| Hardcoded URLs / `localStorage` token bypasses | 18 | #53, #74, #94, #132, #135–136, #212–213, #225–226 |
| Duplicate / locally redefined interfaces | 14 | #43, #81, #84, #118, #133, #211, #224 |
| Debug `console.log` calls in production | 14 | #10, #65–66, #95, #112–113, #125 |
| `window.alert()` used for UI feedback | 12 | #79, #122–124, #140–143, #194–195, #202 |
| Tailwind JIT class purging (dynamic class names, invalid opacity) | 10 | #162, #165, #189–190, #204 |
| Audio / WebSocket resource leaks | 8 | #172–173, #193, #198, #201 |
| Accessibility violations (no aria, no role, unlabelled buttons) | 8 | #168–169, #208 |
| Logic / computation bugs | 8 | #26, #76–78, #144–145, #234 |
| Non-standard Tailwind animation classes (may hide content) | 7 | #160, #189 |
| Stub implementations lying about success | 5 | #140–143, #197 |
| Severity / filter mismatch across components | 5 | #127–129, #167, #228 |
| Miscellaneous (CSS injection, fragile string ops, etc.) | 13 | #164, #161, #188, #235 |
| **TOTAL** | **237** | |

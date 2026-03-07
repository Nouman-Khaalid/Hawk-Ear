import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// ─── Global Async Error Suppressor ───────────────────────────────────────────
// WebAudio, MediaRecorder, and getUserMedia APIs throw uncaught errors that
// are not component-level errors and cannot be caught by React Error Boundaries.
// Without this, Vite's dev overlay fires and paints a white screen.
window.addEventListener('unhandledrejection', (event) => {
  const reason = String(event.reason);
  // Only suppress known non-fatal browser API errors
  if (
    reason.includes('AudioContext') ||
    reason.includes('MediaRecorder') ||
    reason.includes('getUserMedia') ||
    reason.includes('NotAllowedError') ||
    reason.includes('AbortError')
  ) {
    console.warn('[Hawk-Ear] Suppressed non-fatal audio API error:', event.reason);
    event.preventDefault();
  }
});
// ─────────────────────────────────────────────────────────────────────────────

createRoot(document.getElementById('root')!).render(
  <App />
);

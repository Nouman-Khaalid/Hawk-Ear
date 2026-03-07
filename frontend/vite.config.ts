import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    // Disable the Vite error overlay in dev mode.
    // Async errors from WebAudio / MediaRecorder APIs were causing the overlay
    // to show a blank white screen instead of letting the app handle them gracefully.
    hmr: {
      overlay: false,
    },
  },
});

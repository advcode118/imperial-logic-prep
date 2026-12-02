import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/imperial-logic-prep/',
  plugins: [react()],
});

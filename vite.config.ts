import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' để bản build tĩnh có thể đặt ở bất kỳ thư mục con nào.
export default defineConfig({
  plugins: [react()],
  base: './',
});

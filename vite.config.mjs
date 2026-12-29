import { defineConfig } from 'vite';

// Keep inline game styles intact during the static build; CSS minification
// currently rejects legacy declarations in the existing HTML source.
export default defineConfig({
  build: {
    cssMinify: false,
  },
  preview: {
    allowedHosts: true,
  },
});

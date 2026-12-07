import { defineConfig } from 'vite';

export default defineConfig({
  // 相对路径：既能部署在 <user>.github.io 根域，也能部署在 <user>.github.io/<repo>/ 子路径
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
  },
});

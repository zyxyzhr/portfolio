import { defineConfig } from 'vite';

export default defineConfig({
  // 相对路径：既能部署在 <user>.github.io 根域，也能部署在 <user>.github.io/<repo>/ 子路径
  base: './',
  server: {
    // 本地 npm run edit 时把编辑接口代理过来，dev 下也能边改边看
    proxy: {
      '/api': 'http://127.0.0.1:4180',
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
    rollupOptions: {
      // 两个入口：只读站 + 本地编辑器（编辑器在公网没有 /api/content，保存会失败）
      input: {
        main: 'index.html',
        edit: 'edit.html',
      },
    },
  },
});

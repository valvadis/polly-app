import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  input: 'src/main.ts',
  build: {
    target: 'es2020',
    // public/index.html loads the compiled modules from stable js/*.js paths.
    rolldownOptions: {
      preserveEntrySignatures: 'strict',
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: 'js/[name].js',
      },
    },
  },
  preview: { host: '127.0.0.1', port: 8000, strictPort: true },
});

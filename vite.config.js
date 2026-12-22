import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "npm run build:demo" gera uma página única com pacientes fictícios, sem banco de dados.
export default defineConfig(({ mode }) => mode === 'demo'
  ? { plugins: [react(), viteSingleFile()], base: './', define: { 'import.meta.env.VITE_DEMO': '"1"' }, build: { outDir: 'dist-demo' } }
  : { plugins: [react()], base: '/NutriQuali/' });

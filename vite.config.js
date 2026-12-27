import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "build:demo": página única de teste, vazia, que guarda os dados só no navegador.
// "build:amostra": a mesma página com pacientes fictícios, para testar as telas.
export default defineConfig(({ mode }) => mode === 'demo' || mode === 'amostra'
  ? { plugins: [react(), viteSingleFile()], base: './', define: { 'import.meta.env.VITE_DEMO': '"1"', 'import.meta.env.VITE_SAMPLE': mode === 'amostra' ? '"1"' : '"0"' }, build: { outDir: `dist-${mode}` } }
  : { plugins: [react()], base: '/NutriQuali/' });

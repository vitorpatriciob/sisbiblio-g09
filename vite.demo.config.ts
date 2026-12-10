import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({root:path.resolve('demo'),base:'./',plugins:[react()],server:{host:'127.0.0.1',port:5174},build:{outDir:path.resolve('docs'),emptyOutDir:true,sourcemap:false}});

import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        target: 'es2015',
        minify: 'oxc',
        emptyOutDir: true,
        lib: {
            entry: 'index.js',
            name: 'LaraDumpsBundle',
            formats: ['es', 'iife'],
            fileName: (format) => (format === 'es' ? 'laradumps.mjs' : 'laradumps.min.js'),
        },
        rollupOptions: {
            output: {
                exports: 'named',
            },
        },
    },
});

const esbuild = require('esbuild');

const commonConfig = {
    bundle: true,
    minify: false,
    sourcemap: true,
    target: ['chrome100'],
    loader: { '.ts': 'ts' },
};

async function build() {
    await Promise.all([
        esbuild.build({
            ...commonConfig,
            entryPoints: ['background.ts'],
            outfile: 'dist/background.js',
        }),
        esbuild.build({
            ...commonConfig,
            entryPoints: ['content_script.ts'],
            outfile: 'dist/content_script.js',
        }),
        esbuild.build({
            ...commonConfig,
            entryPoints: ['popup.ts'],
            outfile: 'dist/popup.js',
        }),
        esbuild.build({
            ...commonConfig,
            entryPoints: ['sidepanel.ts'],
            outfile: 'dist/sidepanel.js',
        }),
    ]);
    console.log('Build complete');
}

if (process.argv.includes('--watch')) {
    // Watch implementation optional for now, keeping simple
    console.log("Watch mode not implemented in simple script, use build");
}

build().catch(() => process.exit(1));

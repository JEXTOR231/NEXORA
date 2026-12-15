if(process.argv.includes('--nexora-setup'))await import('./setup.mjs')
else await import('./main.mjs')

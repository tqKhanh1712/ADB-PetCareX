// Rebuilds both databases from scratch: npm run setup
// WARNING: drops and recreates every PetCareX table in the configured databases.
const { spawn } = require('child_process');

const steps = [
    ['setup-tables.js'], ['setup-seed.js'], ['import.js'],
    ['setup-functions.js'], ['setup-procedures.js'], ['setup-procedures-extended.js'],
    ['setup-loyalty-sample.js', 'purchases'], ['setup-totals.js'], ['setup-triggers.js'],
    ['setup-loyalty-sample.js', 'reminders']
];

const run = (profile, [script, ...args]) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
        cwd: __dirname,
        env: { ...process.env, ENV_FILE: '', ENV_PROFILE: profile }
    });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => {
        if (code !== 0) return reject(new Error(`[${profile}] ${script} failed\n${output}`));
        console.log(`[${profile}] ${script} done`);
        resolve();
    });
});

async function setup(profile) {
    for (const step of steps) await run(profile, step);
    if (profile === 'index') await run(profile, ['setup-indexes.js']);
}

Promise.all(['non-index', 'index'].map(setup)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});

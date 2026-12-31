// Shared connection settings for every script in src/connect.
// Selects the env file with ENV_FILE, or ENV_PROFILE = index | non-index.
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mysql = require('mysql2');

const ROOT = path.join(__dirname, '..');

function resolveEnvPath({ ENV_FILE, ENV_PROFILE } = process.env) {
    if (ENV_FILE) return path.resolve(ROOT, ENV_FILE);
    if (ENV_PROFILE) return path.join(ROOT, `${ENV_PROFILE}.env`);
    return path.join(ROOT, '.env');
}

function connectionConfig(profile) {
    const envPath = resolveEnvPath(profile ? { ENV_PROFILE: profile } : process.env);
    if (!fs.existsSync(envPath)) {
        throw new Error(`Missing ${envPath}. Copy the matching *.env.example file first.`);
    }
    const env = dotenv.parse(fs.readFileSync(envPath));
    return {
        host: env.DB_HOST,
        port: Number(env.DB_PORT),
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_NAME,
        multipleStatements: true
    };
}

const createConnection = (profile) => mysql.createConnection(connectionConfig(profile));

module.exports = { connectionConfig, createConnection };

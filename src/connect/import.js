// Loads data.sql (SQL Server style, one INSERT per statement) into MySQL.
//   --file <path>   SQL file, default data.sql
//   --ignore-dup    keep existing rows when a key already exists
//   --fk-on         check foreign keys while loading
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { createConnection } = require('./lib/db');

const BATCH = 1000;
const argv = process.argv.slice(2);
const fileArg = argv.indexOf('--file');
const file = path.resolve(__dirname, fileArg === -1 ? 'data.sql' : argv[fileArg + 1]);
const ignoreDup = argv.includes('--ignore-dup');
const foreignKeys = argv.includes('--fk-on') ? 1 : 0;

// N'text' -> 'text'. The leading [(,\s] keeps strings that end in N intact.
const toMySql = (sql) => {
    const converted = sql.replace(/([(,\s])N'/g, "$1'");
    return ignoreDup ? converted.replace(/^\s*INSERT INTO/i, 'INSERT IGNORE INTO') : converted;
};

async function run() {
    const connection = createConnection();
    const db = connection.promise();
    let total = 0;
    try {
        // One connection, one transaction: a failed load leaves no partial data.
        await db.query(`SET FOREIGN_KEY_CHECKS = ${foreignKeys}`);
        await db.beginTransaction();

        let statement = '';
        let batch = [];
        const flush = async () => {
            if (batch.length) await db.query(batch.join('\n'));
            total += batch.length;
            batch = [];
        };
        const lines = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
        for await (const line of lines) {
            const text = line.trim();
            if (!text || text.startsWith('--')) continue;
            statement += `${line} `;
            if (!text.endsWith(';')) continue;
            batch.push(toMySql(statement));
            statement = '';
            if (batch.length >= BATCH) await flush();
        }
        await flush();
        await db.commit();
        console.log(`Imported ${total} statements from ${path.basename(file)}`);
    } catch (error) {
        await db.rollback().catch(() => {});
        console.error(`Import stopped: ${error.message}`);
        process.exitCode = 1;
    } finally {
        connection.end();
    }
}

run();

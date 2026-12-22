import {readFile} from 'node:fs/promises';

const path = new URL('../wrangler.jsonc',import.meta.url);
const root = JSON.parse(await readFile(path,'utf8'));
const staging = process.argv[2]==='staging';
const config = staging ? root.env.staging : root;
const database = config.d1_databases?.find(item=>item.binding==='DB');
const validDb = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const emptyDatabase = '00000000-0000-0000-0000-000000000000';
const issues = [];
if (!database || !validDb.test(database.database_id) || database.database_id===emptyDatabase) issues.push('Fyll inn database_id fra Cloudflare D1.');
if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(config.vars?.ACCESS_TEAM || '')) issues.push('Fyll inn ACCESS_TEAM fra Cloudflare Zero Trust.');
if (!/^[a-f0-9]{64}$/i.test(config.vars?.ACCESS_AUDIENCE || '')) issues.push('Fyll inn ACCESS_AUDIENCE fra Access-applikasjonen.');
const productionDatabase=root.d1_databases?.find(item=>item.binding==='DB');
if (staging && database?.database_id!==emptyDatabase && database?.database_id===productionDatabase?.database_id) {
  issues.push('Bruk en egen D1-database i prøvemiljøet.');
}
if (issues.length) {
  console.error((staging?'Cloudflare prøvemiljø':'Cloudflare produksjon')+'\n'+issues.join('\n')+'\nSe Cloudflare-oppsettet i README.md.');
  process.exitCode=1;
}

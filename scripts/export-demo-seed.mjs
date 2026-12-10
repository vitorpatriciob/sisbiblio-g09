import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {snapshot} from '../lib/library.ts';
const sqlite=new DatabaseSync(':memory:');
for(const file of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sqlite.exec(fs.readFileSync('drizzle/'+file,'utf8'));
function statement(query,params=[]){return{bind(...p){return statement(query,p)},async first(){return sqlite.prepare(query).get(...params)??null},async all(){return{results:sqlite.prepare(query).all(...params),success:true,meta:{changes:Number(sqlite.prepare('SELECT changes() n').get().n)}}},async run(){const r=sqlite.prepare(query).run(...params);return{results:[],success:true,meta:{changes:Number(r.changes)}}}}}
const db={prepare:statement,async batch(stmts){sqlite.exec('BEGIN');try{const results=[];for(const s of stmts)results.push(await s.all());sqlite.exec('COMMIT');return results}catch(e){sqlite.exec('ROLLBACK');throw e}}};
const data=await snapshot(db);
fs.mkdirSync('demo',{recursive:true});
fs.writeFileSync('demo/seed.ts','// Fictional example clients and contact data for the academic demonstration.\nexport const initialData = '+JSON.stringify(data,null,2)+';\n');
console.log('Demo seed:',data.works.length,'works,',data.clients.length,'example clients');sqlite.close();

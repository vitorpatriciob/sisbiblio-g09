import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {spawnSync,spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(root);
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<13)){
 console.error('O SisBiblio precisa de Node.js 22.13 ou mais recente. Instale a versão LTS em https://nodejs.org e tente novamente.');process.exit(1);
}
process.env.PATH=path.dirname(process.execPath)+path.delimiter+process.env.PATH;
function run(args){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',env:process.env});if(r.status!==0){console.error('Não foi possível preparar o SisBiblio. Confira a mensagem acima.');process.exit(r.status||1);}}
if(!existsSync('node_modules/vinext/package.json')){
 console.log('Instalando os componentes do sistema (necessário na primeira abertura)...');
 const npm=process.platform==='win32'?'npm.cmd':'npm';const result=spawnSync(npm,['run','install:ci'],{cwd:root,stdio:'inherit',shell:process.platform==='win32',env:process.env});
 if(result.status!==0)process.exit(result.status||1);
}
console.log('Preparando a aplicação...');
run(['scripts/run-framework.mjs','build']);
const config=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
const generatedDir=path.resolve('dist/server');
config.main=path.resolve(generatedDir,config.main);
if(config.assets?.directory)config.assets.directory=path.resolve(generatedDir,config.assets.directory);
for(const db of config.d1_databases??[]){db.migrations_dir=path.resolve('drizzle');db.migrations_table='sisbiblio_migrations';}
mkdirSync('.sites-runtime',{recursive:true});
const localConfig=path.resolve('.sites-runtime/local-wrangler.json');
writeFileSync(localConfig,JSON.stringify(config,null,2));
const state=process.env.SISBIBLIO_LOCAL_STATE||'.wrangler/state';
console.log('Conferindo o banco local...');
run(['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','migrations','apply','DB','--local','--config',localConfig,'--persist-to',state]);
if(process.argv.includes('--prepare-only')){console.log('Aplicação e banco preparados.');process.exit(0);}
console.log('\nSisBiblio: http://127.0.0.1:5173\nMantenha esta janela aberta enquanto usa o sistema.\n');
const server=spawn(process.execPath,['scripts/run-framework.mjs','dev','--port','5173'],{cwd:root,stdio:'inherit',env:process.env});
server.on('exit',code=>process.exit(code||0));

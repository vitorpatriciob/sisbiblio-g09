import {existsSync,mkdirSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {spawnSync,spawn} from 'node:child_process';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(root);
function supportsNode(version){
 const [major,minor]=version.trim().replace(/^v/,'').split('.').map(Number);
 return major>22||(major===22&&minor>=13);
}
if(!supportsNode(process.versions.node)){
 const executable=process.platform==='win32'?'node.exe':'node';
 const candidates=new Set([
  process.env.SISBIBLIO_NODE,
  path.join(homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','bin',executable),
  ...(process.env.PATH||'').split(path.delimiter).filter(Boolean).map(directory=>path.join(directory,executable)),
 ]);
 for(const candidate of candidates){
  if(!candidate||!existsSync(candidate)||path.resolve(candidate)===path.resolve(process.execPath))continue;
  const probe=spawnSync(candidate,['--version'],{encoding:'utf8',timeout:5000,windowsHide:true});
  if(probe.status!==0||!supportsNode(probe.stdout))continue;
  console.log(`Usando Node.js ${probe.stdout.trim()} para iniciar o SisBiblio.`);
  const result=spawnSync(candidate,process.argv.slice(1),{cwd:root,stdio:'inherit',env:process.env});
  if(result.error)console.error('Não foi possível iniciar o Node.js compatível:',result.error.message);
  process.exit(result.status??1);
 }
 console.error(`O Node.js instalado é ${process.versions.node}. A versão com SQLite precisa de Node.js 22.13 ou mais recente. Instale a versão LTS em https://nodejs.org e execute npm run local:db novamente.`);process.exit(1);
}
process.env.PATH=path.dirname(process.execPath)+path.delimiter+process.env.PATH;
function run(args){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',env:process.env});if(r.status!==0){console.error('Não foi possível preparar o SisBiblio. Confira a mensagem acima.');process.exit(r.status||1);}}
function findNpmCli(){
 const directories=[path.dirname(process.execPath),...(process.env.PATH||'').split(path.delimiter).filter(Boolean)];
 const candidates=[process.env.npm_execpath];
 for(const directory of directories){
  candidates.push(path.join(directory,'node_modules','npm','bin','npm-cli.js'));
  if(process.platform!=='win32'){
   const npm=path.join(directory,'npm');
   if(existsSync(npm))candidates.push(realpathSync(npm));
  }
 }
 return candidates.find(candidate=>candidate&&existsSync(candidate));
}
if(!existsSync('node_modules/vinext/package.json')){
 console.log('Instalando os componentes do sistema (necessário na primeira abertura)...');
 const npmCli=findNpmCli();
 if(!npmCli){console.error('Não foi possível encontrar o npm. Reinstale o Node.js com npm e tente novamente.');process.exit(1);}
 // Run npm with the selected Node, including when npm.cmd belongs to an older installation.
 run([npmCli,'run','install:ci']);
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

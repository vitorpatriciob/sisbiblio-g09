// Example records are application data, deliberately separate from schema migrations.
export async function seedLibrary(db: D1Database) {
 const seeded=await db.prepare("SELECT value FROM settings WHERE key='seeded'").first();
 if(seeded)return;
 const now=new Date();const ago=(days:number)=>new Date(now.getTime()-days*86400000).toISOString();
 const sql:D1PreparedStatement[]=[];
 const add=(query:string,values:unknown[])=>sql.push(db.prepare(query+" AND NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded')").bind(...values));
 const cpf=(base:string)=>{let s=base;for(let n=9;n<=10;n++){let sum=0;for(let i=0;i<n;i++)sum+=Number(s[i])*(n+1-i);s+=String((sum*10%11)%10);}return s;};
 const people=[['c-ana','Ana Carolina Silva','529982247','ana@exemplo.com','(61) 99123-0101'],['c-lucas','Lucas Almeida','111444777','lucas@exemplo.com','(61) 99234-0202'],['c-marina','Marina Costa','123456789','marina@exemplo.com','(61) 99345-0303'],['c-pedro','Pedro Oliveira','987654321','pedro@exemplo.com','(61) 99456-0404'],['c-beatriz','Beatriz Santos','321654987','beatriz@exemplo.com','(61) 99567-0505'],['c-rafael','Rafael Lima','456789123','rafael@exemplo.com','(61) 99678-0606']];
 people.forEach((p,i)=>add('INSERT OR IGNORE INTO clients (id,name,cpf,email,phone,created_at) SELECT ?,?,?,?,?,? WHERE 1=1',[p[0],p[1],cpf(p[2]),p[3],p[4],ago(20-i)]));
 const books=[
  ['w-dom','Dom Casmurro','Machado de Assis','livro','Literatura brasileira','#476a58',2],
  ['w-memorias','Memórias Póstumas de Brás Cubas','Machado de Assis','livro','Literatura brasileira','#aa6249',3],
  ['w-estrela','A Hora da Estrela','Clarice Lispector','livro','Literatura brasileira','#b79d58',2],
  ['w-capitaes','Capitães da Areia','Jorge Amado','livro','Literatura brasileira','#2b5367',2],
  ['w-alienista','O Alienista','Machado de Assis','livro','Literatura brasileira','#765968',3],
  ['w-cortico','O Cortiço','Aluísio Azevedo','livro','Literatura brasileira','#b27d47',2],
  ['w-ciencia','Ciência Hoje','Diversos autores','revista','Ciência','#5a7e84',1],
  ['w-leituras','Leituras & Ideias','Edição de exemplo','revista','Cultura','#637553',2],
 ] as const;
 books.forEach((b,i)=>{
  add('INSERT OR IGNORE INTO works (id,title,author,type,category,cover_color,description,created_at) SELECT ?,?,?,?,?,?,?,? WHERE 1=1',[b[0],b[1],b[2],b[3],b[4],b[5],'Registro de exemplo para explorar o acervo do SisBiblio.',ago(17-i)]);
  for(let n=1;n<=b[6];n++)add('INSERT OR IGNORE INTO items (id,work_id,code,created_at) SELECT ?,?,?,? WHERE 1=1',[`${b[0]}-${n}`,b[0],`${b[3]==='revista'?'REV':'LIV'}-${String(i+1).padStart(4,'0')}-${String(n).padStart(2,'0')}`,ago(17-i)]);
 });
 const lending=[['l-dom-1','c-ana','w-dom-1','w-dom',5],['l-dom-2','c-lucas','w-dom-2','w-dom',3],['l-ciencia','c-pedro','w-ciencia-1','w-ciencia',2],['l-memorias','c-beatriz','w-memorias-1','w-memorias',1]] as const;
 lending.forEach(l=>add('INSERT OR IGNORE INTO loans (id,client_id,item_id,work_id,borrowed_at) SELECT ?,?,?,?,? WHERE 1=1',[l[0],l[1],l[2],l[3],ago(l[4])]));
 add('INSERT OR IGNORE INTO reservations (id,client_id,work_id,status,created_at) SELECT ?,?,?,?,? WHERE 1=1',['r-dom','c-marina','w-dom','active',ago(1)]);
 add('INSERT OR IGNORE INTO reservations (id,client_id,work_id,status,created_at) SELECT ?,?,?,?,? WHERE 1=1',['r-ciencia','c-rafael','w-ciencia','active',ago(1)]);
 add('INSERT OR IGNORE INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE 1=1',['a-welcome','seed','Acervo de exemplo preparado para sua primeira visita.',ago(17)]);
 lending.forEach(l=>{const c=people.find(p=>p[0]===l[1])!;const w=books.find(b=>b[0]===l[3])!;add('INSERT OR IGNORE INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE 1=1',[`a-${l[0]}`,'createLoan',`${c[1]} retirou ${w[1]}.`,ago(l[4])]);});
 sql.push(db.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES ('seeded','demo-v1')"));
 await db.batch(sql);
}

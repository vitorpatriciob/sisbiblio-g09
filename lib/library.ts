import { seedLibrary } from './seed.ts';
import { ValidationError,parseClient,parseWork,integer,requiredText } from './validation.ts';

export class LibraryError extends Error { status:number; constructor(message:string,status=409){super(message);this.status=status;} }
function id(){return crypto.randomUUID();}
const timestamp=()=>new Date().toISOString();
function affected(result:D1Result){if(!result.meta.changes)throw new LibraryError('Não foi possível concluir. O registro pode ter sido alterado. Atualize a tela e tente novamente.');}
function key(value:unknown){return requiredText(value,'Identificador',100);}
const base={clients:'SELECT id,name,cpf,email,phone,archived,created_at AS createdAt FROM clients ORDER BY created_at DESC',works:'SELECT id,title,author,type,publisher,year,category,description,cover_color AS coverColor,archived,created_at AS createdAt FROM works ORDER BY created_at DESC',items:'SELECT id,work_id AS workId,code,removed_at AS removedAt,reason FROM items ORDER BY code',loans:'SELECT id,client_id AS clientId,item_id AS itemId,work_id AS workId,borrowed_at AS borrowedAt,returned_at AS returnedAt FROM loans ORDER BY borrowed_at DESC',reservations:'SELECT id,client_id AS clientId,work_id AS workId,status,created_at AS createdAt,closed_at AS closedAt FROM reservations ORDER BY created_at DESC',activity:'SELECT id,action,message,created_at AS createdAt FROM activity ORDER BY created_at DESC LIMIT 50'};
export async function snapshot(db:D1Database){
 await seedLibrary(db);
 const results=await db.batch(Object.values(base).map(q=>db.prepare(q)));
 const [cs,ws,is,ls,rs,as]=results.map(r=>r.results as Record<string,unknown>[]);
 const borrowed=new Set(ls.filter(l=>!l.returnedAt).map(l=>l.itemId));
 return {clients:cs.map(c=>({...c,archived:!!c.archived})),works:ws.map(w=>({...w,archived:!!w.archived,items:is.filter(i=>i.workId===w.id).map(i=>({id:i.id,code:i.code,status:i.removedAt?'removed':borrowed.has(i.id)?'loaned':'available',reason:i.reason}))})),loans:ls,reservations:rs,activity:as,demo:true};
}
export async function mutate(db:D1Database,action:string,p:Record<string,unknown>){
 await seedLibrary(db);const now=timestamp();
 const log=(message:string)=>db.prepare('INSERT INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE changes()>0').bind(id(),action,message,now);
 const find=async(table:'clients'|'works'|'items'|'loans'|'reservations',value:string)=>{const row=await db.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(value).first<Record<string,unknown>>();if(!row)throw new LibraryError('Registro não encontrado.',404);return row;};
 if(action==='createClient'||action==='updateClient'){
  const c=parseClient(p);const clientId=action==='createClient'?id():key(p.id);
  if(action==='updateClient')await find('clients',clientId);
  const duplicate=await db.prepare('SELECT id FROM clients WHERE cpf=? AND archived=0 AND id<>?').bind(c.cpf,clientId).first();if(duplicate)throw new LibraryError('Cliente já cadastrado com este CPF.');
  const statement=action==='createClient'?db.prepare('INSERT INTO clients (id,name,cpf,email,phone,created_at) VALUES (?,?,?,?,?,?)').bind(clientId,c.name,c.cpf,c.email,c.phone,now):db.prepare('UPDATE clients SET name=?,cpf=?,email=?,phone=? WHERE id=? AND archived=0').bind(c.name,c.cpf,c.email,c.phone,clientId);
  const r=await db.batch([statement,log(`${c.name}: cadastro ${action==='createClient'?'criado':'atualizado'}.`)]);affected(r[0]);return action==='createClient'?'Cliente cadastrado!':'Cliente atualizado!';
 }
 if(action==='deleteClient'){
  const clientId=key(p.id);const c=await find('clients',clientId);
  const active=await db.prepare("SELECT (SELECT count(*) FROM loans WHERE client_id=? AND returned_at IS NULL)+(SELECT count(*) FROM reservations WHERE client_id=? AND status='active') AS total").bind(clientId,clientId).first<{total:number}>();
  if(active?.total)throw new LibraryError('O cliente possui empréstimo ou reserva em aberto. Encerre as operações antes de excluir.');
  const r=await db.batch([db.prepare("UPDATE clients SET archived=1 WHERE id=? AND archived=0 AND NOT EXISTS (SELECT 1 FROM loans WHERE client_id=? AND returned_at IS NULL) AND NOT EXISTS (SELECT 1 FROM reservations WHERE client_id=? AND status='active')").bind(clientId,clientId,clientId),log(`${c.name}: cadastro excluído.`)]);affected(r[0]);return 'Cliente excluído!';
 }
 if(action==='createWork'||action==='updateWork'){
  const w=parseWork(p);const workId=action==='createWork'?id():key(p.id);
  const statements:D1PreparedStatement[]=[];
  if(action==='createWork'){
   const copies=integer(p.copies,'Quantidade de cópias',1,30);
   statements.push(db.prepare('INSERT INTO works (id,title,author,type,publisher,year,category,description,cover_color,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(workId,w.title,w.author,w.type,w.publisher,w.year,w.category,w.description,w.coverColor,now));
   for(let n=0;n<copies;n++)statements.push(newItem(db,workId,w.type,now));
  }else{await find('works',workId);statements.push(db.prepare('UPDATE works SET title=?,author=?,type=?,publisher=?,year=?,category=?,description=?,cover_color=? WHERE id=? AND archived=0').bind(w.title,w.author,w.type,w.publisher,w.year,w.category,w.description,w.coverColor,workId));}
  statements.push(log(`${w.title}: obra ${action==='createWork'?'cadastrada':'atualizada'}.`));
  const r=await db.batch(statements);affected(r[0]);return action==='createWork'?'Obra cadastrada!':'Obra atualizada!';
 }
 if(action==='addCopies'){
  const workId=key(p.workId);const quantity=integer(p.quantity,'Quantidade de cópias',1,30);const w=await find('works',workId);if(w.archived)throw new LibraryError('Esta obra foi excluída.');
  const r=await db.batch([...Array.from({length:quantity},()=>newItem(db,workId,String(w.type),now)),log(`${quantity} cópia(s) adicionada(s) a ${w.title}.`)]);affected(r[0]);return 'Cópias adicionadas ao acervo!';
 }
 if(action==='removeItem'){
  const itemId=key(p.itemId);if(p.reason!=='danificado'&&p.reason!=='obsoleto')throw new ValidationError('Informe se o item está danificado ou obsoleto.');const i=await find('items',itemId);
  const loan=await db.prepare('SELECT id FROM loans WHERE item_id=? AND returned_at IS NULL').bind(itemId).first();if(loan)throw new LibraryError('Item emprestado não pode ser removido.');
  const r=await db.batch([db.prepare('UPDATE items SET removed_at=?,reason=? WHERE id=? AND removed_at IS NULL AND NOT EXISTS (SELECT 1 FROM loans WHERE item_id=? AND returned_at IS NULL)').bind(now,p.reason,itemId,itemId),log(`${i.code}: cópia removida por estar ${p.reason}.`)]);affected(r[0]);return 'Item removido do acervo!';
 }
 if(action==='deleteWork'){
  const workId=key(p.id);const w=await find('works',workId);
  const active=await db.prepare("SELECT (SELECT count(*) FROM loans WHERE work_id=? AND returned_at IS NULL)+(SELECT count(*) FROM reservations WHERE work_id=? AND status='active') AS total").bind(workId,workId).first<{total:number}>();
  if(active?.total)throw new LibraryError('Esta obra possui empréstimos ou reservas ativos. Encerre as operações antes de excluir.');
  const r=await db.batch([db.prepare("UPDATE works SET archived=1 WHERE id=? AND archived=0 AND NOT EXISTS (SELECT 1 FROM loans WHERE work_id=? AND returned_at IS NULL) AND NOT EXISTS (SELECT 1 FROM reservations WHERE work_id=? AND status='active')").bind(workId,workId,workId),log(`${w.title}: obra excluída do acervo.`)]);affected(r[0]);return 'Obra excluída!';
 }
 if(action==='createLoan'){
  const clientId=key(p.clientId),itemId=key(p.itemId);const c=await find('clients',clientId),i=await find('items',itemId),w=await find('works',String(i.work_id));
  if(c.archived)throw new LibraryError('Cliente não encontrado.');if(i.removed_at||w.archived)throw new LibraryError('Este item não está disponível no acervo.');
  if(await db.prepare('SELECT id FROM loans WHERE item_id=? AND returned_at IS NULL').bind(itemId).first())throw new LibraryError('Item indisponível. Ele já possui um empréstimo em aberto.');
  const loanId=id();
  const r=await db.batch([
   db.prepare('INSERT INTO loans (id,client_id,item_id,work_id,borrowed_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM clients WHERE id=? AND archived=0) AND EXISTS (SELECT 1 FROM items i JOIN works w ON w.id=i.work_id WHERE i.id=? AND i.removed_at IS NULL AND w.archived=0) AND NOT EXISTS (SELECT 1 FROM loans WHERE item_id=? AND returned_at IS NULL)').bind(loanId,clientId,itemId,w.id,now,clientId,itemId,itemId),
   db.prepare("UPDATE reservations SET status='fulfilled',closed_at=? WHERE client_id=? AND work_id=? AND status='active' AND EXISTS (SELECT 1 FROM loans WHERE id=?)").bind(now,clientId,w.id,loanId),
   db.prepare('INSERT INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM loans WHERE id=?)').bind(id(),action,`${c.name} retirou ${w.title}.`,now,loanId),
  ]);affected(r[0]);return 'Empréstimo realizado! A reserva do cliente, se existente, foi encerrada.';
 }
 if(action==='returnLoan'){
  const loanId=key(p.loanId);const l=await find('loans',loanId);if(l.returned_at)throw new LibraryError('Este empréstimo já foi devolvido.');const w=await find('works',String(l.work_id));
  const r=await db.batch([db.prepare('UPDATE loans SET returned_at=? WHERE id=? AND returned_at IS NULL').bind(now,loanId),db.prepare('INSERT INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE changes()>0').bind(id(),action,`${w.title}: devolução registrada.`,now)]);affected(r[0]);return 'Devolução registrada! O item está disponível novamente.';
 }
 if(action==='createReservation'){
  const clientId=key(p.clientId),workId=key(p.workId);const c=await find('clients',clientId),w=await find('works',workId);if(c.archived||w.archived)throw new LibraryError('Cliente ou obra indisponível.');
  const available=await db.prepare('SELECT i.id FROM items i WHERE i.work_id=? AND i.removed_at IS NULL AND NOT EXISTS (SELECT 1 FROM loans l WHERE l.item_id=i.id AND l.returned_at IS NULL) LIMIT 1').bind(workId).first();
  if(available)throw new LibraryError('Há cópias disponíveis. Realize um empréstimo.');
  if(await db.prepare("SELECT id FROM reservations WHERE client_id=? AND work_id=? AND status='active'").bind(clientId,workId).first())throw new LibraryError('Este cliente já possui uma reserva para esta obra.');
  const reservationId=id();
  const r=await db.batch([db.prepare("INSERT INTO reservations (id,client_id,work_id,status,created_at) SELECT ?,?,?,'active',? WHERE EXISTS (SELECT 1 FROM clients WHERE id=? AND archived=0) AND EXISTS (SELECT 1 FROM works WHERE id=? AND archived=0) AND NOT EXISTS (SELECT 1 FROM items i WHERE i.work_id=? AND i.removed_at IS NULL AND NOT EXISTS (SELECT 1 FROM loans l WHERE l.item_id=i.id AND l.returned_at IS NULL))").bind(reservationId,clientId,workId,now,clientId,workId,workId),db.prepare('INSERT INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM reservations WHERE id=?)').bind(id(),action,`${c.name} reservou ${w.title}.`,now,reservationId)]);affected(r[0]);return 'Reserva registrada!';
 }
 if(action==='cancelReservation'){
  const reservationId=key(p.id);const rsv=await find('reservations',reservationId);if(rsv.status!=='active')throw new LibraryError('Esta reserva já foi encerrada.');const w=await find('works',String(rsv.work_id));
  const r=await db.batch([db.prepare("UPDATE reservations SET status='cancelled',closed_at=? WHERE id=? AND status='active'").bind(now,reservationId),db.prepare('INSERT INTO activity (id,action,message,created_at) SELECT ?,?,?,? WHERE changes()>0').bind(id(),action,`${w.title}: reserva cancelada.`,now)]);affected(r[0]);return 'Reserva cancelada!';
 }
 throw new ValidationError('Operação não reconhecida.');
}
function newItem(db:D1Database,workId:string,type:string,now:string){const itemId=id();const code=`${type==='revista'?'REV':'LIV'}-${itemId.slice(0,8).toUpperCase()}`;return db.prepare('INSERT INTO items (id,work_id,code,created_at) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM works WHERE id=? AND archived=0)').bind(itemId,workId,code,now,workId);}

import { getChatGPTUser } from '../../chatgpt-auth';
import { LibraryError,mutate,snapshot } from '../../../lib/library';
import { ValidationError } from '../../../lib/validation';
import { env } from 'cloudflare:workers';
export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function failure(error:unknown){
 if(error instanceof ValidationError)return json({error:error.message},400);
 if(error instanceof LibraryError)return json({error:error.message},error.status);
 const detail=error instanceof Error?error.message:'';
 if(/UNIQUE constraint failed.*clients/i.test(detail))return json({error:'Cliente já cadastrado com este CPF.'},409);
 if(/UNIQUE constraint failed.*loans/i.test(detail))return json({error:'O item já está emprestado. Atualize a tela.'},409);
 if(/UNIQUE constraint failed.*reservations/i.test(detail))return json({error:'Este cliente já possui uma reserva ativa para esta obra.'},409);
 console.error('Library operation failed',detail);
 return json({error:'Não foi possível concluir a operação. Tente novamente em instantes.'},500);
}
export async function GET(){if(!await getChatGPTUser())return json({error:'Entre na biblioteca para continuar.'},401);try{if(!env.DB)throw new Error('Database unavailable');return json(await snapshot(env.DB));}catch(error){return failure(error);}}
export async function POST(request:Request){
 if(!await getChatGPTUser())return json({error:'Entre na biblioteca para continuar.'},401);
 const origin=request.headers.get('origin');
 if(origin){let sameOrigin=false;try{sameOrigin=new URL(origin).origin===new URL(request.url).origin;}catch{}if(!sameOrigin)return json({error:'Origem da solicitação inválida.'},403);}
 if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Envie os dados no formato JSON.'},415);
 try{
  const raw=await request.text();if(raw.length>20000)return json({error:'Os dados enviados excedem o limite permitido.'},413);
  const body=JSON.parse(raw);if(!body||typeof body!=='object'||typeof body.action!=='string'||!body.payload||Array.isArray(body.payload)||typeof body.payload!=='object')return json({error:'Dados da operação inválidos.'},400);
  if(!env.DB)throw new Error('Database unavailable');const message=await mutate(env.DB,body.action,body.payload);return json({message,data:await snapshot(env.DB)});
 }catch(error){if(error instanceof SyntaxError)return json({error:'Dados inválidos.'},400);return failure(error);}
}

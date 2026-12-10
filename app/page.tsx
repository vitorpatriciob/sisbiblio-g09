import SisBiblio from './sisbiblio';
import { getChatGPTUser, chatGPTSignInPath } from './chatgpt-auth';
export const dynamic = 'force-dynamic';
export default async function Home() {
 const user = await getChatGPTUser();
 if (user) return <SisBiblio user={{displayName:user.displayName,email:user.email}} />;
 return <main style={{minHeight:'100dvh',background:'#153f35',display:'grid',placeItems:'center',padding:28,color:'#fff',fontFamily:'Arial,sans-serif'}}>
  <section style={{width:'min(100%,510px)',padding:'50px 42px',border:'1px solid #ffffff25',borderRadius:24,background:'#ffffff08'}}>
   <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#e3b486" strokeWidth="1.6"><path d="M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/></svg>
   <p style={{fontSize:18,letterSpacing:'.02em',marginTop:18}}>SisBiblio</p>
   <h1 style={{fontSize:'clamp(32px,5vw,44px)',lineHeight:1.12,letterSpacing:'-.035em',margin:'26px 0 18px'}}>Sua biblioteca,<br/>bem cuidada.</h1>
   <p style={{color:'#c5d7ce',fontSize:17,lineHeight:1.65,marginBottom:32}}>Um lugar para organizar histórias, acompanhar empréstimos e cuidar de quem lê.</p>
   <a href={chatGPTSignInPath('/')} target="_top" style={{display:'block',background:'#e8b78d',color:'#153f35',padding:'17px 20px',borderRadius:12,fontWeight:700,textDecoration:'none',textAlign:'center'}}>Entrar na biblioteca</a>
   <p style={{marginTop:22,fontSize:14,color:'#b8cfc3'}}>Acesso privado para gerenciar sua biblioteca.</p>
  </section>
 </main>;
}

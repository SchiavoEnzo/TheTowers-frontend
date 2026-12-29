import { readFileSync } from 'node:fs';
import { skills } from '../ui/components/character.js';
export const owner = '6af763cd4c6addf536908684', agentId='111111111111111111111111', campaignId='222222222222222222222222', worldId='333333333333333333333333';
const base = JSON.parse(readFileSync(new URL('../examples/agent.json',import.meta.url)));
base.caractheristics.name='Agente de demonstração';base.caractheristics['player-name']='Operador de teste';base.class='Classe autoral';
Object.assign(base.atributes,{pv:34,'current-pv':28,defense:12,'current-defense':12,shield:21,'current-shield':21,sanity:24,'current-sanity':20,dp:48,'current-dp':42,ammo:12,'current-ammo':0});
const catalog = {classes:[],abilities:[],powerMilestones:[],rates:{lifePerLevel:2,defensePerLevel:1,lifePerNexStep:4,sanityPerNexStep:3,nexStep:5}};
const known = (id,kind,title,startYear,endYear)=>({_id:id,revision:1,owner,data:{kind,title,worldId,fictionalDate:String(startYear),fictionalEndDate:endYear===null?'':String(endYear),summary:'Registro criado exclusivamente para validar a interface.'},timeline:{hasDate:true,startYear,endYear,startLabel:String(startYear),endLabel:endYear===null?'':String(endYear),orderYear:startYear,openStart:false,openEnd:kind==='period'&&endYear===null,approximate:false}});
export async function installFixtures(context) {
 const state={account:'admin',requests:[],agent:{_id:agentId,kind:'agents',owner,revision:2,data:structuredClone(base)},ability:null,conflict:false};
 const timeline=[known('444444444444444444444444','period','Período de demonstração',100,300),known('555555555555555555555555','event','Acontecimento de demonstração',175,null),known('666666666666666666666666','period','Período em aberto',300,null)];
 const entities=[{_id:worldId,revision:1,data:{kind:'world',title:'Ária',summary:'Mundo do universo The Towers.'}},...timeline];
 const campaign={_id:campaignId,owner,kind:'campaigns',revision:1,data:{name:'Campanha de demonstração',desc:'Uma mesa fictícia para validar a interface.',dificulty:{level:'Normal','rolling-minimum-level':1,'rolling-level-cap':20},users:[agentId],enemies:[],locals:[],start:'2026-01-01T18:00:00Z',end:'2026-01-02T18:00:00Z'}};
 const character={user:owner,agent:agentId,name:base.caractheristics.name,hp:28,maxHp:34,sanity:20,maxSanity:24,energy:42,maxEnergy:48,defense:12,armor:21,level:1,xp:0,inventory:[],abilities:[],effects:[],attributes:base.habilities.main,naturals:base.habilities.naturals,skills:{fight:5}};
 const game={_id:'777777777777777777777777',owner,user:owner,ownAgent:agentId,version:1,name:'História de demonstração',description:'Cenário fictício para validação visual.',provider:'mock',canManage:true,paused:true,settings:{mode:'solo',maxPlayers:7,setting:'Local de teste',monthlyBudgetUsd:3},characters:[character],events:[{_id:'evt-1',type:'narration',text:'O arquivo registra as escolhas do grupo.',created:new Date('2026-01-01').toISOString(),round:1}],round:{number:1,status:'open',submitted:[],expected:[owner],ready:false,deadline:null},world:{chapter:1,arc:1,location:'Local de demonstração',objective:'Explorar uma decisão compartilhada.',quests:[],nextActions:[],npcs:[],locations:[],pendingChecks:[]},snapshots:[]};
 await context.route('**/api/**',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname.slice(5),method=request.method();let body;try{body=request.postDataJSON()}catch{}
  state.requests.push({path,method,body,headers:request.headers(),search:url.search});
  const reply=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(path==='auth/login'){state.account=body.email.startsWith('reader')?'reader':'admin';return reply({token:'ui-test-only'})}
  if(path==='auth/logout')return route.fulfill({status:204});
  if(path==='profile')return reply({_id:owner,email:'ui@example.invalid',profile:{name:'Operador de teste',image:null},capabilities:state.account==='admin'?['aria:admin']:[]});
  if(path.startsWith('aria/')&&state.account!=='admin')return reply({error:'Arquivo indisponível'},404);
  if(path==='agents'&&method==='POST'){state.agent={...state.agent,data:body};return reply(state.agent)}
  if(path===`agents/${agentId}`&&method==='PUT'){
    if(state.conflict){state.conflict=false;return reply({error:'O registro mudou em outra sessão.'},412)}
    state.agent={...state.agent,data:body,revision:state.agent.revision+1};return reply(state.agent)
  }
  if(path===`agents/${agentId}`)return reply(state.agent);
  if(path==='agents')return reply([state.agent]);
  if(path==='agent-progression')return reply(catalog);
  if(path==='agent-classes')return reply({classes:[],skillKeys:skills.map(([key])=>key)});
  if(path==='agent-origins')return reply({origins:[]});
  if(path==='homebrews'&&method==='POST'){state.ability={_id:'888888888888888888888888',owner,revision:1,kind:'homebrews',data:body};return reply(state.ability)}
  if(path.startsWith('homebrews/'))return reply(state.ability);
  if(path==='homebrews'||path==='objects'||path==='money'||path==='threats')return reply([]);
  if(path==='public')return reply([{_id:'999999999999999999999999',kind:'objects',visibility:'public',data:{name:'Objeto de demonstração',category:'item'}}]);
  if(path==='campaigns')return reply([campaign]);
  if(path===`campaigns/${campaignId}`)return reply(campaign);
  if(path===`campaigns/${campaignId}/agents`)return reply([state.agent]);
  if(path===`campaigns/${campaignId}/members`)return reply([]);
  if(path===`campaigns/${campaignId}/rolls`)return reply([]);
  if(path==='architect/connection')return reply({enabled:false,connected:false,canDisconnect:false});
  if(path===`architect/${game._id}/chat`){game.events.push({_id:'chat-1',type:'chat',text:body.text,user:owner,created:new Date().toISOString(),round:1});return reply({ok:true})}
  if(path===`architect/${game._id}/usage`)return reply({provider:'mock',globalSpentUsd:0,globalReservedUsd:0,monthlyLimitUsd:10,campaignSpentUsd:0,campaignReservedUsd:0,fiveHours:{calls:0,input:0,output:0},sevenDays:{calls:0,cached:0,reasoning:0},projectionNext30RoundsUsd:null,recent:[]});
  if(path===`architect/${game._id}`)return reply(game);
  if(path==='aria/bootstrap')return reply({initialized:true,categories:[]});
  if(path==='aria/timeline'){
   const kinds=url.searchParams.get('kinds')?.split(',')||['period','event'];const items=timeline.filter(row=>kinds.includes(row.data.kind));return reply({items,total:items.length,undatedCount:0,pendingCount:0,nextCursor:null});
  }
  if(path==='aria/entities')return reply({items:url.searchParams.get('kind')==='world'?[entities[0]]:entities,nextCursor:null});
  if(path.startsWith('aria/entities/'))return reply(entities.find(row=>path.endsWith(row._id)));
  if(['aria/media','aria/facts','aria/relations'].includes(path))return reply({items:[],nextCursor:null});
  return reply({error:'Rota não simulada: '+method+' '+path},501);
 });
 return state;
}

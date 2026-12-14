const fs=require('fs'),assert=require('assert');const html=fs.readFileSync(process.argv[2],'utf8');
const src=html.split('// ==== LOGIC START ====')[1].split('// ==== LOGIC END ====')[0];
const G=new Function(src+'return {LEVELS,newRun,startLevel,planRound,pickVault,bank,keepGoing,levelState,clearLevel,score,newBrain,habits,profile};')();
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const n=lv=>G.LEVELS[lv].vaults.length;
// Habit bot: moves right after a win, jumps two after a loss (a typical human pattern).
const habit=(s)=>{const h=s.hist[s.hist.length-1];return h?(h.pick+(h.caught?2:1))%n(s.lv):0;};
const random=(s,r)=>Math.floor(r()*n(s.lv));
// 1) Read rate after learning: 60 rounds per level, measured on rounds 30-60.
for(const [name,bot] of [['habit',habit],['random',random]]){
  const rates=[0,1,2].map(lv=>{let hit=0,tot=0;for(let seed=1;seed<=100;seed++){const r=mulberry(seed),b=G.newBrain(),s=G.newRun();G.startLevel(s,lv,r);
    for(let i=0;i<60;i++){const p=G.planRound(s,b,r);const v=bot(s,r);if(i>=30){tot++;if(p.guess===v)hit++;}const res=G.pickVault(s,b,v);if(!res.caught)G.bank(s);s.lives=3;s.banked=0;}}return hit/tot;});
  console.log(name.padEnd(7),'read after learning L1/L2/L3:',rates.map(x=>(x*100).toFixed(0)+'%').join(' / '));
  if(name==='habit') rates.forEach(x=>assert(x>0.85,'guard must read a habitual player'));
  if(name==='random') rates.forEach((x,lv)=>assert(Math.abs(x-1/n(lv))<0.08,'random player should be read at chance'));
}
// 2) Full runs: a random player banking after 1-2 grabs should be able to clear levels.
const N=1000,clears=[0,0,0];
for(let seed=1;seed<=N;seed++){const r=mulberry(seed),b=G.newBrain(),s=G.newRun();
  for(let lv=0;lv<3;lv++){G.startLevel(s,lv,r);let st='play';while(st==='play'){G.planRound(s,b,r);const res=G.pickVault(s,b,random(s,r));if(!res.caught){if(s.streak<2&&r()<0.5)G.keepGoing(s);else G.bank(s);}st=G.levelState(s);}
    if(st!=='cleared')break;clears[lv]++;G.clearLevel(s);}}
console.log('random player clears L1/L2/L3 (of those reaching it):',(clears[0]/N*100).toFixed(0)+'%',(clears[1]/clears[0]*100).toFixed(0)+'%',(clears[2]/clears[1]*100).toFixed(0)+'%');
assert(clears[0]/N>0.5 && clears[2]/clears[1]>0.2,'levels must be winnable');
console.log('ALL CHECKS PASSED');

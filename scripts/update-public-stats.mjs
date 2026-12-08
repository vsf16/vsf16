// Uses only unauthenticated public GitHub REST API data. No external dependencies.
function render(d,theme){
 const dark=theme==="dark";const p=dark?{bg:"#231d31",border:"#75658a",text:"#f4eaff",sub:"#c8b9d8",tile:"#332a43",empty:"#3e344c",levels:["#775c99","#9b76bf","#c5a1ee","#f0c3e5"],accent:"#d6b8f5"}:{bg:"#fff9fd",border:"#d9c9e8",text:"#493656",sub:"#6e607b",tile:"#f1e8f8",empty:"#e9e1ee",levels:["#d2bce9","#b397d5","#906db6","#6f4a99"],accent:"#74549c"};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
 const t=(x,y,s,size=16,fill=p.text,extra="")=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
 const total=Object.values(d.counts).reduce((a,b)=>a+b,0), days=Object.values(d.counts).filter(v=>v>0).length;
 const cards=[[d.repos,"Public repositories"],[d.stars,"Stars received"],[total,"Authored commits"],[days,"Active commit days"]];
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="360" viewBox="0 0 900 360" role="img" aria-labelledby="title desc"><title id="title">Public GitHub activity</title><desc id="desc">Public repositories, stars, authored default-branch commits and a twelve-week calendar. ${esc(d.asOf)} UTC.</desc><style>@keyframes stroll{0%,100%{transform:translateX(0)}50%{transform:translateX(176px)}}.cat{animation:stroll 12s ease-in-out infinite}@media(prefers-reduced-motion:reduce){.cat{animation:none}}</style><rect x="1" y="1" width="898" height="358" rx="22" fill="${p.bg}" stroke="${p.border}"/><g font-family="system-ui,Segoe UI,sans-serif">`;
 svg+=t(24,33,"✦  My public GitHub activity",23,p.text,'font-weight="700"')+t(876,32,"12 weeks · UTC",13,p.sub,'text-anchor="end"');
 cards.forEach(([v,l],i)=>{let x=24+i*215;svg+=`<rect x="${x}" y="48" width="207" height="67" rx="12" fill="${p.tile}"/>`+t(x+13,78,v,25,p.accent,'font-weight="700"')+t(x+13,100,l,13,p.sub)});
 const x0=68,y0=159,step=19,sz=15,base=Date.parse(d.start+"T00:00:00Z");
 const levels=p.levels;
 for(let w=0;w<12;w++)for(let day=0;day<7;day++){let date=new Date(base+(w*7+day)*86400000).toISOString().slice(0,10),n=d.counts[date]||0;if(date>d.asOf)continue;let color=n===0?p.empty:levels[n===1?0:n<=3?1:n<=7?2:3];svg+=`<rect x="${x0+w*step}" y="${y0+day*step}" width="${sz}" height="${sz}" rx="3" fill="${color}"><title>${date}: ${n} authored commits</title></rect>`}
 ["Mon","Wed","Fri","Sun"].forEach((l,i)=>svg+=t(24,y0+11+i*38,l,12,p.sub));
 svg+=t(x0,147,d.start.slice(5),11,p.sub)+t(x0+11*step+15,147,d.asOf.slice(5),11,p.sub,'text-anchor="end"');
 svg+=`<g transform="translate(69 301)"><g class="cat"><path d="M5 10 5 1 11 6 19 6 25 1 25 12Q30 26 15 26Q0 26 5 10" fill="#efd8c6" stroke="#b48e86"/><circle cx="11" cy="15" r="1.5" fill="#493656"/><circle cx="20" cy="15" r="1.5" fill="#493656"/><path d="M13 18q3 4 5 0" fill="none" stroke="#b6788d"/><path d="M26 23q12 1 9-9" fill="none" stroke="#d8b7a9" stroke-width="4" stroke-linecap="round"/></g></g>`;
 svg+=t(342,145,"Primary languages",16,p.text,'font-weight="700"')+t(342,164,"By public repository count",12,p.sub);
 let langs=Object.entries(d.languages).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5);
 if(!langs.length)svg+=t(342,190,"No language data yet",13,p.sub);
 langs.forEach(([lang,n],i)=>{let y=185+i*26;svg+=t(342,y+10,lang,13,p.text)+`<rect x="470" y="${y}" width="280" height="10" rx="5" fill="${p.empty}"/><rect x="470" y="${y}" width="${280*n/Math.max(1,...langs.map(x=>x[1]))}" height="10" rx="5" fill="${levels[1+i%3]}"/>`+t(765,y+10,n,13,p.sub)});
 svg+=t(342,321,"Default-branch commits by vsf16 · public repos only",12,p.sub)+t(342,339,"Snapshot: "+d.asOf+" · excludes private work and other contributions",12,p.sub);
 return svg+"</g></svg>\n";
}
async function main(){
 const {writeFile,mkdir}=await import("node:fs/promises");
 const user="vsf16",today=new Date(),asOf=today.toISOString().slice(0,10),monday=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()));monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7)-77);const start=monday.toISOString().slice(0,10);
 let requests=0;async function pages(path,empty409=false){let all=[];for(let page=1;;page++){if(++requests>40)throw Error("Public API request safety cap reached; keeping previous snapshot");const res=await fetch("https://api.github.com"+path+(path.includes("?")?"&":"?")+"per_page=100&page="+page,{headers:{"Accept":"application/vnd.github+json","User-Agent":"vsf16-public-profile-stats","X-GitHub-Api-Version":"2022-11-28"},signal:AbortSignal.timeout(20000)});if(res.status===409&&empty409)return all;if(!res.ok)throw Error("GitHub API "+res.status);const rows=await res.json();if(!Array.isArray(rows))throw Error("Expected API array");all.push(...rows);if(rows.length<100)return all}}
 const repos=(await pages("/users/"+user+"/repos?type=owner")).filter(r=>r.private===false&&r.owner?.login===user);
 const data={start,asOf,repos:repos.length,stars:0,languages:{},counts:{}};const seen=new Set();
 for(const r of repos){data.stars+=r.stargazers_count||0;if(r.language)data.languages[r.language]=(data.languages[r.language]||0)+1;const rows=await pages("/repos/"+user+"/"+encodeURIComponent(r.name)+"/commits?author="+user+"&since="+start+"T00:00:00Z",true);for(const c of rows){const date=c.commit?.author?.date?.slice(0,10);if(c.author?.login!==user||!date||date<start||date>asOf||seen.has(c.sha))continue;seen.add(c.sha);data.counts[date]=(data.counts[date]||0)+1}}
 await mkdir("assets",{recursive:true});for(const theme of ["dark","light"])await writeFile("assets/public-stats-"+theme+".svg",render(data,theme));console.log("Updated public stats:",data.repos,"public repositories,",seen.size,"authored commits");
}
main().catch(e=>{console.error(e.message);process.exitCode=1});

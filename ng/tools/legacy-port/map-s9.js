const fs=require('fs'),path=require('path');
const APP=process.argv[2]; const INV=process.argv[3];
const S=path.join(APP,'scripts');
// resource map: name -> {url, actions}
const rf=fs.readFileSync(path.join(S,'services/ResourceFactoryProvider.js'),'utf8');
const res={}; const re=/(\w+):\s*defineResource\(\s*apiVer\s*\+\s*"([^"]+)"[\s\S]*?\{([\s\S]*?)\}\s*\)\s*,?\s*\n\s*(?=\w+:\s*defineResource|\};)/g;
let m; while((m=re.exec(rf))){ const acts={}; for(const a of m[3].matchAll(/(\w+):\s*\{\s*method:\s*'(\w+)'/g)) acts[a[1]]=a[2]; res[m[1]]={url:m[2],acts}; }
// controllers: name -> file
const ctrl={}; const walk=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f); if(fs.statSync(p).isDirectory()) walk(p); else if(f.endsWith('.js')){ const t=fs.readFileSync(p,'utf8'); for(const c of t.matchAll(/application\.controller\('(\w+)'/g)) ctrl[c[1]]=p.replace(APP+'/',''); }}}; walk(path.join(S,'controllers'));
const rows=fs.readFileSync(INV,'utf8').split('\n').filter(l=>/^\| S9-R/.test(l)).map(l=>l.split('|').map(x=>x.trim().replace(/`/g,'')));
const out=[];
for(const r of rows){ const [_,id,route,view]=r; const vp=path.join(APP,view); let html=''; try{html=fs.readFileSync(vp,'utf8')}catch(e){}
 const ctrls=[...new Set([...html.matchAll(/ng-controller\s*=\s*"\s*(\w+)/g)].map(x=>x[1]))];
 const perms=[...new Set([...html.matchAll(/has-permission=['"]([^'"]+)['"]/g)].map(x=>x[1]))];
 const keys=new Set([...html.matchAll(/'(label\.[\w.]+)'/g)].map(x=>x[1]));
 const apis=new Set(); const files=[];
 for(const c of ctrls){ const f=ctrl[c]; if(!f) continue; files.push(f); const t=fs.readFileSync(path.join(APP,f),'utf8');
   for(const u of t.matchAll(/resourceFactory\.(\w+)\.(\w+)\(/g)){ const R=res[u[1]]; const meth=R&&R.acts[u[2]]? R.acts[u[2]] : ({get:'GET',query:'GET',save:'POST',update:'PUT',delete:'DELETE',remove:'DELETE'}[u[2]]||u[2]); apis.add(`${meth} ${R?R.url:'?'+u[1]} (${u[1]}.${u[2]})`);} 
   for(const u of t.matchAll(/API_VERSION \+ '([^'?]+)/g)) apis.add('FILE '+u[1]); for(const u of t.matchAll(/http\.(get|post|put|delete)\(\s*\$rootScope\.hostUrl\s*\+\s*'([^']+)/g)) apis.add(`${u[1].toUpperCase()} ${u[2]} ($http)`); }
 out.push({id,route,view,ctrls,files,apis:[...apis],perms,nkeys:keys.size});
}
fs.writeFileSync('s9-map.json',JSON.stringify(out,null,1));
console.log(out.length,'routes; resources parsed',Object.keys(res).length,'controllers',Object.keys(ctrl).length);
for(const o of out) console.log(o.id,o.route,'|',o.ctrls.join(','),'|',o.apis.length,'apis |',o.perms.length,'perms');

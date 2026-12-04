const fs=require('fs'),postcss=require('postcss');
const css=postcss.parse(fs.readFileSync('assets/css/site.css','utf8'));
const home=fs.readFileSync('templates/foundation.html','utf8'),center=fs.readFileSync('templates/center.html','utf8');
function tokens(html){return new Set([...html.matchAll(/(?:class|id)="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/)))}
const shared=tokens(home),local=tokens(center);
let removed=0;
css.walkRules(rule=>{if(rule.parent.type==='atrule' && /keyframes/.test(rule.parent.name))return;
const keep=rule.selectors.filter(sel=>{if(sel.includes(':not(')||sel.includes(':is(')||sel.includes(':where('))return true;
return ![...sel.matchAll(/[.#]([\w-]+)/g)].some(m=>local.has(m[1])&&!shared.has(m[1]));});
if(!keep.length){rule.remove();removed++}else rule.selectors=keep});
css.walkComments(c=>c.remove());css.walkAtRules(a=>{if(a.nodes&&!a.nodes.length)a.remove()});
fs.writeFileSync('assets/css/foundation.css',css.toString());console.log(removed);

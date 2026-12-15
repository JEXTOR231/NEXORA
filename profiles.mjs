const aliases = {development:['разработка','разработки','программирование','программирования'],gaming:['игры','игровой','игр'],work:['работа','работы','рабочий','фриланс']};
export function resolveCommand(text, wake='Кайдзен'){
 const s=text.toLowerCase().replace(/[,.!?]/g,' ').trim().split(/\s+/);
 if(s.shift()!==wake.toLowerCase() || !['включи','активируй'].includes(s.shift())) return null;
 const name=s.join(' ').replace(/^режим /,'').replace(/ режим$/,'');
 return Object.keys(aliases).find(key=>aliases[key].includes(name))??null;
}
export function plan(profile,configured,running){
 if(!Object.hasOwn(aliases,profile)||!Array.isArray(configured[profile]))return [];
 const active=new Set(running.map(x=>x.toLowerCase()));
 return configured[profile].filter(path=>{
 const key=path.toLowerCase();
 if(active.has(key))return false;
 active.add(key);return true;
 });
}

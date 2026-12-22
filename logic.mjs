export const names = ['Damy','Christian','Angela','Lili','Eliseo','Micky','Ruben','Felipe','Jorge','Ismael'];
export const alias = name => name.toLowerCase()+'@amigo-secreto.example';
export function randomInt(max) {
  const n=new Uint32Array(1),limit=4294967296-(4294967296%max);
  do{crypto.getRandomValues(n)}while(n[0]>=limit);
  return n[0]%max;
}
export function derangement(list=names,rand=randomInt){
  if(list.length<2||new Set(list).size!==list.length)throw new Error('Se necesitan al menos dos nombres diferentes.');
  let out;
  do{out=[...list];for(let i=out.length-1;i>0;i--){const j=rand(i+1);[out[i],out[j]]=[out[j],out[i]]}}while(out.some((n,i)=>n===list[i]));
  return Object.fromEntries(list.map((n,i)=>[n,out[i]]));
}
export function inviteCode(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({length:12},()=>chars[randomInt(chars.length)]).join('');
}
export function targetRotation(name,previous=0){
  const i=names.indexOf(name);if(i<0)throw new Error('Nombre inválido.');
  const dest=(360-i*36)%360;
  return previous+1800+(dest-(previous%360)+360)%360;
}

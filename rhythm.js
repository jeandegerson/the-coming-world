// Random access lets late arrivals see the same moment without replaying missed visits.
// Keep the first two draws in sync with db/rhythms.sql.
export function draw(i,n,k){
  const x=(n*7919+i*3253+k*1237+65521*4)%65521;
  return x*x%65521;
}
export function rhythm(i,ms){
  if(i>=19&&i<=23){
    const local=ms/1000-(i-19)*64,n=Math.floor(local/3600);
    const t=local-n*3600,rest=120+draw(i,n,1)%100;
    return {n,t,length:3600,rest,asleep:t<rest,carrying:t>=rest+10&&t<3590};
  }
  const stride=1091+i*31;
  const s=ms/1000+i*523;
  let n=Math.floor(s/stride);
  const start=j=>j*stride+draw(i,j,0)%337;
  if(s<start(n)) n--;
  const t=s-start(n), length=start(n+1)-start(n);
  const rest=82+draw(i,n,1)%205;
  return {n,t,length,rest,asleep:t<rest,carrying:t>=rest+10 && t<length-10};
}

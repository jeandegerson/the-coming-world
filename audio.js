// Each row holds a bass, an upper voicing and a melody in fractional beats.
// The last field stretches a phrase ending. Leave the reverb room to decay.
export const pieces=[
  {title:"The village",rest:9},
  {title:"La fenêtre éteinte",pulse:1.09,beats:3,rest:16,bars:[
    [38,[48,53,57,64],[[.65,69],[1.54,72],[2.22,71]]],
    [43,[53,57,59,64],[[.12,69],[1.76,64]]],
    [36,[52,55,59,62],[[.8,67],[1.2,69],[2,64]]],
    [33,[49,55,58,64],[[1.43,61]],.4],
    [38,[48,53,57,64],[[.61,69],[1.53,72],[2.2,76]]],
    [37,[47,52,55,61],[[.1,74],[1.1,71],[2.36,67]]],
    [36,[48,52,57,64],[[.47,69],[1.72,64]]],
    [35,[50,53,57,62],[],.8],
    [34,[48,53,57,62],[[.1,65],[1.51,69],[2.12,72]]],
    [39,[49,53,55,60],[[.57,70],[2,67]]],
    [41,[48,52,57,60],[[.12,69],[1.82,64]]],
    [40,[50,55,58,64],[[.72,62],[2.27,67]],.38],
    [45,[49,55,58,64],[[.48,65],[1.56,64],[2.57,61]]],
    [38,[48,53,57,64],[[.55,62],[1.66,69]]],
    [43,[53,57,60,64],[[.72,67],[2.18,62]]],
    [38,[45,53,59,64],[[1.04,69]],1.42]
  ]},
  {title:"Le quai désert",pulse:1.26,beats:4,rest:12,bars:[
    [39,[50,53,58,62],[[1.8,70],[2.62,65],[3.44,67]]],
    [38,[48,53,57,62],[[.08,69],[2.45,64]]],
    [37,[48,51,56,60],[[.34,63],[1.76,68],[2.19,72]]],
    [36,[46,52,57,62],[[.75,70],[2.72,67]],.8],
    [41,[48,55,56,63],[[1.08,65],[2.84,60]]],
    [34,[48,53,56,62],[[.53,62],[1.65,65],[3.18,68]]],
    [39,[50,55,58,65],[[.07,67],[2.31,62]]],
    [44,[51,55,60,62],[],1.3],
    [43,[50,53,58,65],[[.8,70],[1.68,65],[2.46,67],[3.41,74]]],
    [36,[46,52,57,63],[[.18,72],[1.77,70],[3,67]]],
    [41,[51,55,56,60],[[.72,68],[2.39,63]]],
    [34,[48,50,56,60],[[1.22,65],[3.19,62]],.65],
    [39,[46,53,55,62],[[1.85,70],[2.62,65],[3.43,67]]],
    [44,[51,55,60,62],[[.6,63],[2.4,60]]],
    [39,[46,55,60,65],[[1.42,62]],1.8]
  ]},
  // The Last Tram — a descending ninth figure returns over a borrowed minor IV.
  {title:"The Last Tram",pulse:1.04,beats:4,rest:14,roll:[.16,.24,.78,.86],bars:[
    [41,[48,52,57,64],[[.51,72],[1.43,71],[2.85,67]]],
    [40,[50,55,60,64],[[.26,69],[2.41,64]]],
    [39,[49,55,57,62],[[1.46,69],[2.88,67]]],
    [38,[48,53,57,64],[[.18,65],[2.49,62]],.48],
    [43,[53,57,60,64],[[.52,72],[1.42,71],[2.88,67]]],
    [36,[47,52,57,62],[[.29,69],[2.43,64]]],
    [34,[48,50,56,62],[[.73,65],[1.63,68],[3.11,72]]],
    [33,[48,52,55,59],[[.42,71]],.88],
    [32,[48,51,55,58],[[.56,72],[1.45,70],[2.83,67]]],
    [31,[47,53,56,63],[[.31,68],[2.57,65]]],
    [36,[47,52,55,62],[[.58,67],[1.61,71],[3.27,74]]],
    [36,[46,52,57,62],[[.36,72],[2.66,69]],.38],
    [41,[48,52,57,64],[[.51,72],[1.43,71],[2.85,67]]],
    [41,[48,51,56,62],[[.28,68],[2.44,65]]],
    [40,[47,50,55,59],[[.74,67],[2.14,62]]],
    [41,[48,52,57,59],[[1.32,64]],1.9]
  ]},
  // A Room Upstairs — five beats, the little upward sixth displaced on its return.
  {title:"A Room Upstairs",pulse:.88,beats:5,rest:19,roll:[.21,.29,2.04,2.13],bars:[
    [47,[54,57,62,66],[[.84,66],[1.62,74],[3.42,73]]],
    [45,[52,57,61,66],[[.32,71],[2.75,69]]],
    [43,[54,57,59,62],[[.84,62],[1.62,71],[3.44,69]]],
    [42,[52,58,62,67],[[.3,67],[2.79,66]],.64],
    [40,[50,55,59,66],[[1.1,66],[1.84,74],[3.73,73]]],
    [45,[55,59,62,66],[[.4,71],[2.52,69],[4.1,64]]],
    [38,[49,54,57,64],[[1.66,66],[3.7,69]]],
    [37,[47,52,55,62],[[.92,67]],1.2],
    [36,[47,52,54,62],[[.19,64],[1.09,72],[3.41,71]]],
    [35,[45,51,55,60],[[.64,67],[2.77,63]]],
    [40,[50,55,59,66],[[.8,64],[1.62,71],[3.46,69]]],
    [42,[52,58,61,67],[[.26,67],[2.72,66]],.53],
    [47,[54,57,62,66],[[1.32,66],[2.14,74],[3.92,73]]],
    [43,[54,57,59,62],[[.86,71],[3.32,69]]],
    [40,[50,55,59,66],[[1.44,67],[2.37,66],[3.9,62]]],
    [35,[49,54,56,62],[[1.75,66]],2.2]
  ]},
  // After the Rain — slow waltz, a common Ab hanging over the changing bass.
  {title:"After the Rain",pulse:1.21,beats:3,rest:11,roll:[.11,.19,.28,1.24],bars:[
    [37,[48,53,58,63],[[.62,68],[1.77,65],[2.32,63]]],
    [36,[46,51,56,63],[[.14,60],[1.81,68]]],
    [35,[45,51,53,61],[[.58,68],[1.78,65],[2.34,63]]],
    [34,[44,49,53,60],[[.25,61]],.65],
    [39,[49,54,58,65],[[.63,68],[1.74,70],[2.39,73]]],
    [32,[48,54,58,65],[[.2,72],[1.76,68]]],
    [37,[48,53,56,63],[[.58,65],[1.67,63]]],
    [37,[47,53,58,63],[[.42,68]],.78],
    [42,[49,53,58,63],[[.64,73],[1.75,70],[2.41,68]]],
    [42,[49,51,57,61],[[.15,69],[1.83,66]]],
    [41,[48,51,56,63],[[.67,68],[1.85,65]]],
    [34,[44,50,54,59],[[.3,66],[2.15,62]],.48],
    [39,[49,54,58,65],[[.63,68],[1.77,65],[2.32,63]]],
    [32,[48,54,57,64],[[.16,64],[1.79,68]]],
    [37,[48,53,58,63],[[.82,65],[2.17,63]]],
    [37,[44,51,53,60],[[1.26,68]],2.4]
  ]}
];
// Shuffle complete performances. Keep the last piece away from the next opening.
function shuffle(previous=[],pool=pieces){
  const order=pool.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(order[0]===previous.at(-1)){
    const j=1+Math.floor(Math.random()*(order.length-1));
    [order[0],order[j]]=[order[j],order[0]];
  }
  if(order.every((n,i)=>previous[i]===n))order.push(order.shift());
  return order;
}
// Each visit resumes the same performance. Only decode a rag while in the inn.
const rags=["The Inn Rag","Last Orders","The Empty Chair"];
function innPlayer(ctx,bus){
  let order=shuffle([],rags), index=0, offset=0, after=0;
  let pending,buffer,active,retry=0;
  function advance(){
    offset=0;
    buffer=null;
    after=ctx.currentTime+3+Math.random()*4;
    if(++index===order.length){
      order=shuffle(order,rags);
      index=0;
    }
  }
  async function load(){
    const request=pending=new AbortController();
    const timeout=setTimeout(()=>request.abort(),15000);
    try{
      const res=await fetch("./music/inn-"+order[index]+".mp3",{signal:request.signal});
      if(!res.ok)throw Error("Inn recording unavailable");
      const decoded=await ctx.decodeAudioData(await res.arrayBuffer());
      if(request===pending)buffer=decoded;
    }catch{
      if(request===pending)retry=ctx.currentTime+30;
    }finally{
      clearTimeout(timeout);
      if(request===pending)pending=null;
    }
  }
  return {
    leave(){
      pending?.abort();
      pending=null;
      buffer=null;
      if(!active)return;
      const {node,gain,epoch}=active;
      active=null;
      offset=Math.max(0,ctx.currentTime-epoch);
      gain.gain.setTargetAtTime(0,ctx.currentTime,.07);
      node.stop(ctx.currentTime+.35);
      if(offset>=node.buffer.duration-.35)advance();
    },
    tick(){
      if(!ctx.decodeAudioData || retry>ctx.currentTime)return false;
      if(active || pending)return true;
      if(!buffer){load();return true}
      if(ctx.currentTime<after)return true;
      const node=ctx.createBufferSource(),gain=ctx.createGain();
      gain.gain.value=.38;
      node.buffer=buffer;
      node.connect(gain).connect(bus);
      const start=ctx.currentTime+.04;
      active={node,gain,epoch:start-offset};
      node.onended=()=>{
        if(active?.node!==node)return;
        active=null;
        advance();
      };
      node.start(start,offset);
      return true;
    }
  };
}
export function pianoBar(track,index,play){
  const {pulse,beats,bars}=pieces[track];
  const [bass,voicing,line,breath=0]=bars[index];
  const length=beats*pulse+breath;
  play(bass,0,.107,length*.92);
  voicing.forEach((pitch,j)=>{
    const delay=pieces[track].roll?.[j] ?? (track===1?[.32,.39,1.05,1.16][j]:.18+j*.054);
    play(pitch,delay*pulse,.061-j*.004,length-delay*pulse);
  });
  if(track===2 && index%4===0)play(bass+12,2.14*pulse,.044,1.85);
  line.forEach(([beat,pitch],j)=>{
    const span=(line[j+1]?.[0]??beats+.48)-beat;
    play(pitch,beat*pulse,(.099-.009*j)*(index>=bars.length-3?.76:1),Math.min(3.5,span*pulse+.68));
  });
  return length;
}
const Module = {};
// Filtered grains of the existing noise buffer. Each tuple gives frequency,
// peak gain, duration, delay, resonance and optional final frequency.
const localDetails=[[7,30,12,"pulley"],[6.5,14,6,"crock"],[14,31,6,"crock"],
 [14,15,8,"hay"],[51,21,18,"mallet"],[-25,81,8,"crock"],[-39,46,13,"pulley"],
 [-73,29,23,"hay"],[-33,-40,18,"hay"],[-132,32,11,"wood"],[143,378,16,"hay"]];
const cues={
  pointRush:[[1150,.08,.125,0,1.5,2370],[530,.058,.12,.014,.87,240]],
  flick:[[1580,.075,.12,0,.86,510],[2550,.044,.07,.028,1.7,860]],
  cleave:[[695,.12,.21,0,1.07,115],[2240,.057,.16,.022,.82,360],[295,.08,.17,.035,1.6,73]],
  shearSnip:[[2550,.045,.065,0,4,1100],[4700,.025,.042,.018,2,2600],[690,.023,.085,.004,.9,380]],
  slideSteel:[[2830,.078,.165,.06,15,1340],[4650,.052,.102,.095,28,3120]],
  bootSkid:[[450,.084,.15,0,.87,155],[1860,.037,.13,.018,1,460]],
  yardReturn:[[1140,.051,.39,.069,12,710],[2190,.033,.42,.113,18,1540]],
  bladePress:[[1140,.21,.37,0,42],[2520,.23,.27,.006,39],[3480,.105,.22,.12,18,1480],[1900,.08,.11,.28,21,2890]],
  parryRing:[[3830,.16,.055,0,1.4,1650],[1960,.28,.53,.002,65],[3340,.20,.84,.006,94],[4460,.125,.61,.012,110],[2450,.11,.37,.036,62]],
  bladeClash:[[4200,.16,.056,0,1.2,2000],[1720,.31,.57,.002,53],[2830,.22,.73,.004,78],[4920,.15,.42,.008,95],[980,.14,.19,.009,20]],
  bodyHit:[[186,.29,.19,0,3,69],[610,.18,.12,.007,1.8,220],[1560,.095,.074,0,.8,440],[93,.22,.21,.018,4,53]],
  bladeDrop:[[840,.19,.19,0,4],[2030,.14,.32,.004,46],[1310,.12,.14,.108,24]],
  axeBite:[[2800,.085,.046,0,1,960],[630,.12,.115,.008,3,420],[162,.17,.27,.011,5,116],[1380,.052,.055,.056],[875,.036,.081,.105]],
  timberFall:[[650,.088,.53,0,10,176],[1730,.08,.095,.19],[920,.086,.17,.35,3,260],[2300,.058,.089,.44],[1150,.057,.14,.56],[1260,.085,1.26,.42,.9,410],[2850,.051,.61,.9],[95,.27,.78,1.39,2,48],[340,.15,.34,1.42,2,160],[1640,.095,.67,1.48,.8,510],[510,.043,.32,1.77]],
  anvil:[[280,.071,.095],[2900,.064,.07,0,3],[1230,.13,.56,.002,55],[2210,.117,.72,.004,72],[3560,.085,.34,.01,49]],
  bellows:[[200,.043,.93,0,1,480],[1450,.026,.78,.06,1,900],[365,.025,.26,.7,7,220]],
  hiss:[[3850,.048,.54,0,.9,1920],[1470,.058,1.04,.035,.8,670]],
  crock:[[1760,.019,.21,0,29],[2500,.014,.13,.13,33]],
  pulley:[[258,.023,.45,0,13,462],[670,.016,.21,.4,9,510]],
  hay:[[980,.023,.57,0,.7,2100],[631,.019,.68,.89,.89,1200]],
  mallet:[[347,.045,.11,0,6],[563,.03,.12,.41,8],[310,.024,.1,.87,5]],
  cowbell:[[837,.055,.53,0,75],[1270,.026,.35,.016,57],[824,.041,.41,.68,64]],
  forge:[[370,.069,.08],[2110,.055,.42,.01,57],[1450,.038,.49,.51,48]],
  gust:[[330,.032,2.8,0,.92,642],[890,.018,2,.74,.73,520]],
  cloth:[[740,.026,.29],[1270,.017,.19,.11]],
  bag:[[620,.033,.21],[1830,.023,.095,.12]],
  owl:[[389,.028,.32,0,36,341],[328,.022,.47,.48,42,300]],
  twig:[[271,.045,.16,0,10,341],[242,.03,.23,.13,12,162]],
  cricket:[[3380,.049,.021,0],[3470,.056,.019,.084],[3320,.045,.017,.15]],
  wood:[[184,.086,.15,0,4],[510,.029,.08,.016]],
  open:[[1540,.044,.06],[345,.051,.49,.045,11,545]],
  close:[[450,.045,.34,0,9,259],[165,.097,.18,.27,3],[1180,.042,.07,.31]],
  coins:[[2950,.071,.15,0,32],[3840,.061,.21,.07,38]],
  saddle:[[280,.066,.29,0,6,400],[1640,.024,.21,.12]],
  hoof:[[210,.104,.104,0,3],[800,.034,.073,.021]],
  cast:[[1450,.027,.34,0,1,480],[2060,.043,.125,.39],[730,.038,.13,.44]],
  splash:[[570,.049,.26,0,1,1280],[1960,.026,.19,.07],[890,.026,.18,.23]],
  oar:[[275,.037,.24,0,5,370],[610,.034,.53,.13,1,1430],[1740,.017,.32,.34]],
  leaves:[[1250,.011,1.56,0,.7,750],[2050,.006,1.1,.42]],
  hiss:[[5400,.012,.38]],
  embers:[[1120,.032,.071],[2670,.021,.052,.095],[460,.021,.31]],
  drip:[[1710,.051,.105,0,17,2450],[880,.037,.14,.045,10]],
};
const actions={trade:"coins",buy:"coins",rod:"coins",hold:"bag",pickup:"bag",clearcamp:"bag",restorecamp:"bag",stow:"bag",drop:"wood",
  sleep:"cloth",wake:"cloth",sitboat:"wood",standboat:"wood",board:"wood",leave:"splash",
  mount:"saddle",dismount:"saddle",lead:"saddle",release:"saddle",uncast:"splash",
  fish:"splash",cross:"oar",read:"open"};
// Duration, onset/peak/release pitch, tremolo, breath, audible range.
const calls={
  owl:[.7,364,419,316,3,.02,42],boar:[.37,75,117,68,20,.38,14],fox:[.22,381,563,302,13,.13,19],
  cat:[.67,345,542,258,5,.035,13],dog:[.26,182,284,97,26,.24,29],
  hen:[.145,435,665,247,17,.13,14],sheep:[.91,206,297,194,9,.08,28],
  crow:[.49,458,612,331,32,.24,36],deer:[.35,118,173,85,19,.54,17],
  horse:[1.16,329,702,213,8,.13,33],purr:[1.6,49,54,46,24,.32,4],
  snort:[.54,83,116,58,17,.78,10]
};
// Render each short call once. Vary the pitch and spacing on playback.
function voiceBuffer(ctx,kind){
  const [duration,low,peak,end,rate,air]=calls[kind];
  const hz=22050,b=ctx.createBuffer(1,Math.ceil(hz*duration),hz),out=b.getChannelData(0);
  let phase=0,breath=0,slow=0;
  for(let i=0;i<out.length;i++){
    const t=i/hz,u=t/duration,v=Math.sin(6.283*rate*t);
    const f=u<.22?low+(peak-low)*Math.sin(u*7.14):peak+(end-peak)*((u-.22)/.78)**1.32;
    phase+=6.283*f/hz*(1+v*(kind==="horse"?.092:.032)+air*.42*(Math.random()-.5));
    breath+=.46*((Math.random()*2-1)-breath);
    slow+=.095*(breath-slow);
    const rough=kind==="crow"||kind==="dog"||kind==="deer";
    const vowel=.38*Math.sin(phase)+.26*Math.sin(phase*2)+.19*Math.sin(phase*3+.6)
      +.105*Math.sin(phase*4)+.058*Math.sin(phase*5)+ (rough?.17*Math.sin(phase*1.51):0);
    const amp=Math.min(1,t/.023)*(1-u)**.62*(.8+v*(kind==="purr"?.6:.17));
    out[i]=Math.tanh(amp*((1-air)*vowel+air*(breath-slow)*1.74));
  }
  return b;
}
export const audio = {
  organRoute:()=>Module.villageAudio,
  swordImpact(result,power,scene=Module.villageAudio,yard=false){
    if(!scene||scene.context.state!=="running")return;
    const hit=result==="hit";
    const level=(.72+.28*power)*(.94+.09*Math.random());
    this.cue(hit?"bodyHit":result==="lock"?"bladePress":result==="perfect"?"parryRing":"bladeClash",level,scene);
    if(!hit&&result!=="lock"&&(result==="partial"||power>.54))this.cue("slideSteel",level*.72,scene);
    if(yard)this.cue("yardReturn",level*(hit?.33:.8),scene);
  },
  animal(kind,distance,pan=0,deliberate=false,scene=Module.villageAudio){
    if(!scene||scene.context.state!=="running"||!Object.hasOwn(calls,kind))return;
    const ctx=scene.context,t=ctx.currentTime,range=calls[kind][6];
    if(distance>=range||t<(scene.nextAnimal??0)&&!deliberate||t<(scene.nextTouch??0))return;
    scene.nextAnimal=t+8+Math.random()*7;
    scene.nextTouch=t+1.2;
    const bank=scene.calls??=new Map();
    if(!bank.has(kind))bank.set(kind,voiceBuffer(ctx,kind));
    const gain=ctx.createGain();
    gain.gain.value=(kind==="purr"?.22:.14)*(1-distance/range)**1.4;
    if(ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner();
      stereo.pan.value=Math.max(-.77,Math.min(.77,pan));
      gain.connect(stereo).connect(scene.master);
    }else gain.connect(scene.master);
    const repeats=kind==="hen"?3:kind==="crow"&&Math.random()<.5?2:1;
    for(let j=0;j<repeats;j++){
      const src=ctx.createBufferSource();
      src.buffer=bank.get(kind);
      src.playbackRate.value=.88+Math.random()*.22;
      src.connect(gain);
      src.start(t+j*(kind==="hen"?.22:.79)*(1+Math.random()*.15));
    }
  },
  bell(side,distance,scene=Module.villageAudio){
    if(!scene || scene.context.state!=="running" || !(distance<165))return;
    const ctx=scene.context,t=ctx.currentTime+.19;
    const pitch=side===1?293.66:349.23;
    const level=.082*(1-distance/165)**2/(1+distance/43);
    // Hum, prime, minor third, quint, nominal and softly beating upper modes.
    for(const [ratio,weight,tail] of [[.5,.46,9],[1,1,7],[1.003,.22,6],
        [1.19,.43,5.3],[1.5,.24,4],[2.01,.58,3.3],[2.69,.21,1.6],[3.92,.13,.55]]){
      const source=ctx.createOscillator(),gain=ctx.createGain();
      source.frequency.value=pitch*ratio;
      const peak=level*weight/(1+distance*ratio*.012);
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(peak,t+.009);
      gain.gain.exponentialRampToValueAtTime(peak*.001,t+tail);
      gain.gain.linearRampToValueAtTime(0,t+tail+.04);
      source.connect(gain).connect(scene.master);
      source.start(t);
      source.stop(t+tail+.05);
    }
  },

  silenceSpeaker(id,scene=Module.villageAudio){scene?.speakers?.get(id)?.fade()},
  chat(id,text,distance=0,scene=Module.villageAudio){
    if(!scene || scene.context.state!=="running" || !(distance>=0 && distance<9))return;
    const length=Array.from(text.slice(0,160).trim().replace(/\s+/g," ")).length;
    if(!length)return;
    let voice=0;
    for(const c of String(id))voice=(31*voice+c.charCodeAt(0))%92;
    const active=scene.speakers??=new Map();
    const old=active.get(id) || (active.size>=3 && active.values().next().value);
    if(old)old.fade();
    const line=this.murmur(voice,distance,0,scene,length);
    active.set(id,line);
    line.done=()=>{if(active.get(id)===line)active.delete(id);};
  },
  cue(name,level=1,scene=Module.villageAudio,pan=null){
    if(!scene || scene.context.state!=="running" || level<=0)return;
    const profile=cues[actions[name]||name];
    if(!profile)return;
    const ctx=scene.context,t=ctx.currentTime;
    const last=scene.lastCue??=new Map();
    if(t-(last.get(name)??-1)<.105)return;
    last.set(name,t);
    if(!["leaves","embers","drip","oar"].includes(name))level*=1.85;
    const pitch=.92+.16*Math.random();
    // Existing cue material may be positioned, rather than always played
    // in the centre. Only cues with an explicit source use stereo panning.
    const spatial=Number.isFinite(pan)&&ctx.createStereoPanner?ctx.createStereoPanner():null;
    if(spatial){spatial.pan.value=Math.max(-1,Math.min(1,pan));spatial.connect(scene.master)}
    let pending=profile.length;
    for(const [hz,peak,len,delay=0,q=1,end] of profile){
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),at=t+delay;
      src.buffer=scene.noise;
      f.type="bandpass";
      f.Q.value=q;
      f.frequency.setValueAtTime(hz*pitch,at);
      if(end)f.frequency.exponentialRampToValueAtTime(end*pitch,at+len);
      g.gain.setValueAtTime(.00001,at);
      g.gain.linearRampToValueAtTime(peak*level,at+(len>1 ? .45 : Math.min(.07,len*.14)));
      g.gain.exponentialRampToValueAtTime(.00001,at+len);
      src.connect(f).connect(g).connect(spatial||scene.master);
      if(spatial)src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();if(--pending===0)spatial.disconnect()};
      src.start(at,Math.random()*(2.95-len),len+.01);
    }
  },
  surroundings(pos,dry,flow,local,rowing,phase){
    const scene=Module.villageAudio;
    if(!scene || scene.context.state!=="running")return;
    const t=scene.context.currentTime;
    if(rowing>.1 && phase>0 && scene.phase<=0)this.cue("oar",Math.min(1,rowing));
    scene.phase=phase;
    if(t<(scene.nextDetail??2))return;
    const {heat,trees}=local(pos);
    scene.nextDetail=t+5+Math.random()*10;
    if(scene.speakers?.size)return;
    // Choose a single audible source at each pause, with soft spatial falloff.
    let level=0,detail;
    for(const [x,z,r,name] of localDetails){
      const gain=1-Math.hypot(x-pos.x,z-pos.z)/r;
      if(gain>level){level=gain;detail=name}
    }
    if(level>0 && Math.random()<.58){
      this.cue(detail,.53*level*(dry&&detail!=="crock"?.43:1),scene);
    }else if(heat>.08){
      this.cue("embers",heat);
      scene.nextDetail=t+1.6+Math.random()*4;
    }else if(!dry){
      if(flow>.35 && Math.random()<.55)this.cue("drip",flow);
      else if(pos.x>=65&&pos.z>224&&pos.z<996){
        const bells=Math.min(Math.hypot(pos.x-205,pos.z-400),Math.hypot(pos.x-713,pos.z-531));
        const smith=Math.hypot(pos.x-151,pos.z-584);
        if(smith<42)this.cue("forge",.6*(1-smith/42));
        else if(bells<97)this.cue("cowbell",.58*(1-bells/97));
        else if(Math.random()<.61)this.cue("gust",Math.min(.75,.14+pos.y/400));
      }
      else if(pos.x< -205){
        const dist=Math.hypot(pos.x+586,pos.z+111);
        if(dist<78&&Math.random()<.6)this.cue("wood",.48*(1-dist/78));
        else if(flow>.09)this.cue("cricket",.31);
        else this.cue(["twig","owl","leaves","leaves"][Math.floor(Math.random()*4)],.27);
      }else if(trees)this.cue("leaves");
    }
  },

  // Soft voiced fragments. Sweep two vowel resonances without phonemes or words.
  murmur(voice, distance, delay=0, scene=Module.villageAudio,length=0){
    if(!scene || scene.context.state!=="running" || distance>=9) return;
    const ctx=scene.context, start=ctx.currentTime+.025+delay;
    const source=ctx.createOscillator(), envelope=ctx.createGain();
    source.type="sawtooth";
    const base=102+(voice*37%92);
    const filters=[420,1120].map((hz,i)=>{
      const f=ctx.createBiquadFilter();
      f.type="bandpass";
      f.Q.value=i?5:3;
      f.frequency.value=hz;
      source.connect(f);
      f.connect(envelope);
      return f;
    });
    envelope.connect(scene.master);
    const gain=(length ? .12 : .14)*(1-distance/9)**2;
    let t=start;
    envelope.gain.setValueAtTime(0,t);
    const n=length?Math.ceil((.19+length*.046)/.17):3+Math.floor(Math.random()*4);
    const beat=(.19+length*.046)/n;
    source.frequency.setValueAtTime(base,start);
    const offset=j=>j===0 || j===n ? 0 : .017*Math.sin(j*2.1+voice);
    for(let i=0;i<n;i++){
      if(length && i && i%8===0){
        envelope.gain.linearRampToValueAtTime(0,t+.03);
        t+=.16;
        envelope.gain.setValueAtTime(0,t);
      }
      const span=length ? beat+offset(i+1)-offset(i) : .105+Math.random()*.141;
      source.frequency.linearRampToValueAtTime(base*(.94+.2*Math.random()-.1*i/n),t+.055);
      filters[0].frequency.linearRampToValueAtTime(245+Math.random()*290,t+.064);
      filters[1].frequency.linearRampToValueAtTime(790+Math.random()*530,t+.075);
      envelope.gain.linearRampToValueAtTime(gain*(.47+.53*Math.random()),t+span*.43);
      t+=span;
      envelope.gain.linearRampToValueAtTime(i===n-1?0:gain*.16,t);
    }
    source.start(start);
    source.stop(t+.025);
    const line={fade(){
      const now=ctx.currentTime;
      envelope.gain.cancelScheduledValues(now);
      envelope.gain.setTargetAtTime(0,now,.009);
      source.stop(now+.045);
      line.done?.();
    }};
    source.onended=()=>{source.disconnect();filters.forEach(f=>f.disconnect());envelope.disconnect();line.done?.();};
    return line;
  },
  PrepareVillageAudio: function () {
    if (Module["villageAudioPrepared"]) return;
    Module["villageAudioPrepared"] = true;
    function unlock() {
      try {
        var Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        var existing = Module["villageAudio"];
        if (existing) {
          if (existing.context.state === "suspended")
            existing.context.resume().catch(function () {});
          return;
        }
        var ctx = new Audio();
        var master = ctx.createGain();
        master.gain.value = 0.36;
        master.connect(ctx.destination);
        var noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        var samples = noise.getChannelData(0);
        for (var i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
        var wind = ctx.createBufferSource();
        wind.buffer = noise;
        wind.loop = true;
        var soft = ctx.createBiquadFilter();
        soft.type = "lowpass";
        soft.frequency.value = 180;
        var air = ctx.createGain();
        air.gain.value = 0.059;
        wind.connect(soft).connect(air).connect(master);
        wind.start();
        // Reuse the ambient noise through a soft, broad rain band.
        const rain=ctx.createGain(), veil=ctx.createBiquadFilter();
        veil.type="bandpass";
        veil.frequency.value=1850;
        veil.Q.value=.65;
        rain.gain.value=0;
        wind.connect(veil).connect(rain).connect(master);
        var sway = ctx.createOscillator();
        var swayAmount = ctx.createGain();
        sway.frequency.value = 0.21;
        swayAmount.gain.value = 0.021;
        sway.connect(swayAmount).connect(air.gain);
        sway.start();
        var music = ctx.createGain();
        music.gain.value = 0.54;
        // Gate the complete score, including delayed reflections, at the church door.
        const score=ctx.createGain();
        score.gain.value=1;
        score.connect(master);
        music.connect(score);
        var delay = ctx.createDelay(0.6);
        var echo = ctx.createGain();
        echo.gain.value = 0.15;
        music.connect(delay).connect(echo).connect(score);
        delay.delayTime.value = 0.28;
        var chords = [
          [45, 55, 59, 60, 64],
          [41, 52, 55, 57, 60],
          [43, 53, 57, 62, 65],
          [40, 50, 55, 59, 62],
          [45, 55, 60, 64, 67],
          [38, 48, 53, 57, 64],
          [43, 53, 59, 62, 69],
          [40, 50, 56, 59, 65],
        ];
        var melody = [
          [69, 67, 64],
          [64, 62, 60],
          [65, 69, 67],
          [67, 62, 59],
          [72, 71, 67],
          [69, 64, 65],
          [69, 65, 62],
          [65, 64, 59],
        ];
        var inn = ctx.createGain(),
          river = ctx.createGain();
        inn.gain.value = river.gain.value = 0;
        function distant(bus, frequency, seconds, wet) {
          var filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.value = frequency;
          var reflection = ctx.createDelay(1.4),
            tail = ctx.createGain();
          reflection.delayTime.value = seconds;
          tail.gain.value = wet;
          bus.connect(filter);
          filter.connect(score);
          filter.connect(reflection).connect(tail).connect(score);
        }
        distant(inn, 1050, 0.32, 0.27);
        var water = ctx.createBufferSource(),
          waterFilter = ctx.createBiquadFilter();
        water.buffer = noise;
        water.loop = true;
        waterFilter.type = "bandpass";
        waterFilter.frequency.value = 545;
        waterFilter.Q.value = 0.42;
        water.connect(waterFilter).connect(river).connect(master);
        water.start();
        // Bowed unisons share the piano bus, including its echo and church fade.
        const sections = [
          [0,1,.72,.48,.23,.27,.17,.09,.08,.035,.03], // bass and cello
          [0,1,.56,.41,.29,.14,.11,.06,.04,.025],   // viola
          [0,1,.48,.32,.19,.15,.08,.06,.035,.02]    // violin
        ].map(partials=>ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials)));
        function strings(midi,hz,start,velocity,length){
          const section=midi<48?0:midi<60?1:2;
          const peak=velocity*[.068,.062,.094][section];
          const attack=Math.min(length*.32,[.38,.29,.21][section]);
          const release=start+length*.73;
          const end=start+length+.09;
          const bow=ctx.createGain();
          bow.gain.setValueAtTime(0,start);
          bow.gain.linearRampToValueAtTime(peak,start+attack);
          bow.gain.linearRampToValueAtTime(peak*.76,release);
          bow.gain.linearRampToValueAtTime(0,end);
          bow.connect(music);
          // Slightly different intonation and vibrato speeds within each desk.
          for(const side of [-1,1]){
            const player=ctx.createOscillator();
            player.setPeriodicWave(sections[section]);
            player.frequency.value=hz;
            const drift=Float32Array.from({length:Math.ceil(length*36)+6},(_,i)=>{
              const t=i/36;
              return side*3.6 + Math.min(1,t/.54)*(3+section)*Math.sin(t*(29+side*1.7)+midi);
            });
            player.detune.setValueCurveAtTime(drift,start,end-start);
            player.connect(bow);
            player.start(start);
            player.stop(end);
          }
        }
        let reprise=false;
        var playsLeft=Math.random()<.5?2:3;
        let order=shuffle(), cursor=0;
        var track=order[cursor], phrase=0, silenceUntil=0, bar = 0,
          next = ctx.currentTime + 0.35,
          playing = -1;
        // Keep one decoded performance. The bar clock also drives the live string parts.
        const piano=ctx.createGain();
        piano.gain.value=.38;
        piano.connect(music);
        let recording=null, loading=false, source=null, offset=0, epoch=0;
        async function loadPiano(){
          recording=null;
          if(!ctx.decodeAudioData)return;
          loading=true;
          const abort=new AbortController();
          const timeout=setTimeout(()=>abort.abort(),15000);
          try{
            const response=await fetch("./music/distant-"+track+".mp3",{signal:abort.signal});
            if(!response.ok)throw Error("Piano download failed");
            recording=await ctx.decodeAudioData(await response.arrayBuffer());
          }catch{
            // Keep the original piano available if a download fails.
            recording=null;
          }finally{
            clearTimeout(timeout);
            loading=false;
          }
        }
        function releasePiano(){
          if(!source)return;
          source.stop(ctx.currentTime+.16);
          source=null;
        }
        loadPiano();
        function note(bus, midi, start, velocity, length) {
          var hz = 440 * Math.pow(2, (midi - 69) / 12);
          if(reprise && bus===music)strings(midi,hz,start,velocity,length);
          if(bus===music && recording)return;
          var partials = [1, 2.001, 3.008, 4.017];
          for (var h = 0; h < partials.length; h++) {
            var tone = ctx.createOscillator(),
              envelope = ctx.createGain();
            var peak =
              velocity *
              [0.58, 0.24, 0.1, 0.035][
                h
              ];
            tone.frequency.value = hz * partials[h];
            envelope.gain.setValueAtTime(0.0001, start);
            envelope.gain.exponentialRampToValueAtTime(
              peak,
              start + 0.008,
            );
              envelope.gain.exponentialRampToValueAtTime(
                Math.max(0.00011, peak * 0.21),
                start + 0.15,
              );
            envelope.gain.exponentialRampToValueAtTime(
              0.0001,
              start + length / (1 + h * 0.18),
            );
            tone.connect(envelope).connect(bus);
            tone.start(start);
            tone.stop(start + length + 0.06);
          }
        }
        var scene = {
          context: ctx,
          master: master,
          noise: noise,
          music: music,
          score,
          inn: inn,
          rain,veil,
          river: river,
          mode: 0,
          flow: 0,
        };
        Module["villageAudio"] = scene;
        ctx.resume().catch(function () {});
        const innMusic=innPlayer(ctx,inn);
        var rag = [
          [57, 64, 67, 69],
          [55, 62, 65, 67],
          [53, 60, 62, 65],
          [52, 59, 62, 65],
          [57, 60, 64, 67],
          [53, 57, 64, 69],
          [55, 59, 62, 65],
          [52, 56, 62, 65],
        ];
        setInterval(function () {
          if (document.hidden || ctx.state !== "running") return;
          if (playing !== scene.mode) {
            releasePiano();
            if(playing===1)innMusic.leave();
            playing = scene.mode;
            bar = 0;
            next = Math.max(ctx.currentTime + .08,playing===0?silenceUntil:0);
          }
          if(playing===1 && innMusic.tick())return;
          if (next < ctx.currentTime) next = ctx.currentTime + 0.06;
          if (next > ctx.currentTime + 0.24) return;
          if (playing === 2 || (playing===0 && loading)) return;
          const barStart=next;
          if(playing===0 && recording && (!source || Math.abs(next-epoch-offset)>.04)){
            releasePiano();
            source=ctx.createBufferSource();
            source.buffer=recording;
            source.connect(piano);
            epoch=next-offset;
            source.start(next,offset);
          }
          if (playing === 1) {
            var harmony = rag[bar % rag.length],
              tune = melody[bar % melody.length];
            for (var beat = 0; beat < 4; beat++) {
              var when = next + beat * 0.455;
              if (beat % 2 === 0)
                note(
                  inn,
                  harmony[0] - 12 + (beat === 2 ? 7 : 0),
                  when,
                  0.11,
                  0.6,
                );
              else
                harmony.slice(1).forEach(function (midi) {
                  note(inn, midi, when, 0.054, 0.56);
                });
            }
            tune.forEach(function (midi, index) {
              note(
                inn,
                midi,
                next + [0.15, 0.655, 1.37][index],
                0.073 - index * 0.009,
                0.56,
              );
            });
            next += 1.82;
          } else if(track){
            next+=pianoBar(track,phrase,(pitch,offset,gain,duration)=>
              note(music,pitch,next+offset,gain,duration));
          } else {
            var chord = chords[phrase],
              line = melody[phrase];
            note(music, chord[0], next, 0.13, 3.1);
            for (var n = 1; n < chord.length; n++)
              note(music, chord[n], next + 0.19 + n * 0.035, 0.086, 3.3);
            for (var m = 0; m < line.length; m++)
              note(
                music,
                line[m],
                next + [0.83, 1.66, 2.52][m],
                0.106 - m * 0.014,
                2.2,
              );
            next += 3.77 + (phrase % 3 === 2 ? 0.21 : 0);
          }
          if(playing===0)offset+=next-barStart;
          if(playing===0 && ++phrase===(pieces[track].bars?.length??chords.length)){
            phrase=0;
            offset=0;
            source=null; // let the recorded room tail decay across the repeat
            reprise=--playsLeft>0;
            if(!reprise){
              next+=pieces[track].rest;
              silenceUntil=next;
              if(++cursor===order.length){
                order=shuffle(order);
                cursor=0;
              }
              track=order[cursor];
              loadPiano();
              playsLeft=Math.random()<.5?2:3;
            }
          }
          bar++;
        }, 110);
        document.addEventListener("visibilitychange", function () {
          master.gain.setTargetAtTime(
            document.hidden ? 0 : 0.36,
            ctx.currentTime,
            0.08,
          );
        });
      } catch (error) {
        console.warn("Village audio unavailable", error.message);
      }
    }
    document.addEventListener("pointerup", unlock, true);
    document.addEventListener("keydown", unlock, true);
  },
  indoorRain(pos,doors,windows){
    let level=.24;
    function opening(p,y,strength){
      const d2=(p.x-pos.x)**2+(p.z-pos.z)**2+(y-pos.y-1.28)**2;
      if(d2<12.25)level=Math.max(level,.24+strength*(1-d2/12.25)**2);
    }
    for(const d of doors)if(d.open>0)opening(d,d.y+1.15,.74*d.open);
    for(const p of windows)opening(p,p.y,.47);
    return level;
  },
  VillageSoundscape: function (place, flow, dry=false, exposure=dry?.24:1,west=1) {
    var scene = Module["villageAudio"];
    if (!scene || scene.context.state !== "running") return;
    var now = scene.context.currentTime;
    if(scene.exposure==null || Math.abs(exposure-scene.exposure)>.01){
      scene.exposure=exposure;
      scene.veil?.frequency.setTargetAtTime(585+1265*exposure,now,.69);
      scene.rain.gain.setTargetAtTime(.007*exposure,now,.55);
    }
    if (scene.mode !== place || Math.abs((scene.west??1)-west)>.01 || (west===0&&scene.west!==0)) {
      scene.west=west;
      scene.mode = place;
      scene.score.gain.setTargetAtTime(place===2?0:1,now,place===2 ? .045 : .3);
      scene.music.gain.setTargetAtTime(place === 0 ? 0.54*west : 0, now, 0.65);
      scene.inn.gain.setTargetAtTime(place === 1 ? 0.5 : 0, now, 0.55);

    }
    const riverLevel=flow*(place===0?.029:.008)*(.36+.64*exposure);
    if (scene.riverLevel==null || Math.abs(scene.riverLevel-riverLevel)>.0005 || (!riverLevel && scene.riverLevel)) {
      scene.riverLevel=riverLevel;
      scene.river.gain.setTargetAtTime(
        riverLevel,
        now,
        0.65,
      );
    }
  },
  VillageFootstep: function (ground) {
    var audio = Module["villageAudio"];
    if (!audio || audio.context.state !== "running") return;
    var ctx = audio.context,
      now = ctx.currentTime;
    var step = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();
    step.buffer = audio.noise;
    // Cobble taps, soil scuffs, and wooden floor thumps use different envelopes.
    var profiles = [
      { frequency: 1330, q: 1.3, level: 0.052, attack: 0.004, length: 0.077 },
      { frequency: 430, q: 0.57, level: 0.033, attack: 0.019, length: 0.135 },
      { frequency: 285, q: 2.1, level: 0.043, attack: 0.006, length: 0.102 },
      {frequency:1110,q:.44,level:.028,attack:.024,length:.21},
      {frequency:1710,q:.73,level:.032,attack:.032,length:.18},
      {frequency:2010,q:1.13,level:.037,attack:.009,length:.104},
    ];
    var profile = profiles[ground] || profiles[1];
    filter.type = "bandpass";
    filter.frequency.value = profile.frequency * (0.91 + Math.random() * 0.18);
    filter.Q.value = profile.q;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(profile.level, now + profile.attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + profile.length);
    step.connect(filter).connect(gain).connect(audio.master);
    step.start(now, Math.random() * 2, profile.length + 0.015);
  },
  stopMouthSound() {
    for (const source of Module.mouthSources || []) {
      try {
        source.stop();
      } catch {
        /* Already closed by the browser. */
      }
    }
    Module.mouthSources?.clear();
  },
  VillageMouthSound(kind) {
    // A failed audio device must never interrupt the render loop.
    try {
      this.stopMouthSound();
      this.playMouthSound(kind);
    } catch (error) {
      this.stopMouthSound();
      console.warn("Mouth audio unavailable", error.message);
    }
  },
  playMouthSound(kind, scene = Module.villageAudio) {
    const ctx = scene?.context;
    if (!ctx || ctx.state !== "running") return;
    Module.mouthSources ??= new Set();
    var offsets = kind === 0 ? [0, 0.24, 0.65] : [0, 0.21, 0.43, 0.69];
    offsets.forEach(function (offset, index) {
      var start = ctx.currentTime + offset,
        length = kind === 0 ? 0.18 : index === 0 ? 0.104 : 0.075;
      var buffer = ctx.createBuffer(
        1,
        Math.ceil(length * ctx.sampleRate),
        ctx.sampleRate,
      );
      var samples = buffer.getChannelData(0),
        drift = 0;
      for (var i = 0; i < samples.length; i++) {
        var seed = Math.random() * 2 - 1,
          t = i / samples.length;
        drift = 0.74 * drift + 0.26 * seed;
        var ripple = Math.sin(
          (i / ctx.sampleRate) * Math.PI * 2 * (kind === 0 ? 94 - 30 * t : 218),
        );
        samples[i] =
          (kind === 0
            ? 0.52 * drift + 0.48 * ripple * drift
            : index === 0
              ? 0.67 * seed + 0.33 * drift
              : drift) *
          Math.sin(Math.PI * t) *
          Math.exp(-t * 3);
      }
      var source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = buffer;
      filter.type = "bandpass";
      filter.Q.value = 0.64;
      filter.frequency.value =
        kind === 0
          ? index === 2
            ? 370
            : 640
          : index === 0
            ? kind === 1
              ? 2100
              : 1150
            : 550;
      gain.gain.value = index === 0 ? 0.108 : 0.076;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(scene.master);
      source.onended = () => Module.mouthSources.delete(source);
      source.start(start);
      Module.mouthSources.add(source);
    });
  },
  PaintTownMenu: function (accountMenu=false) {
    var panel = document.getElementById("menu");
    if (!panel || panel.querySelector("canvas[data-town-menu]")) return;
    var canvas = document.createElement("canvas");
    canvas.dataset.townMenu="";
    canvas.width = 1000;
    canvas.height = 760;
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none";
    panel.insertBefore(canvas, panel.firstChild);
    var ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }
    var layers = Array.from(panel.children).slice(1);
    var seed = 2717;
    function rand() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function polygon(points, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(function (p, i) {
        if (i) ctx.lineTo(p[0], p[1]);
        else ctx.moveTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.fill();
    }
    var sky = ctx.createLinearGradient(0, 0, 0, 760);
    sky.addColorStop(0, "#171e28");
    sky.addColorStop(0.54, "#64616b");
    sky.addColorStop(1, "#ae8267");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1000, 760);
    for (var layer = 0; layer < 4; layer++) {
      var points = [];
      for (var x = -20; x <= 1020; x += 16)
        points.push([
          x,
          346 +
            layer * 55 +
            Math.sin(x / (110 + layer * 14) + layer * 1.4) * 71 +
            Math.sin(x / 44 + layer) * 21 +
            rand() * 24,
        ]);
      points.push([1020, 760], [-20, 760]);
      polygon(points, ["#555761", "#444650", "#323840", "#282f33"][layer]);
      var haze = ctx.createLinearGradient(
        0,
        355 + layer * 50,
        0,
        505 + layer * 50,
      );
      haze.addColorStop(0, "#a09aa000");
      haze.addColorStop(1, "#a09aa030");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 355 + layer * 50, 1000, 150);
    }
    for (var i = 0; i < 83; i++) {
      var x = rand() * 1000,
        y = 555 + rand() * 207,
        h = 24 + rand() * 84;
      var w = h * (0.23 + rand() * 0.22);
      ctx.fillStyle = i % 3 ? "#242926" : "#2c3330";
      ctx.fillRect(x, y - h * 0.75, w, h);
      polygon(
        [
          [x - w * 0.2, y - h * 0.69],
          [x + w * 0.55, y - h],
          [x + w * 1.22, y - h * 0.69],
        ],
        i % 3 ? "#202624" : "#29292b",
      );
      if (i % 3 === 0) {
        var glow = ctx.createRadialGradient(
          x + w * 0.56,
          y - h * 0.38,
          0,
          x + w * 0.56,
          y - h * 0.38,
          17,
        );
        glow.addColorStop(0, "#e8a95b66");
        glow.addColorStop(1, "#e8a95b00");
        ctx.fillStyle = glow;
        ctx.fillRect(x + w * 0.56 - 17, y - h * 0.38 - 17, 34, 34);
        ctx.fillStyle = "#d5a160";
        ctx.fillRect(
          x + w * 0.47,
          y - h * 0.44,
          Math.max(2, w * 0.13),
          Math.max(4, h * 0.1),
        );
      }
    }
    var grain = ctx.getImageData(0, 0, 1000, 760);
    for (var k = 0; k < grain.data.length; k += 4) {
      var n = (rand() - 0.5) * 14;
      grain.data[k] += n;
      grain.data[k + 1] += n;
      grain.data[k + 2] += n;
    }
    ctx.putImageData(grain, 0, 0);
    var edge = ctx.createRadialGradient(500, 370, 122, 500, 370, 627);
    edge.addColorStop(0, "#14101912");
    edge.addColorStop(1, "#100b0ce8");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, 1000, 760);
    if(accountMenu)return;
    var ornament = layers[39],
      title = layers[40],
      button = panel.querySelector("button");
    if (ornament) {
      ornament.style.bottom = "65%";
      ornament.style.color = "#dfba86";
    }
    if (title) {
      title.style.cssText +=
        "font-size:clamp(39px,9.5vw,102px);bottom:49%;padding:0 6%;box-sizing:border-box;color:#f3e0bb;text-shadow:0 3px 22px #16141b,0 1px #2b221e;";
    }
    if (button) {
      button.style.cssText +=
        "background:#2f231eeb;border:1px solid #b78a55;box-shadow:0 0 0 3px #392d26cc,0 6px 26px #16121799;color:#f5dfb6;";
      button.style.top = "60%";
    }
  },
};

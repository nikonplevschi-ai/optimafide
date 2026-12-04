const routeText = {
  ro: ['Pauză','Continuă','Repetă traseul','Tot traseul','Înapoi la traseu','Centrul Optima Fide','Piața Marii Adunări Naționale','Circul din Chișinău','Poșta Veche · Calea Orheiului','Stăuceni','Sensul giratoriu M1–R4','Spre Goianul Nou','Strada Gloriei','Pornește traseul'],
  ru: ['Пауза','Продолжить','Повторить маршрут','Весь маршрут','Вернуться к маршруту','Центр Optima Fide','Площадь Великого Национального Собрания','Кишинёвский цирк','Старая Почта · Каля Орхеюлуй','Ставчены','Круговой перекрёсток M1–R4','В сторону Гоянул Ноу','Улица Глорией','Начать маршрут'],
  en: ['Pause','Resume','Replay route','Entire route','Follow route','Optima Fide Centre','Great National Assembly Square','Chișinău Circus','Poșta Veche · Calea Orheiului','Stăuceni','M1–R4 roundabout','Towards Goianul Nou','Gloriei Street','Start route']
};
async function mountRoute(canvas,google,toggle) {
  const words=routeText[document.documentElement.lang] || routeText.ro;
  const overviewLabel={ro:'Moldova · Chișinău',ru:'Молдова · Кишинёв',en:'Moldova · Chișinău'}[document.documentElement.lang];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const destination=[28.8964502,47.1198136];
  const response=await fetch('/assets/js/chisinau-route.json');
  if(!response.ok) throw Error('Route unavailable');
  const points=(await response.json()).map(([lat,lon])=>[lon,lat]);
  const distance=[0];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i], [a,b]=points[i-1];
    distance.push(distance[i-1]+Math.hypot((x-a)*Math.cos(y*Math.PI/180),y-b)*111195);
  }
  const total=distance.at(-1);
  function sample(m){
    let i=1;
    while(i<distance.length-1 && distance[i]<m)i++;
    const f=Math.max(0,Math.min(1,(m-distance[i-1])/(distance[i]-distance[i-1])));
    return {i,xy:points[i-1].map((a,k)=>a+(points[i][k]-a)*f)};
  }
  const add=(parent,tag,txt,cls)=>{
    const el=document.createElement(tag);
    if(txt)el.textContent=txt;
    if(cls)el.className=cls;
    parent.append(el);return el;
  };
  const panel=document.createElement('div');
  canvas.after(panel);panel.className='route-journey';
  const place=add(panel,'p',words[6]);place.setAttribute('role','status');
  const controls=add(panel,'div',null,'route-actions');
  function button(label,fn){const el=add(controls,'button',label);el.type='button';el.onclick=fn;return el;}
  const card=add(panel,'article',null,'route-arrival');card.hidden=true;
  const photo=canvas.closest('section').querySelector('.reach-map-heading img').cloneNode(false);
  card.append(photo);photo.alt=words[5];add(card,'h4',words[5]);add(card,'p','str. Gloriei nr. 4, Goianul Nou, Stăuceni, Moldova');
  const links=add(card,'div',null,'route-actions');
  for(const source of [google,google.parentElement.querySelector('a[href*="waze.com"]')]){
    const a=source.cloneNode(true);a.removeAttribute('id');links.append(a);
  }
  function script(src,css){
    if(!document.querySelector('link[href="'+css+'"]')){
      const link=document.createElement('link');link.rel='stylesheet';link.href=css;document.head.append(link);
    }
    return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s);});
  }
  const bounds=[[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]];
  const attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  const arrow=()=>{const el=document.createElement('div');el.className='route-vehicle';el.innerHTML='<svg width="30" height="32" viewBox="0 0 30 32" aria-hidden="true"><path d="M15 2 27 28 15 22 3 28Z" fill="#19634d" stroke="#e4c078" stroke-width="2"/></svg>';return el;};
  const logo=()=>{const img=document.createElement('img');img.className='route-destination';img.src='/assets/icons/foundation-logo.webp';img.alt=words[5];return img;};
  let view,metres=0,heading=0,following=true,running=false,last=0,frame=0,arrived=false;
  const country=[[26.60,45.46],[30.17,48.50]];
  let introduction=0, started=false, resumeApproach=false;
  function manual(){if(introduction)pause();following=false;}
  function announce(index){
    const steps=[[322,12],[302,11],[286,10],[188,9],[121,8],[44,7],[0,6]];
    const label=words[steps.find(([start])=>index>=start)[1]];
    if(place.textContent!==label)place.textContent=label;
  }
  const feature=coords=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}});
  async function globe(){
    if(!window.maplibregl)await script('/assets/vendor/maplibre/maplibre-gl-csp.js','/assets/vendor/maplibre/maplibre-gl.css');
    const gl=window.maplibregl;
    gl.setWorkerUrl('/assets/vendor/maplibre/maplibre-gl-csp-worker.js');
    const map=new gl.Map({container:canvas,bounds:country,fitBoundsOptions:{padding:18},pitch:0,attributionControl:{compact:true},style:{version:8,sources:{street:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution}},layers:[{id:'road',type:'raster',source:'street'}]}});
    try {await new Promise((ok,fail)=>{const timer=setTimeout(()=>fail(Error('Map timeout')),15000);map.once('style.load',()=>{clearTimeout(timer);ok();});});}
    catch(e){map.remove();throw e;}
    map.addSource('buildings',{type:'geojson',data:'/assets/js/route-buildings.json'});
    map.addLayer({id:'buildings',type:'fill-extrusion',source:'buildings',minzoom:14,paint:{'fill-extrusion-height':['get','height'],'fill-extrusion-color':'#c2b9a7','fill-extrusion-opacity':0.65}});
    for(const [id,color,data] of [['route','#726c55',points],['trail','#08765a',[points[0],points[0]]]]){
      map.addSource(id,{type:'geojson',data:feature(data)});map.addLayer({id,type:'line',source:id,paint:{'line-color':color,'line-width':id==='trail'?5:3}});
    }
    const vehicle=new gl.Marker({element:arrow(),rotationAlignment:'map'}).setLngLat(points[0]).addTo(map);
    const start=add(document.createDocumentFragment(),'span',words[6],'route-label');
    new gl.Marker({element:start,anchor:'bottom',offset:[0,-18]}).setLngLat(points[0]).addTo(map);
    new gl.Marker({element:logo()}).setLngLat(destination).addTo(map);
    const markScale=()=>canvas.classList.toggle('route-country-view',map.getZoom()<10);
    map.on('zoom',markScale);markScale();
    map.touchZoomRotate.enable();map.scrollZoom.disable();
    for(const event of ['dragstart','rotatestart','zoomstart','pitchstart'])map.on(event,e=>{if(e.originalEvent)manual();});
    return {draw(xy,bearing,line,zoom){vehicle.setLngLat(xy).setRotation(bearing);map.getSource('trail').setData(feature(line));if(following)map.jumpTo({center:xy,bearing,zoom,pitch:45});},
      country(){map.fitBounds(country,{padding:18,bearing:0,pitch:0,duration:0});},
      approach(done){map.once('moveend',done);map.flyTo({center:points[0],zoom:14.5,pitch:45,bearing:135,duration:4200});},
      stop(){map.stop();},
      overview(){map.fitBounds(bounds,{padding:38,pitch:0,bearing:0,duration:0});},
      finish(){map.easeTo({center:destination,pitch:35,zoom:16,duration:reduce.matches?0:650});},
      resize(){map.resize();},remove(){map.remove();}};
  }
  async function flat(){
    if(!window.L)await script('/assets/vendor/leaflet/leaflet.js','/assets/vendor/leaflet/leaflet.css');
    const reverse=p=>[p[1],p[0]];
    const map=L.map(canvas,{scrollWheelZoom:false,zoomAnimation:false});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution}).addTo(map);
    L.polyline(points.map(reverse),{color:'#766f59',weight:3}).addTo(map);
    const trail=L.polyline([],{color:'#08765a',weight:5}).addTo(map);
    L.circleMarker(reverse(points[0]),{radius:4}).addTo(map).bindTooltip(words[6],{permanent:true});
    L.marker(reverse(destination),{icon:L.divIcon({html:logo(),className:'',iconSize:[36,36]}),title:words[5]}).addTo(map);
    const el=arrow();const marker=L.marker(reverse(points[0]),{icon:L.divIcon({html:el,className:'',iconSize:[30,32]})}).addTo(map);
    map.on('dragstart',manual);
    map.on('zoomend',()=>canvas.classList.toggle('route-country-view',map.getZoom()<10));
    return {draw(xy,bearing,line,zoom){marker.setLatLng(reverse(xy));el.style.transform='rotate('+bearing+'deg)';trail.setLatLngs(line.map(reverse));if(following)map.setView(reverse(xy),Math.round(zoom),{animate:false});},
      country(){map.fitBounds(country.map(reverse),{padding:[18,18],animate:false});},
      approach(done){map.once('moveend',done);map.flyTo(reverse(points[0]),15,{duration:3});},
      stop(){map.stop();},
      overview(){map.fitBounds(bounds.map(reverse),{padding:[28,28]});},finish(){map.setView(reverse(destination),16);},resize(){map.invalidateSize();},remove(){map.remove();}};
  }
  function pause(){cancelAnimationFrame(frame);running=false;resumeApproach=Boolean(introduction);introduction=0;view?.stop();last=0;play.textContent=words[arrived?2:started?1:13];}
  function paint(){
    const {i,xy}=sample(metres), ahead=sample(Math.min(total,metres+15)).xy;
    if(metres<total){const angle=Math.atan2((ahead[0]-xy[0])*Math.cos(xy[1]*Math.PI/180),ahead[1]-xy[1])*180/Math.PI;
      heading+=((angle-heading+540)%360-180)*(metres?0.24:1);}
    view.draw(xy,heading,[...points.slice(0,i),xy],14.5+Math.max(0,1-(total-metres)/600)*1.5);announce(i);
  }
  function finish(overview){pause();metres=total;following=false;paint();arrived=true;card.hidden=false;play.textContent=words[reduce.matches?3:2];place.textContent=words[5];if(overview)view.overview();else view.finish();}
  function tick(now){
    if(!running)return;
    if(!last || now-last>=32){
      const slow=metres>distance[285] && metres<distance[309];
      const speed=slow?18:Math.min(340,65+(total-metres)*.65);
      metres=Math.min(total,metres+Math.min(now-(last||now),100)*speed/1000);last=now;
      if(metres>=total)return finish(false);paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function run(){if(reduce.matches)return finish(true);if(arrived){metres=0;arrived=false;started=false;resumeApproach=false;card.hidden=true;}const first=!started;started=true;following=true;running=true;play.textContent=words[0];
    const startDriving=()=>{paint();last=0;frame=requestAnimationFrame(tick);};
    if(!first && !resumeApproach){startDriving();return;}
    place.textContent=overviewLabel;if(first)view.country();resumeApproach=false;introduction=1;
    view.approach(()=>{if(!introduction || !running)return;introduction=0;startDriving();});}
  const play=toggle;play.textContent=words[13];
  button(words[3],()=>{pause();following=false;view.overview();});
  button(words[4],()=>{following=true;if(arrived)view.finish();else paint();});
  const mode=button('2D',async()=>{pause();mode.disabled=true;view.remove();view=await flat();mode.hidden=true;following=false;paint();view.overview();});
  try {
    if(reduce.matches || navigator.deviceMemory<=2)throw Error('2D');
    view=await globe();
  } catch {
    try {view=await flat();mode.hidden=true;}catch(e){panel.remove();throw e;}
  }
  if(reduce.matches)finish(true);else {view.country();place.textContent=overviewLabel;}
  reduce.addEventListener('change',()=>{if(reduce.matches)finish(true);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && running)pause();});
  return {togglePlayback(){if(running)pause();else run();}};
}

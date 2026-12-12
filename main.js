import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BikeController } from './BikeController.js';
import { CombatSystem } from './CombatSystem.js';
import { TrackManager } from './TrackManager.js';
import { AudioEngine } from './AudioEngine.js';

const $=id=>document.getElementById(id);
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.useLegacyLights=false;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xa7b7bf);scene.fog=new THREE.FogExp2(0xa6b3b3,.00032);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,1800);camera.position.set(0,5,12);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.012,.035,.96);composer.addPass(bloom);
const hemiLight=new THREE.HemisphereLight(0xe2edf5,0x5b554b,.82);scene.add(hemiLight);const fill=new THREE.DirectionalLight(0xd8e2eb,.62);fill.position.set(55,32,65);scene.add(fill);const sunLight=new THREE.DirectionalLight(0xffe8d1,2.0);sunLight.position.set(-80,110,35);sunLight.castShadow=true;sunLight.shadow.mapSize.set(3072,3072);sunLight.shadow.camera.left=-55;sunLight.shadow.camera.right=55;sunLight.shadow.camera.top=70;sunLight.shadow.camera.bottom=-70;sunLight.shadow.bias=-.00025;scene.add(sunLight);sunLight.target.position.set(0,0,-40);scene.add(sunLight.target);
const track=new TrackManager(scene);track.onLighting=({exposure,hemi:hemiIntensity,sun:sunIntensity,storm})=>{renderer.toneMappingExposure=exposure;hemiLight.intensity=hemiIntensity;sunLight.intensity=sunIntensity;sunLight.userData.baseIntensity=sunIntensity;fill.intensity=storm?1.25:1.55;};track.onLightning=()=>{sunLight.intensity=7;setTimeout(()=>{sunLight.intensity=sunLight.userData.baseIntensity??1.25;},90);};const player=new BikeController(scene,0x13cfc2);const audio=new AudioEngine();let combat;let started=false,paused=false,finished=false,elapsed=0,raceTime=0,nextCheckpoint=2100,checkpointIndex=0,bestTime=(()=>{try{return Number(localStorage.getItem('coastline-best-time')||0)}catch(e){return 0}})();const keys={w:false,a:false,s:false,d:false,shift:false,f:false};let cameraLook=new THREE.Vector3(0,1.1,-22),cameraVelocity=new THREE.Vector3();
function hitToast(message,level=0){
    const toast=$('toast');
    toast.textContent=message;
    toast.classList.add('show');
    clearTimeout(hitToast.timer);
    hitToast.timer=setTimeout(()=>toast.classList.remove('show'),850);

    if(level>0){
        $('combat-flash').style.opacity='.8';
        setTimeout(()=>$('combat-flash').style.opacity='0',90);
    }
}
combat=new CombatSystem(scene,player,audio,hitToast);
const bikeChoice=$('bike-choice'),riderChoice=$('rider-choice'),weatherChoice=$('weather-choice'),weatherSelect=$('weather-select');
function applyGarageChoices(){player.applyBikePreset(bikeChoice?.value||'Kawasaki');player.applyRiderPreset(riderChoice?.value||'Street');track.setWeather(weatherChoice?.value||'clear');}
bikeChoice?.addEventListener('change',applyGarageChoices);riderChoice?.addEventListener('change',applyGarageChoices);weatherChoice?.addEventListener('change',()=>{track.setWeather(weatherChoice.value);if(weatherSelect)weatherSelect.value=weatherChoice.value;});weatherSelect?.addEventListener('change',()=>{track.setWeather(weatherSelect.value);if(weatherChoice)weatherChoice.value=weatherSelect.value;hitToast(`WEATHER // ${weatherSelect.value.toUpperCase()}`);});applyGarageChoices();if(weatherSelect)weatherSelect.value=weatherChoice?.value||'clear';
scene.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
function setKey(key,value){if(key===' ')key='space';if(key==='w'||key==='a'||key==='s'||key==='d'||key==='shift'||key==='f')keys[key]=value;}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();setKey(k,true);if(!e.repeat&&started&&!paused){if(k==='q')attack(-1);if(k==='e')attack(1);if(k===' ')kick();if(k==='escape')togglePause();}});
window.addEventListener('keyup',e=>setKey(e.key.toLowerCase(),false));window.addEventListener('blur',()=>{for(const k of Object.keys(keys))keys[k]=false;});
function attack(side){if(player.strike(side)){player.weaponMesh.visible=combat.weapon!=='Fists';player.weaponMesh.scale.z=combat.weapon==='Chain'?1.5:1;}}
function kick(){player.kickNow();}
canvas.addEventListener('mousedown',e=>{if(!started||paused)return;if(e.button===0)attack(-1);if(e.button===2)attack(1);});canvas.addEventListener('contextmenu',e=>e.preventDefault());
for(const btn of document.querySelectorAll('.mobile-controls button')){const k=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();if(k==='space')kick();else if(k==='q')attack(-1);else if(k==='e')attack(1);else setKey(k,true);});btn.addEventListener('pointerup',()=>setKey(k,false));btn.addEventListener('pointercancel',()=>setKey(k,false));btn.addEventListener('pointerleave',()=>setKey(k,false));}
$('start-btn').addEventListener('click',()=>{
  try {
    applyGarageChoices();
    started=true;paused=false;finished=false;raceTime=0;checkpointIndex=0;nextCheckpoint=2100;
    $('start-screen').classList.add('hidden');
    $('boot-error')?.classList.add('hidden');
    audio.start();
    hitToast('RACE STARTED');
  } catch (error) {
    started=false;
    const panel=$('boot-error'),message=$('boot-error-message');
    if(panel&&message){message.textContent=error?.stack||error?.message||String(error);panel.classList.remove('hidden');}
    console.error('Unable to start COASTLINE // REDLINE:',error);
  }
});
function togglePause(){if(!started)return;paused=!paused;$('pause-screen').classList.toggle('hidden',!paused);if(paused)audio.stop();else audio.resume();}
$('pause-btn').addEventListener('click',togglePause);$('resume-btn').addEventListener('click',togglePause);$('restart-btn').addEventListener('click',()=>location.reload());$('finish-retry').addEventListener('click',()=>location.reload());
function formatTime(t){const m=Math.floor(t/60),sec=Math.floor(t%60),cs=Math.floor((t%1)*100);return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;}
function updateHud(){const speed=Math.max(0,Math.round(player.speed*3.6));const gear=speed<18?1:speed<48?2:speed<82?3:speed<125?4:speed<175?5:6;const gearBands=[0,18,48,82,125,175,230];const bandStart=gearBands[gear-1],bandEnd=gearBands[gear];const load=THREE.MathUtils.clamp((speed-bandStart)/Math.max(1,bandEnd-bandStart),0,1);const rpm=Math.min(12,1.25+load*8.7+(keys.w?.9:.15)+(player.boosting?.55:0));$('speed').textContent=String(speed).padStart(3,'0');$('rpm').textContent=rpm.toFixed(1);$('speed-needle').style.transform=`rotate(${-130+Math.min(1,speed/310)*260}deg)`;$('rpm-needle').style.transform=`rotate(${-130+(rpm/12)*260}deg)`;$('rpm-bar').style.width=`${rpm/12*100}%`;$('gear').textContent=String(gear);$('engine-state').textContent=player.crashed?'STALLED':player.boosting?'BOOST':keys.w?'ON LOAD':speed<4?'IDLE':'RUNNING';$('nitro-bar').style.width=`${player.nitro}%`;$('nitro-label').textContent=player.nitro>4?(player.boosting?'BOOST ACTIVE':'READY'):'RECHARGING';$('health-bar').style.width=`${player.health}%`;$('health-value').textContent=`${Math.round(player.health)}%`;$('weapon-name').textContent=combat.weapon==='Fists'?'BARE KNUCKLES':combat.weapon.toUpperCase();$('weapon-count').textContent=combat.weapon==='Fists'?'∞':'01';$('position').textContent=String(Math.min(7,combat.position)).padStart(2,'0');if($('block-state'))$('block-state').textContent=player.blocking?'BLOCKING':'READY';if($('ko-count'))$('ko-count').textContent=String(combat.knockouts).padStart(2,'0');if($('combo-count'))$('combo-count').textContent=`${combat.combo}×`;$('distance').innerHTML=`${(player.distance/1000).toFixed(1)} <i>KM</i>`;$('race-progress').style.width=`${Math.min(100,player.distance/8400*100)}%`;if($('race-time'))$('race-time').textContent=formatTime(raceTime);if($('checkpoint-label'))$('checkpoint-label').textContent=`CHECKPOINT ${Math.min(4,checkpointIndex+1)} / 4`;}
let mapClock=0;
function drawRouteMap(dt=0){mapClock+=dt;if(mapClock<.12)return;mapClock=0;const canvas=$('route-map');if(!canvas||!track.route)return;const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='rgba(12,24,30,.78)';ctx.fillRect(0,0,w,h);
 const pts=[];for(let i=0;i<=240;i++){const p=track.route.getPointAt(i/240);pts.push([p.x,p.z]);}const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);const scale=Math.min((w-34)/(maxX-minX),(h-28)/(maxZ-minZ));const ox=(w-(maxX-minX)*scale)/2,oy=(h-(maxZ-minZ)*scale)/2;
 const xy=p=>[ox+(p[0]-minX)*scale,h-(oy+(p[1]-minZ)*scale)];ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();pts.forEach((p,i)=>{const q=xy(p);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);});ctx.strokeStyle='rgba(0,0,0,.75)';ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle='#8b9ca1';ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle='#d9e4df';ctx.setLineDash([5,7]);ctx.lineWidth=1.2;ctx.stroke();ctx.setLineDash([]);
 const progress=((player.distance%track.trackLength)+track.trackLength)%track.trackLength/track.trackLength;const current=xy([track.route.getPointAt(progress).x,track.route.getPointAt(progress).z]);ctx.beginPath();ctx.arc(current[0],current[1],8,0,Math.PI*2);ctx.fillStyle='rgba(87,244,224,.2)';ctx.fill();ctx.beginPath();ctx.arc(current[0],current[1],4.2,0,Math.PI*2);ctx.fillStyle='#65f2df';ctx.fill();ctx.strokeStyle='#eafffb';ctx.lineWidth=1.5;ctx.stroke();
 for(const rival of (combat?.rivals||[])){const localZ=rival.mesh?.userData?.localZ;if(Number.isFinite(localZ)){const rp=((player.distance-localZ)%track.trackLength+track.trackLength)%track.trackLength;const rpoint=track.route.getPointAt(rp/track.trackLength);const q=xy([rpoint.x,rpoint.z]);ctx.beginPath();ctx.arc(q[0],q[1],2.8,0,Math.PI*2);ctx.fillStyle='#ff795e';ctx.fill();}}const start=xy([track.route.getPointAt(0).x,track.route.getPointAt(0).z]);ctx.fillStyle='#ffbd67';ctx.fillRect(start[0]-3,start[1]-3,6,6);$('map-progress').textContent=`${Math.floor(player.distance/track.trackLength*100)}%`;
}
function updateCamera(dt){
  const speedN=THREE.MathUtils.clamp(player.speed/90,0,1);
  camera.fov=THREE.MathUtils.lerp(64,70,speedN);
  camera.updateProjectionMatrix();

  // Follow the bike's heading, but keep the camera's world-up fixed.
  // Do not overwrite camera.rotation after lookAt: doing so can corrupt
  // the orientation produced by Three.js and roll the whole view.
  const forward=new THREE.Vector3(0,0,-1)
    .applyQuaternion(player.group.quaternion);
  forward.y=0;
  if(forward.lengthSq()<0.0001) forward.set(0,0,-1);
  forward.normalize();

  const target=player.group.position.clone();
  const desiredPos=target.clone().addScaledVector(forward,-8.0-speedN*.25);
  desiredPos.y=3.15+speedN*.10;

  const lookAt=target.clone().addScaledVector(forward,12.5);
  lookAt.y+=1.35;

  camera.up.set(0,1,0);
  camera.position.copy(desiredPos);
  camera.lookAt(lookAt);
  camera.updateMatrixWorld(true);
}
function advanceRace(){
  if(player.distance<nextCheckpoint||checkpointIndex>=4)return;
  checkpointIndex++;
  if(checkpointIndex<4){
    const stages=['LIGHTHOUSE PASS','OLD PORT DISTRICT','CLIFFSIDE SWITCHBACK','FINAL COAST'];
    const stage=stages[checkpointIndex-1];
    $('stage-name').textContent=stage;
    hitToast(`CHECKPOINT ${checkpointIndex} // ${stage}`);
    player.nitro=Math.min(100,player.nitro+22);
    player.health=Math.min(100,player.health+8);
    nextCheckpoint+=2100;
    return;
  }
  finished=true;
  started=false;
  audio.stop();
  if(!bestTime||raceTime<bestTime){
    bestTime=raceTime;
    try{localStorage.setItem('coastline-best-time',String(bestTime));}catch(e){}
  }
  $('finish-time').textContent=formatTime(raceTime);
  $('finish-best').textContent=bestTime?formatTime(bestTime):'--:--.--';
  $('finish-position').textContent=`${String(combat.position).padStart(2,'0')} / 07`;
  $('finish-screen').classList.remove('hidden');
}
function restoreTrackSpace(){player.group.position.x=player.lateral;player.group.position.z=5;player.group.rotation.y=0;for(const r of combat.rivals){r.mesh.position.x=r.mesh.userData.localX??r.lane;r.mesh.position.z=r.mesh.userData.localZ??r.mesh.position.z;r.mesh.rotation.y=r.mesh.userData.localYaw??0;}for(const t of combat.traffic){t.mesh.position.x=t.localX;t.mesh.position.z=t.localZ??t.mesh.position.z;t.mesh.rotation.y=t.localYaw??0;}for(const pickup of combat.pickups){const p=pickup.mesh;if(!p)continue;p.position.x=p.userData?.localX??p.position.x;p.position.z=p.userData?.localZ??p.position.z;p.rotation.y=p.userData?.localRotationY??p.rotation.y;}for(const spark of combat.sparks){spark.mesh.position.x=spark.localX;spark.mesh.position.z=spark.localZ;}}
function projectTrackSpace(){const pp=track.project(player.lateral,5,player.distance);player.group.position.set(pp.x,player.group.position.y,pp.z);player.group.rotation.y=pp.yaw;for(const r of combat.rivals){const x=r.mesh.position.x,z=r.mesh.position.z,yaw=r.mesh.rotation.y;r.mesh.userData.localX=x;r.mesh.userData.localZ=z;r.mesh.userData.localYaw=yaw;const p=track.project(x,z,player.distance);r.mesh.position.set(p.x,r.mesh.position.y,p.z);r.mesh.rotation.y=p.yaw+yaw;}for(const t of combat.traffic){const x=t.mesh.position.x,z=t.mesh.position.z;t.localX=x;t.localZ=z;const p=track.project(x,z,player.distance);t.mesh.position.set(p.x,t.mesh.position.y,p.z);t.localYaw=t.oncoming?Math.PI:0;t.mesh.rotation.y=p.yaw+t.localYaw;}for(const pickup of combat.pickups){const pck=pickup.mesh;if(!pck)continue;const x=pck.position.x,z=pck.position.z,ry=pck.rotation.y;pck.userData.localX=x;pck.userData.localZ=z;pck.userData.localRotationY=ry;const p=track.project(x,z,player.distance);pck.position.set(p.x,pck.position.y,p.z);pck.rotation.y=p.yaw+ry;}for(const spark of combat.sparks){const x=spark.mesh.position.x,z=spark.mesh.position.z;spark.localX=x;spark.localZ=z;const p=track.project(x,z,player.distance);spark.mesh.position.x=p.x;spark.mesh.position.z=p.z;}}
track.update(0,0,player.distance);projectTrackSpace();updateCamera(1);drawRouteMap(1);
let last=performance.now();function frame(now){requestAnimationFrame(frame);let dt=Math.min(.04,(now-last)/1000);last=now;if(!started||paused||finished){composer.render();return;}elapsed+=dt;raceTime+=dt;restoreTrackSpace();player.update(dt,keys);track.update(dt,player.speed,player.distance);combat.update(dt,player.speed);advanceRace();projectTrackSpace();audio.update(player.speed,player.boosting,player.steer);if(player.health<=0&&!player.crashed){player.crash();$('crash-screen').classList.remove('hidden');setTimeout(()=>$('crash-screen').classList.add('hidden'),2100);}if(player.crashed&&player.crashTimer<.1){$('crash-screen').classList.add('hidden');}updateCamera(dt);updateHud();drawRouteMap(dt);composer.render();}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);});

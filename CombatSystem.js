import * as THREE from 'three';

const PALETTE=[0xff694d,0x5b8cff,0xe5c34b,0x9a6cff,0x4fe09a,0xf08ac4];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export class CombatSystem{
  constructor(scene,player,audio,onHit){
    this.scene=scene;this.player=player;this.audio=audio;this.onHit=onHit;
    this.rivals=[];this.traffic=[];this.pickups=[];this.sparks=[];this.clock=0;
    this.weapon='Fists';this.knockouts=0;this.combo=0;this.comboTimer=0;
    this.lastAttack=0;this.lastKick=0;this.playerContactCooldown=0;this.makeRivals();this.makeTraffic();this.makePickups();
  }
  material(color,metalness=.25,roughness=.5,emissive=0){
    return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?1.3:0});
  }
  makeBike(color){
    const g=new THREE.Group(),paint=this.material(color,.65,.27),dark=this.material(0x151a20,.1,.85),metal=this.material(0x929da5,.85,.24);
    const body=new THREE.Mesh(new THREE.BoxGeometry(.82,.55,1.9),paint);body.position.y=.95;g.add(body);
    const tank=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),paint);tank.scale.set(.8,.62,1.25);tank.position.set(0,1.32,-.12);g.add(tank);
    const wheels=[];
    for(const z of [-1.18,1.18]){
      const wheel=new THREE.Group();wheel.position.set(0,.48,z);g.add(wheel);
      const tire=new THREE.Mesh(new THREE.TorusGeometry(.43,.12,8,18),dark);tire.rotation.y=Math.PI/2;wheel.add(tire);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.14,12),metal);hub.rotation.z=Math.PI/2;wheel.add(hub);wheels.push(wheel);
    }
    const fork=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,1.1,8),metal);fork.position.set(0,.8,.85);fork.rotation.x=-.25;g.add(fork);
    const tail=new THREE.Mesh(new THREE.BoxGeometry(.36,.12,.1),new THREE.MeshBasicMaterial({color:0xff3025}));tail.position.set(0,1.1,-1.0);g.add(tail);
    const rider=new THREE.Group();rider.position.set(0,1.35,-.12);g.add(rider);
    const suit=this.material(0x202c3d,.15,.68),skin=this.material(0xb98264),helmet=this.material(0xe5e8ed,.35,.25);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.56,4,7),suit);torso.position.set(0,.32,-.12);torso.rotation.x=-.38;rider.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.23,10,8),helmet);head.position.set(0,.91,.03);rider.add(head);
    const visor=new THREE.Mesh(new THREE.BoxGeometry(.32,.1,.12),dark);visor.position.set(0,.9,.22);rider.add(visor);
    const arms=[];
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(side*.23,.62,.02);rider.add(arm);
      const upper=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.38,7),suit);upper.position.set(side*.08,-.17,.06);upper.rotation.z=side*.4;arm.add(upper);
      const fore=new THREE.Mesh(new THREE.CylinderGeometry(.065,.075,.36,7),suit);fore.position.set(side*.12,-.39,.2);fore.rotation.x=-.6;fore.rotation.z=side*.15;arm.add(fore);
      const glove=new THREE.Mesh(new THREE.SphereGeometry(.09,7,6),dark);glove.position.set(side*.13,-.56,.35);arm.add(glove);arms.push(arm);
    }
    const weapon=new THREE.Group();weapon.position.set(.34,.42,.24);rider.add(weapon);
    const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.9,8),metal);pipe.rotation.x=Math.PI/2;pipe.position.z=.42;weapon.add(pipe);
    return {mesh:g,wheels,rider,arms,weapon};
  }
  makeRivals(){
    for(let i=0;i<6;i++){
      const bike=this.makeBike(PALETTE[i]);
      const lane=[-4.8,4.8,-2.3,2.3,-5.2,5.2][i];
      bike.mesh.position.set(lane,0,-19-i*13);
      this.scene.add(bike.mesh);
      this.rivals.push({...bike,id:i,lane,base:39+Math.random()*13,speed:38+Math.random()*13,
        temperament:['aggressive','defensive','weaver','drafting','aggressive','erratic'][i],
        health:100,stun:0,attackCooldown:.8+Math.random()*1.4,phase:Math.random()*6,decision:0,
        downTimer:0,contactCooldown:0,hitThisSwing:false,kicked:false,attackAnim:0,alive:true});
    }
  }
  makeTraffic(){
    // Traffic cars are intentionally disabled: the race contains rival bikes only.
    this.traffic=[];
  }
  makePickups(){
    const types=['Steel Pipe','Chain','Fists','Steel Pipe','Chain','Steel Pipe'];
    for(let i=0;i<types.length;i++){
      const group=new THREE.Group(),type=types[i],glow=new THREE.MeshBasicMaterial({color:type==='Chain'?0xffc75a:type==='Steel Pipe'?0x65e8ff:0xe9eff5});
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.075,8,20),glow);ring.rotation.x=Math.PI/2;group.add(ring);
      if(type==='Chain'){
        for(let n=0;n<7;n++){const link=new THREE.Mesh(new THREE.TorusGeometry(.09,.025,5,8),glow);link.position.z=(n-3)*.13;link.rotation.x=n%2?Math.PI/2:0;group.add(link);}
      }else{
        const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.95,8),glow);pipe.rotation.x=Math.PI/2;group.add(pipe);
      }
      group.position.set((i%2?1:-1)*(3.5+(i%3)*.35),1,-65-i*92);this.scene.add(group);
      this.pickups.push({mesh:group,type,localX:group.position.x,localZ:group.position.z});
    }
  }
  spawnSparks(position,count=14,color=0xffb34d){
    for(let i=0;i<count;i++){
      const mesh=new THREE.Mesh(new THREE.TetrahedronGeometry(.045+Math.random()*.055),new THREE.MeshBasicMaterial({color:i%3?color:0xffffff}));
      mesh.position.copy(position);this.scene.add(mesh);
      this.sparks.push({mesh,localX:position.x,localZ:position.z,velocity:new THREE.Vector3((Math.random()-.5)*10,Math.random()*8,(Math.random()-.5)*8),life:.25+Math.random()*.4});
    }
  }
  closestRival(side,range=5.6){
    const px=this.player.group.position.x;
    let best=null,bestScore=Infinity;
    for(const r of this.rivals){
      if(!r.alive||r.downTimer>0||r.stun>0)continue;
      const dz=r.mesh.position.z-2,dx=r.mesh.position.x-px;
      const onSide=side<0?dx<-.15:dx>.15;
      if(!onSide||Math.abs(dz)>range||Math.abs(dx)>5.1)continue;
      const score=Math.abs(dz)*.9+Math.abs(dx)*.45;
      if(score<bestScore){bestScore=score;best=r;}
    }
    return best;
  }
  knockDown(r,side){
    if(r.downTimer>0)return;
    r.downTimer=4.2;r.alive=false;r.stun=0;r.health=0;
    r.mesh.rotation.z=side*.95;r.mesh.rotation.x=-.35;
    this.scene.attach(r.rider);r.rider.position.set(r.mesh.position.x,1.5,r.mesh.position.z);r.rider.rotation.set(-.4,0,side*.6);r.ragdollVelocity=new THREE.Vector3(side*5,5,7);r.ragdollSpin=new THREE.Vector3(4,side*5,side*7);
    r.mesh.position.x=clamp(r.mesh.position.x+side*2.6,-9,9);
    r.speed=0;r.attackAnim=0;
    this.knockouts++;this.combo++;this.comboTimer=3.5;
    this.spawnSparks(new THREE.Vector3(r.mesh.position.x,1.1,r.mesh.position.z),24,0xffa44d);
    this.audio.clang();this.onHit(this.combo>1?`RIVAL DOWN · ${this.combo}× COMBO`:'RIVAL DOWN',2);
  }
  respawnRival(r){
    r.downTimer=0;r.alive=true;r.health=100;r.stun=0;r.speed=r.base;
    r.mesh.position.set((Math.random()-.5)*9,0,-115-Math.random()*95);
    r.mesh.rotation.set(0,0,0);r.mesh.add(r.rider);r.rider.position.set(0,1.35,-.12);r.rider.rotation.set(0,0,0);r.lane=r.mesh.position.x;r.attackCooldown=1.5+Math.random()*2;
  }
  update(dt,worldSpeed){
    this.clock+=dt;this.comboTimer=Math.max(0,this.comboTimer-dt);if(this.comboTimer===0)this.combo=0;
    for(let i=this.sparks.length-1;i>=0;i--){
      const p=this.sparks[i];p.life-=dt;p.velocity.y-=16*dt;p.mesh.position.addScaledVector(p.velocity,dt);
      if(p.ring){p.mesh.scale.multiplyScalar(1+dt*8);p.mesh.material.opacity=Math.max(0,p.life/.22);}
      else p.mesh.scale.multiplyScalar(Math.max(0,1-dt*2.4));
      if(p.life<=0){this.scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();this.sparks.splice(i,1);}
    }
    const px=this.player.group.position.x;
    for(const r of this.rivals){
      if(r.downTimer>0){
        r.downTimer-=dt;r.mesh.position.z+=worldSpeed*dt*.8;r.mesh.rotation.x+=dt*2.5;r.mesh.rotation.z*=Math.exp(-dt*.6);
        if(r.downTimer<=0)this.respawnRival(r);
        continue;
      }
      r.stun=Math.max(0,r.stun-dt);r.attackCooldown-=dt;r.contactCooldown=Math.max(0,r.contactCooldown-dt);r.attackAnim=Math.max(0,r.attackAnim-dt);r.hitFlash=Math.max(0,(r.hitFlash||0)-dt);
      r.mesh.position.y=THREE.MathUtils.damp(r.mesh.position.y,0,12,dt);
      const close=Math.abs(r.mesh.position.z-2)<25;
      const rubber=clamp((this.player.speed-r.speed)*.16,-7,10);
      r.speed=THREE.MathUtils.damp(r.speed,r.base+rubber,.7,dt);
      r.phase+=dt*(.8+r.id*.1);
      const desiredSide=px-r.lane;
      r.decision-=dt;
      if(r.decision<=0){
        r.decision=.45+Math.random()*.7;
        r.targetOffset=(r.temperament==='aggressive'?Math.sign(desiredSide||1)*1.15:
          r.temperament==='defensive'?-Math.sign(desiredSide||1)*1.7:
          r.temperament==='drafting'?Math.sign(desiredSide||1)*.25:
          (Math.random()-.5)*3.2);
      }
      const laneWave=Math.sin(r.phase)*.7+Math.sin(this.clock*.8+r.id)*.35;
      const avoidPlayer=Math.abs(r.mesh.position.z-2)<9&&Math.abs(desiredSide)<1.8?-Math.sign(desiredSide||1)*2.1:0;
      const targetLane=clamp(r.lane+laneWave*.018+(r.targetOffset||0)*.035+avoidPlayer,-6.3,6.3);
      r.lane=THREE.MathUtils.damp(r.lane,targetLane,r.temperament==='erratic'?2.8:1.8,dt);
      r.mesh.position.x=THREE.MathUtils.damp(r.mesh.position.x,r.lane,2.4,dt);
      r.mesh.position.z+=(worldSpeed-r.speed)*dt;
      if(r.mesh.position.z>16){r.mesh.position.set((Math.random()-.5)*10,0,-150-Math.random()*100);r.health=100;r.alive=true;r.lane=r.mesh.position.x;}
      if(r.stun<=0&&close&&Math.abs(r.mesh.position.x-px)<3.8&&Math.abs(r.mesh.position.z-2)<6.2&&r.attackCooldown<=0){
        r.attackCooldown=(r.temperament==='aggressive'?1.25:2.0)+Math.random()*1.15;
        r.attackAnim=.5;
        const attackSide=Math.sign(px-r.mesh.position.x||1);
        r.mesh.rotation.z=THREE.MathUtils.clamp(-attackSide*.16,-.3,.3);
        r.arms[attackSide<0?0:1].rotation.x=-1.25;
        if(this.player.blocking){
          r.stun=1.05;r.speed=Math.max(0,r.speed-10);
          this.player.speed=Math.max(8,this.player.speed-1.5);
          this.spawnSparks(new THREE.Vector3((r.mesh.position.x+px)*.5,1.45,r.mesh.position.z),10,0x9cecff);
          this.audio.clang();this.onHit('BLOCKED · COUNTER WINDOW',1);
        }else{
          this.player.health=Math.max(0,this.player.health-7);
          this.player.speed=Math.max(8,this.player.speed-5);
          this.audio.clang();this.onHit('RIVAL SWINGS AT YOU',1);
        }
      }
      if(r.contactCooldown<=0&&r.alive&&Math.abs(r.mesh.position.z-2)<1.9&&Math.abs(r.mesh.position.x-px)<1.45){
        r.contactCooldown=.95;
        const side=Math.sign(r.mesh.position.x-px||1);
        this.player.lateral=clamp(this.player.lateral-side*1.05,-7.2,7.2);
        this.player.speed=Math.max(6,this.player.speed-7);
        this.player.health=Math.max(0,this.player.health-(this.player.blocking?2:9));
        r.stun=.65;r.lane=clamp(r.lane+side*2.4,-6.5,6.5);
        this.spawnSparks(new THREE.Vector3((r.mesh.position.x+px)*.5,.8,r.mesh.position.z),13,0xffb04b);
        this.audio.clang();this.onHit('BIKE-TO-BIKE CONTACT',1);
        if(this.player.speed>68&&!this.player.blocking)this.player.crash();
      }
      const armSwing=r.attackAnim>0?Math.sin((1-r.attackAnim/.45)*Math.PI)*1.35:0;
      r.arms[0].rotation.x=armSwing;r.arms[1].rotation.x=-armSwing*.25;
      r.rider.rotation.z=THREE.MathUtils.damp(r.rider.rotation.z,r.stun>0?.55:Math.sin(r.phase)*.08,5,dt);
      r.mesh.rotation.z=THREE.MathUtils.damp(r.mesh.rotation.z,r.stun>0?-.42:Math.sin(r.phase)*.035,4,dt);
      r.wheels.forEach(w=>w.rotation.x-=r.speed*dt*1.9);
    }
    this.playerContactCooldown=Math.max(0,this.playerContactCooldown-dt);
    if(this.playerContactCooldown===0&&!this.player.crashed){
      for(const r of this.rivals){
        const dz=Math.abs(r.mesh.position.z-2),dx=r.mesh.position.x-px;
        if(r.alive&&r.downTimer<=0&&dz<1.9&&Math.abs(dx)<1.45){
          this.playerContactCooldown=.75;
          this.player.speed=Math.max(8,this.player.speed-10);
          this.player.lateral=clamp(this.player.lateral+Math.sign(-dx||1)*1.35,-7.2,7.2);
          r.stun=.55;r.mesh.position.x+=Math.sign(dx||1)*1.2;
          this.spawnSparks(new THREE.Vector3((r.mesh.position.x+px)*.5,1,2),16,0xffa14d);
          this.audio.clang();this.onHit('BIKE-TO-BIKE IMPACT',1);
          if(this.player.speed>78)this.player.crash();
          break;
        }
      }
    }
    for(const t of this.traffic){
      t.hitCooldown=Math.max(0,t.hitCooldown-dt);
      t.mesh.position.z+=(worldSpeed+(t.oncoming?t.speed:-t.speed))*dt;
      if(t.mesh.position.z>18){
        t.mesh.position.z=-260-Math.random()*150;
        const lanes=[-4.6,-2.3,2.3,4.6];
        t.mesh.position.x=lanes[Math.floor(Math.random()*lanes.length)];
        t.localX=t.mesh.position.x;t.localZ=t.mesh.position.z;
      }
      if(t.hitCooldown===0&&Math.abs(t.mesh.position.z-2)<3.2&&Math.abs(t.mesh.position.x-px)<2.25){
        t.hitCooldown=1.6;this.player.health=Math.max(0,this.player.health-24);
        this.player.speed=Math.max(7,this.player.speed*.52);
        this.player.lateral=clamp(this.player.lateral+Math.sign(px-t.mesh.position.x||1)*2.3,-7.2,7.2);
        this.spawnSparks(new THREE.Vector3(t.mesh.position.x,1,t.mesh.position.z),18,0xff784b);
        if(this.player.speed>64)this.player.crash();
        this.audio.clang();this.onHit('TRAFFIC WIPEOUT',1);
        t.mesh.position.z=-300;
      }
    }
    for(const p of this.pickups){
      p.mesh.rotation.y+=dt*1.8;p.mesh.position.z+=worldSpeed*dt;
      if(p.mesh.position.z>12){p.mesh.position.z=-360-Math.random()*100;p.mesh.position.x=(Math.random()-.5)*10;}
      if(Math.abs(p.mesh.position.z-2)<2.8&&Math.abs(p.mesh.position.x-px)<2.3){
        this.weapon=p.type;this.player.setWeapon(this.weapon);this.onHit(`${this.weapon.toUpperCase()} PICKED UP`,0);
        p.mesh.position.z=-350-Math.random()*80;
      }
    }
    const attack=this.player.attack;
    if(attack>0){
      const progress=1-attack/.48;
      if(progress>.28&&progress<.72&&this.lastAttack===0){
        this.lastAttack=1;
        const target=this.closestRival(this.player.attackSide,this.weapon==='Chain'?7.2:5.8);
        if(target){
          const damage=this.weapon==='Steel Pipe'?58:this.weapon==='Chain'?43:28;
          target.health-=damage;target.stun=1.05;target.speed=Math.max(0,target.speed-13);
          target.mesh.position.x+=this.player.attackSide*1.35;
          target.mesh.rotation.z=this.player.attackSide*.72;
          target.mesh.position.y=.22;
          target.hitFlash=.16;
          this.spawnSparks(new THREE.Vector3(target.mesh.position.x,1.25,target.mesh.position.z),30,this.weapon==='Chain'?0xffc45c:0x8beeff);
          const impactRing=new THREE.Mesh(new THREE.TorusGeometry(.42,.045,6,18),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95}));
          impactRing.position.set(target.mesh.position.x,1.35,target.mesh.position.z);this.scene.add(impactRing);
          this.sparks.push({mesh:impactRing,velocity:new THREE.Vector3(0,1.8,0),life:.22,ring:true});
          this.audio.clang();this.onHit(this.weapon==='Fists'?'CLEAN PUNCH':`${this.weapon.toUpperCase()} CONNECT`,2);
          if(target.health<=0)this.knockDown(target,this.player.attackSide);
        }
      }
    }else this.lastAttack=0;
    if(this.player.kick>0&&this.lastKick===0&&this.player.kick<.3){
      this.lastKick=1;
      let target=null,best=Infinity;
      for(const r of this.rivals){
        const dz=Math.abs(r.mesh.position.z-2),dx=Math.abs(r.mesh.position.x-px);
        if(r.alive&&r.downTimer<=0&&dz<6&&dx<3.5&&dz+dx<best){best=dz+dx;target=r;}
      }
      if(target){
        target.health-=65;target.stun=1.8;target.speed=Math.max(0,target.speed-20);
        target.mesh.position.x+=Math.sign(target.mesh.position.x-px||1)*3.5;
        target.mesh.rotation.z=Math.sign(target.mesh.position.x-px||1)*.8;
        this.spawnSparks(new THREE.Vector3(target.mesh.position.x,.9,target.mesh.position.z),20,0xffa34c);
        this.onHit('BOOT TO THE SIDE',2);
        if(target.health<=0)this.knockDown(target,Math.sign(target.mesh.position.x-px||1));
      }
    }
    if(this.player.kick===0)this.lastKick=0;
  }
  get position(){return Math.min(this.rivals.length+1,1+this.rivals.filter(r=>r.alive&&r.mesh.position.z<2).length);}
}

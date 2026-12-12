import * as THREE from 'three';

const mat=(color,metalness=.2,roughness=.5,emissive=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:1});
function box(parent,w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;}
function cylinder(parent,r1,r2,len,material,x,y,z,rx=0,rz=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len,12),material);m.position.set(x,y,z);m.rotation.x=rx;m.rotation.z=rz;parent.add(m);return m;}

export class BikeController{
  constructor(scene,color=0x12c9bd){this.scene=scene;this.speed=0;this.maxSpeed=72;this.lateral=0;this.steer=0;this.velocityX=0;this.grip=1;this.handling={accel:27,brake:48,max:72,grip:1,steer:1};this.health=100;this.nitro=100;this.boosting=false;this.crashed=false;this.crashTimer=0;this.distance=0;this.attack=0;this.attackSide=0;this.kick=0;this.weaponType='Fists';this.blocking=false;this.ragdollVelocity=new THREE.Vector3();this.ragdollSpin=new THREE.Vector3();this.trailLife=0;this.group=new THREE.Group();scene.add(this.group);this.build(color);this.group.position.set(0,0,5);}
  build(color){const frame=mat(0x202b35,.82,.28),paint=new THREE.MeshPhysicalMaterial({color,metalness:.58,roughness:.26,clearcoat:.92,clearcoatRoughness:.18}),rubber=mat(0x101317,.05,.92),metal=mat(0x929da4,.85,.22),dark=mat(0x171c24,.35,.35),skin=mat(0xc68f70,.05,.7),visor=new THREE.MeshPhysicalMaterial({color:0x101b27,metalness:.42,roughness:.16,clearcoat:1,clearcoatRoughness:.08}),red=mat(0xff3d32,.1,.2,0xff160a);this.paintMaterial=paint;this.suitMaterial=mat(0x202c3d,.25,.5);this.helmetMaterial=mat(0x171c24,.35,.25);const suit=this.suitMaterial;
    this.bike=new THREE.Group();this.group.add(this.bike);
    // wheels and visible brake discs
    this.wheels=[];for(const z of [-1.55,1.5]){const wheel=new THREE.Group();wheel.position.set(0,.52,z);this.bike.add(wheel);const tire=new THREE.Mesh(new THREE.TorusGeometry(.49,.145,16,48),rubber);tire.rotation.y=Math.PI/2;wheel.add(tire);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.19,32),metal);hub.rotation.z=Math.PI/2;wheel.add(hub);for(let t=0;t<28;t++){const groove=new THREE.Mesh(new THREE.BoxGeometry(.012,.025,.19),new THREE.MeshStandardMaterial({color:0x292d30,roughness:1}));groove.position.set(0,.48*Math.sin(t*Math.PI*2/28),.48*Math.cos(t*Math.PI*2/28));groove.rotation.x=t*Math.PI*2/28;wheel.add(groove);}const disc=new THREE.Mesh(new THREE.TorusGeometry(.29,.025,6,24),metal);disc.rotation.y=Math.PI/2;disc.position.x=.1;wheel.add(disc);for(let i=0;i<8;i++){const spoke=box(wheel,.035,.035,.78,metal,0,0,0);spoke.rotation.y=i*Math.PI/4;}this.wheels.push(wheel);}
    // chassis, fork, fairings and cockpit
    cylinder(this.bike,.07,.08,1.55,metal,0,.72,-.1,Math.PI/2);const fork1=cylinder(this.bike,.07,.055,1.35,metal,-.22,.93,1.05,-.22);fork1.rotation.x=-.22;const fork2=fork1.clone();fork2.position.x=.22;this.bike.add(fork2);
    const fairingShape=new THREE.Shape();
    fairingShape.moveTo(-.42,.48);
    fairingShape.quadraticCurveTo(-.56,.72,-.48,1.08);
    fairingShape.quadraticCurveTo(-.42,1.34,-.20,1.40);
    fairingShape.lineTo(.20,1.40);
    fairingShape.quadraticCurveTo(.42,1.34,.48,1.08);
    fairingShape.quadraticCurveTo(.56,.72,.42,.48);
    fairingShape.quadraticCurveTo(0,.34,-.42,.48);
    const fairingGeo=new THREE.ExtrudeGeometry(fairingShape,{depth:1.38,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.065,bevelThickness:.055,curveSegments:12});
    fairingGeo.translate(0,0,-.62);
    const body=new THREE.Mesh(fairingGeo,paint);body.position.set(0,.42,0);this.bike.add(body);
    const noseShape=new THREE.Shape();
    noseShape.moveTo(-.34,.82);noseShape.quadraticCurveTo(-.38,1.16,-.16,1.30);
    noseShape.lineTo(.16,1.30);noseShape.quadraticCurveTo(.38,1.16,.34,.82);
    noseShape.lineTo(.22,.72);noseShape.lineTo(-.22,.72);noseShape.lineTo(-.34,.82);
    const noseGeo=new THREE.ExtrudeGeometry(noseShape,{depth:.48,bevelEnabled:true,bevelSegments:3,bevelSize:.035,bevelThickness:.03});
    noseGeo.translate(0,0,.62);
    const nose=new THREE.Mesh(noseGeo,paint);nose.position.set(0,.32,0);this.bike.add(nose);
    const tank=new THREE.Mesh(new THREE.SphereGeometry(.43,24,18),paint);tank.scale.set(.8,.65,1.15);tank.position.set(0,1.48,-.25);this.bike.add(tank);
    const engine=new THREE.Mesh(new THREE.BoxGeometry(.72,.55,.78),mat(0x343b40,.82,.48));engine.position.set(0,.78,-.28);this.bike.add(engine);
    const engineCover=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.12,32),mat(0x737c80,.82,.32));engineCover.rotation.z=Math.PI/2;engineCover.position.set(.39,.78,-.35);this.bike.add(engineCover);
    for(const side of [-1,1]){const vent=new THREE.Mesh(new THREE.BoxGeometry(.035,.24,.38),mat(0x11191e,.25,.62));vent.position.set(side*.48,.99,.38);vent.rotation.x=-.2;this.bike.add(vent);const fairingWing=new THREE.Mesh(new THREE.BoxGeometry(.18,.34,.72),paint);fairingWing.position.set(side*.43,.94,.78);fairingWing.rotation.x=-.18;fairingWing.rotation.z=side*.08;this.bike.add(fairingWing);const intake=new THREE.Mesh(new THREE.BoxGeometry(.045,.16,.28),mat(0x080d12,.18,.7));intake.position.set(side*.51,1.08,.63);intake.rotation.z=side*.12;this.bike.add(intake);const enginePipe=cylinder(this.bike,.045,.055,.56,metal,side*.25,.72,-.35,Math.PI/2,side*.18);enginePipe.rotation.z=side*.18;}

    const seat=box(this.bike,.62,.18,.9,dark,0,1.47,-1.0);seat.rotation.x=-.08;box(this.bike,.12,.12,.65,metal,-.48,1.05,-.1);box(this.bike,.12,.12,.65,metal,.48,1.05,-.1);
    const tail=box(this.bike,.5,.25,.7,paint,0,1.48,-1.35);tail.rotation.x=-.3;box(this.bike,.32,.1,.08,red,0,1.4,-1.73);
    // Street-bike details: windscreen, mirrors, headlamp, radiator, controls and drivetrain.
    const glassMat=new THREE.MeshPhysicalMaterial({color:0x8fc5d4,metalness:.12,roughness:.12,transparent:true,opacity:.42,clearcoat:1});
    const windscreen=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape().moveTo(-.32,0).lineTo(.32,0).lineTo(.22,.72).lineTo(-.22,.72).lineTo(-.32,0)),glassMat);
    windscreen.position.set(0,1.48,.93);windscreen.rotation.x=-.18;this.bike.add(windscreen);
    const lampMat=new THREE.MeshStandardMaterial({color:0xe9f4ed,emissive:0xddeeff,emissiveIntensity:1.35,metalness:.1,roughness:.18});
    const headlamp=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),lampMat);headlamp.scale.set(1,.62,.38);headlamp.position.set(0,1.08,1.58);this.bike.add(headlamp);
    const radiator=box(this.bike,.72,.48,.12,dark,0,.88,.58);
    for(let n=0;n<7;n++)box(this.bike,.76,.025,.14,metal,0,.68+n*.065,.59);
    const mirrorStemMat=metal;
    for(const side of [-1,1]){
      const stem=cylinder(this.bike,.025,.035,.62,mirrorStemMat,side*.42,1.68,.62,.35,side*.22);
      const mirror=new THREE.Mesh(new THREE.SphereGeometry(.13,12,8),dark);mirror.scale.set(.72,.38,1);mirror.position.set(side*.57,1.88,.43);this.bike.add(mirror);
      const mirrorGlass=new THREE.Mesh(new THREE.CircleGeometry(.085,12),glassMat);mirrorGlass.position.set(side*.57,1.89,.55);this.bike.add(mirrorGlass);
      const caliper=box(this.bike,.13,.24,.16,red,side*.31,.52,1.48);
      const peg=cylinder(this.bike,.075,.075,.28,dark,side*.5,.76,-.62,Math.PI/2);
    }
    const chainMat=new THREE.MeshStandardMaterial({color:0x7c858b,metalness:.9,roughness:.32});
    const chain=new THREE.Mesh(new THREE.TorusGeometry(.42,.035,6,28),chainMat);chain.scale.set(.72,1,1);chain.position.set(-.39,.55,-1.05);this.bike.add(chain);
    const rearShock=cylinder(this.bike,.065,.08,.86,red,.22,.88,-.82,-.35);
    const discFront=new THREE.Mesh(new THREE.TorusGeometry(.34,.035,12,40),metal);discFront.rotation.y=Math.PI/2;discFront.position.set(.13,.52,1.5);this.bike.add(discFront);
    const discRear=new THREE.Mesh(new THREE.TorusGeometry(.3,.028,8,24),metal);discRear.rotation.y=Math.PI/2;discRear.position.set(.13,.52,-1.55);this.bike.add(discRear);

    const exhaust=cylinder(this.bike,.12,.17,.8,metal,.36,.66,-1.15,Math.PI/2);exhaust.rotation.z=.1;
    // Exhaust heat shield, fasteners, engine cooling fins and realistic cockpit hardware.
    const carbon=mat(0x171c20,.38,.62),bolt=mat(0xb9c0c2,.86,.24),rubberGrip=mat(0x17191b,.04,.88);
    const shield=new THREE.Mesh(new THREE.CylinderGeometry(.16,.19,.48,18,1,true),carbon);shield.rotation.x=Math.PI/2;shield.rotation.z=.1;shield.position.set(.37,.67,-1.17);this.bike.add(shield);
    for(let i=0;i<6;i++){const fin=box(this.bike,.78,.035,.5,metal,0,.56+i*.055,-.28);fin.material=mat(0x59636a,.72,.46);}
    for(const side of [-1,1]){const grip=cylinder(this.bike,.065,.065,.32,rubberGrip,side*.48,1.45,.72,Math.PI/2);const bar=cylinder(this.bike,.035,.035,.74,metal,side*.38,1.44,.69,Math.PI/2);const boltMesh=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),bolt);boltMesh.position.set(side*.34,1.48,-.32);this.bike.add(boltMesh);}
    const brakeReservoir=box(this.bike,.16,.12,.2,dark,.43,1.55,.47);brakeReservoir.rotation.z=-.18;
    const dash=box(this.bike,.42,.12,.22,mat(0x0c151c,.2,.35),0,1.58,.78);dash.rotation.x=-.2;
    const dashGlass=box(this.bike,.34,.012,.16,mat(0x4b8790,.35,.18),0,1.65,.79);
    this.flame=new THREE.Mesh(new THREE.ConeGeometry(.12,.8,12),new THREE.MeshBasicMaterial({color:0x8bdfff,transparent:true,opacity:.72}));this.flame.rotation.x=-Math.PI/2;this.flame.position.set(.36,.66,-1.9);this.bike.add(this.flame);
    // rider rig: torso pivots independently for lean and strikes
    this.rider=new THREE.Group();this.rider.position.set(0,1.6,-.35);this.bike.add(this.rider);
    for(const side of [-1,1]){
      const kneePad=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),dark);kneePad.scale.set(.7,1.25,.65);kneePad.position.set(side*.3,.2,-.35);this.rider.add(kneePad);
      const boot=new THREE.Mesh(new THREE.BoxGeometry(.22,.27,.43),dark);boot.position.set(side*.27,-.55,-.52);this.rider.add(boot);
      const shoulderArmor=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),paint);shoulderArmor.scale.set(1.15,.7,.8);shoulderArmor.position.set(side*.29,.76,-.16);this.rider.add(shoulderArmor);
      const glove=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),dark);glove.position.set(side*.43,.04,.34);this.rider.add(glove);
    }
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.75,4,8),suit);torso.position.set(0,.5,-.18);torso.rotation.x=-.35;this.rider.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.25,12,10),skin);head.position.set(0,1.12,.03);this.rider.add(head);const helmet=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),this.helmetMaterial);helmet.scale.set(1,1,.95);helmet.position.set(0,1.2,.02);this.rider.add(helmet);const face=new THREE.Mesh(new THREE.BoxGeometry(.35,.12,.12),visor);face.position.set(0,1.18,.26);this.rider.add(face);
    const chestPanel=new THREE.Mesh(new THREE.BoxGeometry(.42,.36,.08),dark);chestPanel.position.set(0,.55,.12);chestPanel.rotation.x=-.32;this.rider.add(chestPanel);
    const helmetStripe=new THREE.Mesh(new THREE.BoxGeometry(.07,.46,.51),paint);helmetStripe.position.set(0,1.25,-.005);this.rider.add(helmetStripe);
    const visorGlow=new THREE.Mesh(new THREE.BoxGeometry(.31,.07,.035),new THREE.MeshBasicMaterial({color:0x8bd9e8}));visorGlow.position.set(0,1.21,.32);this.rider.add(visorGlow);

    this.arms=[];for(const s of [-1,1]){const arm=new THREE.Group();arm.position.set(s*.3,.75,-.08);this.rider.add(arm);const upper=cylinder(arm,.12,.15,.58,suit,0,-.25,.03,0,0);upper.rotation.z=s*.32;const fore=cylinder(arm,.105,.12,.5,suit,s*.06,-.52,.18,-.3,s*.25);const glove=new THREE.Mesh(new THREE.SphereGeometry(.13,8,8),dark);glove.position.set(s*.1,-.76,.34);arm.add(glove);this.arms.push(arm);}
    this.legs=[];for(const s of [-1,1]){const leg=cylinder(this.rider,.13,.16,.75,dark,s*.24,-.15,-.35,.5,s*.25);this.legs.push(leg);}
    this.weaponPivot=new THREE.Group();this.weaponPivot.position.set(.55,.35,.15);this.rider.add(this.weaponPivot);this.weaponMesh=new THREE.Group();this.weaponPivot.add(this.weaponMesh);this.weaponTrail=this.makeWeaponTrail();this.rider.add(this.weaponTrail);this.weaponTrail.visible=false;this.setWeapon('Fists');
  }
  makeWeaponTrail(){const geo=new THREE.BufferGeometry();const positions=new Float32Array(36*3);geo.setAttribute('position',new THREE.BufferAttribute(positions,3));const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x70eaff,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));mesh.frustumCulled=false;return mesh;}
  setWeapon(type){this.weaponType=type;while(this.weaponMesh.children.length)this.weaponMesh.remove(this.weaponMesh.children[0]);const metal=new THREE.MeshStandardMaterial({color:0xaab6bf,metalness:.9,roughness:.22});const dark=new THREE.MeshStandardMaterial({color:0x242a31,metalness:.45,roughness:.4});if(type==='Steel Pipe'){const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,1.28,10),metal);shaft.rotation.x=Math.PI/2;shaft.position.z=.58;this.weaponMesh.add(shaft);const grip=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.28,10),dark);grip.rotation.x=Math.PI/2;grip.position.z=.13;this.weaponMesh.add(grip);}else if(type==='Chain'){for(let i=0;i<13;i++){const link=new THREE.Mesh(new THREE.TorusGeometry(.075,.022,5,9),metal);link.position.set(Math.sin(i*.52)*.045,0,.2+i*.085);link.rotation.z=i%2?Math.PI/2:0;this.weaponMesh.add(link);}}else{const glove=new THREE.Mesh(new THREE.SphereGeometry(.15,9,8),dark);glove.position.z=.25;this.weaponMesh.add(glove);}}
  update(dt,input){if(this.crashed){this.crashTimer-=dt;this.group.position.y=Math.max(-.45,this.group.position.y-5.5*dt);this.group.position.x+=this.crashDrift*dt;this.crashDrift*=Math.exp(-1.7*dt);this.bike.rotation.x+=this.crashSpin.x*dt;this.bike.rotation.y+=this.crashSpin.y*dt;this.bike.rotation.z+=this.crashSpin.z*dt;this.crashSpin.multiplyScalar(Math.exp(-1.1*dt));if(this.rider.parent===this.scene){this.ragdollVelocity.y-=9.8*dt;this.rider.position.addScaledVector(this.ragdollVelocity,dt);this.rider.rotation.x+=this.ragdollSpin.x*dt;this.rider.rotation.y+=this.ragdollSpin.y*dt;this.rider.rotation.z+=this.ragdollSpin.z*dt;this.ragdollSpin.multiplyScalar(Math.exp(-.7*dt));if(this.rider.position.y<.25){this.rider.position.y=.25;this.ragdollVelocity.y=Math.abs(this.ragdollVelocity.y)*.22;this.ragdollVelocity.x*=.72;this.ragdollVelocity.z*=.72;this.ragdollSpin.multiplyScalar(.65);}}if(this.crashTimer<=0)this.recover();return;}
    this.blocking=!!input.f;const throttle=input.w?1:0,brake=input.s?1:0;this.boosting=!!input.shift&&this.nitro>0&&this.speed>15;
    const handling=this.handling;
    const accel=this.boosting?handling.accel*1.7:handling.accel;
    this.speed+=throttle*accel*dt;
    this.speed-=brake*handling.brake*dt;
    this.speed-=(!throttle&&!brake?7.5:2.0)*dt;
    this.speed=THREE.MathUtils.clamp(this.speed,0,handling.max+(this.boosting?18:0));
    if(this.boosting)this.nitro=Math.max(0,this.nitro-27*dt);else this.nitro=Math.min(100,this.nitro+5*dt);
    const steer=(input.d?1:0)-(input.a?1:0);
    const speedFactor=.38+Math.min(1,this.speed/58)*.62;
    const targetVelocity=steer*(3.2+this.speed*.105)*handling.grip;
    this.velocityX=THREE.MathUtils.damp(this.velocityX,targetVelocity,handling.grip*(3.1+speedFactor*3.4),dt);
    if(!steer)this.velocityX=THREE.MathUtils.damp(this.velocityX,0,handling.grip*2.2,dt);
    this.lateral=THREE.MathUtils.clamp(this.lateral+this.velocityX*dt,-7.3,7.3);
    this.group.position.x=THREE.MathUtils.damp(this.group.position.x,this.lateral,handling.grip*8,dt);
    this.steer=THREE.MathUtils.damp(this.steer,steer,5.5,dt);
    const lean=-this.steer*(.08+speedFactor*.20)*(1+(1-handling.grip)*.15);
    this.bike.rotation.z=THREE.MathUtils.damp(this.bike.rotation.z,lean,handling.grip*4.2,dt);
    this.bike.rotation.y=THREE.MathUtils.damp(this.bike.rotation.y,-this.steer*.12,4,dt);
    this.rider.rotation.z=THREE.MathUtils.damp(this.rider.rotation.z,-this.steer*.11,3.5,dt);
    if(this.blocking){this.arms[0].rotation.x=-.95;this.arms[1].rotation.x=-.95;this.speed=Math.max(0,this.speed-5*dt);}
    this.wheels.forEach(w=>w.rotation.x-=this.speed*dt*1.8);this.flame.visible=this.boosting;this.flame.scale.setScalar(this.boosting?.7+Math.random()*.8:.01);this.distance+=this.speed*dt;
    if(this.attack>0){const progress=1-this.attack/.48;this.attack=Math.max(0,this.attack-dt);const swing=Math.sin(progress*Math.PI);this.weaponPivot.rotation.x=-swing*(this.weaponType==='Chain'?2.25:1.9);this.weaponPivot.rotation.y=this.attackSide*.35+swing*this.attackSide*.25;this.arms[this.attackSide<0?0:1].rotation.x=-.65-swing*.8;this.weaponTrail.visible=progress>.12&&progress<.88;this.updateWeaponTrail(swing);}else{this.weaponPivot.rotation.set(0,0,0);this.arms[0].rotation.x=0;this.arms[1].rotation.x=0;this.weaponTrail.visible=false;}
    if(this.kick>0){const kickProgress=1-this.kick/.36;this.kick=Math.max(0,this.kick-dt);const kickArc=Math.sin(kickProgress*Math.PI);this.rider.rotation.x=-.35-kickArc*.38;this.rider.rotation.z=this.steer*.2-kickArc*.12;this.legs[1].rotation.x=.5-kickArc*1.35;this.legs[1].rotation.z=-.25-kickArc*.55;}else{this.rider.rotation.x=0;this.legs[1].rotation.x=.5;this.legs[1].rotation.z=.25;}
  }
  updateWeaponTrail(power){const a=this.weaponTrail.geometry.attributes.position;const origin=new THREE.Vector3(this.attackSide*.35,.25,.25);for(let i=0;i<6;i++){const t=i/5;const x=origin.x+this.attackSide*(.2+power*.65+t*.18);const y=origin.y+Math.sin(t*Math.PI)*(.3+power*.45);const z=origin.z+t*.18;const j=i*6;a.setXYZ(j,x-.055,y,z);a.setXYZ(j+1,x+.055,y,z);a.setXYZ(j+2,x-.055,y-.08,z);a.setXYZ(j+3,x+.055,y,z);a.setXYZ(j+4,x+.055,y-.08,z);a.setXYZ(j+5,x-.055,y-.08,z);}a.needsUpdate=true;this.weaponTrail.geometry.computeBoundingSphere();}
  applyBikePreset(preset){
    const presets={
      Kawasaki:{paint:0x20b84b,trim:0x101a18,style:'green'},
      Honda:{paint:0xd71920,trim:0xf0f0ec,style:'red'},
      Yamaha:{paint:0x1767c8,trim:0xeeeeee,style:'blue'},
      MotoGP:{paint:0xf2f2f2,trim:0x242a34,style:'race'},
      Ducati:{paint:0xc91627,trim:0x171717,style:'red'},
      Suzuki:{paint:0x1675b9,trim:0xe6e9eb,style:'blue'}
    };
    const v=presets[preset]||presets.Kawasaki;
    const handlingByBike={
      Kawasaki:{accel:29,brake:49,max:77,grip:1.08},
      Honda:{accel:28,brake:54,max:73,grip:1.2},
      Yamaha:{accel:30,brake:47,max:75,grip:1.13},
      MotoGP:{accel:33,brake:57,max:84,grip:1.02},
      Ducati:{accel:32,brake:52,max:82,grip:.96},
      Suzuki:{accel:27,brake:50,max:74,grip:1.16}
    };
    this.handling={...handlingByBike[preset]||handlingByBike.Kawasaki};
    this.maxSpeed=this.handling.max;
    this.paintMaterial.color.setHex(v.paint);
    if(!this.livery){
      this.livery=new THREE.Group();this.bike.add(this.livery);
      for(const side of [-1,1]){
        const panel=new THREE.Mesh(new THREE.BoxGeometry(.035,.18,.82),new THREE.MeshStandardMaterial({color:0xffffff,metalness:.3,roughness:.32}));
        panel.position.set(side*.31,1.18,-.08);panel.rotation.x=-.18;this.livery.add(panel);
      }
    }
    const stripeColor=v.trim;
    this.livery.children.forEach(mesh=>mesh.material.color.setHex(stripeColor));
    if(this.brandParts){this.bike.remove(this.brandParts);this.brandParts.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
    this.brandParts=new THREE.Group();this.bike.add(this.brandParts);
    // Each garage entry gets its own original, procedural body kit and silhouette.
    // These are fictional generic bikes; the real-world names are garage labels only.
    const accent=new THREE.MeshStandardMaterial({color:v.trim,metalness:.48,roughness:.3});
    const carbon=new THREE.MeshStandardMaterial({color:0x171d22,metalness:.72,roughness:.3});
    const darkVent=new THREE.MeshStandardMaterial({color:0x080d12,metalness:.28,roughness:.58});
    const addPanel=(side,points,material,depth=.12,z=.48)=>{
      const shape=new THREE.Shape();shape.moveTo(points[0][0],points[0][1]);
      for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],points[i][1]);
      shape.lineTo(points[0][0],points[0][1]);
      const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,bevelSize:.025,bevelThickness:.02,curveSegments:8});
      const mesh=new THREE.Mesh(geo,material);mesh.position.set(side*.43,.35,z);mesh.scale.x=side;this.brandParts.add(mesh);return mesh;
    };
    const addWing=(side,width,length,y,z,material)=>{
      const wing=new THREE.Mesh(new THREE.BoxGeometry(width,.075,length),material);
      wing.position.set(side*.57,y,z);wing.rotation.z=side*.12;wing.rotation.x=-.08;this.brandParts.add(wing);
      const end=new THREE.Mesh(new THREE.BoxGeometry(.075,.22,.2),material);end.position.set(side*(.57+width*.48),y+.08,z+.02);end.rotation.z=side*.18;this.brandParts.add(end);
    };
    if(preset==='Kawasaki'){
      addPanel(-1,[[-.02,.18],[-.12,.58],[-.02,.78],[.12,.67],[.19,.28]],accent,.13,.58);
      addPanel(1,[[-.02,.18],[-.12,.58],[-.02,.78],[.12,.67],[.19,.28]],accent,.13,.58);
      for(const side of [-1,1]){addWing(side,.5,.34,1.08,.82,carbon);const vent=new THREE.Mesh(new THREE.BoxGeometry(.035,.2,.3),darkVent);vent.position.set(side*.51,.91,.72);vent.rotation.z=side*.18;this.brandParts.add(vent);}
    }else if(preset==='Honda'){
      for(const side of [-1,1]){addPanel(side,[[-.02,.16],[-.16,.42],[-.1,.72],[.12,.64],[.2,.3]],accent,.14,.52);const duct=new THREE.Mesh(new THREE.CylinderGeometry(.095,.13,.045,20),darkVent);duct.rotation.z=Math.PI/2;duct.position.set(side*.53,1.05,.82);this.brandParts.add(duct);}
      const chin=new THREE.Mesh(new THREE.BoxGeometry(.48,.16,.32),accent);chin.position.set(0,.72,1.15);chin.rotation.x=-.18;this.brandParts.add(chin);
    }else if(preset==='Yamaha'){
      for(const side of [-1,1]){addPanel(side,[[-.02,.2],[-.15,.5],[-.04,.76],[.15,.58],[.19,.26]],accent,.13,.57);const fin=new THREE.Mesh(new THREE.BoxGeometry(.12,.28,.68),accent);fin.position.set(side*.31,1.46,-1.27);fin.rotation.x=-.24;fin.rotation.z=side*.1;this.brandParts.add(fin);}
      const intake=new THREE.Mesh(new THREE.BoxGeometry(.28,.24,.09),carbon);intake.position.set(0,1.03,1.2);this.brandParts.add(intake);
    }else if(preset==='Ducati'){
      for(const side of [-1,1]){addPanel(side,[[-.02,.12],[-.17,.38],[-.08,.78],[.14,.7],[.22,.24]],accent,.16,.5);addWing(side,.64,.42,1.12,.9,carbon);const fin=new THREE.Mesh(new THREE.BoxGeometry(.12,.24,.48),carbon);fin.position.set(side*.53,1.05,.55);fin.rotation.z=side*.2;this.brandParts.add(fin);}
      const belly=new THREE.Mesh(new THREE.BoxGeometry(.62,.2,.62),carbon);belly.position.set(0,.55,-.18);this.brandParts.add(belly);
    }else if(preset==='Suzuki'){
      for(const side of [-1,1]){addPanel(side,[[-.02,.16],[-.13,.46],[-.06,.7],[.13,.62],[.2,.24]],accent,.12,.55);const stripe=new THREE.Mesh(new THREE.BoxGeometry(.035,.12,.66),new THREE.MeshStandardMaterial({color:0xffffff,metalness:.25,roughness:.4}));stripe.position.set(side*.48,1.03,.15);stripe.rotation.x=-.18;this.brandParts.add(stripe);}
      const lower=new THREE.Mesh(new THREE.BoxGeometry(.66,.18,.56),accent);lower.position.set(0,.57,-.28);this.brandParts.add(lower);
    }else if(preset==='MotoGP'){
      for(const side of [-1,1]){addPanel(side,[[-.02,.16],[-.18,.48],[-.08,.78],[.15,.68],[.23,.22]],carbon,.16,.5);addWing(side,.78,.48,1.12,.9,carbon);}
      const diffuser=new THREE.Mesh(new THREE.BoxGeometry(.74,.12,.72),carbon);diffuser.position.set(0,.55,-.42);this.brandParts.add(diffuser);
      const tailFin=new THREE.Mesh(new THREE.BoxGeometry(.08,.32,.62),carbon);tailFin.position.set(0,1.63,-1.27);this.brandParts.add(tailFin);
    }
    this.paintMaterial.emissive.setHex(v.style==='race'?0x101010:0x000000);
    this.paintMaterial.emissiveIntensity=v.style==='race'?.22:0;
    this.bikePreset=preset;
  }
  applyRiderPreset(preset){
    const riders={
      Street:{suit:0x252d38,helmet:0xe9ecef},
      Racer:{suit:0x182f57,helmet:0xffc928},
      Outlaw:{suit:0x171717,helmet:0xc92c24},
      Neon:{suit:0x164c49,helmet:0x5df4e6}
    };
    const v=riders[preset]||riders.Street;
    this.suitMaterial.color.setHex(v.suit);
    this.helmetMaterial.color.setHex(v.helmet);
    this.riderPreset=preset;
  }
  strike(side){if(this.crashed||this.attack>0)return false;this.attack=.48;this.attackSide=side;this.weaponPivot.position.x=side*.55;this.arms[side<0?0:1].rotation.x=-1.2;return true;}
  kickNow(){if(this.crashed||this.kick>0)return;this.kick=.36;}
  crash(){
    if(this.crashed)return;
    this.crashed=true;this.crashTimer=3.1;
    const impactSpeed=this.speed;
    this.speed*=.16;
    this.crashDrift=(Math.random()-.5)*Math.min(13,5+impactSpeed*.12);
    this.crashSpin=new THREE.Vector3((Math.random()-.5)*7,(Math.random()-.5)*9,4+Math.random()*7);
    this.ragdollVelocity.set((Math.random()-.5)*Math.min(12,4+impactSpeed*.13),5+Math.random()*4,6+impactSpeed*.3);
    this.ragdollSpin.set(6+Math.random()*7,(Math.random()-.5)*10,(Math.random()-.5)*12);
    this.scene.attach(this.rider);this.weaponTrail.visible=false;
    this.bike.rotation.z=1.25;this.group.position.y=.4;
    this.arms.forEach(a=>{a.rotation.x=-1.1;a.rotation.z=(Math.random()-.5)*.7;});
    this.onCrash?.(impactSpeed);
  }
  recover(){this.crashed=false;this.health=Math.max(45,this.health);this.group.position.y=0;this.group.position.x=THREE.MathUtils.clamp(this.group.position.x,-6,6);this.bike.rotation.set(0,0,0);this.bike.attach(this.rider);this.rider.position.set(0,1.6,-.35);this.rider.rotation.set(0,0,0);this.speed=16;this.velocityX=0;this.lateral=THREE.MathUtils.clamp(this.lateral,-5.8,5.8);this.health=Math.max(35,this.health-8);}
}

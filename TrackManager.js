import * as THREE from 'three';

function canvasTexture(draw, repeatX=1, repeatY=1){const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');draw(x,c);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.colorSpace=THREE.SRGBColorSpace;return t;}

export class TrackManager{
  constructor(scene){this.scene=scene;this.segmentLength=100;this.count=9;this.segments=[];this.roadWidth=18;this.distance=0;this.props=[];this.weather='clear';this.weatherMaterials=[];this.trackLength=8400;this.makeSpline();this.makeTextures();this.build();this.buildSky();this.buildCoastline();}
  makeSpline(){
    const points=[];const count=12;
    for(let i=0;i<count;i++){const a=i/count*Math.PI*2;const wobble=1+0.075*Math.sin(a*3)+0.035*Math.cos(a*5);points.push(new THREE.Vector3(Math.cos(a)*1510*wobble,0,Math.sin(a)*1160*wobble));}
    let curve=new THREE.CatmullRomCurve3(points,true,'catmullrom',0.42);const scale=this.trackLength/curve.getLength();for(const point of points)point.multiplyScalar(scale);this.route=new THREE.CatmullRomCurve3(points,true,'catmullrom',0.42);this.route.arcLengthDivisions=1800;this.route.updateArcLengths();
  }
  project(lateral,relativeZ,distance){const progress=((distance-relativeZ)%this.trackLength+this.trackLength)%this.trackLength;const u=progress/this.trackLength;const point=this.route.getPointAt(u);const tangent=this.route.getTangentAt(u).normalize();const yaw=Math.atan2(-tangent.x,-tangent.z);const rightX=Math.cos(yaw),rightZ=-Math.sin(yaw);return {x:point.x+rightX*lateral,y:point.y,z:point.z+rightZ*lateral,yaw};}
  makeTextures(){
    // Procedural PBR-like road maps: aggregate, repaired seams, rubber deposits and subtle longitudinal wear.
    this.asphalt=canvasTexture((c)=>{c.fillStyle='#292d30';c.fillRect(0,0,1024,1024);for(let i=0;i<155000;i++){const v=24+Math.random()*72,a=.08+Math.random()*.24;c.fillStyle=`rgba(${v},${v},${v},${a})`;const r=Math.random()<.92?1:2.4;c.fillRect(Math.random()*1024,Math.random()*1024,r,r);}for(let i=0;i<70;i++){const y=Math.random()*1024;c.fillStyle=`rgba(7,9,10,${.12+Math.random()*.16})`;c.fillRect(Math.random()*1024,y,80+Math.random()*420,1+Math.random()*3);}for(let i=0;i<24;i++){c.strokeStyle=`rgba(170,174,170,${.04+Math.random()*.06})`;c.lineWidth=1+Math.random()*2;c.beginPath();let x=Math.random()*1024,y=Math.random()*1024;c.moveTo(x,y);for(let k=0;k<4;k++){x+=Math.random()*70-35;y+=Math.random()*35-17;c.lineTo(x,y);}c.stroke();}},1.5,13);
    this.rough=canvasTexture(c=>{c.fillStyle='#b8b8b8';c.fillRect(0,0,512,512);for(let i=0;i<24000;i++){const v=Math.random()*115+90;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2);}},1.5,13);
    this.asphaltBump=canvasTexture(c=>{c.fillStyle='#808080';c.fillRect(0,0,512,512);for(let i=0;i<26000;i++){const v=105+Math.random()*45;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2);}},1.5,13);
  }
  build(){const groundMat=new THREE.MeshStandardMaterial({color:0x626e5c,roughness:1});this.groundMaterial=groundMat;const ground=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.75;this.scene.add(ground);
    for(let i=0;i<this.count;i++){const group=new THREE.Group();group.userData.trackZ=-i*this.segmentLength;this.scene.add(group);this.segments.push(group);this.populateSegment(group,i);}
  }
  populateSegment(g,index){
    const roadMat=new THREE.MeshStandardMaterial({
      map:this.asphalt,roughness:.94,roughnessMap:this.rough,
      bumpMap:this.asphaltBump,bumpScale:.012,metalness:0
    });
    this.weatherMaterials.push(roadMat);
    const road=new THREE.Mesh(new THREE.PlaneGeometry(this.roadWidth,this.segmentLength,1,8),roadMat);
    road.rotation.x=-Math.PI/2;road.position.y=0;road.receiveShadow=true;g.add(road);

    // Worn concrete shoulders and drainage verge.
    const shoulderMat=new THREE.MeshStandardMaterial({color:0x777a76,roughness:.96});
    const vergeMat=new THREE.MeshStandardMaterial({color:0x454b43,roughness:1});
    for(const side of [-1,1]){
      const shoulder=new THREE.Mesh(new THREE.BoxGeometry(1.65,.10,this.segmentLength),shoulderMat);
      shoulder.position.set(side*9.72,-.045,0);shoulder.receiveShadow=true;g.add(shoulder);
      const verge=new THREE.Mesh(new THREE.BoxGeometry(2.4,.12,this.segmentLength),vergeMat);
      verge.position.set(side*11.55,-.105,0);g.add(verge);

      // Galvanised W-beam guardrail on individual posts instead of a solid metal wall.
      const railMat=new THREE.MeshStandardMaterial({color:0x737b7e,metalness:.58,roughness:.48});
      const beam1=new THREE.Mesh(new THREE.BoxGeometry(.12,.22,this.segmentLength),railMat);
      beam1.position.set(side*11.05,.72,0);g.add(beam1);
      const beam2=new THREE.Mesh(new THREE.BoxGeometry(.10,.12,this.segmentLength),railMat);
      beam2.position.set(side*11.05,.91,0);g.add(beam2);
      const postMat=new THREE.MeshStandardMaterial({color:0x5c6468,metalness:.48,roughness:.56});
      for(let z=-46;z<50;z+=8){
        const post=new THREE.Mesh(new THREE.BoxGeometry(.10,.78,.14),postMat);
        post.position.set(side*11.05,.42,z);post.castShadow=true;g.add(post);
      }
    }

    // Continuous white edge lines and broken white lane divider.
    const whiteLine=new THREE.MeshStandardMaterial({color:0xd5d5cc,roughness:.82});
    for(const side of [-1,1]){
      const edge=new THREE.Mesh(new THREE.PlaneGeometry(.16,this.segmentLength),whiteLine);
      edge.rotation.x=-Math.PI/2;edge.position.set(side*8.45,.012,0);g.add(edge);
    }
    for(let z=-46;z<50;z+=18){
      const dash=new THREE.Mesh(new THREE.PlaneGeometry(.18,8),whiteLine);
      dash.rotation.x=-Math.PI/2;dash.position.set(0,.014,z);g.add(dash);
    }

    // Sparse sealed cracks and tyre-darkened braking zones, not decorative striping.
    const tarMat=new THREE.MeshStandardMaterial({color:0x202426,roughness:1,transparent:true,opacity:.42});
    for(let n=0;n<5;n++){
      const patch=new THREE.Mesh(new THREE.PlaneGeometry(.035+Math.random()*.035,1.8+Math.random()*5),tarMat);
      patch.rotation.x=-Math.PI/2;
      patch.rotation.z=(Math.random()-.5)*.08;
      patch.position.set((Math.random()-.5)*13,.009,-45+Math.random()*90);
      g.add(patch);
    }
    const crackMat=new THREE.MeshBasicMaterial({color:0x171b1d,transparent:true,opacity:.34});
    for(let n=0;n<3;n++){
      const crack=new THREE.Mesh(new THREE.PlaneGeometry(.018,2.5+Math.random()*4),crackMat);
      crack.rotation.x=-Math.PI/2;crack.rotation.z=(Math.random()-.5)*.22;
      crack.position.set((Math.random()-.5)*14,.011,-42+Math.random()*84);g.add(crack);
    }

    this.addRoadsideVegetation(g,index);
    if(index%2===0)this.addLamp(g,-1,-34);
    if(index%3===0)this.addLamp(g,1,22);
    if(index%2===1){this.addPalm(g,-1,0);this.addPalm(g,1,-25);}
    if(index%3===1)this.addRock(g,1,12);
    const sector=index%9;
    if(sector===3||sector===4)this.addTunnel(g);
    if(sector===6||sector===7)this.addPortDistrict(g,index);
    if(sector===0||sector===1)this.addCliffFace(g,index);
    if(index%3===0)this.addCheckpointArch(g);
    if(index%2===0)this.addChevronBoards(g,index);
    if(index%4===1)this.addCoastalSign(g,index);
    if(index%3===2)this.addBarrierLights(g);
  }

  addRoadsideVegetation(g,index){
    const leafMats=[0x233d2e,0x304a35,0x3d563b,0x526348,0x294537,0x5a6747].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
    const bark=new THREE.MeshStandardMaterial({color:0x514236,roughness:1});
    const shrubMats=[0x344b35,0x455b3b,0x5a6744].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
    const leafGeo=new THREE.IcosahedronGeometry(1,2), bushGeo=new THREE.IcosahedronGeometry(1,1);
    for(const side of [-1,1]){
      for(let n=0;n<7;n++){
        const x=side*(18+Math.random()*38),z=-49+n*15+(Math.random()-.5)*9,h=4.2+Math.random()*6.8;
        const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.11,.25,h,10),bark);trunk.position.set(x,h/2-.1,z);trunk.rotation.z=(Math.random()-.5)*.16;trunk.castShadow=true;g.add(trunk);
        for(let b=0;b<4;b++){const branch=new THREE.Mesh(new THREE.CylinderGeometry(.025,.085,1.7,7),bark);branch.position.set(x+side*(.25+b*.12),h*.54+b*.35,z+(Math.random()-.5)*.8);branch.rotation.z=side*(.55+Math.random()*.55);branch.rotation.x=(Math.random()-.5)*.5;g.add(branch);}
        // Irregular crown clusters with overlapping silhouettes rather than repeated spheres.
        for(let k=0;k<9;k++){const crown=new THREE.Mesh(leafGeo,leafMats[(index+n+k)%leafMats.length]);crown.scale.set(.8+Math.random()*.9,.8+Math.random()*1.15,.8+Math.random()*.9);crown.position.set(x+(Math.random()-.5)*3.2,h*.68+(Math.random()-.5)*2.5,z+(Math.random()-.5)*3.2);crown.rotation.set(Math.random(),Math.random()*6,Math.random());crown.castShadow=true;g.add(crown);}
        for(let k=0;k<5;k++){const bush=new THREE.Mesh(bushGeo,shrubMats[(n+k)%3]);bush.scale.set(1.3+Math.random(),.45+Math.random()*.4,1+Math.random()*.8);bush.position.set(x+(Math.random()-.5)*3,.35,z+(Math.random()-.5)*4);g.add(bush);}
      }
      // Low grass clumps break up the clean roadside edge.
      const grassMat=new THREE.MeshStandardMaterial({color:0x526342,roughness:1,side:THREE.DoubleSide});
      for(let n=0;n<18;n++){const tuft=new THREE.Group();const gx=side*(12+Math.random()*8),gz=-48+Math.random()*96;for(let j=0;j<3;j++){const blade=new THREE.Mesh(new THREE.ConeGeometry(.11,.65+Math.random()*.55,5),grassMat);blade.position.set((Math.random()-.5)*.35,.32,gz*0);blade.rotation.z=(Math.random()-.5)*.8;tuft.add(blade);}tuft.position.set(gx,0,gz);g.add(tuft);}
    }
  }
  addChevronBoards(g,index){
    const boardMat=new THREE.MeshStandardMaterial({color:0x202c35,metalness:.55,roughness:.42});
    const chevronMat=new THREE.MeshBasicMaterial({color:0xffc36c});
    for(const side of [-1,1]){
      const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,2.1,6),boardMat);
      post.position.set(side*12.5,1,-5);g.add(post);
      const board=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.05,.12),boardMat);
      board.position.set(side*12.5,2.05,-5);g.add(board);
      for(let n=0;n<3;n++){
        const stripe=new THREE.Mesh(new THREE.BoxGeometry(.12,.72,.035),chevronMat);
        stripe.position.set(side*12.5-.48+n*.48,2.05,.08-5);stripe.rotation.z=-.58;g.add(stripe);
      }
    }
  }
  addCoastalSign(g,index){
    const frame=new THREE.MeshStandardMaterial({color:0x25333b,metalness:.62,roughness:.4});
    const face=new THREE.MeshStandardMaterial({color:0x174d52,roughness:.62,emissive:0x062528,emissiveIntensity:.3});
    for(const side of [-1,1]){
      const pole=new THREE.Mesh(new THREE.BoxGeometry(.16,4.8,.16),frame);
      pole.position.set(side*13,2.4,-22);g.add(pole);
      const panel=new THREE.Mesh(new THREE.BoxGeometry(3.5,1.5,.18),face);
      panel.position.set(side*13,4.3,-22);g.add(panel);
      const lettering=new THREE.Mesh(new THREE.BoxGeometry(2.55,.07,.04),new THREE.MeshBasicMaterial({color:0x77eee0}));
      lettering.position.set(side*13,4.35,-21.88);g.add(lettering);
    }
  }
  addBarrierLights(g){
    const glow=new THREE.MeshBasicMaterial({color:0xff6e54});
    for(const side of [-1,1])for(let z=-42;z<45;z+=28){
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),glow);
      lamp.position.set(side*10.9,.95,z);g.add(lamp);
    }
  }
  addCheckpointArch(g){const glow=new THREE.MeshStandardMaterial({color:0x5df4e6,emissive:0x1aa99f,emissiveIntensity:1.4,metalness:.55,roughness:.25});const frame=new THREE.MeshStandardMaterial({color:0x303d46,metalness:.75,roughness:.3});for(const side of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.22,6,.28),frame);post.position.set(side*8.15,3,-48);g.add(post);const beacon=new THREE.Mesh(new THREE.BoxGeometry(.12,.6,.35),glow);beacon.position.set(side*8.15,5.8,-48);g.add(beacon);}const beam=new THREE.Mesh(new THREE.BoxGeometry(16.4,.22,.3),frame);beam.position.set(0,6,-48);g.add(beam);const strip=new THREE.Mesh(new THREE.BoxGeometry(14,.08,.34),glow);strip.position.set(0,5.82,-48);g.add(strip);}
  addTunnel(g){const concrete=new THREE.MeshStandardMaterial({color:0x3c4148,roughness:.92});const inner=new THREE.MeshStandardMaterial({color:0x202a32,roughness:.95});const roof=new THREE.Mesh(new THREE.BoxGeometry(23,.9,100),inner);roof.position.set(0,8,-0);g.add(roof);for(const side of [-1,1]){const wall=new THREE.Mesh(new THREE.BoxGeometry(1,8,100),concrete);wall.position.set(side*11,4,0);g.add(wall);for(let z=-40;z<45;z+=20){const lamp=new THREE.Mesh(new THREE.BoxGeometry(1.1,.12,.3),new THREE.MeshBasicMaterial({color:0xffc477}));lamp.position.set(side*7,7.45,z);g.add(lamp);}}}
  addPortDistrict(g,index){
    const concrete=[0x777c7c,0x8b8174,0x65747a,0x9a9386],glass=new THREE.MeshStandardMaterial({color:0x263d49,metalness:.38,roughness:.22}),trim=new THREE.MeshStandardMaterial({color:0x454b4d,metalness:.5,roughness:.55});
    for(const side of [-1,1])for(let n=0;n<3;n++){
      const w=6+((index+n)%3)*2.2,h=11+((index+n*2)%5)*3.2,d=15+((index+n)%2)*5,x=side*(22+n*11),z=-32+n*31;
      const building=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:concrete[(index+n)%4],roughness:.9}));building.position.set(x,h/2-.1,z);building.castShadow=true;building.receiveShadow=true;g.add(building);
      const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.25,.24,d+.25),trim);roof.position.set(x,h+.02,z);g.add(roof);
      for(let floor=1;floor<h-1;floor+=2.65){const balcony=new THREE.Mesh(new THREE.BoxGeometry(w+.32,.12,.7),trim);balcony.position.set(x,floor,z+d/2+.2);g.add(balcony);for(let col=0;col<Math.floor(w/1.35);col++){const win=new THREE.Mesh(new THREE.BoxGeometry(.78,1.05,.055),glass);win.position.set(x-w/2+.8+col*1.35,floor+.9,z+d/2+.08);g.add(win);const sill=new THREE.Mesh(new THREE.BoxGeometry(.9,.08,.12),trim);sill.position.set(x-w/2+.8+col*1.35,floor+.28,z+d/2+.13);g.add(sill);}}
      for(let k=0;k<3;k++){const ac=new THREE.Mesh(new THREE.BoxGeometry(.75,.65,.65),trim);ac.position.set(x-w*.25+k*w*.25,h+.45,z);g.add(ac);}
    }
  }
  addCliffFace(g,index){
    const stoneMats=[0x625d54,0x777267,0x4f5b5c,0x817b6c,0x55534d].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
    for(const side of [-1,1])for(let n=0;n<5;n++){
      const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),stoneMats[(n+index)%stoneMats.length]);rock.scale.set(5+Math.random()*5,5+Math.random()*10,7+Math.random()*8);rock.position.set(side*(23+n*5),2+Math.random()*5,-44+n*23);rock.rotation.set(Math.random()*.3,Math.random()*2,Math.random()*.25);rock.castShadow=true;rock.receiveShadow=true;g.add(rock);
      for(let ledge=0;ledge<2;ledge++){const strata=new THREE.Mesh(new THREE.BoxGeometry(4+Math.random()*4,.18,.55),stoneMats[(n+ledge+2)%stoneMats.length]);strata.position.set(rock.position.x,rock.position.y+(ledge?2.2:-1.5),rock.position.z+(Math.random()-.5)*3);strata.rotation.z=(Math.random()-.5)*.12;g.add(strata);}
    }
  }
  addLamp(g,side,z){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,7,7),new THREE.MeshStandardMaterial({color:0x3d454b,metalness:.7,roughness:.4}));pole.position.set(side*13,3.5,z);g.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(1.5,.08,.08),pole.material);arm.position.set(side*12.4,6.8,z);g.add(arm);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.22,8,8),new THREE.MeshBasicMaterial({color:0xffd18a}));bulb.position.set(side*11.8,6.65,z);g.add(bulb);}
  addPalm(g,side,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.28,5,7),new THREE.MeshStandardMaterial({color:0x6d5540,roughness:1}));trunk.position.set(side*(17+Math.random()*5),2.5,z);trunk.rotation.z=side*.12;g.add(trunk);for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.22,3.5,7),new THREE.MeshStandardMaterial({color:i%2?0x315d4b:0x477456,roughness:1}));leaf.position.set(trunk.position.x+Math.sin(i)*1.4,5.1+Math.cos(i)*.4,z+Math.cos(i)*1.4);leaf.rotation.z=Math.PI/2+Math.sin(i)*.45;leaf.rotation.x=Math.cos(i)*.4;g.add(leaf);}}
  addRock(g,side,z){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(2+Math.random()*2,0),new THREE.MeshStandardMaterial({color:0x6b665d,roughness:1}));rock.position.set(side*22,1,z);rock.scale.y=.65;g.add(rock);}
  buildCoastline(){
    const oceanGeo=new THREE.PlaneGeometry(5600,5600,180,180);oceanGeo.rotateX(-Math.PI/2);
    const pos=oceanGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,Math.sin(x*.018+z*.011)*.12+Math.sin(z*.043-x*.009)*.055);}oceanGeo.computeVertexNormals();
    this.oceanUniforms={time:{value:0}};const oceanMat=new THREE.MeshStandardMaterial({color:0x315c68,metalness:.22,roughness:.28,envMapIntensity:.55});const ocean=new THREE.Mesh(oceanGeo,oceanMat);ocean.position.set(4300,-.68,-900);ocean.receiveShadow=true;this.scene.add(ocean);this.ocean=ocean;
    const sandMat=new THREE.MeshStandardMaterial({color:0xb4a98b,roughness:1});const shore=new THREE.Mesh(new THREE.PlaneGeometry(470,5000,12,60),sandMat);shore.rotation.x=-Math.PI/2;shore.position.set(1660,-.34,-900);this.scene.add(shore);
    const duneMat=new THREE.MeshStandardMaterial({color:0x777e68,roughness:1});
    // Layered, noise-displaced hills create a continuous distant coastline instead of primitive blocks.
    for(let i=0;i<34;i++){const geo=new THREE.SphereGeometry(1,32,22);const a=geo.attributes.position;for(let j=0;j<a.count;j++){const x=a.getX(j),y=a.getY(j),z=a.getZ(j);const n=Math.sin(x*11+i)*Math.cos(z*8+i*.7)*.045+Math.sin(y*17+z*9)*.025;a.setXYZ(j,x*(1+n),y*(1+n),z*(1+n));}geo.computeVertexNormals();const hill=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:[0x526557,0x65715f,0x777568,0x485b52][i%4],roughness:1}));hill.scale.set(85+Math.random()*125,28+Math.random()*48,100+Math.random()*110);hill.position.set(1120+i*112,3+Math.random()*8,-1510-Math.random()*370);hill.castShadow=true;hill.receiveShadow=true;this.scene.add(hill);}
    // Distant tree line gives the horizon believable scale and visual depth.
    const distantTreeMat=[0x344d3d,0x405641,0x59654a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
    for(let i=0;i<110;i++){const x=850+i*27,z=-1180-Math.random()*280,h=9+Math.random()*17;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.48,h*.55,7),new THREE.MeshStandardMaterial({color:0x514438,roughness:1}));trunk.position.set(x,h*.27,z);this.scene.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),distantTreeMat[i%3]);crown.scale.set(4+Math.random()*3,5+Math.random()*7,4+Math.random()*3);crown.position.set(x,h*.7,z);this.scene.add(crown);}
  }
  buildSky(){
    this.skyMaterial=new THREE.MeshBasicMaterial({color:0xa8b9c3,side:THREE.BackSide});const sky=new THREE.Mesh(new THREE.SphereGeometry(1800,48,32),this.skyMaterial);this.scene.add(sky);
    this.sunMaterial=new THREE.MeshBasicMaterial({color:0xffedcf});const sun=new THREE.Mesh(new THREE.SphereGeometry(18,32,24),this.sunMaterial);sun.position.set(-260,170,-850);this.scene.add(sun);
    const cloudMats=[0xe0e4e2,0xd5dcdd,0xc5d0d2].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1,transparent:true,opacity:.76,depthWrite:false}));
    for(let i=0;i<28;i++){const cloud=new THREE.Group();const cx=-900+Math.random()*1800,cz=-520-Math.random()*850,cy=115+Math.random()*120;for(let j=0;j<5;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),cloudMats[(i+j)%3]);puff.scale.set(28+Math.random()*38,8+Math.random()*13,18+Math.random()*22);puff.position.set((j-2)*22+(Math.random()-.5)*12,(Math.random()-.5)*9,(Math.random()-.5)*16);cloud.add(puff);}cloud.position.set(cx,cy,cz);this.scene.add(cloud);}
  }
  setWeather(type){
    this.weather=type;
    const presets={
      clear:{sky:0x9eafb5,fog:0xaab5b2,density:.00038,exposure:1.02,hemi:1.12,sun:2.15,roadRough:.84,ground:0x777d65,sunColor:0xfff3df},
      cloudy:{sky:0x9baab2,fog:0xaab6b9,density:.00062,exposure:1.02,hemi:1.25,sun:1.35,roadRough:.91,ground:0x879b8d,sunColor:0xeaf3f8},
      rain:{sky:0x71838e,fog:0x87989f,density:.00082,exposure:.96,hemi:1.1,sun:1.0,roadRough:.3,ground:0x718b83,sunColor:0xdceaf2},
      storm:{sky:0x566975,fog:0x71828a,density:.00105,exposure:.9,hemi:.95,sun:.75,roadRough:.24,ground:0x657b77,sunColor:0xd6e4ed},
      fog:{sky:0xb0bdbe,fog:0xbac5c3,density:.0012,exposure:1.02,hemi:1.3,sun:1.0,roadRough:.72,ground:0x9caea3,sunColor:0xf0f4ef},
      snow:{sky:0xb9c8d0,fog:0xc4cfd2,density:.0008,exposure:1.12,hemi:1.45,sun:1.25,roadRough:.58,ground:0xc0cbca,sunColor:0xf5f7ff}
    };
    const v=presets[type]||presets.clear;
    this.scene.fog.color.setHex(v.fog);this.scene.fog.density=v.density;
    this.scene.background.setHex(v.sky);
    if(this.skyMaterial)this.skyMaterial.color.setHex(v.sky);
    if(this.sunMaterial)this.sunMaterial.color.setHex(v.sunColor);
    this.weatherMaterials.forEach(m=>{m.roughness=v.roadRough;m.metalness=type==='rain'||type==='storm'?.2:.06;m.color.setHex(type==='storm'?0xaebdc5:type==='rain'?0xc4d1d6:0xffffff);});
    this.groundMaterial.color.setHex(v.ground);
    if(this.onLighting)this.onLighting({exposure:v.exposure,hemi:v.hemi,sun:v.sun,storm:type==='storm'});
    if(this.weatherParticles){this.scene.remove(this.weatherParticles);this.weatherParticles.geometry.dispose();this.weatherParticles.material.dispose();this.weatherParticles=null;}
    if(type==='rain'||type==='storm'||type==='snow'||type==='fog'){
      const count=type==='fog'?260:type==='snow'?700:1100,positions=new Float32Array(count*3);
      for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*38;positions[i*3+1]=Math.random()*22;positions[i*3+2]=-Math.random()*95;}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
      const color=type==='snow'?0xffffff:type==='fog'?0xf0f7fa:0xcde8f5;
      const mat=new THREE.PointsMaterial({color,size:type==='snow'?.12:type==='fog'?.2:.075,transparent:true,opacity:type==='fog'?.12:.48,depthWrite:false});
      this.weatherParticles=new THREE.Points(geo,mat);this.scene.add(this.weatherParticles);
    }
    this.weatherClock=0;
  }
  updateWeather(dt,speed){
    if(!this.weatherParticles)return;
    this.weatherClock=(this.weatherClock||0)+dt;
    const a=this.weatherParticles.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      if(this.weather==='snow'){y-=dt*(1.8+speed*.025);x+=Math.sin(this.weatherClock+i)*dt*.35;}
      else if(this.weather==='fog'){z+=dt*(2+speed*.06);}
      else{y-=dt*(18+speed*.18);z+=dt*(12+speed*.22);}
      if(y<0||z>8){y=18+Math.random()*8;z=-75-Math.random()*35;x=(Math.random()-.5)*38;}
      a.setXYZ(i,x,y,z);
    }
    a.needsUpdate=true;
    if(this.weather==='storm'&&Math.random()<dt*.025&&this.onLightning)this.onLightning();
  }
  update(dt,speed,distance=this.distance+speed*dt){this.distance=distance;this.updateWeather(dt,speed);if(this.ocean)this.ocean.rotation.z=Math.sin(distance*.00008)*.0008;for(const g of this.segments){g.userData.trackZ+=speed*dt;if(g.userData.trackZ>this.segmentLength){g.userData.trackZ-=this.segmentLength*this.count;}const p=this.project(0,g.userData.trackZ,this.distance);g.position.set(p.x,0,p.z);g.rotation.y=p.yaw;}}
}

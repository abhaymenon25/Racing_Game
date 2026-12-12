export class AudioEngine{
  constructor(){this.ctx=null;this.master=null;this.engineOsc=null;this.engineGain=null;this.windGain=null;this.noiseSource=null;this.started=false;}
  start(){if(this.started)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=new C();this.master=this.ctx.createGain();this.master.gain.value=.42;this.master.connect(this.ctx.destination);this.engineOsc=this.ctx.createOscillator();this.engineOsc.type='sawtooth';this.engineGain=this.ctx.createGain();this.engineGain.gain.value=.0001;const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=520;this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);this.engineOsc.start();
    const buffer=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;this.noiseSource=this.ctx.createBufferSource();this.noiseSource.buffer=buffer;this.noiseSource.loop=true;const windFilter=this.ctx.createBiquadFilter();windFilter.type='lowpass';windFilter.frequency.value=350;this.windGain=this.ctx.createGain();this.windGain.gain.value=.0001;this.noiseSource.connect(windFilter).connect(this.windGain).connect(this.master);this.noiseSource.start();this.started=true;}
  update(speed,boost,steer){if(!this.started)return;const t=this.ctx.currentTime;this.engineOsc.frequency.setTargetAtTime(45+speed*3.8+(boost?45:0),t,.06);this.engineGain.gain.setTargetAtTime(.055+speed/1000,t,.08);this.windGain.gain.setTargetAtTime(.005+speed/8000,t,.2);}
  tone(freq,duration,type='sine',gain=.15){if(!this.started)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,this.ctx.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(35,freq*.45),this.ctx.currentTime+duration);g.gain.setValueAtTime(gain,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+duration);o.connect(g).connect(this.master);o.start();o.stop(this.ctx.currentTime+duration);}
  clang(){this.tone(620,.13,'square',.13);this.tone(170,.18,'triangle',.11);}
  nitro(){this.tone(110,.55,'sawtooth',.2);}
  screech(){this.tone(900,.25,'sawtooth',.04);}
  stop(){if(this.ctx)this.ctx.suspend();}
  resume(){if(this.ctx)this.ctx.resume();}
}

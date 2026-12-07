/* Panel composition around the approved procedural generator. */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ShantiPanel=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  const clamp=v=>Math.max(-100,Math.min(100,Math.round(Number(v)||0)));
  const DIGITS={
    0:'M12 0C3 0 1 7 1 21C1 35 3 42 12 42C21 42 23 35 23 21C23 7 21 0 12 0Z',
    1:'M5 8L14 0V42',
    2:'M1 8C4 -3 22 -3 23 9C24 19 9 29 1 42H23',
    3:'M1 0H23L10 19C28 16 28 42 12 42C6 42 2 40 0 36',
    4:'M18.8 42V0L0 29.4H25',
    5:'M23 0H1V24C5 18 23 18 23 31C23 43 10 44 1 40',
    6:'M22 2C6 -5 1 7 1 23V31C1 45 23 46 23 31C23 16 1 17 1 30',
    7:'M0 0H24L8 42',
    8:'M12 20C-3 20 -3 0 12 0C27 0 27 20 12 20C-4 20 -4 42 12 42C28 42 28 20 12 20Z',
    9:'M23 12C23 -4 1 -4 1 12C1 27 23 27 23 12V25C23 38 17 46 3 40'
  };
  // Add a symmetric shell to a settled pyramid. Existing grains never move.
  // 100 lattice slots; the last apex is unused so the 0..99 display is exact.
  const RICE=[];
  for(let shell=0;shell<10;shell++){
    for(let row=0;row<=shell;row++){
      const x=shell-row;
      for(const sign of x?[-1,1]:[0])RICE.push([56.1+sign*x*1.46,60.65-row*1.95]);
    }
  }
  function harmony(blue){return Math.round((clamp(blue)+100)*99/200);}
  function grains(blue){return RICE.slice(0,harmony(blue));}
  function light(red){const t=(clamp(red)+100)/200;return {opacity:.09+.91*Math.pow(t,1.35),glow:.38*Math.pow(t,5)};}
  function numberPaths(number){
    const s=String(Math.max(0,Math.min(99,Math.round(number))));
    const x=s.length===1?38.8:24.55;
    return [...s].map((d,i)=>({d:DIGITS[d],x:x+i*29.37,y:103.72}));
  }
  const slots={
    hand:{x:22,y:19.30,width:44.7778,height:18.9484,node:'16:9824'},
    bowl:{x:39.115,y:63.4559,width:33.8903,height:11.1403,node:'16:9730'},
    om:{x:249,y:60,width:44,height:42.1129,node:'16:9771'},
    lampBase:{x:266.95,y:139.45,width:12.6,height:4.00012,node:'21:8243'},
    lampBowl:{x:258.25,y:127.95,width:31.5001,height:12.6,node:'21:8245'},
    lampWick:{x:284.95,y:126.95,width:1.60021,height:3.60021,node:'21:8248'},
    lampFlame:{x:281.76,y:112,width:6.78158,height:14.3,node:'21:8250'},
    harmonyLabel:{x:22.5,y:85.5,width:55,height:11,node:'20:8242'},
    peaceLabel:{x:252.0329,y:25.01,width:38,height:12,node:'19:8242'}
  };
  return {clamp,harmony,grains,light,numberPaths,slots};
});

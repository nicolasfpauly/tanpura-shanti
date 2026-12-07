const NEW_DRAWINGS=['Rubans verticaux','Rubans horizontaux','Nœuds répartis','Tresses concentriques','Tressages tournants','Couronne intérieure','Fenêtre centrale','Quatre fenêtres','Œil central','Respirations en croix'];
function interiorVoid(n,i,j,white,program){
 if(n<7||program<20)return false;
 const x=i-(n-1)/2,y=j-(n-1)/2,ax=Math.abs(x),ay=Math.abs(y),framed=n===9&&white>=60;
 if(program===20)return x===0&&y===0;
 if(program===21){const d=framed?1:2;return ax===d&&ay===d;}
 if(program===22)return ax+ay<=1;
 if(program===23)return (ax===2&&y===0)||(ay===2&&x===0);
 return false;
}
function distributedReturns(g,n,program,put){
 if(program<14||program>19)return;
 const framed=n===9&&!hasCell(g,3,1)&&hasCell(g,2,0),add=(x,y)=>{if(framed&&Math.max(Math.abs(x-n),Math.abs(y-n))>4)return;put(x,y);};
 const cuts=n>=9?[2,4,n-4,n-2]:n>=5?[2,n-2]:[];
 if(program===14||program===16)for(const i of cuts)for(let y=1;y<2*n;y+=2)add(2*i,y);
 if(program===15||program===16)for(const j of cuts)for(let x=1;x<2*n;x+=2)add(x,2*j);
 if(program===17)for(const i of n>=5?[2,n-2]:[])for(let q=3;q<=2*n-3;q+=2)if(Math.abs(q-n)<=Math.max(1,n-4)){add(2*i,q);add(q,2*i);}
 if(program===18)for(let x=n+1;x<=2*n-3;x+=4)for(let y=n+2;y<=2*n-3;y+=4)for(const tr of symmetries(g,'rot4')){const [xx,yy]=tr(x,y);add(xx,yy);}
 if(program===19&&n>=5)for(const y of [3,2*n-3])for(let x=4;x<=2*n-4;x+=2){add(x,y);add(y,x);}
}

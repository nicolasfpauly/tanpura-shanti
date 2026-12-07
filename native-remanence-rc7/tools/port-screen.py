from pathlib import Path
r=Path(__file__).resolve().parents[1]
s=(r.parent/'native-psyche-rc2/tanpura/kolam.c').read_text()
s=s.replace('/* v31 native renderer.', '/* v45 native renderer: fixed kolam foreground + image-history feedback.')
a=s.index('static int atlas_id(');b=s.index('\nstatic void dab',a)
s=s[:a]+'''static int atlas_id(const int16_t*k){
 int stage=min(4,(int)k[0]*5/32768),g=(int)k[1]*2-32768;
 int style=g<=-8192?((g+32768)*4+12288)/24576:4+((g+8192)*19+20480)/40960;
 int white=((int)k[2]*32+16383)/32767;
 int core=atlas_lookup[(stage*24+min(23,style))*33+white];
 int side=stage>=2&&(-100*32+white*200)>20*32?white+1:0;
 return core|(side<<16);
}'''+s[b:]
s=s.replace('int mask=p[0]|p[1]<<8;p+=2;', 'int mask=p[0]|p[1]<<8,curve_k=576+(int)p[2]*346/255;p+=3;')
s=s.replace('*576>>10','*curve_k>>10')
s=s.replace('component(atlas_sides[side-1],48)','component(atlas_left[side-1],48)').replace('component(atlas_sides[side-1],272)','component(atlas_right[side-1],272)')
s=s.replace('static void index_field(void);','static void index_field(void);')
a=s.index('static void present(');b=s.index('\nstatic void screen_init',a)
s=s[:a]+'''static void put_color(uint16_t*pixels,int x,int y,uint16_t color){
 int top=device_y[y],bottom=min(device_y[y+1],panel_height);
 for(int xx=device_x[x];xx<device_x[x+1];xx++){
  uint16_t*dst=pixels+(panel_width-1-xx)*256+top;
  for(int yy=top;yy<bottom;yy++){*dst++=color;device_writes++;}
 }
}
static void present(uint16_t*pixels,int rasterRows){
 int phase=tclamp((clock_ms-transition_start)/15,0,16);device_writes=frame_grains=0;
 /* Image history is behind the untouched foreground. Grid dots are not fed back. */
 if(feedback_mass)for(int y=0;y<160;y++)for(int x=0;x<320;x++){
  int v=feedback[(y*3/4)*FB_W+x*3/4];if(v>2)put_color(pixels,x,y,feedback_rgb[v]);
 }
 if(phase<16){int k=0;for(int y=0;y<160;y++)for(int x=0;x<320;x++,k++)if(old[k]&&bayer[(y&3)*4+(x&3)]>=phase)put_pixel(pixels,rasterRows,x,y,old[k]);}
 for(unsigned i=0;i<grain_count;i++){
  unsigned k=grain_index[i],y=(k*52429u)>>24,x=k-y*320;frame_grains++;
  if(phase>=16||bayer[(y&3)*4+(x&3)]<phase)put_pixel(pixels,rasterRows,(int)x,(int)y,image[k]);
 }
 for(int i=0;i<bg_count;i++){int k=bg_pixel[i];put_pixel(pixels,rasterRows,k%320,k/320,bg_value[i]);}
 /* Fixed full-screen 19 x 9 grid, independent of the active blue matrix. */
 for(int y=16;y<=144;y+=16)for(int x=16;x<=304;x+=16)put_pixel(pixels,rasterRows,x,y,256);
}'''+s[b:]
s=s.replace('optical_env=bg_count=vibration_count=0;last_ink=-1;field_blue=field_green=field_white=-1;', 'optical_env=bg_count=0;last_ink=-1;feedback_reset();')
s=s.replace('int moving=optical_target()>0||optical_env>0||heat_q>0||clock_ms-transition_start<240', 'int moving=optical_target()>0||optical_env>0||feedback_mass>0||clock_ms-transition_start<240')
(r/'tanpura/kolam.c').write_text(s)

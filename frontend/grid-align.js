  // Geometry uses logical canvas pixels; the editor converts a screen-pixel tolerance.
  function alignmentTargets(axis,size,widgets,selected){
    const position=axis==='x'?'x':'y',length=axis==='x'?'w':'h',limit=axis==='x'?size.width:size.height;
    const targets=[{value:0,anchor:0,panel:true},{value:limit/2,anchor:.5,panel:true},{value:limit,anchor:1,panel:true}];
    for(const w of widgets){
      if(w.id===selected||w.visible===false)continue;
      for(const anchor of [0,.5,1])targets.push({value:w[position]+w[length]*anchor,anchor,widget:w});
    }
    return targets;
  }
  function snapAxis(value,anchors,targets,min,max,options){
    const raw=clamp(value,min,max),grid=options.grid?clamp(Math.round(raw/options.step)*options.step,min,max):raw;
    let best=null;
    if(options.objects){
      for(const source of anchors)for(const target of targets){
        const next=target.value-source.offset,distance=Math.abs(next-raw);
        if(next<min-1e-7||next>max+1e-7||distance>options.tolerance)continue;
        const rank=source.anchor===target.anchor?(source.anchor===.5?(target.panel?0:1):2):3;
        if(!best||distance<best.distance-1e-7||Math.abs(distance-best.distance)<1e-7&&rank<best.rank)best={value:next,distance,rank,target,source};
      }
    }
    return {value:best?clamp(best.value,min,max):grid,match:best};
  }
  function snapGeometry(start,handle,dx,dy,widgets,size,options){
    const xTargets=alignmentTargets('x',size,widgets,start.id),yTargets=alignmentTargets('y',size,widgets,start.id);
    let rect={x:start.x,y:start.y,w:start.w,h:start.h},x,y;
    if(!handle){
      x=snapAxis(start.x+dx,[{offset:0,anchor:0},{offset:start.w/2,anchor:.5},{offset:start.w,anchor:1}],xTargets,0,size.width-start.w,options);
      y=snapAxis(start.y+dy,[{offset:0,anchor:0},{offset:start.h/2,anchor:.5},{offset:start.h,anchor:1}],yTargets,0,size.height-start.h,options);
      rect.x=x.value;rect.y=y.value;
    }else{
      if(handle.includes('e')){x=snapAxis(start.x+start.w+dx,[{offset:0,anchor:1}],xTargets,start.x+32,size.width,options);rect.w=x.value-start.x;}
      if(handle.includes('w')){x=snapAxis(start.x+dx,[{offset:0,anchor:0}],xTargets,0,start.x+start.w-32,options);rect.x=x.value;rect.w=start.x+start.w-x.value;}
      if(handle.includes('s')){y=snapAxis(start.y+start.h+dy,[{offset:0,anchor:1}],yTargets,start.y+32,size.height,options);rect.h=y.value-start.y;}
      if(handle.includes('n')){y=snapAxis(start.y+dy,[{offset:0,anchor:0}],yTargets,0,start.y+start.h-32,options);rect.y=y.value;rect.h=start.y+start.h-y.value;}
    }
    const guides=[];
    if(options.guides){
      for(const [axis,result,targets] of [['x',x,xTargets],['y',y,yTargets]]){
        if(!result)continue;
        if(result.match){guides.push({axis,...result.match.target});continue;}
        const position=axis==='x'?rect.x:rect.y,length=axis==='x'?rect.w:rect.h;
        const anchors=handle?[handle.includes(axis==='x'?'e':'s')?1:0]:[.5,0,1];
        // Exact coincidences can still be shown when magnetic snapping is disabled.
        const target=targets.find(t=>anchors.some(a=>Math.abs(position+length*a-t.value)<1e-6));
        if(target)guides.push({axis,...target});
      }
    }
    return {rect,guides};
  }

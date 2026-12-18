// One shared quiet interval. Only advance while the grove is in view.
export function moments(){
  let wait=14,current=null,serial=0
  return (dt,choices,day)=>{
    if(current){
      if(!choices.includes(current.name)|| (current.u+=dt/current.duration)>=1){
        current=null;wait=38+(day*13+serial*29)%49
      }
    }else if((wait-=dt)<=0&&choices.length){
      const name=choices[(day+serial++)%choices.length]
      current={name,u:0,duration:({duel:3.4,hand:6,chirp:8,friend:14})[name]||10}
    }
    return current
  }
}

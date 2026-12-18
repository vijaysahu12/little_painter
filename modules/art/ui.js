/* The detailed colouring pages: each takes the place of the plain early drawing,
   in the same spot in the row. Drawn by tools/make_art.py. */
(function(){
  var list=window.RC_ART;
  if(!list||!list.length)return;
  list.forEach(function(p){
    var at=-1,i;
    for(i=0;i<PICS.length;i++)if(PICS[i].id===p.replaces){at=i;break}
    if(at>=0)PICS.splice(at,1,p);else PICS.push(p);
  });
})();

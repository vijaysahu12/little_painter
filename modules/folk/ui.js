/* The folk art of India: one colouring page per tradition, named by its state.
   The designs come from content_src/folk and are built by tools/make_folk.py. */
(function(){
  var list=window.RC_FOLK;
  if(!list||!list.length)return;
  CATS.push({id:'india',name:'India',em:'🪔',col:'#e5383b',say:'Indian art'});
  list.forEach(function(d){PICS.push(d)});
})();

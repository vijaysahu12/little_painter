/* A strip at the top of the palette showing the colours the thing really has,
   so a child learns that a mango is green and gold and a parrot is green and red. */
(function(){
  var box=$('pGuide');
  function fill(p){
    box.textContent='';
    var list=p&&p.palette;
    if(!list||!list.length){box.className='hidden';return}
    var b=document.createElement('b');b.textContent='Try these';box.appendChild(b);
    list.forEach(function(c){
      var s=document.createElement('button');
      s.className='sw';s.style.background=c[0];s.setAttribute('aria-label',c[1]);
      s.onclick=function(){
        color=c[0];
        var all=$('palette').querySelectorAll('.sw'),i;
        for(i=0;i<all.length;i++)all[i].className='sw';
        s.className='sw on';
        tone(620,0,.1);say(c[1]);
      };
      box.appendChild(s);
    });
    box.className='';
  }
  var basePic=openPic;
  openPic=function(p){basePic(p);fill(p)};
  RC.inits.push(function(){$('palette').insertBefore(box,$('palette').firstChild)});
})();

/* Crossword: laying words out in a grid, and the state of one game. */
var RCCross=(function(){
  var LEVELS={easy:{min:2,max:3,grid:7,spare:0,given:true},medium:{min:4,max:6,grid:9,spare:2,given:false},hard:{min:6,max:8,grid:10,spare:4,given:false}};

  function rng(seed){
    var a=(seed>>>0)||1;
    return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul?Math.imul(t^(t>>>15),t|1):(t^(t>>>15))*(t|1);t^=t+(Math.imul?Math.imul(t^(t>>>7),t|61):(t^(t>>>7))*(t|61));return ((t^(t>>>14))>>>0)/4294967296};
  }
  function shuffle(a,r){for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
  function cellsOf(p){
    var out=[],i;
    for(i=0;i<p.w.length;i++)out.push({r:p.r+(p.dir==='d'?i:0),c:p.c+(p.dir==='a'?i:0),ch:p.w.charAt(i),i:i});
    return out;
  }
  function k(r,c){return r+','+c}

  /* can the word go here? returns {crosses, away, sum} or null */
  function fits(grid,p,box,max){
    var cells=cellsOf(p),dr=p.dir==='d'?1:0,dc=p.dir==='a'?1:0,i,x,at,crosses=0,away=99,sum=0,last=cells[cells.length-1];
    if(grid[k(p.r-dr,p.c-dc)]||grid[k(last.r+dr,last.c+dc)])return null;
    var h=Math.max(box.r1,last.r)-Math.min(box.r0,p.r)+1,w=Math.max(box.c1,last.c)-Math.min(box.c0,p.c)+1;
    if(h>max||w>max)return null;
    for(i=0;i<cells.length;i++){
      x=cells[i];at=grid[k(x.r,x.c)];
      if(at){
        if(at.ch!==x.ch||at.dirs[p.dir])return null;
        var d=Math.min(x.i,p.w.length-1-x.i,at.edge);
        crosses++;away=Math.min(away,d);sum+=d;
      }else if(grid[k(x.r-dc,x.c-dr)]||grid[k(x.r+dc,x.c+dr)])return null;
    }
    if(crosses===cells.length)return null;
    return {crosses:crosses,away:away,sum:sum};
  }
  function place(grid,p,box){
    cellsOf(p).forEach(function(x){
      var key=k(x.r,x.c),at=grid[key]||(grid[key]={ch:x.ch,dirs:{},edge:99});
      at.dirs[p.dir]=1;at.edge=Math.min(at.edge,x.i,p.w.length-1-x.i);
      box.r0=Math.min(box.r0,x.r);box.r1=Math.max(box.r1,x.r);box.c0=Math.min(box.c0,x.c);box.c1=Math.max(box.c1,x.c);
    });
  }
  function attempt(words,order,max,r){
    var grid={},box={r0:0,r1:0,c0:0,c1:0},placed=[],queue=order.slice(),misses=0;
    var first={i:queue.shift(),r:0,c:0,dir:'a'};first.w=words[first.i];
    if(first.w.length>max)return null;
    place(grid,first,box);placed.push(first);
    while(queue.length){
      var i=queue.shift(),word=words[i],best=[],score=-1;
      placed.forEach(function(o){
        var dir=o.dir==='a'?'d':'a';
        cellsOf(o).forEach(function(x){
          for(var j=0;j<word.length;j++){
            if(word.charAt(j)!==x.ch)continue;
            var p={i:i,w:word,dir:dir,r:x.r-(dir==='d'?j:0),c:x.c-(dir==='a'?j:0)},f=fits(grid,p,box,max);
            if(!f)continue;
            var s=f.crosses*10000+f.away*100+f.sum;
            if(s>score){score=s;best=[p]}else if(s===score)best.push(p);
          }
        });
      });
      if(!best.length){
        if(++misses>order.length)return null;
        queue.push(i);continue;
      }
      var chosen=best[Math.floor(r()*best.length)];
      place(grid,chosen,box);placed.push(chosen);
    }
    placed.forEach(function(p){p.r-=box.r0;p.c-=box.c0});
    placed.sort(function(a,b){return a.i-b.i});
    return {rows:box.r1-box.r0+1,cols:box.c1-box.c0+1,words:placed};
  }
  /* words -> {rows, cols, words:[{w,i,r,c,dir:'a'|'d'}]} or null */
  function layout(words,seed,opts){
    var r=rng(seed),max=(opts&&opts.max)||10,n,t,order=words.map(function(w,i){return i});
    order.sort(function(a,b){return words[b].length-words[a].length||a-b});
    for(n=0;n<60;n++){
      t=attempt(words,order,max,r);
      if(t)return t;
      order=shuffle(order.slice(),r);
    }
    return null;
  }
  /* what is wrong with a grid: clashing letters, or letters that read as a word nobody asked for */
  function validate(l){
    var grid={},errs=[],runs=[],want=[];
    l.words.forEach(function(p){
      want.push(p.dir+':'+p.r+','+p.c+':'+p.w);
      cellsOf(p).forEach(function(x){
        var at=grid[k(x.r,x.c)];
        if(x.r<0||x.c<0||x.r>=l.rows||x.c>=l.cols)errs.push(p.w+' leaves the grid');
        if(at&&at!==x.ch)errs.push(p.w+' clashes at '+k(x.r,x.c));
        grid[k(x.r,x.c)]=x.ch;
      });
    });
    function scan(dir,lines,len){
      var a,b,run,start;
      for(a=0;a<lines;a++){
        run='';
        for(b=0;b<=len;b++){
          var ch=b<len?grid[dir==='a'?k(a,b):k(b,a)]:null;
          if(ch){if(!run)start=b;run+=ch}
          else{if(run.length>1)runs.push(dir+':'+(dir==='a'?a+','+start:start+','+a)+':'+run);run=''}
        }
      }
    }
    scan('a',l.rows,l.cols);scan('d',l.cols,l.rows);
    runs.forEach(function(x){if(want.indexOf(x)<0)errs.push('stray word '+x)});
    want.forEach(function(x){if(runs.indexOf(x)<0)errs.push('word not readable '+x)});
    return errs;
  }

  /* ----- one game ----- */
  function create(puzzle,seed){
    var L=LEVELS[puzzle.level],lay=layout(puzzle.words.map(function(w){return w.w}),seed,{max:L.grid});
    if(!lay)return null;
    var g={puzzle:puzzle,level:puzzle.level,seed:seed,layout:lay,cells:{},words:[],sel:null,word:0,hints:0};
    lay.words.forEach(function(p,n){
      var keys=cellsOf(p).map(function(x){
        var key=k(x.r,x.c),cell=g.cells[key]||(g.cells[key]={r:x.r,c:x.c,letter:x.ch,value:'',locked:false,words:[]});
        cell.words.push(n);return key;
      });
      g.words.push({w:p.w,clue:puzzle.words[n].clue,pic:puzzle.words[n].pic||'',dir:p.dir,r:p.r,c:p.c,cells:keys,done:false});
    });
    if(L.given)Object.keys(g.cells).forEach(function(key){
      var c=g.cells[key];if(c.words.length>1){c.value=c.letter;c.locked=true}
    });
    return g;
  }
  function empty(g,key){var c=g.cells[key];return !c.locked&&!c.value}
  function open(g,word){return g.words[word].cells.filter(function(key){return !g.cells[key].locked})}
  /* select a square; a second tap on a crossing switches between across and down */
  function pick(g,key){
    var c=g.cells[key];
    if(!c||c.locked)return false;
    if(g.sel===key&&c.words.length>1)g.word=c.words[(c.words.indexOf(g.word)+1)%c.words.length];
    else if(c.words.indexOf(g.word)<0)g.word=c.words[0];
    g.sel=key;
    return true;
  }
  function settle(g){
    var done=[];
    g.words.forEach(function(w,n){
      if(w.done)return;
      if(!w.cells.every(function(key){return g.cells[key].value===g.cells[key].letter}))return;
      w.done=true;done.push(n);
      w.cells.forEach(function(key){g.cells[key].locked=true});
    });
    return {done:done,complete:g.words.every(function(w){return w.done})};
  }
  /* after a letter: the next empty square of this word, else any open square of it */
  function advance(g){
    var cells=g.words[g.word].cells,from=cells.indexOf(g.sel),n,key;
    for(n=1;n<=cells.length;n++){key=cells[(from+n)%cells.length];if(empty(g,key)){g.sel=key;return}}
    if(!g.words[g.word].done)return;
    for(n=0;n<g.words.length;n++)if(!g.words[n].done&&open(g,n).length){g.word=n;g.sel=open(g,n)[0];return}
    g.sel=null;
  }
  /* write a letter into the selected square */
  function put(g,letter){
    var c=g.sel&&g.cells[g.sel];
    if(!c||c.locked)return {done:[],complete:false,cell:null,wrong:false};
    var key=g.sel;
    c.value=letter;
    var out=settle(g),w=g.words[g.word];
    out.cell=key;
    out.wrong=!w.done&&w.cells.every(function(x){return g.cells[x].value});
    advance(g);
    return out;
  }
  function hint(g){
    var key=g.sel&&!g.cells[g.sel].locked&&g.cells[g.sel].value!==g.cells[g.sel].letter?g.sel:null,n;
    for(n=0;!key&&n<g.words.length;n++)key=g.words[n].cells.filter(function(x){return !g.cells[x].locked&&g.cells[x].value!==g.cells[x].letter})[0]||null;
    if(!key)return {done:[],complete:false,cell:null,wrong:false};
    pick(g,key);
    g.hints++;
    var out=put(g,g.cells[key].letter);
    g.cells[key].locked=true;
    if(g.sel===key)advance(g);
    return out;
  }
  function stars(g){return g.hints===0?3:g.hints<=2?2:1}
  /* the row of letters to tap: each needed letter once, plus spare ones */
  function bank(g){
    var need=[],r=rng(g.seed+7),rest;
    Object.keys(g.cells).forEach(function(key){
      var c=g.cells[key];
      if(!(LEVELS[g.level].given&&c.words.length>1)&&need.indexOf(c.letter)<0)need.push(c.letter);
    });
    rest=shuffle('ABCDEFGHIJKLMNOPRSTUVWY'.split('').filter(function(ch){return need.indexOf(ch)<0}),r);
    return need.concat(rest.slice(0,LEVELS[g.level].spare)).sort();
  }
  return {LEVELS:LEVELS,layout:layout,validate:validate,create:create,pick:pick,put:put,hint:hint,stars:stars,bank:bank};
})();
if(typeof module!=='undefined')module.exports=RCCross;

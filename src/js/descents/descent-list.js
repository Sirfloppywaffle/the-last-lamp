/* each descent's game, for the frame: its layout (a pure roll on sub-stream sub of SALT.descent), its per-play state, a step on
   real time, what it comes to and pays, its counts, its painter and its touch. A new descent adds a row, and a new sub */
const DSC_GAME={
  carry:{sub:1,tip:'carry',layout:carryLayout,fresh:lay=>({sl:lay.sl,blind:0,stumble:0,spilt:0,woke:0,cup:0}),step:carryStep,result:carryResult,line:carryLine,
    title:r=>r.fail?'The gallery wakes':'Carried down',pay:carryPay,counts:carryCounts,draw:drawCarry,go:'Tap to walk on',
    hud:'<span class="dsc-stat">Flask <b id="dscOil">5</b> oil</span><span class="dsc-stat" id="dscStatW">Woken <b id="dscWoke">0</b> of <b id="dscFail">3</b></span>',
    get prompt(){return dscPix('carry')?'Hold anywhere to shutter the lantern':'Hold anywhere to cup the flame';},
    get label(){return 'The Carry: hold your thumb down to '+(dscPix('carry')?'shutter the lantern':'cup the flame')+' as you pass the sleepers';}},
  mirror:{sub:2,tip:'mirrorstair',layout:mirrorLayout,fresh:mirrorFresh,step:mirrorStep,result:mirrorResult,line:mirrorLine,
    title:r=>r.fail?'The shaft stays dark':r.dark?'The beam crosses':'Every sconce burns',pay:mirrorPay,counts:mirrorCounts,draw:drawMirror,
    down:mirrorDown,move:mirrorMove,up:mirrorUp,go:'Tap to sink',
    hud:'<span class="dsc-stat">Lit <b id="dscLit">0</b> of <b>'+MIR_N+'</b></span><span class="dsc-stat" id="dscStatD">Dark <b id="dscDark">0</b></span>',
    prompt:'Hold a side, drag up or down to swing its mirror',label:'The Mirror Stair: drag up or down on either side to swing that mirror and throw the lantern’s light onto the sconces'},
  binding:{sub:3,tip:'binding',layout:bindLayout,fresh:bindFresh,step:bindStep,result:bindResult,line:bindLine,
    title:r=>r.fail?'It slips away':'Bound',pay:bindPay,counts:bindCounts,draw:drawBinding,down:bindDown,move:bindMove,up:bindUp,go:'Tap to begin',
    /* the pledge stays in sight while you draw: what the stone holds */
    get hud(){const P=DESC.pledge; return '<span class="dsc-stat">Sigils <b id="dscSig">0</b> of <b>'+BIND_N+'</b></span><span class="dsc-stat dsc-pledge">'+(P?'Pledged <b>'+pledgeName(P)+'</b>':'Practice')+'</span>';},
    prompt:'Trace the sigil from its bright dot',label:'The Binding: trace each sigil dot to dot, from its bright dot, before the lantern sinks past the creature'},
  cast:{sub:6,tip:'cast',layout:castLayout,fresh:castFresh,step:castStep,result:castResult,line:castLine,
    title:r=>r.fail?(r.lines?'Nothing caught':'The rings go by'):r.caught>CAST_MAX?'Every line rang':r.caught>1?(r.caught===2?'Two':'Three')+' rings caught':'One ring caught',pay:castPay,counts:castCounts,draw:drawCast,
    down:castDown,move:castMove,up:castUp,go:'Tap to sink',
    /* what each line weighs stays in sight while you aim */
    get hud(){return '<span class="dsc-stat">Rings <b id="dscRing">0</b> of <b>'+CAST_MAX+'</b></span><span class="dsc-stat" id="dscStatL">Lines <b id="dscLines">'+CAST_LINES+'</b> · <b>'+(DESC.tithe|0)+'</b> each</span>';},
    prompt:'Drag back and let go to cast',label:'The Cast: drag back and let go to cast a weighted line at the iron rings as the lantern swings and sinks'},
  smother:{sub:8,tip:'smothering',layout:smotherLayout,fresh:smotherFresh,step:smotherStep,result:smotherResult,line:smotherLine,
    title:r=>r.fail?'The smoke comes down':r.clean===SMO_PLUMES&&!r.mad?'Every wick in order':'The smoke thins',pay:smotherPay,counts:smotherCounts,draw:drawSmother,
    down:smotherDown,move:smotherMove,up:smotherUp,go:'Tap to sink',
    hud:'<span class="dsc-stat">Clean <b id="dscClean">0</b> of <b>'+SMO_PLUMES+'</b></span><span class="dsc-stat" id="dscStatF">Dread <b id="dscFume">0</b> of <b>'+SMO_MAD_MAX+'</b></span>',
    prompt:'Tap the dimmest wick first',label:'The Smothering: tap the four wicks out, dimmest first, before the fumes reach them'},
  winch:{sub:7,tip:'winch',layout:winchLayout,fresh:winchFresh,step:winchStep,result:winchResult,line:winchLine,title:winchTitle,pay:winchPay,counts:winchCounts,draw:drawWinch,
    down:winchDown,move:winchMove,up:winchUp,go:'Tap to sink',
    hud:'<span class="dsc-stat">Purses <b id="dscPurse">0</b> of <b>'+WINCH_PURSES+'</b></span><span class="dsc-stat" id="dscStatS">Oil lost <b id="dscSnag">0</b> of <b>'+WINCH_SNAG_MAX+'</b></span>',
    prompt:'Drag left or right to steer',label:'The Winch: drag left or right to steer the lantern past the ribs and arms, under each purse as it falls'}
};


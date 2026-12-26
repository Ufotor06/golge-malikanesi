import {it} from 'node:test';
import assert from 'node:assert/strict';
import {RoomManager} from '../game/roomManager.js';
import {ROOM_IDS,ORIGINAL_ROOMS} from '../game/puzzles.js';

// Independent interpretation of the 16 inscriptions, using only visible digits.
function readSeal(index,[a,b,c,d]){
  const values=[a,b,c,d];
  const ranks=[...values].sort((x,y)=>x-y).map(n=>values.indexOf(n)+1);
  const results=[
    [d,c,b,a],[c,d,a,b],values.map(n=>9-n),ranks,
    [...values].sort((x,y)=>x-y),[a,c,b,d],values.map(n=>n+2),
    [a,Math.abs(a-b),Math.abs(b-c),Math.abs(c-d)],
    [b,a,d,c],[a,d,b,c],values.map(n=>n*2),[...ranks].reverse(),
    [d,a,b,c],[a+b,b+c,c+d,d+a],[a,a+b,a+b+c,a+b+c+d],[a+1,b+9,c+1,d+9]
  ];
  return results[index].map(n=>n%10).join('');
}
function ok(result){
  assert.equal(result.ok,true,result.error);
  return result;
}

it('Acil devir yalnız çevrimdışı odaları açar; kurucu dönünce erişim geri alınır',()=>{
  const rm=new RoomManager();
  try{
    const {room,player}=ok(rm.createRoom({nickname:'P1'}));
    const second=ok(rm.joinRoom(room.code,{nickname:'P2'})).player;
    const third=ok(rm.joinRoom(room.code,{nickname:'P3'})).player;
    ok(rm.startGame(room.code,player.id));
    rm.disconnectPlayer(room.code,player.id);
    ok(rm.toggleEmergencySwitch(room.code,second.id,true));
    const accessible=()=>rm.getClientState(room.code,second.id).accessibleRooms;
    assert.ok(accessible().includes('library'));
    assert.ok(!accessible().includes('gallery'));
    assert.ok(third.assignedRooms.includes('gallery'));
    ok(rm.joinRoom(room.code,{playerId:player.id,resumeToken:player.resumeToken}));
    assert.deepEqual(accessible(),second.assignedRooms);
    assert.equal(room.emergencySwitch,false);
    room.lastActivityAt=0;
    rm.cleanupStaleRooms();
    assert.ok(rm.getRoom(room.code));
  }finally{rm.destroy()}
});

it('Sabit rastgelelikte bile tekrarlanan turda yanıtlar değişir',()=>{
  const rm=new RoomManager({rng:()=>0});
  try{
    const {room,player}=ok(rm.createRoom({nickname:'P1',mode:'solo'}));
    ok(rm.startGame(room.code,player.id));
    const previous=room.puzzles, culprit=room.mystery.culprit, seals=room.locks;
    ok(rm.restartGame(room.code,player.id));
    for(const field of Object.keys(previous))assert.notDeepEqual(room.puzzles[field],previous[field]);
    assert.notEqual(room.mystery.culprit,culprit);
    room.locks.forEach((l,i)=>assert.notEqual(l.answer,seals[i].answer));
  }finally{rm.destroy()}
});
for(const count of [1,2,3,4]){
  it(count+' oyuncu: 32 farklı turda tüm kilitler, vaka, kopma, teslimat ve kaçış',()=>{
    let seed=count;
    const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const rm=new RoomManager({rng});
    try{
      const first=ok(rm.createRoom({nickname:'P1',mode:count===1?'solo':'coop',difficulty:'endless'}));
      const code=first.room.code, host=first.player.id;
      const players=[first.player];
      while(players.length<count)players.push(ok(rm.joinRoom(code,{nickname:'P'+(players.length+1)})).player);
      if(count===4||count===1)assert.equal(rm.joinRoom(code,{nickname:'Extra'}).ok,false);
      const owner=id=>players.find(p=>p.assignedRooms.includes(id));
      const view=id=>rm.getClientState(code,owner(id).id);
      const act=(roomId,action,payload)=>ok(rm.handlePuzzleAction(code,owner(roomId).id,{roomId,action,payload}));
      const transfer=(itemId,fromRoom,toRoom)=>{
        const shipment=ok(rm.sendVentItem(code,owner(fromRoom).id,{itemId,fromRoom,toRoom}));
        rm.completeVentTransfer(code,shipment.transitEntry.id);
        const entry=view(toRoom).ventInbox[toRoom].find(e=>e.itemId===itemId);
        ok(rm.claimVentItem(code,owner(toRoom).id,{roomId:toRoom,transferId:entry.id}));
      };
      let previous;
      for(let round=0;round<32;round++){
        ok(round?rm.restartGame(code,host):rm.startGame(code,host));
        const sizes=players.map(p=>p.assignedRooms.length);
        assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);
        assert.deepEqual(players.flatMap(p=>p.assignedRooms).sort(),[...ROOM_IDS].sort());
        const initial=view('library');
        assert.equal(initial.endsAt,null);
        assert.equal(initial.locks.length,16);
        assert.equal(initial.mystery.answer,null);
        assert.equal(initial.locks.some(l=>Object.hasOwn(l,'answer')),false);
        for(const p of players){
          assert.ok(initial.locks.some(l=>p.assignedRooms.includes(l.target)));
          assert.ok(!JSON.stringify(initial).includes(p.resumeToken));
        }
        const answers=[];
        for(const [i,lock] of initial.locks.entries()){
          const {id,target,source}=lock;
          const record=view(source).locks[i], panel=view(target).locks[i];
          assert.ok(panel.rule && record.digits);
          if(count>1){
            assert.notEqual(owner(target),owner(source));
            assert.equal(panel.digits,undefined);
            assert.equal(record.rule,undefined);
            assert.equal(rm.handlePuzzleAction(code,owner(source).id,{roomId:target,action:'solve_seal',payload:{id,code:readSeal(i,record.digits)}}).ok,false);
          }
          const answer=readSeal(i,record.digits);
          answers.push(answer);
          assert.equal(rm.handlePuzzleAction(code,owner(target).id,{roomId:target,action:'solve_seal',payload:{id,code:record.digits.join('')}}).ok,false);
          act(target,'solve_seal',{id,code:answer});
        }
        for(const roomId of ORIGINAL_ROOMS){
          const text=view(roomId).riddles[roomId];
          const face=['Gündüz','Kendi','Bir zamanlar','İki kolum'].findIndex(x=>text.startsWith(x));
          ok(rm.investigate(code,owner(roomId).id,{roomId,face}));
        }
        const testimony=Object.values(view('library').mystery.found).join(' ');
        const suspect=['keman','önlüklü','gül','ekmek','tuvaline'].findIndex(x=>!testimony.includes(x));
        ok(rm.investigate(code,host,{suspect}));
        act('study','solve_safe',{symbols:initial.clues.wallSymbols});
        transfer('red_lens','study','conservatory');
        act('conservatory','use_red_lens');
        const lost=owner('conservatory');
        const before=view('conservatory');
        rm.disconnectPlayer(code,lost.id);
        assert.equal(rm.joinRoom(code,{playerId:lost.id}).ok,false);
        assert.ok(ok(rm.joinRoom(code,{playerId:lost.id,resumeToken:lost.resumeToken})).reconnected);
        const after=view('conservatory');
        for(const key of ['accessibleRooms','roomInventories','clues','locks','solved','mystery','startedAt'])
          assert.deepEqual(after[key],before[key]);
        act('conservatory','brew_potion',{bottles:after.clues.potionRecipe});
        transfer('acid_solvent','conservatory','cellar');
        act('cellar','open_rusted_chest');
        act('cellar','set_valves',{levels:after.clues.valveTargets});
        act('library','solve_bookshelf',{books:view('cellar').clues.bookOrder});
        transfer('clock_key','cellar','study');
        act('study','solve_clock',view('cellar').clues.clockTime);
        for(const [itemId,from] of [['crest_sun','study'],['crest_moon','conservatory'],['crest_star','library'],['silver_handle','study']]){
          transfer(itemId,from,'cellar');
          act('cellar','gate_insert_item',{itemId});
        }
        const final=view('library').clues.finalCodePart1+view('study').clues.finalCodePart2;
        assert.equal(act('cellar','gate_submit_code',{code:final}).escaped,true);
        assert.equal(view('library').status,'escaped');
        const current=[...answers,suspect,final];
        if(previous)current.forEach((x,i)=>assert.notEqual(x,previous[i]));
        previous=current;
      }
    }finally{rm.destroy()}
  });
}

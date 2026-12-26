import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOK_IDS,
  POTION_IDS,
  ROOM_IDS,
  SYMBOL_IDS,
  assignRoomsForPlayers,
  computeProgressiveHint,
  generateSessionPuzzles,
} from '../game/puzzles.js';
import { RoomManager } from '../game/roomManager.js';

function createSeededRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

it('keeps alibis shared, culprit private and evidence restricted to assigned rooms',()=>{
  const rm = new RoomManager({rng:createSeededRng(81)});
  try {
    const {room,player}=rm.createRoom({nickname:'Aylin',mode:'coop'});
    const code=room.code;
    const other=rm.joinRoom(code,{nickname:'Bora'}).player;
    rm.startGame(code,player.id);
    const view=()=>rm.getClientState(code,other.id).mystery;
    assert.deepEqual(view(),{answer:null,found:{}});
    assert.equal(rm.investigate(code,player.id,{roomId:'study',face:3}).ok,false);
    assert.equal(rm.investigate(code,player.id,{suspect:room.mystery.culprit}).ok,false);
    ROOM_IDS.slice(0,4).forEach((roomId,i)=>{
      const id=i%2?other.id:player.id;
      assert.equal(rm.investigate(code,id,{roomId,face:room.mystery.faces[i]}).ok,true);
    });
    assert.equal(new Set(Object.values(view().found)).size,4);
    assert.equal(rm.investigate(code,other.id,{suspect:(room.mystery.culprit+1)%5}).ok,false);
    assert.equal(view().answer,null);
    rm.investigate(code,player.id,{suspect:room.mystery.culprit});
    assert.equal(view().answer,room.mystery.culprit);
    rm.resetSessionFields(room);
    assert.deepEqual(view(),{answer:null,found:{}});
  }finally{rm.destroy()}
});

describe('Puzzle generation & room assignment', () => {
  it('generates valid randomized solvable puzzles', () => {
    const puzzles = generateSessionPuzzles(createSeededRng(123));

    assert.equal(puzzles.safeSymbols.length, 4);
    assert.equal(new Set(puzzles.safeSymbols).size, 4);
    for (const s of puzzles.safeSymbols) assert.ok(SYMBOL_IDS.includes(s));

    assert.equal(puzzles.potionRecipe.length, 3);
    assert.equal(new Set(puzzles.potionRecipe).size, 3);
    for (const p of puzzles.potionRecipe) assert.ok(POTION_IDS.includes(p));

    assert.equal(puzzles.valveTargets.length, 3);
    for (const v of puzzles.valveTargets) {
      assert.ok(Number.isInteger(v) && v >= 1 && v <= 6);
    }
    assert.ok(!(puzzles.valveTargets[0] === puzzles.valveTargets[1] && puzzles.valveTargets[1] === puzzles.valveTargets[2]));

    assert.equal(puzzles.bookOrder.length, 4);
    assert.equal(new Set(puzzles.bookOrder).size, 4);
    for (const b of puzzles.bookOrder) assert.ok(BOOK_IDS.includes(b));

    assert.ok(puzzles.clockTime.hour >= 1 && puzzles.clockTime.hour <= 12);
    assert.ok(puzzles.clockTime.minute >= 0 && puzzles.clockTime.minute <= 55);
    assert.equal(puzzles.clockTime.minute % 5, 0);

    assert.match(puzzles.finalCodePart1, /^[1-9]\d$/);
    assert.match(puzzles.finalCodePart2, /^[1-9]\d$/);
    assert.equal(puzzles.finalCode, puzzles.finalCodePart1 + puzzles.finalCodePart2);
  });

  it('assigns rooms accurately for 1, 2, 3, and 4 players', () => {
    const p = [{ id: 'p0' }, { id: 'p1' }, { id: 'p2' }, { id: 'p3' }];

    assert.deepEqual(assignRoomsForPlayers(p.slice(0, 1), 'solo'), {
      p0: [...ROOM_IDS],
    });
    assert.deepEqual(assignRoomsForPlayers(p.slice(0, 1), 'coop'), {
      p0: [...ROOM_IDS],
    });
    assert.deepEqual(assignRoomsForPlayers(p.slice(0, 2), 'coop'), {
      p0: ['library', 'conservatory','observatory','gallery'],
      p1: ['study', 'cellar','music','workshop'],
    });
    assert.deepEqual(assignRoomsForPlayers(p.slice(0, 3), 'coop'), {
      p0: ['library','conservatory','observatory'],
      p1: ['study','cellar','music'],
      p2: ['gallery','workshop'],
    });
    assert.deepEqual(assignRoomsForPlayers(p, 'coop'), {
      p0: ['library','observatory'],
      p1: ['study','music'],
      p2: ['conservatory','gallery'],
      p3: ['cellar','workshop'],
    });
  });

  it('excludes ambiguous characters from generated 6-char room codes', () => {
    const rm = new RoomManager({ ventDelayMs: 10 });
    try {
      for (let i = 0; i < 30; i += 1) {
        const res = rm.createRoom({ nickname: 'Test', mode: 'coop' });
        assert.ok(res.ok);
        assert.equal(res.room.code.length, 6);
        assert.doesNotMatch(res.room.code, /[O0I1]/);
      }
    } finally {
      rm.destroy();
    }
  });
});

describe('Asymmetric clue isolation & validation', () => {
  it('isolates Wing A clues from Wing B and never leaks puzzles object', () => {
    const rm = new RoomManager({ ventDelayMs: 10, rng: createSeededRng(7) });
    try {
      const created = rm.createRoom({ nickname: 'Ayşe', mode: 'coop' });
      const joined = rm.joinRoom(created.room.code, { nickname: 'Mehmet' });
      assert.ok(joined.ok);
      assert.ok(rm.startGame(created.room.code, created.player.id).ok);

      const wingAState = rm.getClientState(created.room.code, created.player.id);
      const wingBState = rm.getClientState(created.room.code, joined.player.id);

      assert.equal('puzzles' in wingAState, false);
      assert.equal('puzzles' in wingBState, false);
      assert.deepEqual(wingAState.accessibleRooms, ['library', 'conservatory','observatory','gallery']);
      assert.deepEqual(wingBState.accessibleRooms, ['study', 'cellar','music','workshop']);
      assert.deepEqual(wingAState.clues.wallSymbols, created.room.puzzles.safeSymbols);
      assert.equal('wallSymbols' in wingBState.clues, false);
      assert.equal(wingBState.clues.wallSymbols, undefined);
      assert.equal(wingAState.clues.potionRecipe, undefined);
      assert.equal(wingAState.clues.valveTargets, undefined);
      assert.equal(wingBState.clues.bookOrder, undefined);
      assert.equal(wingBState.clues.clockTime, undefined);
    } finally {
      rm.destroy();
    }
  });

  it('rejects wrong answers, missing inventory items, and unauthorized room actions', () => {
    const rm = new RoomManager({ ventDelayMs: 10, rng: createSeededRng(99) });
    try {
      const created = rm.createRoom({ nickname: 'Leyla', mode: 'coop' });
      const joined = rm.joinRoom(created.room.code, { nickname: 'Kerem' });
      const code = created.room.code;
      const pA = created.player.id;
      const pB = joined.player.id;
      rm.startGame(code, pA);

      // Unauthorized room access
      const unauth = rm.handlePuzzleAction(code, pA, {
        roomId: 'study',
        action: 'solve_safe',
        payload: { symbols: created.room.puzzles.safeSymbols },
      });
      assert.equal(unauth.ok, false);
      assert.match(unauth.error, /yetkiniz yok/i);

      // Wrong safe sequence
      const wrongSafe = rm.handlePuzzleAction(code, pB, {
        roomId: 'study',
        action: 'solve_safe',
        payload: { symbols: [...created.room.puzzles.safeSymbols].reverse() },
      });
      assert.equal(wrongSafe.ok, false);
      assert.match(wrongSafe.error, /hatalı/i);

      // Missing red_lens in conservatory
      const missingLens = rm.handlePuzzleAction(code, pA, {
        roomId: 'conservatory',
        action: 'use_red_lens',
      });
      assert.equal(missingLens.ok, false);
      assert.match(missingLens.error, /Kırmızı Mercek/);

      // Missing acid_solvent in cellar
      const missingAcid = rm.handlePuzzleAction(code, pB, {
        roomId: 'cellar',
        action: 'open_rusted_chest',
      });
      assert.equal(missingAcid.ok, false);
      assert.match(missingAcid.error, /Asit Çözücü/);

      // Missing clock_key in study
      const missingKey = rm.handlePuzzleAction(code, pB, {
        roomId: 'study',
        action: 'solve_clock',
        payload: created.room.puzzles.clockTime,
      });
      assert.equal(missingKey.ok, false);
      assert.match(missingKey.error, /Saat Anahtarı/);

      assert.equal(rm.toggleEmergencySwitch(code,pA,true).ok,false);
      rm.disconnectPlayer(code,pB);
      const toggled = rm.toggleEmergencySwitch(code, pA, true);
      assert.equal(toggled.ok, true);
      const wingAState = rm.getClientState(code, pA);
      assert.deepEqual(wingAState.accessibleRooms, [...ROOM_IDS]);
      assert.equal(rm.handlePuzzleAction(code, pA, {
        roomId: 'study',
        action: 'solve_safe',
        payload: { symbols: created.room.puzzles.safeSymbols },
      }).ok, true);
    } finally {
      rm.destroy();
    }
  });
});

describe('End-to-end co-op playthrough & progressive hints', () => {
  it('completes all puzzles, vent transfers, and progressive hints to escaped status', async () => {
    const rm = new RoomManager({ ventDelayMs: 10, rng: createSeededRng(2026) });
    try {
      const created = rm.createRoom({ nickname: 'Deniz', mode: 'coop', difficulty: 'standard' });
      const joined = rm.joinRoom(created.room.code, { nickname: 'Emre' });
      const code = created.room.code;
      const room = created.room;
      const pA = created.player.id; // library, conservatory
      const pB = joined.player.id;  // study, cellar
      rm.startGame(code, pA);
      const puzzles = room.puzzles;

      async function ventTransfer(actorSend, actorClaim, itemId, fromRoom, toRoom) {
        const sendRes = rm.sendVentItem(code, actorSend, { itemId, fromRoom, toRoom });
        assert.equal(sendRes.ok, true, `send ${itemId} failed: ${sendRes.error}`);
        assert.equal(room.inTransit.length, 1);
        await wait(30);
        const claimRes = rm.claimVentItem(code, actorClaim, {
          transferId: sendRes.transitEntry.id,
          roomId: toRoom,
        });
        assert.equal(claimRes.ok, true, `claim ${itemId} failed: ${claimRes.error}`);
      }

      // Hint stage 1: safe
      for (const tier of [1, 2, 3]) {
        const hint = computeProgressiveHint(room, tier);
        assert.equal(hint.stepKey, 'safe');
        assert.equal(hint.tier, tier);
        assert.ok(hint.message.length > 10);
      }
      assert.ok(rm.requestHint(code, pA, 1).ok);
      assert.equal(room.hintsUsed, 1);
      // Re-requesting same tier+step doesn't double count
      assert.ok(rm.requestHint(code, pA, 1).ok);
      assert.equal(room.hintsUsed, 1);

      // Step 1: Solve safe in study (P1)
      assert.equal(
        rm.handlePuzzleAction(code, pB, {
          roomId: 'study',
          action: 'solve_safe',
          payload: { symbols: puzzles.safeSymbols },
        }).ok,
        true
      );
      assert.ok(room.roomInventories.study.includes('red_lens'));
      assert.ok(room.roomInventories.study.includes('crest_sun'));

      // Hint now points to transferring red_lens
      const transferHint = computeProgressiveHint(room, 2);
      assert.equal(transferHint.stepKey, 'transfer_red_lens');
      assert.match(transferHint.message, /Kırmızı Mercek/);

      // Step 2: Vent red_lens study -> conservatory
      await ventTransfer(pB, pA, 'red_lens', 'study', 'conservatory');
      assert.equal(computeProgressiveHint(room, 3).stepKey, 'parchment_use');

      // Step 3: Use red_lens in conservatory (P0)
      assert.equal(
        rm.handlePuzzleAction(code, pA, {
          roomId: 'conservatory',
          action: 'use_red_lens',
        }).ok,
        true
      );
      const wingAAfterLens = rm.getClientState(code, pA);
      const wingBAfterLens = rm.getClientState(code, pB);
      assert.deepEqual(wingAAfterLens.clues.potionRecipe, puzzles.potionRecipe);
      assert.deepEqual(wingAAfterLens.clues.valveTargets, puzzles.valveTargets);
      assert.equal(wingBAfterLens.clues.potionRecipe, undefined);
      assert.equal(wingBAfterLens.clues.valveTargets, undefined);

      // Step 4: Brew potion in conservatory (P0)
      assert.equal(computeProgressiveHint(room, 3).stepKey, 'alembic');
      assert.equal(
        rm.handlePuzzleAction(code, pA, {
          roomId: 'conservatory',
          action: 'brew_potion',
          payload: { bottles: puzzles.potionRecipe },
        }).ok,
        true
      );
      assert.ok(room.roomInventories.conservatory.includes('acid_solvent'));
      assert.ok(room.roomInventories.conservatory.includes('crest_moon'));

      // Step 5: Vent acid_solvent conservatory -> cellar & open rusted chest
      await ventTransfer(pA, pB, 'acid_solvent', 'conservatory', 'cellar');
      assert.equal(
        rm.handlePuzzleAction(code, pB, {
          roomId: 'cellar',
          action: 'open_rusted_chest',
        }).ok,
        true
      );
      assert.equal(room.roomInventories.cellar.includes('acid_solvent'), false);
      assert.ok(room.roomInventories.cellar.includes('clock_key'));
      assert.deepEqual(rm.getClientState(code, pB).clues.bookOrder, puzzles.bookOrder);

      // Step 6: Set valves in cellar (P1)
      assert.equal(computeProgressiveHint(room, 3).stepKey, 'valves');
      assert.equal(
        rm.handlePuzzleAction(code, pB, {
          roomId: 'cellar',
          action: 'set_valves',
          payload: { levels: puzzles.valveTargets },
        }).ok,
        true
      );
      assert.deepEqual(rm.getClientState(code, pB).clues.clockTime, puzzles.clockTime);

      // Step 7: Solve bookshelf in library (P0)
      assert.equal(computeProgressiveHint(room, 3).stepKey, 'bookshelf');
      assert.equal(
        rm.handlePuzzleAction(code, pA, {
          roomId: 'library',
          action: 'solve_bookshelf',
          payload: { books: puzzles.bookOrder },
        }).ok,
        true
      );
      assert.ok(room.roomInventories.library.includes('crest_star'));
      assert.equal(rm.getClientState(code, pA).clues.finalCodePart1, puzzles.finalCodePart1);

      // Step 8: Vent clock_key cellar -> study & solve clock
      await ventTransfer(pB, pB, 'clock_key', 'cellar', 'study');
      assert.equal(computeProgressiveHint(room, 3).stepKey, 'clock');
      assert.equal(
        rm.handlePuzzleAction(code, pB, {
          roomId: 'study',
          action: 'solve_clock',
          payload: puzzles.clockTime,
        }).ok,
        true
      );
      assert.ok(room.roomInventories.study.includes('silver_handle'));
      assert.equal(rm.getClientState(code, pB).clues.finalCodePart2, puzzles.finalCodePart2);
      assert.equal(rm.getClientState(code, pA).clues.finalCodePart2, undefined);

      // Step 9: Transfer all gate items to cellar and insert them
      await ventTransfer(pB, pB, 'crest_sun', 'study', 'cellar');
      await ventTransfer(pA, pB, 'crest_moon', 'conservatory', 'cellar');
      await ventTransfer(pA, pB, 'crest_star', 'library', 'cellar');
      await ventTransfer(pB, pB, 'silver_handle', 'study', 'cellar');

      // Submitting code before inserting items must fail
      assert.equal(
        rm.handlePuzzleAction(code, pB, {
          roomId: 'cellar',
          action: 'gate_submit_code',
          payload: { code: puzzles.finalCode },
        }).ok,
        false
      );

      for (const itemId of ['crest_sun', 'crest_moon', 'crest_star', 'silver_handle']) {
        const res = rm.handlePuzzleAction(code, pB, {
          roomId: 'cellar',
          action: 'gate_insert_item',
          payload: { itemId },
        });
        assert.equal(res.ok, true, `insert ${itemId} failed: ${res.error}`);
      }

      assert.equal(rm.handlePuzzleAction(code,pB,{roomId:'cellar',action:'gate_submit_code',payload:{code:puzzles.finalCode}}).ok,false);
      assert.equal(computeProgressiveHint(room,3).stepKey,'seal0');
      for(const lock of room.locks){
        const who=room.players.find(p=>p.assignedRooms.includes(lock.target));
        assert.ok(rm.handlePuzzleAction(code,who.id,{roomId:lock.target,action:'solve_seal',payload:{id:lock.id,code:lock.answer}}).ok);
      }
      // Tier three now explains the method, not the answer.
      const finalHint = computeProgressiveHint(room, 3);
      assert.equal(finalHint.stepKey, 'exit_gate');
      assert.ok(!finalHint.message.includes(puzzles.finalCode));

      // Notebook & chat bounds work
      assert.ok(
        rm.pinNotebookEntry(code, pA, {
          type: 'code',
          title: 'İlk Hane',
          text: puzzles.finalCodePart1,
          symbols: ['moon', 'sun'],
        }).ok
      );
      assert.ok(rm.sendChatMessage(code, pB, { text: 'Şifre hazır!', symbols: ['key'] }).ok);

      // Step 10: Submit final code
      const escapeRes = rm.handlePuzzleAction(code, pB, {
        roomId: 'cellar',
        action: 'gate_submit_code',
        payload: { code: puzzles.finalCode },
      });
      assert.equal(escapeRes.ok, true);
      assert.equal(escapeRes.escaped, true);
      assert.equal(room.status, 'escaped');
      assert.equal(room.solved.exitGate, true);
      assert.ok(typeof room.completedAt === 'number');
      assert.ok(room.durationSeconds >= 1);
      assert.equal(room.itemsTransferred, 7);
    } finally {
      rm.destroy();
    }
  });
});

describe('Leaving rooms cleanly', () => {
  it('removes players and transfers host in lobby, and deletes empty rooms', () => {
    const rm = new RoomManager({ ventDelayMs: 10, rng: createSeededRng(11) });
    try {
      const created = rm.createRoom({ nickname: 'Ayşe', mode: 'coop' });
      const joined = rm.joinRoom(created.room.code, { nickname: 'Can' });
      const code = created.room.code;

      const hostLeave = rm.leaveRoom(code, created.player.id);
      assert.equal(hostLeave.ok, true);
      assert.equal(hostLeave.deleted, false);
      assert.equal(hostLeave.room.players.length, 1);
      assert.equal(hostLeave.room.players[0].id, joined.player.id);
      assert.equal(hostLeave.room.players[0].isHost, true);

      const lastLeave = rm.leaveRoom(code, joined.player.id);
      assert.equal(lastLeave.ok, true);
      assert.equal(lastLeave.deleted, true);
      assert.equal(lastLeave.room, null);
      assert.equal(rm.getRoom(code), null);
    } finally {
      rm.destroy();
    }
  });

  it('deletes solo room when leaving during play and transfers host in coop', () => {
    const rm = new RoomManager({ ventDelayMs: 10, rng: createSeededRng(22) });
    try {
      // Solo playing leave -> delete room
      const solo = rm.createRoom({ nickname: 'Tek', mode: 'solo' });
      assert.ok(rm.startGame(solo.room.code, solo.player.id).ok);
      const soloLeave = rm.leaveRoom(solo.room.code, solo.player.id);
      assert.equal(soloLeave.ok, true);
      assert.equal(soloLeave.deleted, true);
      assert.equal(rm.getRoom(solo.room.code), null);

      // 2-player coop playing leave -> host disconnects & transfers host
      const coop = rm.createRoom({ nickname: 'Mert', mode: 'coop' });
      const p2 = rm.joinRoom(coop.room.code, { nickname: 'Selin' });
      assert.ok(rm.startGame(coop.room.code, coop.player.id).ok);

      const coopLeave = rm.leaveRoom(coop.room.code, coop.player.id);
      assert.equal(coopLeave.ok, true);
      assert.equal(coopLeave.deleted, false);
      const leavingPlayer = coopLeave.room.players.find((p) => p.id === coop.player.id);
      const remainingPlayer = coopLeave.room.players.find((p) => p.id === p2.player.id);
      assert.equal(leavingPlayer.connected, false);
      assert.equal(leavingPlayer.isHost, false);
      assert.equal(remainingPlayer.connected, true);
      assert.equal(remainingPlayer.isHost, true);
    } finally {
      rm.destroy();
    }
  });
});

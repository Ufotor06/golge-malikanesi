import React from 'react';
import {KeyRound, DoorOpen, Users, UserRound, Volume2, VolumeX, BookOpen, Trophy, ChevronRight, Maximize, Minimize} from 'lucide-react';
import {manorAudio} from '../lib/audio';

export function Entrance({connected,muted,onToggleMute,onOpenGuide,onOpenLeaderboard,choose}:{
 connected:boolean;muted:boolean;onToggleMute:()=>void;onOpenGuide:()=>void;onOpenLeaderboard:()=>void;choose:(v:'coop'|'solo'|'join')=>void
}){
 const [large,setLarge]=React.useState(false);
 return <main className={'night '+(large?'wide':'')} onPointerMove={e=>{
   if(e.pointerType==='mouse')e.currentTarget.style.setProperty('--drift',((e.clientX/innerWidth-.5)*-14)+'px');
 }}>
 <div className="sky"/><div className="storm" aria-hidden>{Array.from({length:95},(_,i)=><i key={i} style={{left:(i*31.618%105)+'%',animationDelay:-i*.37+'s',animationDuration:(.8+i%7*.13)+'s'}}/>)}</div>
 <header><span><i className={'status-dot '+(connected?'':'connecting')}/>{connected?'Çevrimiçi':'Bağlanıyor…'}</span>
 <button onClick={onToggleMute} aria-label={muted?'Sesi aç':'Sesi kapat'}>{muted?<VolumeX/>:<Volume2/>}</button>
 {document.fullscreenEnabled&&<button aria-label="Tam ekran" onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();setLarge(!!document.fullscreenElement)}catch{setLarge(false)}}}>{large?<Minimize/>:<Maximize/>}</button>}</header>
 <section className="titlemenu">
 <div className="filigree"><KeyRound size={32} strokeWidth={1.4}/></div>
 <h1>GÖLGE<span>MALİKANESİ</span></h1>
 <div className="legend">1894 <b/> KAÇIŞ ODASI <b/> 1–4 OYUNCU</div>
 <nav>{([['coop','Oda Kur',Users],['join','Odaya Katıl',DoorOpen],['solo','Tek Başına Oyna',UserRound]] as const).map(([mode,label,Icon])=>
 <button key={mode} onClick={()=>{manorAudio.playDialClick();choose(mode)}}><Icon/>{label}<ChevronRight/></button>)}</nav>
 <footer><button onClick={onOpenGuide}><BookOpen/>Nasıl Oynanır?</button><button onClick={onOpenLeaderboard}><Trophy/>Liderlik Tablosu</button></footer>
 </section></main>
}

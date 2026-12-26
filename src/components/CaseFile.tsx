import React,{useState,useRef} from 'react';
import {createPortal} from 'react-dom';
import {Sun,Moon,Feather,Clock3,Search,ChevronLeft,ChevronRight} from 'lucide-react';
import {manorAudio} from '../lib/audio';
import type {GameStateSnapshot,RoomId} from '../types/game';

const riddles={
 library:'Bir zamanlar kanadım vardı. Şimdi mürekkeple iz bırakırım.',
 study:'İki kolum var, hiçbir şeyi tutamam. Durursam vakti unutursun.',
 conservatory:'Kendi ışığım yok, geceleri Güneş’ten ödünç alırım.',
 cellar:'Kuşun sırtında uçtum, kâtibin elinde mektup yazdım.'
};
const names=['Ada · Kemancı','Kemal · Doktor','Leyla · Bahçıvan','Selim · Fırıncı','Mina · Ressam'];
const icons=[Sun,Moon,Feather,Clock3];
export function CaseFile({room,mystery,inspect}:{room:RoomId,mystery:NonNullable<GameStateSnapshot['mystery']>,inspect:(data:Record<string,unknown>)=>void}){
 const [open,show]=useState(false),[turn,set]=useState(0);
 const start=useRef(0),face=((turn%4)+4)%4;
 const found=Object.values(mystery.found);
 const spin=(step:number)=>{set(t=>t+step);manorAudio.playDialClick()};
 React.useEffect(()=>{
   if(!open)return;
   const key=(e:KeyboardEvent)=>{if(e.key==='Escape')show(false);if(e.key==='ArrowRight')spin(1);if(e.key==='ArrowLeft')spin(-1)};
   window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
 },[open]);
 return <><button className="btn evidence" onClick={()=>show(true)}><Search size={16}/>Vaka {mystery.answer!==null?'çözüldü':found.length+'/4'}</button>
 {open&&createPortal(<div className="modal-backdrop" onClick={()=>show(false)}>
 <section role="dialog" aria-label="Kayıp mühür" aria-modal="true" className="dossier" onClick={e=>e.stopPropagation()}>
 <button className="btn" style={{float:'right'}} onClick={()=>show(false)}>Kapat</button>
 <small>YAN VAKA · {found.length}/4</small><h2>Kayıp Mühür</h2>
 <p>Saat 23.00’te biri arşive girip aile mührünü çaldı. Dört odadaki tanık ifadelerini topla. Kim o saatte başka bir yerde olduğunu kanıtlayamıyor?</p>
 {!mystery.found[room]&&<>
 <strong>{riddles[room]}</strong>
 <div className="inspect"><button aria-label="Sola çevir" className="btn" onClick={()=>spin(-1)}><ChevronLeft/></button>
 <div className="stage" onPointerDown={e=>{start.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const dx=e.clientX-start.current;if(Math.abs(dx)>15)spin(dx<0?1:-1)}}>
 <div className="casket" style={{transform:'rotateX(-14deg) rotateY('+(-90*turn-15)+'deg)'}}>
 {icons.map((Icon,i)=><div key={i} style={{transform:'rotateY('+90*i+'deg) translateZ(56px)'}}><Icon size={52} strokeWidth={1.2}/></div>)}
 <div style={{transform:'rotateX(90deg) translateZ(56px)'}}/></div></div>
 <button aria-label="Sağa çevir" className="btn" onClick={()=>spin(1)}><ChevronRight/></button></div>
 <button className="btn btn-brass" onClick={()=>inspect({roomId:room,face})}>Mührü aç: {['Güneş','Ay','Tüy','Saat'][face]}</button></>}
 {found.map(text=><blockquote key={text}>{text}</blockquote>)}
 {found.length<4&&mystery.found[room]&&<strong>Bu odanın ifadesi alındı. Diğer odalardaki mühürleri açın.</strong>}
 {mystery.answer!==null?<h3>Vaka çözüldü: {names[mystery.answer]}. Mühür kasabanın arşivine geri döndü.</h3>:found.length===4&&<>
 <h3>Mührü kim çaldı?</h3>{names.map((name,suspect)=><button key={name} className="btn" style={{margin:4}} onClick={()=>inspect({suspect})}>{name}</button>)}</>}
 </section></div>,document.body)}</>
}

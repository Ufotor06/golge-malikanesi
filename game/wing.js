// A record is visible in its source room, the instructions only at its destination.
// Every operation is total for four distinct decimal digits (including zero).
const plans = [
  ['observatory','study','Teleskop','Görüntü ters. Dört mercek değerini sondan başa oku.', a=>a.reverse()],
  ['observatory','cellar','Yıldız atlası','Kuzey, doğu, güney, batı değerlerini aldın. Güneyden başlayıp saat yönünde ilerle.', ([n,e,s,w])=>[s,w,n,e]],
  ['observatory','study','Ay diski','Her evrenin karanlık payını bul. Aydınlık ve karanlık toplamı daima dokuzdur.', a=>a.map(x=>9-x)],
  ['observatory','cellar','Gök küresi','Dört yıldızı sönükten parlağa sırala. Değerlerini değil, kayıttaki sıra numaralarını yaz. İlk sıra 1.', a=>rank(a)],
  ['music','library','Kuyruklu piyano','Sesleri düşükten yükseğe sırala. Her tuşun kendi değerini çal.', a=>a.sort((x,y)=>x-y)],
  ['music','conservatory','Altın arp','İki el dönüşümlü çalıyor. Önce tek sıra numaralı telleri, sonra çiftleri oku. Soldan 1 ile başla.', ([a,b,c,d])=>[a,c,b,d]],
  ['music','library','Boru orgu','Her boruyu iki kademe yükselt. 9’dan sonra 0 gelir.', a=>a.map(x=>(x+2)%10)],
  ['music','conservatory','Müzik kutusu','İlk sesi olduğu gibi çal. Sonraki her ses için o sesle bir önceki özgün ses arasındaki pozitif farkı al.', a=>a.map((x,i)=>i?Math.abs(x-a[i-1]):x)],
  ['gallery','study','Mermer büst','Birinci yüzü ikinciyle, üçüncü yüzü dördüncüyle değiştir.', ([a,b,c,d])=>[b,a,d,c]],
  ['gallery','cellar','Manzara','Çerçeveyi dıştan içe oku: sol uç, sağ uç, sol iç, sağ iç.', ([a,b,c,d])=>[a,d,b,c]],
  ['gallery','study','Vitray','Işığı ikiye katla. Her camın yeni değerinin yalnız birler basamağını kaydet.', a=>a.map(x=>x*2%10)],
  ['gallery','cellar','Sergi kaidesi','Tabloları en yüksek değerden en düşüğe sırala. Yalnız özgün konum numaralarını yaz. Soldan 1 ile başla.', a=>rank(a).reverse()],
  ['workshop','library','Dişli takımı','Son dişliyi en başa taşı, kalanların sırası değişmesin.', ([a,b,c,d])=>[d,a,b,c]],
  ['workshop','conservatory','Pres','Her pistonun değeri ile sağındaki değeri topla. Sonuncunun sağında ilk piston var. Sadece birler basamaklarını yaz.', a=>a.map((x,i)=>(x+a[(i+1)%4])%10)],
  ['workshop','library','Buhar kazanı','Basınçları soldan sağa birikimli topla. Her adımda toplamın birler basamağını yaz.', a=>a.map((_,i)=>a.slice(0,i+1).reduce((x,y)=>x+y,0)%10)],
  ['workshop','conservatory','Regülatör','Tek konumdaki çarkları bir ileri, çiftleri bir geri döndür. İlk konum 1. Sıfırın gerisi 9, dokuzun ilerisi 0.', a=>a.map((x,i)=>(x+(i%2?9:1))%10)]
];

function rank(values){
  return [1,2,3,4].sort((i,j)=>values[i-1]-values[j-1]);
}

export function createLocks(rng,previous=[]){
  return plans.map(([target,source,title,rule,transform],i)=>{
    const pool=Array.from({length:10},(_,n)=>n);
    const digits=Array.from({length:4},()=>pool.splice(Math.floor(rng()*pool.length),1)[0]);
    // A finite exhaustive fallback avoids any dependency on retry luck.
    for(let k=-1;k<10000;k++){
      const a=k<0?digits:String(k).padStart(4,'0').split('').map(Number);
      if(new Set(a).size!==4)continue;
      const answer=transform([...a]).join('');
      if(answer!==previous[i]?.answer && answer!==a.join('')){
        return {id:'seal'+i,target,source,title,rule,digits:a,answer,done:false};
      }
    }
    throw Error('Geçersiz kilit tanımı');
  });
}

export function projectLocks(locks,access){
  return (locks||[]).map(({id,target,source,title,rule,digits,done})=>({
    id,target,source,title,done,
    ...(access.includes(target)?{rule}:{}),
    ...(access.includes(source)?{digits:[...digits]}:{})
  }));
}

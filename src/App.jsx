import { useState, useRef, useEffect, useCallback } from "react";
import { db } from './supabase.js';

const C = {
  bg:"#0A0F1E", panel:"#111827", panel2:"#1a2235", border:"#1f2d45",
  accent:"#4F6EF7", text:"#EDF0F7", muted:"#6B7A99",
  green:"#10B981", amber:"#F59E0B", red:"#EF4444", pink:"#EC4899",
  teal:"#14B8A6", purple:"#8B5CF6", orange:"#F97316",
};

const PLATFORMS = {
  whatsapp:  {label:"WhatsApp",  icon:"💬", color:"#25D366", bg:"#052e16"},
  facebook:  {label:"Facebook",  icon:"📘", color:"#1877F2", bg:"#0c1e3e"},
  instagram: {label:"Instagram", icon:"📸", color:"#E1306C", bg:"#2d0a17"},
  tiktok:    {label:"TikTok",    icon:"🎵", color:"#EE1D52", bg:"#1a0008"},
};

const ALL_PERMS = [
  {id:"inbox",label:"ইনবক্স দেখা",group:"বার্তা"},
  {id:"reply",label:"রিপ্লাই করা",group:"বার্তা"},
  {id:"ai_reply",label:"AI রিপ্লাই",group:"বার্তা"},
  {id:"personal_inbox",label:"পার্সোনাল ইনবক্স",group:"বার্তা"},
  {id:"members",label:"সদস্য দেখা",group:"সদস্য"},
  {id:"member_add",label:"সদস্য যোগ",group:"সদস্য"},
  {id:"member_edit",label:"সদস্য এডিট",group:"সদস্য"},
  {id:"finance",label:"আর্থিক হিসাব",group:"আর্থিক"},
  {id:"expense",label:"খরচ দেখা/যোগ",group:"আর্থিক"},
  {id:"stats",label:"পরিসংখ্যান",group:"রিপোর্ট"},
  {id:"download",label:"রিপোর্ট ডাউনলোড",group:"রিপোর্ট"},
  {id:"moderators",label:"মডারেটর ম্যানেজ",group:"সেটিংস"},
];

const COURSE_TYPES = [
  {id:"group",   name:"স্পেশাল গ্রুপ",icon:"👥",color:"#4F6EF7",fee:510},
  {id:"course",  name:"কোর্স",         icon:"📚",color:"#8B5CF6",fee:510},
  {id:"personal",name:"পার্সোনাল",     icon:"👤",color:"#10B981",fee:null},
];
const BD_DISTRICTS=["ঢাকা","চট্টগ্রাম","সিলেট","রাজশাহী","খুলনা","বরিশাল","রংপুর","ময়মনসিংহ","কুমিল্লা","গাজীপুর","নারায়ণগঞ্জ","ফেনী","কক্সবাজার","বগুড়া","যশোর","পটুয়াখালী","হবিগঞ্জ","দিনাজপুর"];
const MONTHS_BN=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
const MEDICAL_CONDITIONS=["PCOD","PCOS","ডায়াবেটিস","থাইরয়েড","উচ্চ রক্তচাপ","হৃদরোগ","হাঁটু সমস্যা","কোমর ব্যথা","হরমোন সমস্যা","কিডনি সমস্যা","অন্যান্য"];

const mkAv=n=>`https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(n)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc`;
let _seq=0;
const genCode=t=>{_seq++;return`${t==="group"?"SG":t==="course"?"CR":"PC"}-${String(_seq).padStart(4,"0")}`;};
const timeAgo=ts=>{const d=Math.floor((Date.now()-ts)/1000);if(d<60)return`${d}s`;if(d<3600)return`${Math.floor(d/60)}m`;return`${Math.floor(d/3600)}h`;};
const fmtDate=ts=>new Date(ts).toLocaleDateString("bn-BD",{day:"numeric",month:"short",year:"numeric"});

async function callAI(messages,system){
  try{
    const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:800,system,messages})});
    const d=await r.json();return d.content?.[0]?.text||"দুঃখিত, একটু পরে চেষ্টা করুন।";
  }catch{return"AI সংযোগে সমস্যা।";}
}
const AI_SYS=`তুমি একটি ডায়েট কোচিং সেন্টারের AI সহকারী।
কোর্স: স্পেশাল গ্রুপ ৫১০ টাকা, কোর্স ৫১০ টাকা, পার্সোনাল আলোচনা সাপেক্ষে।
সংক্ষেপে বাংলায় উত্তর দাও।`;

// ── MINI COMPONENTS ──
const Av=({src,name,color="#4F6EF7",size=34})=>{
  const[err,setErr]=useState(false);
  return err||!src?(
    <div style={{width:size,height:size,borderRadius:"50%",background:color+"33",border:`2px solid ${color}`,
      display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*.3,fontWeight:700,
      color,flexShrink:0,fontFamily:"monospace"}}>
      {(name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}
    </div>
  ):(
    <img src={src} alt={name} onError={()=>setErr(true)}
      style={{width:size,height:size,borderRadius:"50%",objectFit:"cover",border:`2px solid ${color}`,flexShrink:0}}/>
  );
};
const Bdg=({c,ch,sm})=>(<span style={{background:c+"22",color:c,border:`1px solid ${c}44`,
  borderRadius:10,padding:sm?"1px 6px":"2px 9px",fontSize:sm?9:11,fontWeight:600,whiteSpace:"nowrap"}}>{ch}</span>);
const Btn=({ch,onClick,color=C.accent,sm,disabled,full,style:st={}})=>(
  <button onClick={onClick} disabled={disabled}
    style={{background:disabled?C.border:color,color:disabled?C.muted:"#fff",border:"none",
      borderRadius:8,padding:sm?"5px 11px":"9px 16px",fontSize:sm?11:13,width:full?"100%":"auto",
      fontWeight:700,cursor:disabled?"not-allowed":"pointer",...st}}>{ch}</button>
);
const Inp=({value,onChange,placeholder,type="text",style:st={}})=>(
  <input type={type} value={value} onChange={onChange} placeholder={placeholder}
    style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,
      padding:"8px 11px",color:C.text,fontSize:12,outline:"none",width:"100%",...st}}/>
);
const Sel=({value,onChange,children,style:st={}})=>(
  <select value={value} onChange={onChange}
    style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,
      color:C.text,fontSize:12,padding:"7px 10px",outline:"none",width:"100%",...st}}>
    {children}
  </select>
);
const FL=({ch})=>(<div style={{fontSize:11,color:C.muted,marginBottom:3,fontWeight:500}}>{ch}</div>);

// ── LOGIN SCREEN ──
const LoginScreen=({onLogin})=>{
  const[phone,setPhone]=useState("");
  const[pass,setPass]=useState("");
  const[loading,setLoading]=useState(false);
  const[err,setErr]=useState("");
  const submit=async()=>{
    if(!phone||!pass)return;
    setLoading(true);setErr("");
    const user=await db.login(phone,pass);
    setLoading(false);
    if(user) onLogin(user);
    else setErr("ফোন নম্বর বা পাসওয়ার্ড ভুল!");
  };
  return(
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{width:"100%",maxWidth:360,background:C.panel,borderRadius:20,padding:28,border:`1px solid ${C.border}`}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:44,marginBottom:8}}>⚡</div>
          <div style={{fontWeight:800,fontSize:22,color:C.text}}>Inbox<span style={{color:C.accent}}>Hub</span> PRO</div>
          <div style={{fontSize:12,color:C.muted,marginTop:4}}>ডায়েট কোচিং ম্যানেজমেন্ট সিস্টেম</div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div>
            <FL ch="ফোন নম্বর"/>
            <Inp value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01XXXXXXXXX" type="tel"/>
          </div>
          <div>
            <FL ch="পাসওয়ার্ড"/>
            <Inp value={pass} onChange={e=>setPass(e.target.value)} placeholder="পাসওয়ার্ড দিন" type="password"/>
          </div>
          {err&&<div style={{color:C.red,fontSize:12,textAlign:"center",background:C.red+"11",padding:"7px",borderRadius:8}}>{err}</div>}
          <Btn ch={loading?"লগইন হচ্ছে...":"🔐 লগইন করুন"} onClick={submit} disabled={loading||!phone||!pass} full style={{marginTop:4}}/>
        </div>
        <div style={{marginTop:20,padding:"10px 12px",background:C.panel2,borderRadius:10,fontSize:11,color:C.muted,textAlign:"center"}}>
          প্রথমবার লগইন:<br/>
          <span style={{color:C.amber}}>ফোন: 01700000000 | পাসওয়ার্ড: admin123</span>
        </div>
      </div>
    </div>
  );
};

// ── USER FORM MODAL ──
const UserForm=({user,onClose,onSave,isAdmin})=>{
  const isNew=!user;
  const[form,setForm]=useState(user?{...user,password:""}:{
    name:"",phone:"",password:"",role:"moderator",color:"#4F6EF7",permissions:[],note:""
  });
  const up=(k,v)=>setForm(f=>({...f,[k]:v}));
  const togPerm=pid=>{
    const has=form.permissions?.includes(pid);
    up("permissions",has?(form.permissions||[]).filter(p=>p!==pid):[...(form.permissions||[]),pid]);
  };
  const groups=[...new Set(ALL_PERMS.map(p=>p.group))];
  return(
    <div style={{position:"fixed",inset:0,background:"#000d",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
      <div style={{background:C.panel,borderRadius:16,width:"100%",maxWidth:430,border:`1px solid ${C.border}`,maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{padding:"13px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontWeight:700,fontSize:15}}>{isNew?"➕ নতুন মডারেটর":"✏️ মডারেটর এডিট"}</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:18,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{padding:"13px 16px",display:"flex",flexDirection:"column",gap:10}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="পূর্ণ নাম *"/><Inp value={form.name} onChange={e=>up("name",e.target.value)} placeholder="নাম"/></div>
            <div><FL ch="ফোন নম্বর *"/><Inp value={form.phone} onChange={e=>up("phone",e.target.value)} placeholder="01XXXXXXXXX" type="tel"/></div>
          </div>
          <div>
            <FL ch={isNew?"পাসওয়ার্ড *":"নতুন পাসওয়ার্ড (খালি রাখলে পরিবর্তন হবে না)"}/>
            <Inp value={form.password||""} onChange={e=>up("password",e.target.value)} placeholder="পাসওয়ার্ড" type="password"/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div>
              <FL ch="রোল"/>
              <Sel value={form.role} onChange={e=>up("role",e.target.value)}>
                <option value="admin">👑 অ্যাডমিন</option>
                <option value="moderator">👤 মডারেটর</option>
                <option value="viewer">👁️ ভিউয়ার</option>
              </Sel>
            </div>
            <div>
              <FL ch="রঙ"/>
              <div style={{display:"flex",gap:5,marginTop:4,flexWrap:"wrap"}}>
                {["#4F6EF7","#EC4899","#10B981","#F59E0B","#EF4444","#8B5CF6","#14B8A6"].map(col=>(
                  <div key={col} onClick={()=>up("color",col)}
                    style={{width:22,height:22,borderRadius:"50%",background:col,cursor:"pointer",
                      border:form.color===col?"3px solid #fff":"2px solid transparent"}}/>
                ))}
              </div>
            </div>
          </div>
          <div><FL ch="নোট"/><Inp value={form.note||""} onChange={e=>up("note",e.target.value)} placeholder="বিশেষ তথ্য"/></div>
          {form.role!=="admin"&&(
            <div style={{background:C.panel2,borderRadius:10,padding:11}}>
              <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>🔐 পারমিশন</div>
              {groups.map(grp=>(
                <div key={grp} style={{marginBottom:9}}>
                  <div style={{fontSize:10,color:C.muted,fontWeight:700,marginBottom:5,textTransform:"uppercase",letterSpacing:1}}>{grp}</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                    {ALL_PERMS.filter(p=>p.group===grp).map(p=>{
                      const has=form.permissions?.includes(p.id);
                      return(
                        <button key={p.id} onClick={()=>togPerm(p.id)}
                          style={{padding:"4px 9px",borderRadius:8,border:`1px solid ${has?C.accent:C.border}`,
                            background:has?C.accent+"22":"transparent",color:has?C.accent:C.muted,fontSize:10,cursor:"pointer"}}>
                          {has?"✓ ":""}{p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{padding:"12px 16px",display:"flex",gap:8}}>
          <Btn ch="বাতিল" onClick={onClose} color={C.muted} style={{flex:1}}/>
          <Btn ch={isNew?"➕ যোগ করুন":"💾 সেভ করুন"}
            onClick={()=>{if(!form.name||!form.phone)return;if(isNew&&!form.password)return;onSave(form);}}
            disabled={!form.name||!form.phone||(isNew&&!form.password)} color={C.green} style={{flex:1}}/>
        </div>
      </div>
    </div>
  );
};

// ── MEMBER FORM ──
const MemberForm=({member,onClose,onSave,initPhone="",initName=""})=>{
  const isNew=!member;
  const curMonth=MONTHS_BN[new Date().getMonth()];
  const[form,setForm]=useState(member?{...member}:{
    name:initName,phone:initPhone,district:"ঢাকা",area:"",gender:"মহিলা",age:"",
    courseType:"group",fee:"510",joinMonth:curMonth,joinYear:new Date().getFullYear(),
    platform:"whatsapp",note:"",weight:"",targetWeight:"",height:"",
    medicalConditions:[],bloodGroup:"",activityLevel:"মাঝারি",dietGoal:"ওজন কমানো",
  });
  const up=(k,v)=>setForm(f=>({...f,[k]:v}));
  const togMed=c=>{
    const has=form.medicalConditions?.includes(c);
    up("medicalConditions",has?(form.medicalConditions||[]).filter(x=>x!==c):[...(form.medicalConditions||[]),c]);
  };
  return(
    <div style={{position:"fixed",inset:0,background:"#000d",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
      <div style={{background:C.panel,borderRadius:16,width:"100%",maxWidth:430,border:`1px solid ${C.border}`,maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{padding:"13px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontWeight:700,fontSize:15}}>{isNew?"🎓 নতুন সদস্য":"✏️ সদস্য এডিট"}</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:18,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{padding:"13px 16px",display:"flex",flexDirection:"column",gap:10}}>
          <div>
            <FL ch="কোর্সের ধরন *"/>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
              {COURSE_TYPES.map(ct=>(
                <div key={ct.id} onClick={()=>{up("courseType",ct.id);if(ct.fee)up("fee",String(ct.fee));}}
                  style={{border:`2px solid ${form.courseType===ct.id?ct.color:C.border}`,borderRadius:9,
                    padding:"8px 5px",cursor:"pointer",textAlign:"center",
                    background:form.courseType===ct.id?ct.color+"18":"transparent"}}>
                  <div style={{fontSize:18}}>{ct.icon}</div>
                  <div style={{fontSize:10,fontWeight:700,color:form.courseType===ct.id?ct.color:C.text,marginTop:2}}>{ct.name}</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="নাম *"/><Inp value={form.name} onChange={e=>up("name",e.target.value)} placeholder="পূর্ণ নাম"/></div>
            <div><FL ch="ফোন *"/><Inp value={form.phone} onChange={e=>up("phone",e.target.value)} placeholder="01XXXXXXXXX" type="tel"/></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="জেলা"/><Sel value={form.district} onChange={e=>up("district",e.target.value)}>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</Sel></div>
            <div><FL ch="এলাকা"/><Inp value={form.area||""} onChange={e=>up("area",e.target.value)} placeholder="থানা/এলাকা"/></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
            <div><FL ch="লিঙ্গ"/><Sel value={form.gender} onChange={e=>up("gender",e.target.value)}><option>মহিলা</option><option>পুরুষ</option><option>অন্যান্য</option></Sel></div>
            <div><FL ch="বয়স"/><Inp value={form.age||""} onChange={e=>up("age",e.target.value)} placeholder="বছর" type="number"/></div>
            <div><FL ch="রক্তগ্রুপ"/><Sel value={form.bloodGroup||""} onChange={e=>up("bloodGroup",e.target.value)}><option value="">—</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(b=><option key={b}>{b}</option>)}</Sel></div>
          </div>
          <div style={{background:C.panel2,borderRadius:10,padding:11}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:8}}>🏥 স্বাস্থ্য তথ্য</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7,marginBottom:8}}>
              <div><FL ch="ওজন (kg)"/><Inp value={form.weight||""} onChange={e=>up("weight",e.target.value)} type="number"/></div>
              <div><FL ch="লক্ষ্য (kg)"/><Inp value={form.targetWeight||""} onChange={e=>up("targetWeight",e.target.value)} type="number"/></div>
              <div><FL ch="উচ্চতা (cm)"/><Inp value={form.height||""} onChange={e=>up("height",e.target.value)} type="number"/></div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:8}}>
              <div><FL ch="কার্যকলাপ"/><Sel value={form.activityLevel||"মাঝারি"} onChange={e=>up("activityLevel",e.target.value)}>{["খুব কম","কম","মাঝারি","বেশি","খুব বেশি"].map(l=><option key={l}>{l}</option>)}</Sel></div>
              <div><FL ch="ডায়েট লক্ষ্য"/><Sel value={form.dietGoal||"ওজন কমানো"} onChange={e=>up("dietGoal",e.target.value)}>{["ওজন কমানো","ওজন বাড়ানো","ওজন ধরে রাখা","রোগ ব্যবস্থাপনা","সুষম পুষ্টি"].map(g=><option key={g}>{g}</option>)}</Sel></div>
            </div>
            <FL ch="মেডিকেল সমস্যা"/>
            <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
              {MEDICAL_CONDITIONS.map(mc=>{
                const has=(form.medicalConditions||[]).includes(mc);
                return(<button key={mc} onClick={()=>togMed(mc)}
                  style={{padding:"3px 8px",borderRadius:8,border:`1px solid ${has?C.red:C.border}`,
                    background:has?C.red+"22":"transparent",color:has?C.red:C.muted,fontSize:10,cursor:"pointer"}}>
                  {has?"✓ ":""}{mc}
                </button>);
              })}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="ভর্তির মাস"/><Sel value={form.joinMonth} onChange={e=>up("joinMonth",e.target.value)}>{MONTHS_BN.map(m=><option key={m}>{m}</option>)}</Sel></div>
            <div><FL ch="কোর্স ফি (৳)"/><Inp value={form.fee||""} onChange={e=>up("fee",e.target.value)} type="number"/></div>
          </div>
          <div><FL ch="প্ল্যাটফর্ম"/><Sel value={form.platform||"whatsapp"} onChange={e=>up("platform",e.target.value)}>{Object.entries(PLATFORMS).map(([k,p])=><option key={k} value={k}>{p.icon} {p.label}</option>)}</Sel></div>
          <div><FL ch="নোট"/><Inp value={form.note||""} onChange={e=>up("note",e.target.value)} placeholder="যেকোনো তথ্য"/></div>
        </div>
        <div style={{padding:"12px 16px",display:"flex",gap:8}}>
          <Btn ch="বাতিল" onClick={onClose} color={C.muted} style={{flex:1}}/>
          <Btn ch={isNew?"✅ ভর্তি করুন":"💾 সেভ করুন"}
            onClick={()=>{if(!form.name||!form.phone)return;onSave(form);}}
            disabled={!form.name||!form.phone} color={C.green} style={{flex:1}}/>
        </div>
      </div>
    </div>
  );
};

// ── MEMBER DETAIL ──
const MemberDetail=({member,onClose,onUpdate,templates})=>{
  const[activeTab,setActiveTab]=useState("info");
  const[newNote,setNewNote]=useState("");
  const[notePhoto,setNotePhoto]=useState(null);
  const[waMsg,setWaMsg]=useState("");
  const[editFee,setEditFee]=useState(String(member.fee||510));
  const[payAmt,setPayAmt]=useState("");
  const[payNote,setPayNote]=useState("");
  const photoRef=useRef();
  const payRef=useRef();
  const ct=COURSE_TYPES.find(c=>c.id===member.courseType)||COURSE_TYPES[0];
  const bmi=member.weight&&member.height?(member.weight/((member.height/100)**2)).toFixed(1):null;

  const addNote=()=>{
    if(!newNote.trim()&&!notePhoto)return;
    const updated=[{text:newNote,time:Date.now(),photo:notePhoto},...(member.notes||[])];
    onUpdate(member.id,{notes:updated});
    setNewNote("");setNotePhoto(null);
  };
  const addPayment=()=>{
    if(!payAmt)return;
    const ph={amount:parseInt(payAmt),date:Date.now(),month:MONTHS_BN[new Date().getMonth()],note:payNote};
    onUpdate(member.id,{paymentHistory:[ph,...(member.paymentHistory||[])],paid:true});
    setPayAmt("");setPayNote("");
  };
  const handlePayImg=e=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=ev=>onUpdate(member.id,{paymentScreenshot:ev.target.result});
    r.readAsDataURL(f);
  };
  const handleNotePhoto=e=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();r.onload=ev=>setNotePhoto(ev.target.result);r.readAsDataURL(f);
  };
  const sendWa=msg=>{
    const url=`https://wa.me/${member.phone.replace(/^0/,"880")}?text=${encodeURIComponent(msg)}`;
    window.open(url,"_blank");
  };
  const fillTemplate=t=>t.body
    .replace("{name}",member.name).replace("{code}",member.code||"")
    .replace("{course}",ct.name).replace("{fee}",member.fee)
    .replace("{amount}",member.fee).replace("{month}",MONTHS_BN[new Date().getMonth()]);

  return(
    <div style={{position:"fixed",inset:0,background:"#000d",zIndex:9999,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      <div style={{background:C.panel,borderRadius:"16px 16px 0 0",width:"100%",maxWidth:500,
        border:`1px solid ${C.border}`,height:"90vh",display:"flex",flexDirection:"column"}}>
        <div style={{background:ct.color+"22",padding:"13px 15px",borderRadius:"16px 16px 0 0",
          borderBottom:`1px solid ${C.border}`,display:"flex",gap:10,alignItems:"center",flexShrink:0}}>
          <Av src={member.avatar} name={member.name} color={ct.color} size={46}/>
          <div style={{flex:1}}>
            <div style={{fontWeight:800,fontSize:15}}>{member.name}</div>
            <div style={{fontFamily:"monospace",fontSize:11,color:ct.color,fontWeight:700}}>{member.code}</div>
            <div style={{fontSize:11,color:C.muted}}>{member.phone} · {member.district}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <Bdg c={member.paid?C.green:C.red} ch={member.paid?"✅ পেইড":"❌ বকেয়া"}/>
            <div style={{fontSize:13,fontWeight:800,color:C.green,marginTop:4}}>৳{member.fee}</div>
          </div>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:20,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{display:"flex",background:C.panel2,borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
          {[{k:"info",ic:"👤"},{k:"health",ic:"🏥"},{k:"payment",ic:"💳"},{k:"notes",ic:"📝"},{k:"wa",ic:"💬"}].map(t=>(
            <button key={t.k} onClick={()=>setActiveTab(t.k)}
              style={{flex:1,padding:"9px 2px",background:"none",border:"none",cursor:"pointer",fontSize:17,
                borderBottom:activeTab===t.k?`2px solid ${C.accent}`:"2px solid transparent"}}>{t.ic}</button>
          ))}
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"12px 13px"}}>
          {activeTab==="info"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                {[{l:"কোর্স",v:`${ct.icon} ${ct.name}`,color:ct.color},{l:"মাস",v:`${member.joinMonth} ${member.joinYear}`},
                  {l:"জেলা",v:member.district||"—"},{l:"এলাকা",v:member.area||"—"},
                  {l:"লিঙ্গ",v:member.gender||"—"},{l:"বয়স",v:member.age?`${member.age} বছর`:"—"},
                  {l:"রক্তগ্রুপ",v:member.bloodGroup||"—"},{l:"প্ল্যাটফর্ম",v:member.platform||"—"}
                ].map((i,x)=>(
                  <div key={x} style={{background:C.panel2,borderRadius:8,padding:"8px 9px"}}>
                    <div style={{fontSize:9,color:C.muted,marginBottom:2}}>{i.l}</div>
                    <div style={{fontSize:12,fontWeight:600,color:i.color||C.text}}>{i.v}</div>
                  </div>
                ))}
              </div>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <FL ch="কোর্স ফি এডিট"/>
                <div style={{display:"flex",gap:6}}>
                  <Inp value={editFee} onChange={e=>setEditFee(e.target.value)} type="number"/>
                  <Btn ch="সেভ" onClick={()=>onUpdate(member.id,{fee:parseInt(editFee)||member.fee})} color={C.accent} sm/>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                <Btn ch="✅ পেইড" onClick={()=>onUpdate(member.id,{paid:true})} color={C.green} full/>
                <Btn ch="❌ আনপেইড" onClick={()=>onUpdate(member.id,{paid:false})} color={C.red} full/>
              </div>
              {member.note&&<div style={{background:C.amber+"11",border:`1px solid ${C.amber}22`,borderRadius:8,padding:"8px 10px",fontSize:12}}>📝 {member.note}</div>}
            </div>
          )}
          {activeTab==="health"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7}}>
                {[{l:"ওজন",v:member.weight?`${member.weight} kg`:"—",c:C.accent},
                  {l:"লক্ষ্য",v:member.targetWeight?`${member.targetWeight} kg`:"—",c:C.green},
                  {l:"উচ্চতা",v:member.height?`${member.height} cm`:"—"},
                  {l:"BMI",v:bmi||"—",c:bmi&&bmi>25?C.red:C.green},
                  {l:"কার্যকলাপ",v:member.activityLevel||"—"},{l:"লক্ষ্য",v:member.dietGoal||"—"}
                ].map((i,x)=>(
                  <div key={x} style={{background:C.panel2,borderRadius:8,padding:"8px 9px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:C.muted,marginBottom:2}}>{i.l}</div>
                    <div style={{fontSize:12,fontWeight:700,color:i.c||C.text}}>{i.v}</div>
                  </div>
                ))}
              </div>
              {(member.medicalConditions||[]).length>0&&(
                <div style={{background:C.red+"11",borderRadius:9,padding:10}}>
                  <div style={{fontSize:11,fontWeight:600,color:C.red,marginBottom:6}}>🏥 মেডিকেল সমস্যা</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                    {member.medicalConditions.map(mc=><Bdg key={mc} c={C.red} ch={mc} sm/>)}
                  </div>
                </div>
              )}
              {bmi&&(
                <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                  <div style={{fontSize:11,fontWeight:600,marginBottom:6}}>BMI বিশ্লেষণ</div>
                  <div style={{height:7,background:C.bg,borderRadius:4,overflow:"hidden",marginBottom:5}}>
                    <div style={{height:"100%",width:`${Math.min(bmi/40*100,100)}%`,
                      background:bmi<18.5?C.accent:bmi<25?C.green:bmi<30?C.amber:C.red,borderRadius:4}}/>
                  </div>
                  <div style={{fontSize:11,color:C.muted}}>BMI {bmi} — {bmi<18.5?"কম ওজন":bmi<25?"স্বাভাবিক":bmi<30?"অতিরিক্ত ওজন":"স্থূলতা"}</div>
                </div>
              )}
            </div>
          )}
          {activeTab==="payment"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <div style={{fontWeight:600,fontSize:12,marginBottom:7}}>📸 পেমেন্ট স্ক্রিনশট</div>
                {member.paymentScreenshot?(
                  <div>
                    <img src={member.paymentScreenshot} alt="pay" style={{width:"100%",borderRadius:8,maxHeight:160,objectFit:"contain"}}/>
                    <Btn ch="নতুন স্ক্রিনশট" onClick={()=>payRef.current?.click()} color={C.muted} sm st={{marginTop:6,width:"100%"}}/>
                  </div>
                ):(
                  <div onClick={()=>payRef.current?.click()}
                    style={{border:"1px dashed #e31669",borderRadius:8,padding:"13px",textAlign:"center",cursor:"pointer"}}>
                    <div style={{fontSize:20,marginBottom:3}}>📸</div>
                    <div style={{fontSize:11,color:"#e31669"}}>স্ক্রিনশট আপলোড করুন</div>
                  </div>
                )}
                <input ref={payRef} type="file" accept="image/*" style={{display:"none"}} onChange={handlePayImg}/>
              </div>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <div style={{fontWeight:600,fontSize:12,marginBottom:7}}>💰 পেমেন্ট যোগ</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
                  <Inp value={payAmt} onChange={e=>setPayAmt(e.target.value)} placeholder="৳ পরিমাণ" type="number"/>
                  <Inp value={payNote} onChange={e=>setPayNote(e.target.value)} placeholder="নোট"/>
                </div>
                <Btn ch="✅ পেমেন্ট নিশ্চিত" onClick={addPayment} disabled={!payAmt} color={C.green} full/>
              </div>
              {(member.paymentHistory||[]).map((ph,i)=>(
                <div key={i} style={{background:C.panel2,borderRadius:9,padding:"9px 11px",
                  display:"flex",justifyContent:"space-between",alignItems:"center",border:`1px solid ${C.green}22`}}>
                  <div>
                    <div style={{fontWeight:700,fontSize:13,color:C.green}}>৳{ph.amount}</div>
                    <div style={{fontSize:10,color:C.muted}}>{ph.month} · {fmtDate(ph.date)}</div>
                    {ph.note&&<div style={{fontSize:10,color:C.muted}}>{ph.note}</div>}
                  </div>
                  <Bdg c={C.green} ch="✅ পেইড" sm/>
                </div>
              ))}
            </div>
          )}
          {activeTab==="notes"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <FL ch="নতুন নোট"/>
                <textarea value={newNote} onChange={e=>setNewNote(e.target.value)} placeholder="নোট লিখুন..." rows={3}
                  style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,
                    padding:"8px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,marginBottom:7}}/>
                {notePhoto&&<img src={notePhoto} alt="" style={{width:"100%",borderRadius:7,maxHeight:110,objectFit:"cover",marginBottom:7}}/>}
                <div style={{display:"flex",gap:6}}>
                  <button onClick={()=>photoRef.current?.click()}
                    style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:7,
                      padding:"6px 10px",color:C.muted,fontSize:11,cursor:"pointer"}}>📷 ছবি</button>
                  <Btn ch="সেভ নোট" onClick={addNote} disabled={!newNote.trim()&&!notePhoto} color={C.accent} sm st={{flex:1}}/>
                </div>
                <input ref={photoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleNotePhoto}/>
              </div>
              {(member.notes||[]).map((n,i)=>(
                <div key={i} style={{background:C.panel2,borderRadius:9,padding:"9px 11px",borderLeft:`3px solid ${C.accent}`}}>
                  {n.text&&<div style={{fontSize:12,lineHeight:1.6,marginBottom:n.photo?6:0}}>{n.text}</div>}
                  {n.photo&&<img src={n.photo} alt="" style={{width:"100%",borderRadius:7,maxHeight:140,objectFit:"cover"}}/>}
                  <div style={{fontSize:9,color:C.muted,marginTop:4}}>{fmtDate(n.time)}</div>
                </div>
              ))}
              {!(member.notes?.length)&&<div style={{textAlign:"center",color:C.muted,fontSize:12,padding:20}}>কোনো নোট নেই</div>}
            </div>
          )}
          {activeTab==="wa"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <FL ch="কাস্টম মেসেজ"/>
                <textarea value={waMsg} onChange={e=>setWaMsg(e.target.value)} rows={4}
                  placeholder="মেসেজ লিখুন..."
                  style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,
                    padding:"8px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,marginBottom:7}}/>
                <Btn ch="💬 WhatsApp পাঠান" onClick={()=>sendWa(waMsg)} disabled={!waMsg} color="#25D366" full/>
              </div>
              <div style={{fontWeight:600,fontSize:12,marginBottom:2}}>📋 টেমপ্লেট</div>
              {(templates||[]).map(t=>{
                const msg=fillTemplate(t);
                return(
                  <div key={t.id} style={{background:C.panel2,borderRadius:9,padding:10,border:`1px solid ${C.border}`}}>
                    <div style={{fontWeight:600,fontSize:12,marginBottom:5,color:C.accent}}>{t.name}</div>
                    <div style={{fontSize:11,color:C.muted,lineHeight:1.6,marginBottom:7,whiteSpace:"pre-wrap"}}>{msg}</div>
                    <div style={{display:"flex",gap:6}}>
                      <Btn ch="এডিট" onClick={()=>setWaMsg(msg)} color={C.accent} sm st={{flex:1}}/>
                      <Btn ch="পাঠান ↗" onClick={()=>sendWa(msg)} color="#25D366" sm st={{flex:1}}/>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ════════════════════════════════════════
//  MAIN APP
// ════════════════════════════════════════
export default function App(){
  const[currentUser,setCurrentUser]=useState(null);
  const[users,setUsers]=useState([]);
  const[members,setMembers]=useState([]);
  const[msgs,setMsgs]=useState([]);
  const[expenses,setExpenses]=useState([]);
  const[expCats,setExpCats]=useState(["অফিস ভাড়া","মার্কেটিং","বেতন","সফটওয়্যার","ইন্টারনেট","অন্যান্য"]);
  const[templates,setTemplates]=useState([]);
  const[tab,setTab]=useState("inbox");
  const[selId,setSelId]=useState(null);
  const[reply,setReply]=useState("");
  const[aiLoad,setAiLoad]=useState(false);
  const[filterPl,setFilterPl]=useState("all");
  const[filterPersonal,setFilterPersonal]=useState(false);
  const[toast,setToast]=useState(null);
  const[loading,setLoading]=useState(false);
  const[showUserForm,setShowUserForm]=useState(false);
  const[editUser,setEditUser]=useState(null);
  const[showMemberForm,setShowMemberForm]=useState(false);
  const[editMember,setEditMember]=useState(null);
  const[memberDetail,setMemberDetail]=useState(null);
  const[mSearch,setMSearch]=useState("");
  const[mFilterType,setMFilterType]=useState("all");
  const[mFilterDist,setMFilterDist]=useState("all");
  const[mFilterMonth,setMFilterMonth]=useState("all");
  const[mFilterPaid,setMFilterPaid]=useState("all");
  const[showExpForm,setShowExpForm]=useState(false);
  const[expForm,setExpForm]=useState({category:"",amount:"",note:""});
  const[newCat,setNewCat]=useState("");
  const[statsPeriod,setStatsPeriod]=useState("month");
  const[showTplForm,setShowTplForm]=useState(false);
  const[tplForm,setTplForm]=useState({name:"",body:""});
  const chatEndRef=useRef(null);

  const isAdmin=currentUser?.role==="admin";
  const hasPerm=p=>isAdmin||currentUser?.permissions?.includes(p);
  const selMsg=msgs.find(m=>m.id===selId);

  useEffect(()=>{chatEndRef.current?.scrollIntoView({behavior:"smooth"});},[selMsg?.replies?.length]);

  const showToast=(msg,color=C.accent)=>{setToast({msg,color});setTimeout(()=>setToast(null),3000);};

  // ── Data loading ──
  const loadData=useCallback(async()=>{
    setLoading(true);
    const[dbMembers,dbUsers,dbMsgs,dbExp,dbCats,dbTpls]=await Promise.all([
      db.getMembers(),db.getUsers(),db.getMessages(),
      db.getExpenses(),db.getExpCats(),db.getTemplates()
    ]);
    setMembers(dbMembers);
    setUsers(dbUsers);
    setMsgs(dbMsgs);
    setExpenses(dbExp);
    if(dbCats.length>0)setExpCats(dbCats);
    if(dbTpls.length>0)setTemplates(dbTpls);
    setLoading(false);
  },[]);

  // ── Login ──
  const handleLogin=async(user)=>{
    setCurrentUser(user);
    await loadData();
  };

  const handleLogout=async()=>{
    if(currentUser)await db.logout(currentUser.id);
    setCurrentUser(null);
    setUsers([]);setMembers([]);setMsgs([]);setExpenses([]);
  };

  // ── Realtime subscribe ──
  useEffect(()=>{
    if(!currentUser)return;
    const ch1=db.subscribeMessages(()=>db.getMessages().then(d=>setMsgs(d)));
    const ch2=db.subscribeMembers(()=>db.getMembers().then(d=>setMembers(d)));
    return()=>{ch1.unsubscribe?.();ch2.unsubscribe?.();};
  },[currentUser]);

  // ── Filters ──
  const visibleMsgs=msgs.filter(m=>{
    if(!hasPerm("inbox"))return false;
    if(!hasPerm("personal_inbox")&&m.isPersonal)return false;
    if(filterPersonal)return m.isPersonal;
    if(filterPl!=="all"&&m.pl!==filterPl)return false;
    return true;
  });

  const filteredMembers=members.filter(mb=>{
    if(mFilterType!=="all"&&mb.courseType!==mFilterType)return false;
    if(mFilterDist!=="all"&&mb.district!==mFilterDist)return false;
    if(mFilterMonth!=="all"&&mb.joinMonth!==mFilterMonth)return false;
    if(mFilterPaid==="paid"&&!mb.paid)return false;
    if(mFilterPaid==="unpaid"&&mb.paid)return false;
    if(mSearch){const q=mSearch.toLowerCase();if(!mb.name.toLowerCase().includes(q)&&!mb.phone.includes(q)&&!(mb.code||"").toLowerCase().includes(q))return false;}
    return true;
  });

  // ── Stats ──
  const now=new Date();
  const pf=ts=>{const d=new Date(ts);if(statsPeriod==="week"){const w=new Date(now);w.setDate(now.getDate()-7);return d>=w;}if(statsPeriod==="month")return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();return d.getFullYear()===now.getFullYear();};
  const totalRev=members.filter(m=>m.paid).reduce((s,m)=>s+Number(m.fee||0),0);
  const totalExp=expenses.filter(e=>pf(e.date)).reduce((s,e)=>s+Number(e.amount||0),0);

  // ── Send reply ──
  const sendReply=async()=>{
    if(!reply.trim()||!selId)return;
    const cur=msgs.find(m=>m.id===selId);
    const newR={mod:currentUser.id,modName:currentUser.name,text:reply.trim(),time:Date.now(),isAI:false};
    const newReplies=[...(cur?.replies||[]),newR];
    await db.updateMessage(selId,{status:"replied",assigned:currentUser.id,replies:newReplies});
    await db.addLog({modId:currentUser.id,modName:currentUser.name,isAI:false,
      platform:cur?.pl,sender:cur?.sender,text:reply.trim(),msgId:selId,time:Date.now()});
    await db.updateUser(currentUser.id,{repliesCount:(currentUser.repliesCount||0)+1});
    setMsgs(prev=>prev.map(m=>m.id===selId?{...m,status:"replied",assigned:currentUser.id,replies:newReplies}:m));
    setUsers(prev=>prev.map(u=>u.id===currentUser.id?{...u,repliesCount:(u.repliesCount||0)+1}:u));
    setReply("");
  };

  const sendAIReply=async()=>{
    if(!selMsg)return;
    setAiLoad(true);
    const hist=[{role:"user",content:selMsg.text}];
    (selMsg.replies||[]).forEach(r=>hist.push({role:r.isAI?"assistant":"user",content:r.text}));
    const aiText=await callAI(hist,AI_SYS);
    const newR={mod:"AI",text:aiText,time:Date.now(),isAI:true};
    const newReplies=[...(selMsg.replies||[]),newR];
    await db.updateMessage(selId,{status:"replied",replies:newReplies});
    setMsgs(prev=>prev.map(m=>m.id===selId?{...m,status:"replied",replies:newReplies}:m));
    setAiLoad(false);
  };

  // ── Member CRUD ──
  const addMember=async(form)=>{
    const type=form.courseType||"group";
    const newMb={id:`mb${Date.now()}`,code:genCode(type),...form,
      fee:parseInt(form.fee)||510,paid:false,avatar:mkAv(form.name),
      joinYear:parseInt(form.joinYear)||new Date().getFullYear(),
      paymentHistory:[],notes:[],paymentScreenshot:null,
      medicalConditions:form.medicalConditions||[]};
    const ok=await db.addMember(newMb);
    if(ok){
      setMembers(prev=>[newMb,...prev]);
      setShowMemberForm(false);setEditMember(null);
      showToast(`✅ ${newMb.name} ভর্তি! কোড: ${newMb.code}`,C.green);
      const tpl=templates[0];
      if(tpl){
        const msg=tpl.body.replace("{name}",newMb.name).replace("{code}",newMb.code)
          .replace("{course}",COURSE_TYPES.find(c=>c.id===type)?.name||"").replace("{fee}",newMb.fee);
        window.open(`https://wa.me/${newMb.phone.replace(/^0/,"880")}?text=${encodeURIComponent(msg)}`,"_blank");
      }
    } else showToast("❌ ভর্তি করা যায়নি",C.red);
  };

  const updateMember=async(id,changes)=>{
    await db.updateMember(id,changes);
    setMembers(prev=>prev.map(m=>m.id===id?{...m,...changes}:m));
    if(memberDetail?.id===id)setMemberDetail(prev=>({...prev,...changes}));
  };

  const deleteMember=async(id)=>{
    if(!window.confirm("সদস্যকে মুছবেন?"))return;
    await db.deleteMember(id);
    setMembers(prev=>prev.filter(m=>m.id!==id));
    showToast("🗑️ সদস্য মুছা হয়েছে",C.red);
  };

  // ── User CRUD ──
  const saveUser=async(form)=>{
    if(editUser){
      const changes={...form};
      if(!form.password)delete changes.password;
      await db.updateUser(editUser.id,changes);
      setUsers(prev=>prev.map(u=>u.id===editUser.id?{...u,...changes}:u));
    } else {
      const newU={...form,id:`u${Date.now()}`,
        av:form.name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(),
        avatar:mkAv(form.name),repliesCount:0,online:false};
      const ok=await db.addUser(newU);
      if(ok)setUsers(prev=>[...prev,newU]);
      else{showToast("❌ এই নম্বর আগেই আছে",C.red);return;}
    }
    setShowUserForm(false);setEditUser(null);
    showToast("✅ মডারেটর সেভ হয়েছে",C.green);
  };

  const deleteUser=async(id)=>{
    if(!window.confirm("মুছবেন?"))return;
    await db.deleteUser(id);
    setUsers(prev=>prev.filter(u=>u.id!==id));
    showToast("🗑️ মুছা হয়েছে",C.red);
  };

  // ── Expense ──
  const addExpense=async()=>{
    if(!expForm.amount||!expForm.category)return;
    const newExp={id:`e${Date.now()}`,...expForm,amount:parseInt(expForm.amount),date:Date.now(),addedBy:currentUser.id};
    await db.addExpense(newExp);
    setExpenses(prev=>[newExp,...prev]);
    setExpForm({category:expCats[0]||"",amount:"",note:""});
    setShowExpForm(false);
    showToast("✅ খরচ যোগ হয়েছে",C.green);
  };

  const addExpCat=async()=>{
    if(!newCat.trim())return;
    await db.addExpCat(newCat.trim());
    setExpCats(prev=>[...prev,newCat.trim()]);
    setNewCat("");
    showToast("✅ খাত যোগ হয়েছে",C.green);
  };

  // ── Template ──
  const addTemplate=async()=>{
    if(!tplForm.name||!tplForm.body)return;
    const newT={id:`t${Date.now()}`,...tplForm};
    await db.addTemplate(newT);
    setTemplates(prev=>[...prev,newT]);
    setTplForm({name:"",body:""});setShowTplForm(false);
    showToast("✅ টেমপ্লেট যোগ হয়েছে",C.green);
  };

  // ── CSV Download ──
  const downloadCSV=()=>{
    const rows=[["কোড","নাম","ফোন","জেলা","কোর্স","ফি","পেইড","মাস","মেডিকেল","ওজন","লক্ষ্য ওজন"]];
    members.forEach(m=>rows.push([m.code||"",m.name,m.phone,m.district,
      COURSE_TYPES.find(c=>c.id===m.courseType)?.name||"",m.fee,m.paid?"হ্যাঁ":"না",
      m.joinMonth,(m.medicalConditions||[]).join("|"),m.weight||"",m.targetWeight||""]));
    const csv=rows.map(r=>r.join(",")).join("\n");
    const a=document.createElement("a");
    a.href="data:text/csv;charset=utf-8,\uFEFF"+encodeURIComponent(csv);
    a.download=`members-${new Date().toLocaleDateString("bn-BD")}.csv`;
    a.click();
    showToast("⬇️ CSV ডাউনলোড হচ্ছে",C.accent);
  };

  const navItems=[
    {key:"inbox",  icon:"📥",label:"ইনবক্স",  badge:msgs.filter(m=>m.status==="pending").length,perm:"inbox"},
    {key:"members",icon:"🎓",label:"সদস্য",   badge:members.filter(m=>!m.paid).length,perm:"members"},
    {key:"finance",icon:"💰",label:"আর্থিক",  badge:null,perm:isAdmin?"always":"finance"},
    {key:"mods",   icon:"👥",label:"মডারেটর", badge:null,perm:"moderators"},
    {key:"stats",  icon:"📊",label:"রিপোর্ট", badge:null,perm:"stats"},
  ].filter(n=>isAdmin||hasPerm(n.perm));

  // ── LOGIN GATE ──
  if(!currentUser)return <LoginScreen onLogin={handleLogin}/>;

  const SC={pending:C.amber,active:C.accent,replied:C.green};

  return(
    <div style={{fontFamily:"'Inter',sans-serif",background:C.bg,color:C.text,
      minHeight:"100vh",display:"flex",flexDirection:"column",maxWidth:500,margin:"0 auto"}}>
      <style>{`*{box-sizing:border-box;margin:0;padding:0}
      ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1f2d45;border-radius:2px}
      textarea,input,select{font-family:inherit}select option{background:#111827}button:active{opacity:.82}`}</style>

      {toast&&<div style={{position:"fixed",top:12,left:"50%",transform:"translateX(-50%)",
        background:toast.color,color:"#fff",padding:"9px 18px",borderRadius:20,
        fontSize:13,fontWeight:600,zIndex:9999,whiteSpace:"nowrap",boxShadow:`0 4px 20px ${toast.color}66`}}>
        {toast.msg}</div>}

      {showUserForm&&<UserForm user={editUser} onClose={()=>{setShowUserForm(false);setEditUser(null);}} onSave={saveUser} isAdmin={isAdmin}/>}
      {showMemberForm&&<MemberForm member={editMember} onClose={()=>{setShowMemberForm(false);setEditMember(null);}} onSave={addMember} initPhone={selMsg?.phone||""} initName={selMsg?.sender||""}/>}
      {memberDetail&&<MemberDetail member={memberDetail} onClose={()=>setMemberDetail(null)} onUpdate={updateMember} templates={templates}/>}

      {/* HEADER */}
      <div style={{background:C.panel,borderBottom:`1px solid ${C.border}`,
        padding:"9px 13px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <span style={{fontSize:17}}>⚡</span>
          <span style={{fontWeight:800,fontSize:14}}>Inbox<span style={{color:C.accent}}>Hub</span>
            <span style={{fontSize:9,color:C.muted,marginLeft:2}}>PRO</span></span>
          {loading&&<span style={{fontSize:10,color:C.muted}}>লোড হচ্ছে...</span>}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          {isAdmin&&<Bdg c={C.amber} ch="👑 Admin" sm/>}
          <div style={{fontSize:11,color:C.muted}}>{currentUser.name.split(" ")[0]}</div>
          <button onClick={handleLogout}
            style={{background:C.red+"22",border:`1px solid ${C.red}33`,borderRadius:7,
              padding:"4px 8px",color:C.red,fontSize:11,cursor:"pointer"}}>লগআউট</button>
        </div>
      </div>

      {/* ════ INBOX ════ */}
      {tab==="inbox"&&(
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"7px 10px",background:C.panel,borderBottom:`1px solid ${C.border}`,display:"flex",gap:5,overflowX:"auto"}}>
            <button onClick={()=>{setFilterPersonal(false);setFilterPl("all");}}
              style={{flexShrink:0,padding:"4px 9px",borderRadius:14,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,
                background:!filterPersonal&&filterPl==="all"?C.accent+"33":"transparent",color:!filterPersonal&&filterPl==="all"?C.accent:C.muted}}>
              🌐 সব <span style={{opacity:.6,fontSize:9}}>{msgs.length}</span>
            </button>
            {hasPerm("personal_inbox")&&(
              <button onClick={()=>setFilterPersonal(true)}
                style={{flexShrink:0,padding:"4px 9px",borderRadius:14,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,
                  background:filterPersonal?C.purple+"33":"transparent",color:filterPersonal?C.purple:C.muted}}>
                👤 পার্সোনাল <span style={{opacity:.6,fontSize:9}}>{msgs.filter(m=>m.isPersonal).length}</span>
              </button>
            )}
            {Object.entries(PLATFORMS).map(([k,p])=>(
              <button key={k} onClick={()=>{setFilterPersonal(false);setFilterPl(k);}}
                style={{flexShrink:0,padding:"4px 9px",borderRadius:14,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,
                  background:!filterPersonal&&filterPl===k?p.color+"33":"transparent",color:!filterPersonal&&filterPl===k?p.color:C.muted}}>
                {p.icon} {p.label} <span style={{opacity:.6,fontSize:9}}>{msgs.filter(m=>m.pl===k).length}</span>
              </button>
            ))}
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"6px 10px"}}>
            {msgs.length===0&&!loading&&<div style={{textAlign:"center",color:C.muted,padding:40,fontSize:13}}>এখনো কোনো বার্তা নেই</div>}
            {visibleMsgs.map(msg=>{
              const p=PLATFORMS[msg.pl||msg.platform]||PLATFORMS.whatsapp;
              return(
                <div key={msg.id} onClick={()=>{setSelId(msg.id);setTab("chat");}}
                  style={{background:C.panel,border:`1px solid ${C.border}`,
                    borderLeft:`3px solid ${SC[msg.status]||C.muted}`,
                    borderRadius:11,padding:"10px 12px",marginBottom:6,cursor:"pointer"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                    <Av src={msg.avatar} name={msg.sender} color={p.color} size={36}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between"}}>
                        <span style={{fontWeight:700,fontSize:13}}>{msg.sender}</span>
                        <span style={{fontSize:10,color:C.muted}}>{timeAgo(msg.time)}</span>
                      </div>
                      <div style={{fontSize:12,color:C.muted,marginTop:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{msg.text}</div>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    <Bdg c={p.color} ch={`${p.icon} ${p.label}`} sm/>
                    {msg.isPersonal&&<Bdg c={C.purple} ch="👤 পার্সোনাল" sm/>}
                    <Bdg c={SC[msg.status]||C.muted} ch={msg.status==="pending"?"⏳ অপেক্ষমাণ":msg.status==="replied"?"✅ উত্তর দেওয়া":"🔄 চলমান"} sm/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ════ CHAT ════ */}
      {tab==="chat"&&selMsg&&(()=>{
        const cur=msgs.find(m=>m.id===selId);
        const p=PLATFORMS[cur.pl||cur.platform]||PLATFORMS.whatsapp;
        return(
          <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
            <div style={{background:C.panel,padding:"9px 13px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:9}}>
              <button onClick={()=>setTab("inbox")} style={{background:"none",border:"none",color:C.accent,fontSize:20,cursor:"pointer"}}>←</button>
              <Av src={cur.avatar} name={cur.sender} color={p.color} size={38}/>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14}}>{cur.sender}</div>
                <div style={{fontSize:10,color:C.muted}}>{cur.phone} · {p.label}</div>
              </div>
              {hasPerm("member_add")&&(
                <button onClick={()=>setShowMemberForm(true)}
                  style={{background:C.green+"22",border:`1px solid ${C.green}33`,borderRadius:7,padding:"5px 8px",cursor:"pointer",color:C.green}}>🎓 ভর্তি</button>
              )}
            </div>
            <div style={{background:C.panel2,padding:"5px 12px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:7}}>
              {hasPerm("ai_reply")&&(
                <button onClick={()=>setMsgs(prev=>prev.map(m=>m.id===selId?{...m,aiMode:!m.aiMode}:m))}
                  style={{padding:"3px 9px",borderRadius:9,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                    background:cur.aiMode?C.teal:C.panel,color:cur.aiMode?"#fff":C.muted}}>
                  🤖 AI {cur.aiMode?"চালু":"বন্ধ"}
                </button>
              )}
              <select value={cur.assigned||""} onChange={async e=>{
                const v=e.target.value||null;
                await db.updateMessage(selId,{assigned:v,status:"active"});
                setMsgs(prev=>prev.map(m=>m.id===selId?{...m,assigned:v,status:"active"}:m));
              }} style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:11,padding:"4px 7px",outline:"none",flex:1}}>
                <option value="">— অ্যাসাইন করুন —</option>
                {users.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:"12px 12px"}}>
              <div style={{display:"flex",gap:8,marginBottom:11,alignItems:"flex-end"}}>
                <Av src={cur.avatar} name={cur.sender} color={p.color} size={26}/>
                <div>
                  <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:"14px 14px 14px 3px",padding:"9px 12px",fontSize:13,lineHeight:1.6,maxWidth:250}}>{cur.text}</div>
                  <div style={{fontSize:9,color:C.muted,marginTop:2}}>{timeAgo(cur.time)} আগে</div>
                </div>
              </div>
              {(cur.replies||[]).map((r,i)=>{
                const mod=users.find(u=>u.id===r.mod);
                return(
                  <div key={i} style={{display:"flex",flexDirection:"row-reverse",gap:8,marginBottom:11,alignItems:"flex-end"}}>
                    <div style={{width:26,height:26,borderRadius:"50%",flexShrink:0,
                      background:r.isAI?C.teal+"33":(mod?.color||"#888")+"33",
                      border:`2px solid ${r.isAI?C.teal:mod?.color||"#888"}`,
                      display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,
                      color:r.isAI?C.teal:mod?.color}}>
                      {r.isAI?"🤖":(mod?.av||r.modName?.slice(0,2)||"?")}
                    </div>
                    <div>
                      <div style={{background:r.isAI?C.teal:C.accent,borderRadius:"14px 14px 3px 14px",padding:"9px 12px",fontSize:13,lineHeight:1.6,maxWidth:250,whiteSpace:"pre-wrap"}}>{r.text}</div>
                      <div style={{fontSize:9,color:C.muted,marginTop:2,textAlign:"right"}}>{r.isAI?"🤖 AI":(mod?.name||r.modName)} · {timeAgo(r.time)} আগে</div>
                    </div>
                  </div>
                );
              })}
              {aiLoad&&<div style={{display:"flex",justifyContent:"flex-end",marginBottom:10}}><div style={{background:C.teal,borderRadius:"14px 14px 3px 14px",padding:"9px 12px",fontSize:13}}>🤖 লিখছে...</div></div>}
              <div ref={chatEndRef}/>
            </div>
            <div style={{padding:"8px 11px",borderTop:`1px solid ${C.border}`,background:C.panel}}>
              {cur.aiMode&&hasPerm("ai_reply")&&(
                <Btn ch={aiLoad?"🤖 লিখছে...":"🤖 AI রিপ্লাই"} onClick={sendAIReply} disabled={aiLoad} color={C.teal} full st={{marginBottom:6}}/>
              )}
              {hasPerm("reply")&&(
                <div style={{display:"flex",gap:6,alignItems:"flex-end"}}>
                  <Av src={null} name={currentUser.name} color={currentUser.color||C.accent} size={26}/>
                  <textarea value={reply} onChange={e=>setReply(e.target.value)}
                    onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendReply();}}}
                    placeholder={`${currentUser.name.split(" ")[0]} হিসেবে রিপ্লাই...`} rows={1}
                    style={{flex:1,background:C.panel2,border:`1px solid ${C.border}`,borderRadius:9,padding:"7px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,minHeight:34,maxHeight:80}}/>
                  <Btn ch="↩" onClick={sendReply} disabled={!reply.trim()} sm/>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ════ MEMBERS ════ */}
      {tab==="members"&&hasPerm("members")&&(
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"9px 11px",background:C.panel,borderBottom:`1px solid ${C.border}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
              <span style={{fontWeight:700,fontSize:13}}>🎓 সদস্য তালিকা <span style={{fontSize:10,color:C.muted,fontWeight:400}}>({filteredMembers.length}/{members.length})</span></span>
              <div style={{display:"flex",gap:5}}>
                {isAdmin&&<Btn ch="⬇️ CSV" onClick={downloadCSV} color={C.purple} sm/>}
                {hasPerm("member_add")&&<Btn ch="+ ভর্তি" onClick={()=>{setEditMember(null);setShowMemberForm(true);}} color={C.green} sm/>}
              </div>
            </div>
            <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:7}}>
              {[{l:`গ্রুপ: ${members.filter(m=>m.courseType==="group").length}`,c:C.accent},
                {l:`কোর্স: ${members.filter(m=>m.courseType==="course").length}`,c:C.purple},
                {l:`পার্সোনাল: ${members.filter(m=>m.courseType==="personal").length}`,c:C.green},
                {l:`বকেয়া: ${members.filter(m=>!m.paid).length}`,c:C.red}
              ].map((i,x)=><Bdg key={x} c={i.c} ch={i.l} sm/>)}
            </div>
            <Inp value={mSearch} onChange={e=>setMSearch(e.target.value)} placeholder="🔍 নাম, ফোন বা কোড..." style={{marginBottom:7}}/>
            <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
              {[
                {v:mFilterType,set:setMFilterType,opts:[["all","সব ধরন"],["group","👥 গ্রুপ"],["course","📚 কোর্স"],["personal","👤 পার্সোনাল"]]},
                {v:mFilterDist,set:setMFilterDist,opts:[["all","সব জেলা"],...BD_DISTRICTS.map(d=>[d,d])]},
                {v:mFilterMonth,set:setMFilterMonth,opts:[["all","সব মাস"],...MONTHS_BN.map(m=>[m,m])]},
                {v:mFilterPaid,set:setMFilterPaid,opts:[["all","সব"],["paid","✅ পেইড"],["unpaid","❌ বকেয়া"]]},
              ].map((f,i)=>(
                <select key={i} value={f.v} onChange={e=>f.set(e.target.value)}
                  style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"4px 6px",outline:"none"}}>
                  {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
              ))}
            </div>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"6px 10px"}}>
            {members.length===0&&!loading&&<div style={{textAlign:"center",color:C.muted,padding:40,fontSize:13}}>এখনো কোনো সদস্য নেই। "+ ভর্তি" বাটনে চাপুন।</div>}
            {filteredMembers.map(mb=>{
              const ct=COURSE_TYPES.find(c=>c.id===mb.courseType)||COURSE_TYPES[0];
              return(
                <div key={mb.id} style={{background:C.panel,border:`1px solid ${C.border}`,
                  borderLeft:`3px solid ${mb.paid?C.green:C.red}`,borderRadius:11,padding:"10px 12px",marginBottom:6}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}} onClick={()=>setMemberDetail(mb)}>
                    <Av src={mb.avatar} name={mb.name} color={ct.color} size={38}/>
                    <div style={{flex:1,minWidth:0,cursor:"pointer"}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontWeight:700,fontSize:13}}>{mb.name}</span>
                        <span style={{fontWeight:800,color:mb.paid?C.green:C.red,fontSize:13}}>৳{mb.fee}</span>
                      </div>
                      <div style={{fontSize:10,color:C.muted}}>{mb.phone}</div>
                      <div style={{fontFamily:"monospace",fontSize:9,color:ct.color,background:ct.color+"18",borderRadius:4,padding:"1px 5px",display:"inline-block",marginTop:1}}>{mb.code}</div>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:4,flexWrap:"wrap",alignItems:"center"}}>
                    <Bdg c={ct.color} ch={`${ct.icon} ${ct.name}`} sm/>
                    <Bdg c={C.purple} ch={`${mb.joinMonth}`} sm/>
                    <Bdg c={C.muted} ch={`📍${mb.district}`} sm/>
                    <Bdg c={mb.paid?C.green:C.red} ch={mb.paid?"✅ পেইড":"❌ বকেয়া"} sm/>
                    {(mb.medicalConditions||[]).length>0&&<Bdg c={C.red} ch={`🏥${mb.medicalConditions[0]}`} sm/>}
                    {hasPerm("member_edit")&&(
                      <div style={{marginLeft:"auto",display:"flex",gap:4}}>
                        <button onClick={()=>updateMember(mb.id,{paid:!mb.paid})}
                          style={{background:(mb.paid?C.red:C.green)+"22",border:`1px solid ${(mb.paid?C.red:C.green)}33`,borderRadius:6,padding:"2px 7px",cursor:"pointer",fontSize:10,color:mb.paid?C.red:C.green}}>
                          {mb.paid?"আনপেইড":"পেইড"}
                        </button>
                        <button onClick={()=>deleteMember(mb.id)}
                          style={{background:C.red+"11",border:`1px solid ${C.red}22`,borderRadius:6,padding:"2px 6px",cursor:"pointer",fontSize:10,color:C.red}}>🗑️</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ════ FINANCE ════ */}
      {tab==="finance"&&(isAdmin||hasPerm("finance")||hasPerm("expense"))&&(
        <div style={{flex:1,overflowY:"auto",padding:"11px"}}>
          <div style={{fontWeight:700,fontSize:13,marginBottom:9}}>💰 আর্থিক হিসাব</div>
          {isAdmin&&(
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:11}}>
              {[{l:"মোট আয়",v:`৳${totalRev.toLocaleString()}`,c:C.green},
                {l:"মোট খরচ",v:`৳${totalExp.toLocaleString()}`,c:C.red},
                {l:"নিট মুনাফা",v:`৳${(totalRev-totalExp).toLocaleString()}`,c:(totalRev-totalExp)>=0?C.green:C.red}
              ].map((i,x)=>(
                <div key={x} style={{background:C.panel,border:`1px solid ${i.c}33`,borderRadius:11,padding:"12px 9px",textAlign:"center"}}>
                  <div style={{fontSize:9,color:C.muted,marginBottom:3}}>{i.l}</div>
                  <div style={{fontSize:14,fontWeight:800,color:i.c}}>{i.v}</div>
                </div>
              ))}
            </div>
          )}
          {/* Expense */}
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:13,marginBottom:11}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
              <span style={{fontWeight:600,fontSize:12}}>💸 খরচের হিসাব</span>
              {isAdmin&&<Btn ch="+ খরচ" onClick={()=>setShowExpForm(!showExpForm)} color={C.red} sm/>}
            </div>
            {showExpForm&&isAdmin&&(
              <div style={{background:C.panel2,borderRadius:9,padding:10,marginBottom:9}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
                  <div>
                    <FL ch="খাত"/>
                    <Sel value={expForm.category||expCats[0]} onChange={e=>setExpForm({...expForm,category:e.target.value})}>
                      {expCats.map(c=><option key={c}>{c}</option>)}
                    </Sel>
                  </div>
                  <div><FL ch="পরিমাণ (৳)"/><Inp value={expForm.amount} onChange={e=>setExpForm({...expForm,amount:e.target.value})} type="number"/></div>
                </div>
                <Inp value={expForm.note} onChange={e=>setExpForm({...expForm,note:e.target.value})} placeholder="নোট" style={{marginBottom:6}}/>
                <div style={{display:"flex",gap:5,marginBottom:6}}>
                  <Inp value={newCat} onChange={e=>setNewCat(e.target.value)} placeholder="নতুন খাত যোগ করুন"/>
                  <Btn ch="+" onClick={addExpCat} color={C.accent} sm/>
                </div>
                <div style={{display:"flex",gap:5}}>
                  <Btn ch="বাতিল" onClick={()=>setShowExpForm(false)} color={C.muted} style={{flex:1}}/>
                  <Btn ch="✅ যোগ" onClick={addExpense} disabled={!expForm.amount} color={C.red} style={{flex:1}}/>
                </div>
              </div>
            )}
            {expenses.length===0&&<div style={{textAlign:"center",color:C.muted,fontSize:12,padding:16}}>কোনো খরচ নেই</div>}
            {expenses.map(e=>(
              <div key={e.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
                <div>
                  <div style={{fontSize:12,fontWeight:600}}>{e.category}</div>
                  {e.note&&<div style={{fontSize:10,color:C.muted}}>{e.note}</div>}
                  <div style={{fontSize:9,color:C.muted}}>{fmtDate(e.date)}</div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:7}}>
                  <div style={{fontWeight:800,color:C.red,fontSize:13}}>৳{Number(e.amount).toLocaleString()}</div>
                  {isAdmin&&<button onClick={async()=>{await db.deleteExpense(e.id);setExpenses(prev=>prev.filter(x=>x.id!==e.id));}}
                    style={{background:"none",border:"none",color:C.muted,cursor:"pointer",fontSize:13}}>🗑️</button>}
                </div>
              </div>
            ))}
          </div>
          {/* WA Templates */}
          {isAdmin&&(
            <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:13}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
                <span style={{fontWeight:600,fontSize:12}}>💬 WhatsApp টেমপ্লেট</span>
                <Btn ch="+ টেমপ্লেট" onClick={()=>setShowTplForm(!showTplForm)} color={C.accent} sm/>
              </div>
              {showTplForm&&(
                <div style={{background:C.panel2,borderRadius:9,padding:10,marginBottom:9}}>
                  <FL ch="নাম"/>
                  <Inp value={tplForm.name} onChange={e=>setTplForm({...tplForm,name:e.target.value})} placeholder="টেমপ্লেটের নাম" style={{marginBottom:6}}/>
                  <FL ch="বার্তা ({name} {code} {course} {fee} {month} ব্যবহার করুন)"/>
                  <textarea value={tplForm.body} onChange={e=>setTplForm({...tplForm,body:e.target.value})} rows={4}
                    style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,marginBottom:6}}/>
                  <div style={{display:"flex",gap:5}}>
                    <Btn ch="বাতিল" onClick={()=>setShowTplForm(false)} color={C.muted} style={{flex:1}}/>
                    <Btn ch="✅ সেভ" onClick={addTemplate} disabled={!tplForm.name||!tplForm.body} color={C.accent} style={{flex:1}}/>
                  </div>
                </div>
              )}
              {templates.map(t=>(
                <div key={t.id} style={{padding:"8px 0",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:600,color:C.accent}}>{t.name}</div>
                    <div style={{fontSize:10,color:C.muted,lineHeight:1.5,marginTop:2,whiteSpace:"pre-wrap"}}>{t.body.slice(0,80)}{t.body.length>80?"...":""}</div>
                  </div>
                  <button onClick={async()=>{await db.deleteTemplate(t.id);setTemplates(prev=>prev.filter(x=>x.id!==t.id));}}
                    style={{background:"none",border:"none",color:C.muted,cursor:"pointer",fontSize:13,flexShrink:0}}>🗑️</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════ MODERATORS ════ */}
      {tab==="mods"&&(isAdmin||hasPerm("moderators"))&&(
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"9px 12px",background:C.panel,borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontWeight:700,fontSize:13}}>👥 মডারেটর ম্যানেজমেন্ট</span>
            {isAdmin&&<Btn ch="+ যোগ করুন" onClick={()=>{setEditUser(null);setShowUserForm(true);}} color={C.accent} sm/>}
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"8px 11px"}}>
            {users.length===0&&<div style={{textAlign:"center",color:C.muted,padding:30,fontSize:13}}>কোনো মডারেটর নেই</div>}
            {users.map(u=>{
              const rc=u.repliesCount||0;
              return(
                <div key={u.id} style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:"12px 13px",marginBottom:7}}>
                  <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:7}}>
                    <Av src={u.avatar} name={u.name} color={u.color||C.accent} size={44}/>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:6}}>
                        {u.name}
                        <div style={{width:7,height:7,borderRadius:"50%",background:u.online?C.green:C.border}}/>
                        {u.role==="admin"&&<Bdg c={C.amber} ch="👑 Admin" sm/>}
                      </div>
                      <div style={{fontSize:11,color:C.muted}}>{u.phone}</div>
                      {u.note&&<div style={{fontSize:10,color:C.muted,fontStyle:"italic"}}>{u.note}</div>}
                    </div>
                    <div style={{textAlign:"center"}}>
                      <div style={{fontSize:22,fontWeight:800,color:u.color||C.accent}}>{rc}</div>
                      <div style={{fontSize:9,color:C.muted}}>রিপ্লাই</div>
                    </div>
                  </div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:7}}>
                    {u.role==="admin"?<Bdg c={C.amber} ch="✅ সব পারমিশন" sm/>:
                      ALL_PERMS.filter(p=>u.permissions?.includes(p.id)).slice(0,5).map(p=>(
                        <Bdg key={p.id} c={C.accent} ch={p.label} sm/>
                      ))}
                    {u.role!=="admin"&&(u.permissions||[]).length>5&&<Bdg c={C.muted} ch={`+${(u.permissions||[]).length-5}`} sm/>}
                  </div>
                  {isAdmin&&u.role!=="admin"&&(
                    <div style={{display:"flex",gap:5}}>
                      <Btn ch="✏️ এডিট" onClick={()=>{setEditUser(u);setShowUserForm(true);}} color={C.accent} sm st={{flex:1}}/>
                      <Btn ch="🗑️ মুছুন" onClick={()=>deleteUser(u.id)} color={C.red} sm st={{flex:1}}/>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ════ STATS ════ */}
      {tab==="stats"&&hasPerm("stats")&&(
        <div style={{flex:1,overflowY:"auto",padding:"11px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
            <span style={{fontWeight:700,fontSize:13}}>📊 পরিসংখ্যান</span>
            <div style={{display:"flex",gap:5}}>
              {["week","month","year"].map(p=>(
                <button key={p} onClick={()=>setStatsPeriod(p)}
                  style={{padding:"3px 8px",borderRadius:8,border:"none",cursor:"pointer",fontSize:10,
                    background:statsPeriod===p?C.accent:C.panel,color:statsPeriod===p?"#fff":C.muted}}>
                  {p==="week"?"সপ্তাহ":p==="month"?"মাস":"বছর"}
                </button>
              ))}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:11}}>
            {[{ic:"📥",l:"মোট বার্তা",v:msgs.length,c:C.accent},
              {ic:"🎓",l:"মোট সদস্য",v:members.length,c:C.purple},
              {ic:"✅",l:"পেইড",v:members.filter(m=>m.paid).length,c:C.green},
              {ic:"❌",l:"বকেয়া",v:members.filter(m=>!m.paid).length,c:C.red},
              {ic:"💰",l:"মোট আয়",v:`৳${totalRev.toLocaleString()}`,c:C.green},
              {ic:"💸",l:"মোট খরচ",v:`৳${totalExp.toLocaleString()}`,c:C.red},
            ].map((i,x)=>(
              <div key={x} style={{background:C.panel,border:`1px solid ${i.c}33`,borderRadius:11,padding:"12px 10px",textAlign:"center"}}>
                <div style={{fontSize:20,marginBottom:4}}>{i.ic}</div>
                <div style={{fontSize:typeof i.v==="string"?14:24,fontWeight:800,color:i.c}}>{i.v}</div>
                <div style={{fontSize:9,color:C.muted,marginTop:2}}>{i.l}</div>
              </div>
            ))}
          </div>
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12,marginBottom:10}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>কোর্স বিশ্লেষণ</div>
            {COURSE_TYPES.map(ct=>{
              const cnt=members.filter(m=>m.courseType===ct.id).length;
              const pct=Math.round((cnt/Math.max(members.length,1))*100);
              return(<div key={ct.id} style={{marginBottom:9}}>
                <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
                  <span>{ct.icon} {ct.name}</span><span style={{color:ct.color,fontWeight:700}}>{cnt} জন · {pct}%</span>
                </div>
                <div style={{height:5,background:C.panel2,borderRadius:3}}>
                  <div style={{height:"100%",width:`${pct}%`,background:ct.color,borderRadius:3}}/>
                </div>
              </div>);
            })}
          </div>
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12,marginBottom:10}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>📍 জেলা ভিত্তিক</div>
            {[...new Set(members.map(m=>m.district))].filter(Boolean).map(d=>{
              const cnt=members.filter(m=>m.district===d).length;
              return(<div key={d} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
                <span style={{fontSize:11}}>📍 {d}</span><Bdg c={C.accent} ch={`${cnt} জন`} sm/>
              </div>);
            })}
          </div>
          {isAdmin&&hasPerm("download")&&(
            <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12}}>
              <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>⬇️ রিপোর্ট ডাউনলোড</div>
              <Btn ch="📊 সদস্য তালিকা CSV ডাউনলোড" onClick={downloadCSV} color={C.purple} full/>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM NAV */}
      <div style={{background:C.panel,borderTop:`1px solid ${C.border}`,display:"flex",position:"sticky",bottom:0,zIndex:40}}>
        {navItems.map(item=>(
          <button key={item.key} onClick={()=>setTab(item.key)}
            style={{flex:1,padding:"8px 2px",background:"none",border:"none",cursor:"pointer",
              display:"flex",flexDirection:"column",alignItems:"center",gap:2,position:"relative"}}>
            <span style={{fontSize:16}}>{item.icon}</span>
            <span style={{fontSize:9,fontWeight:600,color:tab===item.key?C.accent:C.muted}}>{item.label}</span>
            {item.badge>0&&<span style={{position:"absolute",top:4,right:"18%",background:C.red,color:"#fff",
              borderRadius:8,padding:"0 4px",fontSize:8,fontWeight:700,minWidth:13,textAlign:"center"}}>{item.badge}</span>}
            {tab===item.key&&<div style={{position:"absolute",bottom:0,left:"15%",right:"15%",height:2,background:C.accent,borderRadius:2}}/>}
          </button>
        ))}
      </div>
    </div>
  );
}

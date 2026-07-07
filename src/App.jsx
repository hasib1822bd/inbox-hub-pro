import { useState, useRef, useEffect } from "react";

// ═══════════════════════════════════════
//  COLORS
// ═══════════════════════════════════════
const C = {
  bg:"#0A0F1E", panel:"#111827", panel2:"#1a2235", border:"#1f2d45",
  accent:"#4F6EF7", text:"#EDF0F7", muted:"#6B7A99",
  green:"#10B981", amber:"#F59E0B", red:"#EF4444", pink:"#EC4899",
  teal:"#14B8A6", purple:"#8B5CF6", orange:"#F97316",
};

// ═══════════════════════════════════════
//  PERMISSIONS
// ═══════════════════════════════════════
const ALL_PERMISSIONS = [
  {id:"inbox",       label:"ইনবক্স দেখা",           group:"বার্তা"},
  {id:"reply",       label:"রিপ্লাই করা",            group:"বার্তা"},
  {id:"ai_reply",    label:"AI রিপ্লাই ব্যবহার",     group:"বার্তা"},
  {id:"personal_inbox",label:"পার্সোনাল ক্লায়েন্ট ইনবক্স",group:"বার্তা"},
  {id:"members",     label:"সদস্য দেখা",             group:"সদস্য"},
  {id:"member_add",  label:"সদস্য যোগ করা",          group:"সদস্য"},
  {id:"member_edit", label:"সদস্য এডিট করা",         group:"সদস্য"},
  {id:"member_delete",label:"সদস্য মুছা",            group:"সদস্য"},
  {id:"payment_view",label:"পেমেন্ট দেখা",           group:"আর্থিক"},
  {id:"payment_edit",label:"পেমেন্ট এডিট",           group:"আর্থিক"},
  {id:"finance",     label:"সম্পূর্ণ আর্থিক হিসাব",  group:"আর্থিক"},
  {id:"expense",     label:"খরচ যোগ/দেখা",           group:"আর্থিক"},
  {id:"stats",       label:"পরিসংখ্যান দেখা",         group:"রিপোর্ট"},
  {id:"download",    label:"রিপোর্ট ডাউনলোড",        group:"রিপোর্ট"},
  {id:"moderators",  label:"মডারেটর ম্যানেজ",        group:"সেটিংস"},
  {id:"whatsapp_template",label:"WhatsApp টেমপ্লেট", group:"সেটিংস"},
];

const ADMIN_PERMS = ALL_PERMISSIONS.map(p=>p.id);

// ═══════════════════════════════════════
//  INITIAL DATA
// ═══════════════════════════════════════
const mkAv = n => `https://api.dicebear.com/7.x/thumbs/svg?seed=${encodeURIComponent(n)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc`;

const NOW = Date.now();
const MIN = 60000;

const INIT_MODS = [
  {id:"admin", name:"Admin (আপনি)", phone:"01700000000", email:"admin@diet.com",
   av:"AD", color:"#F59E0B", online:true, role:"admin",
   permissions:ADMIN_PERMS, avatar:mkAv("admin"),
   joinDate:"২০২৪-০১-০১", repliesCount:0, note:"সিস্টেম অ্যাডমিন"},
  {id:"mod1",  name:"Rahim Uddin",   phone:"01711111111", email:"rahim@diet.com",
   av:"RU", color:"#4F6EF7", online:true, role:"moderator",
   permissions:["inbox","reply","members","member_add","member_edit","stats"],
   avatar:mkAv("rahim"), joinDate:"২০২৪-০৩-১৫", repliesCount:24, note:"সিনিয়র মডারেটর"},
  {id:"mod2",  name:"Fatema Khanam", phone:"01722222222", email:"fatema@diet.com",
   av:"FK", color:"#EC4899", online:true, role:"moderator",
   permissions:["inbox","reply","ai_reply","members","member_add"],
   avatar:mkAv("fatema"), joinDate:"২০২৪-০৫-২০", repliesCount:18, note:""},
  {id:"mod3",  name:"Karim Hossain", phone:"01733333333", email:"karim@diet.com",
   av:"KH", color:"#10B981", online:false, role:"moderator",
   permissions:["inbox","reply","members"],
   avatar:mkAv("karim"), joinDate:"২০২৪-০৭-১০", repliesCount:9, note:""},
];

const BD_DISTRICTS = ["ঢাকা","চট্টগ্রাম","সিলেট","রাজশাহী","খুলনা","বরিশাল","রংপুর","ময়মনসিংহ","কুমিল্লা","গাজীপুর","নারায়ণগঞ্জ","ফেনী","কক্সবাজার","বগুড়া","যশোর","পটুয়াখালী","হবিগঞ্জ","দিনাজপুর"];
const MONTHS_BN = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
const COURSE_TYPES = [
  {id:"group",    name:"স্পেশাল গ্রুপ", icon:"👥", color:"#4F6EF7", fee:510},
  {id:"course",   name:"কোর্স",          icon:"📚", color:"#8B5CF6", fee:510},
  {id:"personal", name:"পার্সোনাল",      icon:"👤", color:"#10B981", fee:null},
];
const MEDICAL_CONDITIONS = ["PCOD","PCOS","ডায়াবেটিস","থাইরয়েড","উচ্চ রক্তচাপ","হৃদরোগ","হাঁটু সমস্যা","কোমর ব্যথা","হরমোন সমস্যা","কিডনি সমস্যা","অন্যান্য"];

let _codeSeq = 8;
const genCode = t => { _codeSeq++; return `${t==="group"?"SG":t==="course"?"CR":"PC"}-${String(_codeSeq).padStart(4,"0")}`; };

const INIT_MEMBERS = [
  {id:"mb1",code:"SG-0001",name:"Sadia Islam",   phone:"01722000002",district:"ঢাকা",  area:"মিরপুর",
   gender:"মহিলা",age:28,courseType:"group",  fee:510,paid:true, joinMonth:"জুলাই",joinYear:2026,
   platform:"facebook",avatar:mkAv("sadia"),  note:"নিয়মিত সদস্য",
   weight:72, targetWeight:60, height:160, medicalConditions:["PCOS"],
   bloodGroup:"A+", activityLevel:"মাঝারি", dietGoal:"ওজন কমানো",
   paymentScreenshot:null, paymentHistory:[{amount:510,date:NOW-5*MIN,month:"জুলাই",note:""}],
   notes:[{text:"প্রথম সপ্তাহে ভালো প্রগ্রেস",time:NOW-10*MIN,photo:null}]},
  {id:"mb2",code:"PC-0001",name:"Rakib Hassan",  phone:"01833000003",district:"চট্টগ্রাম",area:"হালিশহর",
   gender:"পুরুষ",age:34,courseType:"personal",fee:3500,paid:true,joinMonth:"জুলাই",joinYear:2026,
   platform:"instagram",avatar:mkAv("rakib"), note:"পার্সোনাল ক্লায়েন্ট",
   weight:95, targetWeight:80, height:175, medicalConditions:["ডায়াবেটিস","উচ্চ রক্তচাপ"],
   bloodGroup:"O+", activityLevel:"কম", dietGoal:"ওজন কমানো ও সুগার নিয়ন্ত্রণ",
   paymentScreenshot:null, paymentHistory:[{amount:3500,date:NOW-8*MIN,month:"জুলাই",note:""}],
   notes:[]},
  {id:"mb3",code:"CR-0001",name:"Parveen Sultana",phone:"01888000008",district:"সিলেট",area:"আম্বরখানা",
   gender:"মহিলা",age:31,courseType:"course",  fee:510,paid:false,joinMonth:"জুন",joinYear:2026,
   platform:"whatsapp",avatar:mkAv("parveen"),note:"বকেয়া আছে",
   weight:68, targetWeight:58, height:155, medicalConditions:["থাইরয়েড"],
   bloodGroup:"B+", activityLevel:"কম", dietGoal:"ওজন কমানো",
   paymentScreenshot:null, paymentHistory:[], notes:[]},
  {id:"mb4",code:"SG-0002",name:"Nasrin Begum",  phone:"01511000012",district:"ঢাকা", area:"মোহাম্মদপুর",
   gender:"মহিলা",age:36,courseType:"group",  fee:510,paid:false,joinMonth:"মে",joinYear:2026,
   platform:"whatsapp",avatar:mkAv("nasrin"), note:"",
   weight:80, targetWeight:65, height:158, medicalConditions:["PCOD","হরমোন সমস্যা"],
   bloodGroup:"AB+", activityLevel:"মাঝারি", dietGoal:"PCOD ম্যানেজমেন্ট",
   paymentScreenshot:null, paymentHistory:[], notes:[]},
];

const INIT_MSGS = [
  {id:"m1",pl:"whatsapp",  type:"message",sender:"Arafat Khan",  phone:"01711000001",isPersonal:false,
   avatar:mkAv("arafat"),text:"সেন্টার কোচিংয়ের খরচ কত?",time:NOW-2*MIN,status:"pending",assigned:null,replies:[],aiMode:false},
  {id:"m2",pl:"facebook",  type:"comment",sender:"Sadia Islam",  phone:"01722000002",isPersonal:false,
   avatar:mkAv("sadia"), text:"গ্রুপ কোর্সে কী কী সুবিধা পাব?",time:NOW-5*MIN,status:"replied",assigned:"mod1",
   replies:[{mod:"mod1",text:"গ্রুপে সপ্তাহে ৩টি সেশন, ডায়েট চার্ট পাবেন।",time:NOW-3*MIN,isAI:false}],aiMode:false},
  {id:"m3",pl:"whatsapp",  type:"message",sender:"Rakib Hassan", phone:"01833000003",isPersonal:true,
   avatar:mkAv("rakib"), text:"আমার সুগার লেভেল নিয়ে পরামর্শ দরকার।",time:NOW-8*MIN,status:"active",assigned:"admin",replies:[],aiMode:false},
  {id:"m4",pl:"instagram", type:"comment",sender:"Mitu Akter",   phone:"01944000004",isPersonal:false,
   avatar:mkAv("mitu"),  text:"কোর্স কতদিনের?",time:NOW-12*MIN,status:"pending",assigned:null,replies:[],aiMode:false},
];

const INIT_EXPENSES = [
  {id:"e1",category:"অফিস ভাড়া",   amount:15000,date:NOW-3*MIN,  note:"জুলাই মাসের ভাড়া",addedBy:"admin"},
  {id:"e2",category:"মার্কেটিং",    amount:5000, date:NOW-10*MIN, note:"Facebook বিজ্ঞাপন",addedBy:"admin"},
  {id:"e3",category:"বেতন",         amount:20000,date:NOW-20*MIN, note:"মডারেটর বেতন",addedBy:"admin"},
  {id:"e4",category:"সফটওয়্যার",   amount:2000, date:NOW-30*MIN, note:"টুলস সাবস্ক্রিপশন",addedBy:"admin"},
];

const INIT_EXP_CATS = ["অফিস ভাড়া","মার্কেটিং","বেতন","সফটওয়্যার","ইন্টারনেট","অন্যান্য"];

const WA_TEMPLATES = [
  {id:"t1",name:"ভর্তি নিশ্চিতকরণ",body:"প্রিয় {name},\nআপনার কোড: {code}\nকোর্স: {course}\nফি: ৳{fee}\nস্বাগতম! 🎉"},
  {id:"t2",name:"পেমেন্ট রিমাইন্ডার",body:"প্রিয় {name},\n{month} মাসের ফি ৳{fee} এখনো বাকি আছে।\nbKash: 01XXXXXXXXX\nধন্যবাদ 🙏"},
  {id:"t3",name:"পেমেন্ট প্রাপ্তি",body:"প্রিয় {name},\n{month} মাসের ৳{amount} পেয়েছি। ধন্যবাদ! ✅"},
];

// ═══════════════════════════════════════
//  MINI COMPONENTS
// ═══════════════════════════════════════
const Av = ({src,name,color="#4F6EF7",size=34}) => {
  const [err,setErr]=useState(false);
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
const Bdg = ({c,ch,sm})=>(<span style={{background:c+"22",color:c,border:`1px solid ${c}44`,
  borderRadius:10,padding:sm?"1px 6px":"2px 9px",fontSize:sm?9:11,fontWeight:600,whiteSpace:"nowrap"}}>{ch}</span>);
const Btn = ({ch,onClick,color=C.accent,sm,disabled,full,style:st={}})=>(
  <button onClick={onClick} disabled={disabled}
    style={{background:disabled?C.border:color,color:disabled?C.muted:"#fff",border:"none",
      borderRadius:8,padding:sm?"5px 11px":"9px 16px",fontSize:sm?11:13,width:full?"100%":"auto",
      fontWeight:700,cursor:disabled?"not-allowed":"pointer",...st}}>{ch}</button>
);
const Inp = ({value,onChange,placeholder,type="text",style:st={}})=>(
  <input type={type} value={value} onChange={onChange} placeholder={placeholder}
    style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,
      padding:"8px 11px",color:C.text,fontSize:12,outline:"none",width:"100%",...st}}/>
);
const Sel = ({value,onChange,children,style:st={}})=>(
  <select value={value} onChange={onChange}
    style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,
      color:C.text,fontSize:12,padding:"7px 10px",outline:"none",width:"100%",...st}}>
    {children}
  </select>
);
const FL = ({ch})=>(<div style={{fontSize:11,color:C.muted,marginBottom:3,fontWeight:500}}>{ch}</div>);

const timeAgo = ts=>{const d=Math.floor((Date.now()-ts)/1000);if(d<60)return`${d}s`;if(d<3600)return`${Math.floor(d/60)}m`;return`${Math.floor(d/3600)}h`;};
const fmtDate = ts=>new Date(ts).toLocaleDateString("bn-BD",{day:"numeric",month:"short",year:"numeric"});

// ═══════════════════════════════════════
//  AI
// ═══════════════════════════════════════
async function callAI(messages,system){
  try{
    const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:800,system,messages})});
    const d=await r.json();return d.content?.[0]?.text||"দুঃখিত, একটু পরে চেষ্টা করুন।";
  }catch{return"AI সংযোগে সমস্যা।";}
}
const AI_SYS=`তুমি একটি ডায়েট কোচিং সেন্টারের AI সহকারী।
কোর্স: স্পেশাল গ্রুপ ৫১০ টাকা, কোর্স ৫১০ টাকা, পার্সোনাল (আলোচনা সাপেক্ষে)।
ভর্তিতে লাগে: নাম, ফোন, জেলা, কোর্স ধরন।
সংক্ষেপে বাংলায় উত্তর দাও।`;

// ═══════════════════════════════════════
//  MODERATOR FORM
// ═══════════════════════════════════════
const ModForm=({mod,onClose,onSave})=>{
  const isNew=!mod;
  const [form,setForm]=useState(mod||{name:"",phone:"",email:"",role:"moderator",
    color:"#4F6EF7",permissions:[],note:"",joinDate:new Date().toISOString().slice(0,10)});
  const up=(k,v)=>setForm(f=>({...f,[k]:v}));
  const togglePerm=(pid)=>{
    const has=form.permissions.includes(pid);
    up("permissions",has?form.permissions.filter(p=>p!==pid):[...form.permissions,pid]);
  };
  const groups=[...new Set(ALL_PERMISSIONS.map(p=>p.group))];
  return(
    <div style={{position:"fixed",inset:0,background:"#000c",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
      <div style={{background:C.panel,borderRadius:16,width:"100%",maxWidth:430,border:`1px solid ${C.border}`,maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{padding:"14px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontWeight:700,fontSize:15}}>{isNew?"➕ নতুন মডারেটর":"✏️ মডারেটর এডিট"}</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:18,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{padding:"14px 16px",display:"flex",flexDirection:"column",gap:10}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="পূর্ণ নাম *"/><Inp value={form.name} onChange={e=>up("name",e.target.value)} placeholder="নাম"/></div>
            <div><FL ch="ফোন *"/><Inp value={form.phone} onChange={e=>up("phone",e.target.value)} placeholder="01XXXXXXXXX"/></div>
          </div>
          <div><FL ch="ইমেইল"/><Inp value={form.email||""} onChange={e=>up("email",e.target.value)} placeholder="email@example.com"/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div>
              <FL ch="রোল"/>
              <Sel value={form.role} onChange={e=>up("role",e.target.value)}>
                <option value="admin">অ্যাডমিন</option>
                <option value="moderator">মডারেটর</option>
                <option value="viewer">ভিউয়ার</option>
              </Sel>
            </div>
            <div>
              <FL ch="রঙ"/>
              <div style={{display:"flex",gap:6,marginTop:4,flexWrap:"wrap"}}>
                {["#4F6EF7","#EC4899","#10B981","#F59E0B","#EF4444","#8B5CF6","#14B8A6"].map(col=>(
                  <div key={col} onClick={()=>up("color",col)}
                    style={{width:22,height:22,borderRadius:"50%",background:col,cursor:"pointer",
                      border:form.color===col?"3px solid #fff":"2px solid transparent"}}/>
                ))}
              </div>
            </div>
          </div>
          <div><FL ch="নোট"/><Inp value={form.note||""} onChange={e=>up("note",e.target.value)} placeholder="বিশেষ তথ্য"/></div>

          {/* Permissions */}
          <div style={{background:C.panel2,borderRadius:10,padding:12}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:10,color:C.text}}>🔐 এক্সেস পারমিশন</div>
            {form.role==="admin"?(
              <div style={{color:C.amber,fontSize:12}}>⚠️ অ্যাডমিন সব পারমিশন পায়</div>
            ):groups.map(grp=>(
              <div key={grp} style={{marginBottom:10}}>
                <div style={{fontSize:10,color:C.muted,fontWeight:700,marginBottom:5,textTransform:"uppercase",letterSpacing:1}}>{grp}</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                  {ALL_PERMISSIONS.filter(p=>p.group===grp).map(p=>{
                    const has=form.permissions.includes(p.id);
                    return(
                      <button key={p.id} onClick={()=>togglePerm(p.id)}
                        style={{padding:"4px 9px",borderRadius:8,border:`1px solid ${has?C.accent:C.border}`,
                          background:has?C.accent+"22":"transparent",color:has?C.accent:C.muted,
                          fontSize:10,cursor:"pointer",fontWeight:has?700:400}}>
                        {has?"✓ ":""}{p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={{padding:"12px 16px",display:"flex",gap:8}}>
          <Btn ch="বাতিল" onClick={onClose} color={C.muted} style={{flex:1}}/>
          <Btn ch={isNew?"➕ যোগ করুন":"💾 সেভ করুন"} onClick={()=>{if(!form.name||!form.phone)return;onSave(form);}}
            disabled={!form.name||!form.phone} color={C.green} style={{flex:1}}/>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════
//  MEMBER FORM
// ═══════════════════════════════════════
const MemberForm=({member,onClose,onSave,initPhone="",initName=""})=>{
  const isNew=!member;
  const curMonth=MONTHS_BN[new Date().getMonth()];
  const [form,setForm]=useState(member||{
    name:initName,phone:initPhone,district:"ঢাকা",area:"",gender:"মহিলা",age:"",
    courseType:"group",fee:"510",joinMonth:curMonth,joinYear:2026,platform:"whatsapp",note:"",
    weight:"",targetWeight:"",height:"",medicalConditions:[],bloodGroup:"",activityLevel:"মাঝারি",dietGoal:"ওজন কমানো",
  });
  const up=(k,v)=>setForm(f=>({...f,[k]:v}));
  const togMed=(c)=>{
    const has=form.medicalConditions.includes(c);
    up("medicalConditions",has?form.medicalConditions.filter(x=>x!==c):[...form.medicalConditions,c]);
  };
  return(
    <div style={{position:"fixed",inset:0,background:"#000c",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
      <div style={{background:C.panel,borderRadius:16,width:"100%",maxWidth:430,border:`1px solid ${C.border}`,maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{padding:"13px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontWeight:700,fontSize:15}}>{isNew?"🎓 নতুন সদস্য":"✏️ সদস্য এডিট"}</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:18,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{padding:"13px 16px",display:"flex",flexDirection:"column",gap:10}}>
          {/* Course type */}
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
            <div><FL ch="ফোন *"/><Inp value={form.phone} onChange={e=>up("phone",e.target.value)} placeholder="01XXXXXXXXX"/></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="জেলা"/><Sel value={form.district} onChange={e=>up("district",e.target.value)}>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}</Sel></div>
            <div><FL ch="এলাকা"/><Inp value={form.area} onChange={e=>up("area",e.target.value)} placeholder="থানা/এলাকা"/></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
            <div><FL ch="লিঙ্গ"/><Sel value={form.gender} onChange={e=>up("gender",e.target.value)}><option>মহিলা</option><option>পুরুষ</option><option>অন্যান্য</option></Sel></div>
            <div><FL ch="বয়স"/><Inp value={form.age} onChange={e=>up("age",e.target.value)} placeholder="বছর" type="number"/></div>
            <div><FL ch="রক্তগ্রুপ"/><Sel value={form.bloodGroup||""} onChange={e=>up("bloodGroup",e.target.value)}><option value="">—</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(b=><option key={b}>{b}</option>)}</Sel></div>
          </div>
          {/* Health info */}
          <div style={{background:C.panel2,borderRadius:10,padding:11}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:8}}>🏥 স্বাস্থ্য তথ্য</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7,marginBottom:8}}>
              <div><FL ch="বর্তমান ওজন (kg)"/><Inp value={form.weight} onChange={e=>up("weight",e.target.value)} placeholder="kg" type="number"/></div>
              <div><FL ch="লক্ষ্য ওজন (kg)"/><Inp value={form.targetWeight} onChange={e=>up("targetWeight",e.target.value)} placeholder="kg" type="number"/></div>
              <div><FL ch="উচ্চতা (cm)"/><Inp value={form.height} onChange={e=>up("height",e.target.value)} placeholder="cm" type="number"/></div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:8}}>
              <div>
                <FL ch="কার্যকলাপ মাত্রা"/>
                <Sel value={form.activityLevel||"মাঝারি"} onChange={e=>up("activityLevel",e.target.value)}>
                  {["খুব কম","কম","মাঝারি","বেশি","খুব বেশি"].map(l=><option key={l}>{l}</option>)}
                </Sel>
              </div>
              <div>
                <FL ch="ডায়েট লক্ষ্য"/>
                <Sel value={form.dietGoal||""} onChange={e=>up("dietGoal",e.target.value)}>
                  {["ওজন কমানো","ওজন বাড়ানো","ওজন ধরে রাখা","রোগ ব্যবস্থাপনা","সুষম পুষ্টি"].map(g=><option key={g}>{g}</option>)}
                </Sel>
              </div>
            </div>
            <FL ch="মেডিকেল সমস্যা (একাধিক বেছে নিন)"/>
            <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
              {MEDICAL_CONDITIONS.map(mc=>{
                const has=form.medicalConditions.includes(mc);
                return(
                  <button key={mc} onClick={()=>togMed(mc)}
                    style={{padding:"3px 9px",borderRadius:8,border:`1px solid ${has?C.red:C.border}`,
                      background:has?C.red+"22":"transparent",color:has?C.red:C.muted,fontSize:10,cursor:"pointer"}}>
                    {has?"✓ ":""}{mc}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            <div><FL ch="ভর্তির মাস"/><Sel value={form.joinMonth} onChange={e=>up("joinMonth",e.target.value)}>{MONTHS_BN.map(m=><option key={m}>{m}</option>)}</Sel></div>
            <div><FL ch="কোর্স ফি (৳)"/><Inp value={form.fee} onChange={e=>up("fee",e.target.value)} placeholder="৫১০" type="number"/></div>
          </div>
          <div><FL ch="কোথা থেকে এসেছেন"/><Sel value={form.platform} onChange={e=>up("platform",e.target.value)}><option value="whatsapp">💬 WhatsApp</option><option value="facebook">📘 Facebook</option><option value="instagram">📸 Instagram</option><option value="tiktok">🎵 TikTok</option></Sel></div>
          <div><FL ch="নোট"/><Inp value={form.note} onChange={e=>up("note",e.target.value)} placeholder="যেকোনো তথ্য"/></div>
        </div>
        <div style={{padding:"12px 16px",display:"flex",gap:8}}>
          <Btn ch="বাতিল" onClick={onClose} color={C.muted} style={{flex:1}}/>
          <Btn ch={isNew?"✅ ভর্তি করুন":"💾 সেভ করুন"} onClick={()=>{if(!form.name||!form.phone)return;onSave(form);}}
            disabled={!form.name||!form.phone} color={C.green} style={{flex:1}}/>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════
//  MEMBER DETAIL MODAL
// ═══════════════════════════════════════
const MemberDetail=({member,onClose,onUpdate,currentUser})=>{
  const [activeTab,setActiveTab]=useState("info");
  const [newNote,setNewNote]=useState("");
  const [notePhoto,setNotePhoto]=useState(null);
  const [waMsg,setWaMsg]=useState("");
  const [showWa,setShowWa]=useState(false);
  const [editFee,setEditFee]=useState(String(member.fee));
  const [payAmt,setPayAmt]=useState("");
  const [payNote,setPayNote]=useState("");
  const photoRef=useRef();
  const payRef=useRef();
  const ct=COURSE_TYPES.find(c=>c.id===member.courseType)||COURSE_TYPES[0];
  const bmi=member.weight&&member.height?( member.weight/((member.height/100)**2) ).toFixed(1):null;

  const addNote=()=>{
    if(!newNote.trim()&&!notePhoto)return;
    const updated={...member,notes:[{text:newNote,time:Date.now(),photo:notePhoto},...(member.notes||[])]};
    onUpdate(member.id,{notes:updated.notes});
    setNewNote("");setNotePhoto(null);
  };

  const addPayment=()=>{
    if(!payAmt)return;
    const ph={amount:parseInt(payAmt),date:Date.now(),month:MONTHS_BN[new Date().getMonth()],note:payNote};
    const updated=[ph,...(member.paymentHistory||[])];
    onUpdate(member.id,{paymentHistory:updated,paid:true});
    setPayAmt("");setPayNote("");
  };

  const handlePayImg=(e)=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=ev=>onUpdate(member.id,{paymentScreenshot:ev.target.result});
    r.readAsDataURL(f);
  };

  const handleNotePhoto=(e)=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=ev=>setNotePhoto(ev.target.result);
    r.readAsDataURL(f);
  };

  const sendWa=(msg)=>{
    const url=`https://wa.me/${member.phone.replace(/^0/,"880")}?text=${encodeURIComponent(msg)}`;
    window.open(url,"_blank");
  };

  const tabs=[{k:"info",ic:"👤"},{k:"health",ic:"🏥"},{k:"payment",ic:"💳"},{k:"notes",ic:"📝"},{k:"wa",ic:"💬"}];

  return(
    <div style={{position:"fixed",inset:0,background:"#000c",zIndex:9999,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      <div style={{background:C.panel,borderRadius:"16px 16px 0 0",width:"100%",maxWidth:500,
        border:`1px solid ${C.border}`,height:"90vh",display:"flex",flexDirection:"column"}}>
        {/* Header */}
        <div style={{background:ct.color+"22",padding:"14px 16px",borderRadius:"16px 16px 0 0",
          borderBottom:`1px solid ${C.border}`,display:"flex",gap:11,alignItems:"center",flexShrink:0}}>
          <Av src={member.avatar} name={member.name} color={ct.color} size={48}/>
          <div style={{flex:1}}>
            <div style={{fontWeight:800,fontSize:15}}>{member.name}</div>
            <div style={{fontFamily:"monospace",fontSize:12,color:ct.color,fontWeight:700}}>{member.code}</div>
            <div style={{fontSize:11,color:C.muted}}>{member.phone} · {member.district}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <Bdg c={member.paid?C.green:C.red} ch={member.paid?"✅ পেইড":"❌ বকেয়া"}/>
            <div style={{fontSize:12,fontWeight:800,color:C.green,marginTop:4}}>৳{member.fee}</div>
          </div>
          <button onClick={onClose} style={{background:"none",border:"none",color:C.muted,fontSize:20,cursor:"pointer"}}>✕</button>
        </div>

        {/* Sub tabs */}
        <div style={{display:"flex",background:C.panel2,borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
          {tabs.map(t=>(
            <button key={t.k} onClick={()=>setActiveTab(t.k)}
              style={{flex:1,padding:"9px 2px",background:"none",border:"none",cursor:"pointer",
                fontSize:18,borderBottom:activeTab===t.k?`2px solid ${C.accent}`:"2px solid transparent"}}>
              {t.ic}
            </button>
          ))}
        </div>

        <div style={{flex:1,overflowY:"auto",padding:"12px 14px"}}>

          {/* INFO */}
          {activeTab==="info"&&(
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                {[
                  {l:"কোর্স",v:`${ct.icon} ${ct.name}`,color:ct.color},
                  {l:"ভর্তির মাস",v:`${member.joinMonth} ${member.joinYear}`},
                  {l:"জেলা",v:member.district},{l:"এলাকা",v:member.area||"—"},
                  {l:"লিঙ্গ",v:member.gender},{l:"বয়স",v:member.age?`${member.age} বছর`:"—"},
                  {l:"রক্তগ্রুপ",v:member.bloodGroup||"—"},{l:"প্ল্যাটফর্ম",v:member.platform},
                ].map((i,x)=>(
                  <div key={x} style={{background:C.panel2,borderRadius:8,padding:"8px 10px"}}>
                    <div style={{fontSize:9,color:C.muted,marginBottom:2}}>{i.l}</div>
                    <div style={{fontSize:12,fontWeight:600,color:i.color||C.text}}>{i.v}</div>
                  </div>
                ))}
              </div>
              {/* Course fee edit */}
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <FL ch="কোর্স ফি এডিট (৳)"/>
                <div style={{display:"flex",gap:6}}>
                  <Inp value={editFee} onChange={e=>setEditFee(e.target.value)} placeholder="৫১০" type="number"/>
                  <Btn ch="সেভ" onClick={()=>onUpdate(member.id,{fee:parseInt(editFee)||member.fee})} color={C.accent} sm/>
                </div>
              </div>
              {member.note&&<div style={{background:C.amber+"11",border:`1px solid ${C.amber}22`,borderRadius:8,padding:"8px 10px",fontSize:12}}>📝 {member.note}</div>}
            </div>
          )}

          {/* HEALTH */}
          {activeTab==="health"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7}}>
                {[
                  {l:"বর্তমান ওজন",v:member.weight?`${member.weight} kg`:"—",color:C.accent},
                  {l:"লক্ষ্য ওজন",  v:member.targetWeight?`${member.targetWeight} kg`:"—",color:C.green},
                  {l:"উচ্চতা",      v:member.height?`${member.height} cm`:"—"},
                  {l:"BMI",          v:bmi||"—",color:bmi&&bmi>25?C.red:C.green},
                  {l:"কার্যকলাপ",   v:member.activityLevel||"—"},
                  {l:"ডায়েট লক্ষ্য",v:member.dietGoal||"—"},
                ].map((i,x)=>(
                  <div key={x} style={{background:C.panel2,borderRadius:8,padding:"8px 9px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:C.muted,marginBottom:2}}>{i.l}</div>
                    <div style={{fontSize:13,fontWeight:700,color:i.color||C.text}}>{i.v}</div>
                  </div>
                ))}
              </div>
              {member.medicalConditions?.length>0&&(
                <div style={{background:C.red+"11",border:`1px solid ${C.red}22`,borderRadius:9,padding:10}}>
                  <div style={{fontSize:11,fontWeight:600,color:C.red,marginBottom:6}}>🏥 মেডিকেল সমস্যা</div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                    {member.medicalConditions.map(mc=><Bdg key={mc} c={C.red} ch={mc} sm/>)}
                  </div>
                </div>
              )}
              {bmi&&(
                <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                  <div style={{fontSize:11,fontWeight:600,marginBottom:6}}>BMI বিশ্লেষণ</div>
                  <div style={{height:8,background:C.bg,borderRadius:4,overflow:"hidden",marginBottom:5}}>
                    <div style={{height:"100%",width:`${Math.min(bmi/40*100,100)}%`,
                      background:bmi<18.5?C.accent:bmi<25?C.green:bmi<30?C.amber:C.red,borderRadius:4}}/>
                  </div>
                  <div style={{fontSize:11,color:C.muted}}>
                    BMI {bmi} — {bmi<18.5?"কম ওজন":bmi<25?"স্বাভাবিক":bmi<30?"অতিরিক্ত ওজন":"স্থূলতা"}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PAYMENT */}
          {activeTab==="payment"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              {/* Pay screenshot upload */}
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <div style={{fontWeight:600,fontSize:12,marginBottom:7}}>📸 পেমেন্ট স্ক্রিনশট</div>
                {member.paymentScreenshot?(
                  <div>
                    <img src={member.paymentScreenshot} alt="payment" style={{width:"100%",borderRadius:8,maxHeight:160,objectFit:"contain"}}/>
                    <Btn ch="নতুন স্ক্রিনশট" onClick={()=>payRef.current?.click()} color={C.muted} sm st={{marginTop:6,width:"100%"}}/>
                  </div>
                ):(
                  <div onClick={()=>payRef.current?.click()}
                    style={{border:"1px dashed #e31669",borderRadius:8,padding:"14px",textAlign:"center",cursor:"pointer"}}>
                    <div style={{fontSize:20,marginBottom:3}}>📸</div>
                    <div style={{fontSize:11,color:"#e31669"}}>পেমেন্ট স্ক্রিনশট আপলোড করুন</div>
                  </div>
                )}
                <input ref={payRef} type="file" accept="image/*" style={{display:"none"}} onChange={handlePayImg}/>
              </div>
              {/* Add payment */}
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <div style={{fontWeight:600,fontSize:12,marginBottom:7}}>💰 পেমেন্ট যোগ করুন</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
                  <Inp value={payAmt} onChange={e=>setPayAmt(e.target.value)} placeholder="টাকার পরিমাণ" type="number"/>
                  <Inp value={payNote} onChange={e=>setPayNote(e.target.value)} placeholder="নোট"/>
                </div>
                <Btn ch="✅ পেমেন্ট নিশ্চিত করুন" onClick={addPayment} disabled={!payAmt} color={C.green} full/>
              </div>
              {/* History */}
              {(member.paymentHistory||[]).map((ph,i)=>(
                <div key={i} style={{background:C.panel2,border:`1px solid ${C.green}22`,
                  borderRadius:9,padding:"9px 11px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{fontWeight:700,fontSize:13,color:C.green}}>৳{ph.amount}</div>
                    <div style={{fontSize:10,color:C.muted}}>{ph.month} · {fmtDate(ph.date)}</div>
                    {ph.note&&<div style={{fontSize:10,color:C.muted}}>{ph.note}</div>}
                  </div>
                  <Bdg c={C.green} ch="✅ পেইড" sm/>
                </div>
              ))}
              {!(member.paymentHistory?.length)&&<div style={{textAlign:"center",color:C.muted,fontSize:12,padding:20}}>কোনো পেমেন্ট হিস্ট্রি নেই</div>}
            </div>
          )}

          {/* NOTES */}
          {activeTab==="notes"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <FL ch="নতুন নোট যোগ করুন"/>
                <textarea value={newNote} onChange={e=>setNewNote(e.target.value)}
                  placeholder="নোট লিখুন..." rows={3}
                  style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,
                    padding:"8px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,marginBottom:7}}/>
                {notePhoto&&<img src={notePhoto} alt="" style={{width:"100%",borderRadius:7,maxHeight:120,objectFit:"cover",marginBottom:7}}/>}
                <div style={{display:"flex",gap:6}}>
                  <button onClick={()=>photoRef.current?.click()}
                    style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:7,
                      padding:"6px 11px",color:C.muted,fontSize:11,cursor:"pointer"}}>📷 ছবি</button>
                  <Btn ch="নোট সেভ" onClick={addNote} disabled={!newNote.trim()&&!notePhoto} color={C.accent} sm st={{flex:1}}/>
                </div>
                <input ref={photoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleNotePhoto}/>
              </div>
              {(member.notes||[]).map((n,i)=>(
                <div key={i} style={{background:C.panel2,borderRadius:9,padding:"9px 11px",
                  borderLeft:`3px solid ${C.accent}`}}>
                  {n.text&&<div style={{fontSize:12,lineHeight:1.6,marginBottom:n.photo?6:0}}>{n.text}</div>}
                  {n.photo&&<img src={n.photo} alt="" style={{width:"100%",borderRadius:7,maxHeight:150,objectFit:"cover"}}/>}
                  <div style={{fontSize:9,color:C.muted,marginTop:5}}>{fmtDate(n.time)}</div>
                </div>
              ))}
              {!(member.notes?.length)&&<div style={{textAlign:"center",color:C.muted,fontSize:12,padding:20}}>কোনো নোট নেই</div>}
            </div>
          )}

          {/* WHATSAPP */}
          {activeTab==="wa"&&(
            <div style={{display:"flex",flexDirection:"column",gap:9}}>
              <div style={{background:C.panel2,borderRadius:9,padding:10}}>
                <FL ch="কাস্টম মেসেজ"/>
                <textarea value={waMsg} onChange={e=>setWaMsg(e.target.value)} rows={4}
                  placeholder="মেসেজ লিখুন..."
                  style={{width:"100%",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,
                    padding:"8px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,marginBottom:7}}/>
                <Btn ch="💬 WhatsApp-এ পাঠান" onClick={()=>sendWa(waMsg)} disabled={!waMsg} color="#25D366" full/>
              </div>
              <div style={{fontWeight:600,fontSize:12,marginBottom:4}}>📋 টেমপ্লেট</div>
              {WA_TEMPLATES.map(t=>{
                const msg=t.body
                  .replace("{name}",member.name)
                  .replace("{code}",member.code)
                  .replace("{course}",COURSE_TYPES.find(c=>c.id===member.courseType)?.name||"")
                  .replace("{fee}",member.fee)
                  .replace("{amount}",member.fee)
                  .replace("{month}",MONTHS_BN[new Date().getMonth()]);
                return(
                  <div key={t.id} style={{background:C.panel2,borderRadius:9,padding:10,border:`1px solid ${C.border}`}}>
                    <div style={{fontWeight:600,fontSize:12,marginBottom:5,color:C.accent}}>{t.name}</div>
                    <div style={{fontSize:11,color:C.muted,lineHeight:1.6,marginBottom:7,whiteSpace:"pre-wrap"}}>{msg}</div>
                    <div style={{display:"flex",gap:6}}>
                      <Btn ch="এডিট করুন" onClick={()=>setWaMsg(msg)} color={C.accent} sm st={{flex:1}}/>
                      <Btn ch="সরাসরি পাঠান ↗" onClick={()=>sendWa(msg)} color="#25D366" sm st={{flex:1}}/>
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

// ═══════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════
export default function App(){
  const [currentUser,setCurrentUser]=useState(INIT_MODS[0]);
  const [mods,setMods]=useState(INIT_MODS);
  const [members,setMembers]=useState(INIT_MEMBERS);
  const [msgs,setMsgs]=useState(INIT_MSGS);
  const [expenses,setExpenses]=useState(INIT_EXPENSES);
  const [expCats,setExpCats]=useState(INIT_EXP_CATS);
  const [templates,setTemplates]=useState(WA_TEMPLATES);
  const [tab,setTab]=useState("inbox");
  const [selId,setSelId]=useState(null);
  const [reply,setReply]=useState("");
  const [aiLoad,setAiLoad]=useState(false);
  const [filterPl,setFilterPl]=useState("all");
  const [filterSt,setFilterSt]=useState("all");
  const [filterPersonal,setFilterPersonal]=useState(false);
  const [toast,setToast]=useState(null);
  // Moderator management
  const [showModForm,setShowModForm]=useState(false);
  const [editMod,setEditMod]=useState(null);
  const [modDetail,setModDetail]=useState(null);
  // Member management
  const [showMemberForm,setShowMemberForm]=useState(false);
  const [editMember,setEditMember]=useState(null);
  const [memberDetail,setMemberDetail]=useState(null);
  const [mSearch,setMSearch]=useState("");
  const [mFilterType,setMFilterType]=useState("all");
  const [mFilterDist,setMFilterDist]=useState("all");
  const [mFilterMonth,setMFilterMonth]=useState("all");
  const [mFilterPaid,setMFilterPaid]=useState("all");
  // Expense
  const [showExpForm,setShowExpForm]=useState(false);
  const [expForm,setExpForm]=useState({category:INIT_EXP_CATS[0],amount:"",note:""});
  const [newCat,setNewCat]=useState("");
  const [expPeriod,setExpPeriod]=useState("month");
  // Stats period
  const [statsPeriod,setStatsPeriod]=useState("month");

  const chatEndRef=useRef(null);
  const isAdmin=currentUser.role==="admin";
  const hasPerm=(p)=>isAdmin||currentUser.permissions?.includes(p);
  const selMsg=msgs.find(m=>m.id===selId);

  useEffect(()=>{chatEndRef.current?.scrollIntoView({behavior:"smooth"});},[selMsg?.replies?.length]);

  const showToast=(msg,color=C.accent)=>{setToast({msg,color});setTimeout(()=>setToast(null),3000);};

  // Filtered messages
  const visibleMsgs=msgs.filter(m=>{
    if(!hasPerm("inbox"))return false;
    if(!hasPerm("personal_inbox")&&m.isPersonal)return false;
    if(filterPersonal)return m.isPersonal;
    if(filterPl!=="all"&&m.pl!==filterPl)return false;
    if(filterSt!=="all"&&m.status!==filterSt)return false;
    return true;
  });

  const filteredMembers=members.filter(mb=>{
    if(mFilterType!=="all"&&mb.courseType!==mFilterType)return false;
    if(mFilterDist!=="all"&&mb.district!==mFilterDist)return false;
    if(mFilterMonth!=="all"&&mb.joinMonth!==mFilterMonth)return false;
    if(mFilterPaid==="paid"&&!mb.paid)return false;
    if(mFilterPaid==="unpaid"&&mb.paid)return false;
    if(mSearch){const q=mSearch.toLowerCase();if(!mb.name.toLowerCase().includes(q)&&!mb.phone.includes(q)&&!mb.code.toLowerCase().includes(q))return false;}
    return true;
  });

  // Stats calculations
  const now=new Date();
  const periodFilter=(ts)=>{
    const d=new Date(ts);
    if(statsPeriod==="week"){const w=new Date(now);w.setDate(now.getDate()-7);return d>=w;}
    if(statsPeriod==="month")return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
    return d.getFullYear()===now.getFullYear();
  };
  const expPeriodFilter=(ts)=>{
    const d=new Date(ts);
    if(expPeriod==="week"){const w=new Date(now);w.setDate(now.getDate()-7);return d>=w;}
    if(expPeriod==="month")return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
    return d.getFullYear()===now.getFullYear();
  };
  const totalRevenue=members.filter(m=>m.paid).reduce((s,m)=>s+Number(m.fee),0);
  const totalExpense=expenses.filter(e=>expPeriodFilter(e.date)).reduce((s,e)=>s+Number(e.amount),0);
  const netProfit=totalRevenue-totalExpense;

  // Activity logs
  const logs=[];
  msgs.forEach(m=>m.replies.forEach(r=>{
    const mod=mods.find(x=>x.id===r.mod);
    logs.push({key:`${m.id}-${r.time}`,mod,isAI:r.isAI,platform:m.pl,sender:m.sender,text:r.text,time:r.time,isPersonal:m.isPersonal});
  }));
  logs.sort((a,b)=>b.time-a.time);

  // Moderator reply counts
  const modReplyCounts={};
  logs.forEach(l=>{if(l.mod?.id){modReplyCounts[l.mod.id]=(modReplyCounts[l.mod.id]||0)+1;}});

  const sendReply=()=>{
    if(!reply.trim()||!selId)return;
    setMsgs(prev=>prev.map(m=>m.id===selId
      ?{...m,status:"replied",assigned:currentUser.id,
        replies:[...m.replies,{mod:currentUser.id,text:reply.trim(),time:Date.now(),isAI:false}]}:m));
    setMods(prev=>prev.map(mod=>mod.id===currentUser.id?{...mod,repliesCount:(mod.repliesCount||0)+1}:mod));
    setReply("");
  };

  const sendAIReply=async()=>{
    if(!selMsg)return;
    setAiLoad(true);
    const hist=[{role:"user",content:selMsg.text}];
    selMsg.replies.forEach(r=>hist.push({role:r.isAI?"assistant":"user",content:r.text}));
    const aiText=await callAI(hist,AI_SYS);
    setMsgs(prev=>prev.map(m=>m.id===selId
      ?{...m,status:"replied",replies:[...m.replies,{mod:"AI",text:aiText,time:Date.now(),isAI:true}]}:m));
    setAiLoad(false);
  };

  const addMember=(form)=>{
    const type=form.courseType||"group";
    const newMb={id:`mb${Date.now()}`,code:genCode(type),...form,
      fee:parseInt(form.fee)||510,paid:false,avatar:mkAv(form.name),
      joinYear:form.joinYear||2026,paymentHistory:[],notes:[],
      paymentScreenshot:null,medicalConditions:form.medicalConditions||[],};
    setMembers(prev=>[newMb,...prev]);
    setShowMemberForm(false);setEditMember(null);
    showToast(`✅ ${newMb.name} ভর্তি! কোড: ${newMb.code}`,C.green);
    // auto WhatsApp
    const msg=WA_TEMPLATES[0].body.replace("{name}",newMb.name).replace("{code}",newMb.code)
      .replace("{course}",COURSE_TYPES.find(c=>c.id===type)?.name||"").replace("{fee}",newMb.fee);
    const url=`https://wa.me/${newMb.phone.replace(/^0/,"880")}?text=${encodeURIComponent(msg)}`;
    window.open(url,"_blank");
  };

  const updateMember=(id,changes)=>{
    setMembers(prev=>prev.map(m=>m.id===id?{...m,...changes}:m));
    if(memberDetail?.id===id)setMemberDetail(prev=>({...prev,...changes}));
  };

  const saveMod=(form)=>{
    if(editMod){setMods(prev=>prev.map(m=>m.id===editMod.id?{...m,...form}:m));}
    else{const newM={...form,id:`mod${Date.now()}`,av:form.name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(),avatar:mkAv(form.name),repliesCount:0,online:false}; setMods(prev=>[...prev,newM]);}
    setShowModForm(false);setEditMod(null);
    showToast("✅ মডারেটর সেভ হয়েছে",C.green);
  };

  const addExpense=()=>{
    if(!expForm.amount)return;
    setExpenses(prev=>[{id:`e${Date.now()}`,...expForm,amount:parseInt(expForm.amount),date:Date.now(),addedBy:currentUser.id},...prev]);
    setExpForm({category:expCats[0],amount:"",note:""});
    setShowExpForm(false);
    showToast("✅ খরচ যোগ হয়েছে",C.green);
  };

  const PLATFORMS={whatsapp:{label:"WhatsApp",icon:"💬",color:"#25D366"},facebook:{label:"Facebook",icon:"📘",color:"#1877F2"},instagram:{label:"Instagram",icon:"📸",color:"#E1306C"},tiktok:{label:"TikTok",icon:"🎵",color:"#EE1D52"}};
  const SC={pending:C.amber,active:C.accent,replied:C.green};

  // Bottom nav items
  const navItems=[
    {key:"inbox",   icon:"📥", label:"ইনবক্স",  badge:msgs.filter(m=>m.status==="pending").length, perm:"inbox"},
    {key:"members", icon:"🎓", label:"সদস্য",   badge:members.filter(m=>!m.paid).length, perm:"members"},
    {key:"finance", icon:"💰", label:"আর্থিক",  badge:null, perm:"finance"},
    {key:"mods",    icon:"👥", label:"মডারেটর", badge:null, perm:"moderators"},
    {key:"stats",   icon:"📊", label:"রিপোর্ট", badge:null, perm:"stats"},
  ].filter(n=>hasPerm(n.perm)||isAdmin);

  return(
    <div style={{fontFamily:"'Inter',sans-serif",background:C.bg,color:C.text,
      minHeight:"100vh",display:"flex",flexDirection:"column",maxWidth:500,margin:"0 auto"}}>
      <style>{`*{box-sizing:border-box;margin:0;padding:0}
      ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1f2d45;border-radius:2px}
      textarea,input,select{font-family:inherit}select option{background:#111827}button:active{opacity:.82}`}</style>

      {/* Toast */}
      {toast&&<div style={{position:"fixed",top:12,left:"50%",transform:"translateX(-50%)",
        background:toast.color,color:"#fff",padding:"9px 18px",borderRadius:20,
        fontSize:13,fontWeight:600,zIndex:9999,whiteSpace:"nowrap",boxShadow:`0 4px 20px ${toast.color}66`}}>
        {toast.msg}</div>}

      {/* Modals */}
      {showModForm&&<ModForm mod={editMod} onClose={()=>{setShowModForm(false);setEditMod(null);}} onSave={saveMod}/>}
      {showMemberForm&&<MemberForm member={editMember} onClose={()=>{setShowMemberForm(false);setEditMember(null);}} onSave={addMember} initPhone={selMsg?.phone||""} initName={selMsg?.sender||""}/>}
      {memberDetail&&<MemberDetail member={memberDetail} onClose={()=>setMemberDetail(null)} onUpdate={updateMember} currentUser={currentUser}/>}

      {/* HEADER */}
      <div style={{background:C.panel,borderBottom:`1px solid ${C.border}`,
        padding:"9px 13px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:50}}>
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <span style={{fontSize:17}}>⚡</span>
          <span style={{fontWeight:800,fontSize:14}}>Inbox<span style={{color:C.accent}}>Hub</span>
            <span style={{fontSize:9,color:C.muted,marginLeft:2}}>PRO</span></span>
          {msgs.filter(m=>m.status==="pending").length>0&&<Bdg c={C.amber} ch={msgs.filter(m=>m.status==="pending").length} sm/>}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {isAdmin&&<Bdg c={C.amber} ch="👑 Admin" sm/>}
          <select value={currentUser.id} onChange={e=>setCurrentUser(mods.find(m=>m.id===e.target.value)||mods[0])}
            style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,color:C.text,fontSize:11,padding:"5px 8px",outline:"none"}}>
            {mods.map(m=><option key={m.id} value={m.id}>{m.av} {m.name.split(" ")[0]}</option>)}
          </select>
        </div>
      </div>

      {/* ════ INBOX ════ */}
      {tab==="inbox"&&(
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"7px 10px",background:C.panel,borderBottom:`1px solid ${C.border}`,display:"flex",gap:5,overflowX:"auto"}}>
            <button onClick={()=>{setFilterPersonal(false);setFilterPl("all");}}
              style={{flexShrink:0,padding:"4px 9px",borderRadius:14,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,
                background:!filterPersonal&&filterPl==="all"?C.accent+"33":"transparent",color:!filterPersonal&&filterPl==="all"?C.accent:C.muted}}>
              🌐 সব <span style={{opacity:.6,fontSize:9}}>{msgs.filter(m=>hasPerm("personal_inbox")||!m.isPersonal).length}</span>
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
            {visibleMsgs.length===0&&<div style={{textAlign:"center",color:C.muted,padding:36,fontSize:13}}>কোনো বার্তা নেই</div>}
            {visibleMsgs.map(msg=>{
              const p=PLATFORMS[msg.pl];
              return(
                <div key={msg.id} onClick={()=>{setSelId(msg.id);setTab("chat");}}
                  style={{background:C.panel,border:`1px solid ${C.border}`,
                    borderLeft:`3px solid ${SC[msg.status]||C.muted}`,
                    borderRadius:11,padding:"10px 12px",marginBottom:6,cursor:"pointer"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                    <Av src={msg.avatar} name={msg.sender} color={p?.color||C.accent} size={36}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between"}}>
                        <span style={{fontWeight:700,fontSize:13}}>{msg.sender}</span>
                        <span style={{fontSize:10,color:C.muted}}>{timeAgo(msg.time)}</span>
                      </div>
                      <div style={{fontSize:12,color:C.muted,marginTop:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                        {msg.aiMode&&"🤖 "}{msg.text}
                      </div>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    <Bdg c={p?.color||C.accent} ch={`${p?.icon} ${p?.label}`} sm/>
                    {msg.isPersonal&&<Bdg c={C.purple} ch="👤 পার্সোনাল" sm/>}
                    {msg.aiMode&&<Bdg c={C.teal} ch="🤖 AI" sm/>}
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
        const p=PLATFORMS[cur.pl];
        return(
          <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
            <div style={{background:C.panel,padding:"9px 13px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:9}}>
              <button onClick={()=>setTab("inbox")} style={{background:"none",border:"none",color:C.accent,fontSize:20,cursor:"pointer"}}>←</button>
              <Av src={cur.avatar} name={cur.sender} color={p?.color||C.accent} size={38}/>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:14}}>{cur.sender}</div>
                <div style={{fontSize:10,color:C.muted}}>{cur.phone} · {p?.label}</div>
              </div>
              <div style={{display:"flex",gap:5}}>
                {hasPerm("member_add")&&<button onClick={()=>setShowMemberForm(true)}
                  style={{background:C.green+"22",border:`1px solid ${C.green}33`,borderRadius:7,padding:"5px 8px",cursor:"pointer",color:C.green,fontSize:12}}>🎓</button>}
              </div>
            </div>
            <div style={{background:C.panel2,padding:"5px 12px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:7}}>
              {hasPerm("ai_reply")&&(
                <button onClick={()=>setMsgs(prev=>prev.map(m=>m.id===selId?{...m,aiMode:!m.aiMode}:m))}
                  style={{padding:"3px 9px",borderRadius:9,border:"none",cursor:"pointer",fontSize:11,fontWeight:700,
                    background:cur.aiMode?C.teal:C.panel,color:cur.aiMode?"#fff":C.muted}}>
                  🤖 AI {cur.aiMode?"চালু":"বন্ধ"}
                </button>
              )}
              <select value={cur.assigned||""} onChange={e=>{const v=e.target.value||null;setMsgs(prev=>prev.map(m=>m.id===selId?{...m,assigned:v,status:"active"}:m));}}
                style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:11,padding:"4px 7px",outline:"none",flex:1}}>
                <option value="">— অ্যাসাইন —</option>
                {mods.filter(m=>hasPerm("inbox")).map(m=><option key={m.id} value={m.id}>{m.name} {m.online?"🟢":"⚫"}</option>)}
              </select>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:"12px 12px"}}>
              <div style={{display:"flex",gap:8,marginBottom:11,alignItems:"flex-end"}}>
                <Av src={cur.avatar} name={cur.sender} color={p?.color||C.accent} size={26}/>
                <div>
                  <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:"14px 14px 14px 3px",padding:"9px 12px",fontSize:13,lineHeight:1.6,maxWidth:250}}>{cur.text}</div>
                  <div style={{fontSize:9,color:C.muted,marginTop:2}}>{timeAgo(cur.time)} আগে</div>
                </div>
              </div>
              {cur.replies.map((r,i)=>{
                const mod=r.isAI?null:mods.find(m=>m.id===r.mod);
                return(
                  <div key={i} style={{display:"flex",flexDirection:"row-reverse",gap:8,marginBottom:11,alignItems:"flex-end"}}>
                    <div style={{width:26,height:26,borderRadius:"50%",flexShrink:0,
                      background:r.isAI?C.teal+"33":(mod?.color||"#888")+"33",border:`2px solid ${r.isAI?C.teal:mod?.color||"#888"}`,
                      display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:r.isAI?C.teal:mod?.color}}>
                      {r.isAI?"🤖":mod?.av||"?"}
                    </div>
                    <div>
                      <div style={{background:r.isAI?C.teal:C.accent,borderRadius:"14px 14px 3px 14px",padding:"9px 12px",fontSize:13,lineHeight:1.6,maxWidth:250,whiteSpace:"pre-wrap"}}>{r.text}</div>
                      <div style={{fontSize:9,color:C.muted,marginTop:2,textAlign:"right"}}>{r.isAI?"🤖 AI":mod?.name} · {timeAgo(r.time)} আগে</div>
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
              <div style={{display:"flex",gap:6,alignItems:"flex-end"}}>
                <Av src={null} name={currentUser.name} color={currentUser.color} size={26}/>
                <textarea value={reply} onChange={e=>setReply(e.target.value)}
                  onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendReply();}}}
                  placeholder={`${currentUser.name.split(" ")[0]} হিসেবে রিপ্লাই...`} rows={1}
                  style={{flex:1,background:C.panel2,border:`1px solid ${C.border}`,borderRadius:9,padding:"7px 10px",color:C.text,fontSize:12,resize:"none",outline:"none",lineHeight:1.5,minHeight:34,maxHeight:80}}/>
                <Btn ch="↩" onClick={sendReply} disabled={!reply.trim()} sm/>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ════ MEMBERS ════ */}
      {tab==="members"&&hasPerm("members")&&(
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{padding:"9px 11px",background:C.panel,borderBottom:`1px solid ${C.border}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
              <span style={{fontWeight:700,fontSize:13}}>🎓 সদস্য তালিকা <span style={{fontSize:11,color:C.muted,fontWeight:400}}>({filteredMembers.length}/{members.length})</span></span>
              {hasPerm("member_add")&&<Btn ch="+ ভর্তি" onClick={()=>{setEditMember(null);setShowMemberForm(true);}} color={C.green} sm/>}
            </div>
            <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:7}}>
              {[{l:`গ্রুপ: ${members.filter(m=>m.courseType==="group").length}`,c:C.accent},{l:`কোর্স: ${members.filter(m=>m.courseType==="course").length}`,c:C.purple},{l:`পার্সোনাল: ${members.filter(m=>m.courseType==="personal").length}`,c:C.green},{l:`বকেয়া: ${members.filter(m=>!m.paid).length}`,c:C.red}].map((i,x)=><Bdg key={x} c={i.c} ch={i.l} sm/>)}
            </div>
            <Inp value={mSearch} onChange={e=>setMSearch(e.target.value)} placeholder="🔍 নাম, ফোন বা কোড..." style={{marginBottom:7}}/>
            <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
              <select value={mFilterType} onChange={e=>setMFilterType(e.target.value)} style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"4px 7px",outline:"none"}}>
                <option value="all">সব ধরন</option><option value="group">👥 গ্রুপ</option><option value="course">📚 কোর্স</option><option value="personal">👤 পার্সোনাল</option>
              </select>
              <select value={mFilterDist} onChange={e=>setMFilterDist(e.target.value)} style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"4px 7px",outline:"none"}}>
                <option value="all">সব জেলা</option>{BD_DISTRICTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <select value={mFilterMonth} onChange={e=>setMFilterMonth(e.target.value)} style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"4px 7px",outline:"none"}}>
                <option value="all">সব মাস</option>{MONTHS_BN.map(m=><option key={m}>{m}</option>)}
              </select>
              <select value={mFilterPaid} onChange={e=>setMFilterPaid(e.target.value)} style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"4px 7px",outline:"none"}}>
                <option value="all">সব পেমেন্ট</option><option value="paid">✅ পেইড</option><option value="unpaid">❌ বকেয়া</option>
              </select>
            </div>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"6px 10px"}}>
            {filteredMembers.map(mb=>{
              const ct=COURSE_TYPES.find(c=>c.id===mb.courseType)||COURSE_TYPES[0];
              return(
                <div key={mb.id} onClick={()=>setMemberDetail(mb)}
                  style={{background:C.panel,border:`1px solid ${C.border}`,borderLeft:`3px solid ${mb.paid?C.green:C.red}`,borderRadius:11,padding:"10px 12px",marginBottom:6,cursor:"pointer"}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                    <Av src={mb.avatar} name={mb.name} color={ct.color} size={38}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontWeight:700,fontSize:13}}>{mb.name}</span>
                        <span style={{fontWeight:800,color:mb.paid?C.green:C.red,fontSize:13}}>৳{mb.fee}</span>
                      </div>
                      <div style={{fontSize:10,color:C.muted}}>{mb.phone}</div>
                      <div style={{fontFamily:"monospace",fontSize:9,color:ct.color,background:ct.color+"18",borderRadius:4,padding:"1px 5px",display:"inline-block",marginTop:2}}>{mb.code}</div>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                    <Bdg c={ct.color} ch={`${ct.icon} ${ct.name}`} sm/>
                    <Bdg c={C.purple} ch={`${mb.joinMonth} ${mb.joinYear}`} sm/>
                    <Bdg c={C.muted} ch={`📍${mb.district}`} sm/>
                    <Bdg c={mb.paid?C.green:C.red} ch={mb.paid?"✅ পেইড":"❌ বকেয়া"} sm/>
                    {mb.medicalConditions?.length>0&&<Bdg c={C.red} ch={`🏥 ${mb.medicalConditions[0]}${mb.medicalConditions.length>1?` +${mb.medicalConditions.length-1}`:""}`} sm/>}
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
          {/* Summary */}
          {(isAdmin||hasPerm("finance"))&&(
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:11}}>
              {[{l:"মোট আয়",v:`৳${totalRevenue.toLocaleString()}`,c:C.green},{l:"মোট খরচ",v:`৳${totalExpense.toLocaleString()}`,c:C.red},{l:"নিট মুনাফা",v:`৳${netProfit.toLocaleString()}`,c:netProfit>=0?C.green:C.red}].map((i,x)=>(
                <div key={x} style={{background:C.panel,border:`1px solid ${i.c}33`,borderRadius:11,padding:"12px 9px",textAlign:"center"}}>
                  <div style={{fontSize:9,color:C.muted,marginBottom:3}}>{i.l}</div>
                  <div style={{fontSize:15,fontWeight:800,color:i.c}}>{i.v}</div>
                </div>
              ))}
            </div>
          )}

          {/* Expense section */}
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:13,marginBottom:11}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
              <span style={{fontWeight:600,fontSize:12}}>💸 খরচের হিসাব</span>
              {isAdmin&&(
                <div style={{display:"flex",gap:5}}>
                  <select value={expPeriod} onChange={e=>setExpPeriod(e.target.value)}
                    style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"3px 7px",outline:"none"}}>
                    <option value="week">এই সপ্তাহ</option><option value="month">এই মাস</option><option value="year">এই বছর</option>
                  </select>
                  <Btn ch="+ খরচ" onClick={()=>setShowExpForm(true)} color={C.red} sm/>
                </div>
              )}
            </div>
            {/* Add expense form */}
            {showExpForm&&isAdmin&&(
              <div style={{background:C.panel2,borderRadius:9,padding:10,marginBottom:9}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:6}}>
                  <div>
                    <FL ch="খাত"/>
                    <Sel value={expForm.category} onChange={e=>setExpForm({...expForm,category:e.target.value})}>
                      {expCats.map(c=><option key={c}>{c}</option>)}
                    </Sel>
                  </div>
                  <div><FL ch="পরিমাণ (৳)"/><Inp value={expForm.amount} onChange={e=>setExpForm({...expForm,amount:e.target.value})} placeholder="টাকা" type="number"/></div>
                </div>
                <Inp value={expForm.note} onChange={e=>setExpForm({...expForm,note:e.target.value})} placeholder="নোট" style={{marginBottom:6}}/>
                <div style={{display:"flex",gap:5,marginBottom:6}}>
                  <Inp value={newCat} onChange={e=>setNewCat(e.target.value)} placeholder="নতুন খাত যোগ করুন"/>
                  <Btn ch="+" onClick={()=>{if(!newCat.trim())return;setExpCats(p=>[...p,newCat]);setNewCat("");}} color={C.accent} sm/>
                </div>
                <div style={{display:"flex",gap:5}}>
                  <Btn ch="বাতিল" onClick={()=>setShowExpForm(false)} color={C.muted} style={{flex:1}}/>
                  <Btn ch="✅ যোগ করুন" onClick={addExpense} disabled={!expForm.amount} color={C.red} style={{flex:1}}/>
                </div>
              </div>
            )}
            {/* Expense list */}
            {expenses.filter(e=>expPeriodFilter(e.date)).map(e=>(
              <div key={e.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
                <div>
                  <div style={{fontSize:12,fontWeight:600}}>{e.category}</div>
                  {e.note&&<div style={{fontSize:10,color:C.muted}}>{e.note}</div>}
                  <div style={{fontSize:9,color:C.muted}}>{fmtDate(e.date)}</div>
                </div>
                <div style={{fontWeight:800,color:C.red,fontSize:13}}>৳{e.amount.toLocaleString()}</div>
              </div>
            ))}
            <div style={{marginTop:8,display:"flex",justifyContent:"space-between",padding:"8px 0",borderTop:`1px solid ${C.border}`}}>
              <span style={{fontSize:12,fontWeight:700}}>মোট</span>
              <span style={{fontWeight:800,color:C.red}}>৳{totalExpense.toLocaleString()}</span>
            </div>
          </div>

          {/* Payment list (admin only) */}
          {(isAdmin||hasPerm("payment_view"))&&(
            <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:13}}>
              <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>💳 পেমেন্ট হিস্ট্রি</div>
              {members.filter(m=>m.paid).map(m=>(
                <div key={m.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:`1px solid ${C.border}`}}>
                  <div>
                    <div style={{fontSize:12,fontWeight:600}}>{m.name}</div>
                    <div style={{fontSize:9,color:C.muted}}>{m.code} · {m.joinMonth}</div>
                  </div>
                  <Bdg c={C.green} ch={`✅ ৳${m.fee}`} sm/>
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
            {isAdmin&&<Btn ch="+ যোগ করুন" onClick={()=>{setEditMod(null);setShowModForm(true);}} color={C.accent} sm/>}
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"8px 11px"}}>
            {mods.map(mod=>{
              const replyCount=modReplyCounts[mod.id]||0;
              return(
                <div key={mod.id} style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:"12px 13px",marginBottom:7}}>
                  <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:7}}>
                    <Av src={mod.avatar} name={mod.name} color={mod.color} size={44}/>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:6}}>
                        {mod.name}
                        <div style={{width:7,height:7,borderRadius:"50%",background:mod.online?C.green:C.border}}/>
                        {mod.role==="admin"&&<Bdg c={C.amber} ch="👑 Admin" sm/>}
                      </div>
                      <div style={{fontSize:11,color:C.muted}}>{mod.phone}</div>
                      <div style={{fontSize:10,color:C.muted}}>{mod.email||""}</div>
                    </div>
                    <div style={{textAlign:"center"}}>
                      <div style={{fontSize:22,fontWeight:800,color:mod.color}}>{replyCount}</div>
                      <div style={{fontSize:9,color:C.muted}}>রিপ্লাই</div>
                    </div>
                  </div>
                  {/* Permissions preview */}
                  <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:7}}>
                    {mod.role==="admin"?(
                      <Bdg c={C.amber} ch="✅ সব পারমিশন" sm/>
                    ):ALL_PERMISSIONS.filter(p=>mod.permissions?.includes(p.id)).slice(0,4).map(p=>(
                      <Bdg key={p.id} c={C.accent} ch={p.label} sm/>
                    ))}
                    {mod.role!=="admin"&&mod.permissions?.length>4&&<Bdg c={C.muted} ch={`+${mod.permissions.length-4} আরো`} sm/>}
                  </div>
                  {mod.note&&<div style={{fontSize:10,color:C.muted,fontStyle:"italic",marginBottom:6}}>📝 {mod.note}</div>}
                  {isAdmin&&mod.role!=="admin"&&(
                    <div style={{display:"flex",gap:5}}>
                      <Btn ch="✏️ এডিট" onClick={()=>{setEditMod(mod);setShowModForm(true);}} color={C.accent} sm st={{flex:1}}/>
                      <Btn ch="🗑️ মুছুন" onClick={()=>{if(window.confirm(`${mod.name} কে মুছবেন?`))setMods(prev=>prev.filter(m=>m.id!==mod.id));}} color={C.red} sm st={{flex:1}}/>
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
            <span style={{fontWeight:700,fontSize:13}}>📊 পরিসংখ্যান ও রিপোর্ট</span>
            <select value={statsPeriod} onChange={e=>setStatsPeriod(e.target.value)}
              style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:10,padding:"4px 7px",outline:"none"}}>
              <option value="week">এই সপ্তাহ</option><option value="month">এই মাস</option><option value="year">এই বছর</option>
            </select>
          </div>
          {/* Overview */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:11}}>
            {[
              {ic:"📥",l:"মোট বার্তা",v:msgs.length,c:C.accent},
              {ic:"🎓",l:"মোট সদস্য", v:members.length,c:C.purple},
              {ic:"✅",l:"পেইড",      v:members.filter(m=>m.paid).length,c:C.green},
              {ic:"❌",l:"বকেয়া",    v:members.filter(m=>!m.paid).length,c:C.red},
              {ic:"💰",l:"মোট আয়",   v:`৳${totalRevenue.toLocaleString()}`,c:C.green},
              {ic:"💸",l:"মোট খরচ",  v:`৳${totalExpense.toLocaleString()}`,c:C.red},
            ].map((i,x)=>(
              <div key={x} style={{background:C.panel,border:`1px solid ${i.c}33`,borderRadius:11,padding:"12px 10px",textAlign:"center"}}>
                <div style={{fontSize:20,marginBottom:4}}>{i.ic}</div>
                <div style={{fontSize:typeof i.v==="string"?14:24,fontWeight:800,color:i.c}}>{i.v}</div>
                <div style={{fontSize:9,color:C.muted,marginTop:2}}>{i.l}</div>
              </div>
            ))}
          </div>
          {/* Course breakdown */}
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12,marginBottom:10}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>কোর্স বিশ্লেষণ</div>
            {COURSE_TYPES.map(ct=>{
              const cnt=members.filter(m=>m.courseType===ct.id).length;
              const pct=Math.round((cnt/Math.max(members.length,1))*100);
              return(
                <div key={ct.id} style={{marginBottom:9}}>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
                    <span>{ct.icon} {ct.name}</span><span style={{color:ct.color,fontWeight:700}}>{cnt} জন · {pct}%</span>
                  </div>
                  <div style={{height:5,background:C.panel2,borderRadius:3}}>
                    <div style={{height:"100%",width:`${pct}%`,background:ct.color,borderRadius:3}}/>
                  </div>
                </div>
              );
            })}
          </div>
          {/* District breakdown */}
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12,marginBottom:10}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>জেলা ভিত্তিক সদস্য</div>
            {[...new Set(members.map(m=>m.district))].map(d=>{
              const cnt=members.filter(m=>m.district===d).length;
              return(
                <div key={d} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
                  <span style={{fontSize:11}}>📍 {d}</span><Bdg c={C.accent} ch={`${cnt} জন`} sm/>
                </div>
              );
            })}
          </div>
          {/* Moderator performance */}
          <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12,marginBottom:10}}>
            <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>👥 মডারেটর পারফরম্যান্স</div>
            {mods.map(mod=>{
              const r=modReplyCounts[mod.id]||0;
              return(
                <div key={mod.id} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderBottom:`1px solid ${C.border}`}}>
                  <Av src={null} name={mod.name} color={mod.color} size={30}/>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:600,fontSize:12}}>{mod.name}</div>
                    <div style={{fontSize:10,color:C.muted}}>{mod.role}</div>
                  </div>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontWeight:800,fontSize:18,color:mod.color}}>{r}</div>
                    <div style={{fontSize:9,color:C.muted}}>রিপ্লাই</div>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Download buttons */}
          {hasPerm("download")&&(
            <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:11,padding:12}}>
              <div style={{fontWeight:600,fontSize:12,marginBottom:9}}>⬇️ রিপোর্ট ডাউনলোড</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                {[
                  {l:"📊 সদস্য তালিকা (CSV)",ch:"CSV"},
                  {l:"💰 আর্থিক রিপোর্ট (CSV)",ch:"CSV"},
                  {l:"📋 সম্পূর্ণ রিপোর্ট (PDF)",ch:"PDF"},
                  {l:"📈 পরিসংখ্যান (PDF)",ch:"PDF"},
                ].map((b,i)=>(
                  <button key={i} onClick={()=>showToast("⬇️ রিপোর্ট তৈরি হচ্ছে...",C.accent)}
                    style={{background:C.panel2,border:`1px solid ${C.border}`,borderRadius:8,
                      padding:"9px 7px",color:C.text,fontSize:11,cursor:"pointer",textAlign:"center",lineHeight:1.5}}>
                    {b.l}
                  </button>
                ))}
              </div>
              <div style={{fontSize:10,color:C.muted,marginTop:8,textAlign:"center"}}>
                * Excel/PDF এক্সপোর্ট production-এ backend সংযুক্ত করলে কাজ করবে
              </div>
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

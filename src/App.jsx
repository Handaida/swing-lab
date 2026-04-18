import { useState, useRef, useCallback, useMemo, useEffect } from "react";

const DEFAULT_PLAYERS = [
  { id: "tiger", name: "타이거 우즈", nameEn: "Tiger Woods", emoji: "🐅", country: "🇺🇸" },
  { id: "rory", name: "로리 맥길로이", nameEn: "Rory McIlroy", emoji: "🏌️", country: "🇬🇧" },
  { id: "jon", name: "존 람", nameEn: "Jon Rahm", emoji: "💪", country: "🇪🇸" },
  { id: "scottie", name: "스코티 셰플러", nameEn: "Scottie Scheffler", emoji: "⭐", country: "🇺🇸" },
  { id: "collin", name: "콜린 모리카와", nameEn: "Collin Morikawa", emoji: "🎯", country: "🇺🇸" },
  { id: "dustin", name: "더스틴 존슨", nameEn: "Dustin Johnson", emoji: "🔥", country: "🇺🇸" },
  { id: "brooks", name: "브룩스 켑카", nameEn: "Brooks Koepka", emoji: "💥", country: "🇺🇸" },
  { id: "justin", name: "저스틴 토마스", nameEn: "Justin Thomas", emoji: "🏆", country: "🇺🇸" },
  { id: "xander", name: "잰더 쇼플리", nameEn: "Xander Schauffele", emoji: "🥇", country: "🇺🇸" },
  { id: "nelly", name: "넬리 코르다", nameEn: "Nelly Korda", emoji: "👑", country: "🇺🇸" },
  { id: "lydia", name: "리디아 고", nameEn: "Lydia Ko", emoji: "🌟", country: "🇳🇿" },
  { id: "jin", name: "고진영", nameEn: "Ko Jin-young", emoji: "🇰🇷", country: "🇰🇷" },
  { id: "sei", name: "김세영", nameEn: "Kim Sei-young", emoji: "🇰🇷", country: "🇰🇷" },
  { id: "inbee", name: "박인비", nameEn: "Park In-bee", emoji: "🏅", country: "🇰🇷" },
  { id: "tom", name: "톰 김", nameEn: "Tom Kim", emoji: "🇰🇷", country: "🇰🇷" },
];

const CLUBS = [
  { id: "driver", name: "드라이버", icon: "🏌️", desc: "Driver" },
  { id: "wood", name: "우드", icon: "🪵", desc: "Fairway Wood" },
  { id: "iron", name: "아이언", icon: "⛳", desc: "Iron" },
  { id: "wedge", name: "웨지", icon: "🎯", desc: "Wedge" },
  { id: "putter", name: "퍼터", icon: "🕳️", desc: "Putter" },
];

const SEARCH_VARIATIONS = [
  "{name} {club} swing slow motion", "{name} {club} swing face on",
  "{name} {club} swing down the line", "{name} {club} swing analysis",
  "{name} {club} swing tips", "{name} {club} swing compilation",
  "{name} {club} swing highlights", "{name} {club} swing drill",
];

const CHECKPOINTS = [
  { id: "address", name: "어드레스", icon: "🎯", hint: "셋업·그립·자세" },
  { id: "takeaway", name: "테이크어웨이", icon: "↗️", hint: "초기 백스윙" },
  { id: "backswing", name: "백스윙 탑", icon: "⬆️", hint: "최고 지점" },
  { id: "downswing", name: "다운스윙", icon: "⬇️", hint: "전환·하체 리드" },
  { id: "impact", name: "임팩트", icon: "💥", hint: "볼 접촉 순간" },
  { id: "follow", name: "팔로스루", icon: "➡️", hint: "임팩트 직후" },
  { id: "finish", name: "피니시", icon: "🏁", hint: "마무리 자세" },
];

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
const COUNTRY_FLAGS = ["🇰🇷","🇺🇸","🇬🇧","🇯🇵","🇪🇸","🇦🇺","🇳🇿","🇨🇦","🇩🇪","🇫🇷","🇮🇹","🇿🇦","🇸🇪","🇹🇭","🇨🇳","🇮🇳","🏳️"];
const PLAYER_EMOJIS = ["🏌️","⛳","🏆","⭐","🔥","💪","🎯","💥","👑","🥇","🌟","🏅","💎","🦅","🐅","🐉","🌊"];
const STORAGE_KEY = "swing-lab-data";

const getDaySeed = () => Math.floor(Date.now() / (1000 * 60 * 60 * 24));
function getSearchQueryText(nameEn, clubDesc, offset = 0) {
  const idx = (getDaySeed() + offset) % SEARCH_VARIATIONS.length;
  return SEARCH_VARIATIONS[idx].replace("{name}", nameEn).replace("{club}", clubDesc);
}

const saveToStorage = (data) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {} };
const loadFromStorage = () => { try { const r = localStorage.getItem(STORAGE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } };

function extractYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/) || url.match(/^([a-zA-Z0-9_-]{11})$/);
  return m ? m[1] : null;
}
const getYTSearchUrl = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const getYTEmbed = (id) => `https://www.youtube.com/embed/${id}?enablejsapi=1&rel=0`;

const tabList = [
  { id: "library", label: "라이브러리", icon: "📚" },
  { id: "compare", label: "비교", icon: "🔀" },
  { id: "journal", label: "연습 일지", icon: "📝" },
  { id: "collection", label: "컬렉션", icon: "💎" },
];

const todayStr = () => new Date().toISOString().split("T")[0];
const fmtDate = (s) => { const d = new Date(s); return `${d.getMonth()+1}월 ${d.getDate()}일`; };

/* ──── Video Player ──── */
function VideoPlayer({ src }) {
  const vRef = useRef(null), pRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [looping, setLooping] = useState(true);
  const [progress, setProgress] = useState(0);
  const [dur, setDur] = useState(0);
  const [cur, setCur] = useState(0);
  const toggle = () => { const v = vRef.current; if (!v) return; v.paused ? (v.play(), setPlaying(true)) : (v.pause(), setPlaying(false)); };
  const setSpd = (s) => { setSpeed(s); if (vRef.current) vRef.current.playbackRate = s; };
  const toggleLoop = () => setLooping(l => { if (vRef.current) vRef.current.loop = !l; return !l; });
  const step = (d) => { const v = vRef.current; if (!v) return; v.pause(); setPlaying(false); v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + d / 30)); };
  const onTime = () => { const v = vRef.current; if (!v || !v.duration) return; setProgress(v.currentTime / v.duration * 100); setCur(v.currentTime); };
  const seek = (e) => { const v = vRef.current, b = pRef.current; if (!v || !b || !v.duration) return; const r = b.getBoundingClientRect(); v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration; };
  const fmt = (t) => !t || isNaN(t) ? "0:00.0" : `${Math.floor(t/60)}:${Math.floor(t%60).toString().padStart(2,"0")}.${Math.floor(t%1*10)}`;
  useEffect(() => { const v = vRef.current; if (v) { v.loop = looping; v.playbackRate = speed; } }, [src]);
  return (
    <div style={vp.w}>
      <div style={vp.vb} onClick={toggle}>
        <video ref={vRef} src={src} loop={looping} onTimeUpdate={onTime} onLoadedMetadata={() => setDur(vRef.current?.duration || 0)} onEnded={() => setPlaying(false)} style={vp.v} playsInline />
        {!playing && <div style={vp.ov}><div style={vp.pc}>▶</div></div>}
      </div>
      <div ref={pRef} style={vp.pb} onClick={seek}><div style={{...vp.pf,width:`${progress}%`}}/><div style={{...vp.pt,left:`calc(${progress}% - 5px)`}}/></div>
      <div style={vp.cw}>
        <div style={vp.cr}>
          <button onClick={()=>step(-1)} style={vp.ib}>⏮</button>
          <button onClick={toggle} style={vp.mp}>{playing?"⏸":"▶"}</button>
          <button onClick={()=>step(1)} style={vp.ib}>⏭</button>
          <span style={vp.tc}>{fmt(cur)}<span style={{margin:"0 2px",opacity:.4}}>/</span>{fmt(dur)}</span>
          <button onClick={toggleLoop} style={{...vp.ib,...(looping?vp.ai:{})}}>🔁</button>
        </div>
        <div style={vp.sb}>{SPEEDS.map(s=><button key={s} onClick={()=>setSpd(s)} style={{...vp.sc,...(speed===s?vp.sca:{})}}>{s}x</button>)}</div>
      </div>
    </div>
  );
}
const vp={w:{borderRadius:14,overflow:"hidden",background:"#080b09",border:"1px solid rgba(255,255,255,0.07)"},vb:{position:"relative",background:"#000",cursor:"pointer"},v:{display:"block",width:"100%",maxHeight:380,objectFit:"contain",background:"#000"},ov:{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.3)"},pc:{width:54,height:54,borderRadius:"50%",background:"rgba(46,204,113,0.9)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,color:"#fff",paddingLeft:3,boxShadow:"0 4px 20px rgba(46,204,113,0.4)"},pb:{position:"relative",height:5,background:"rgba(255,255,255,0.08)",cursor:"pointer"},pf:{height:"100%",background:"linear-gradient(90deg,#1a9c54,#2ecc71)",transition:"width 0.08s linear"},pt:{position:"absolute",top:-3,width:11,height:11,borderRadius:"50%",background:"#2ecc71",boxShadow:"0 0 8px rgba(46,204,113,0.5)",transition:"left 0.08s linear"},cw:{padding:"10px 12px"},cr:{display:"flex",alignItems:"center",gap:5},ib:{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.07)",color:"#aaa",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},ai:{background:"rgba(46,204,113,0.15)",borderColor:"rgba(46,204,113,0.35)",color:"#2ecc71"},mp:{background:"linear-gradient(135deg,#1a9c54,#2ecc71)",border:"none",color:"#fff",width:36,height:36,borderRadius:10,cursor:"pointer",fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 12px rgba(46,204,113,0.3)",paddingLeft:1,flexShrink:0},tc:{fontSize:11,color:"rgba(255,255,255,0.4)",fontFamily:"'Outfit',monospace",flex:1,marginLeft:6},sb:{display:"flex",gap:3,marginTop:8},sc:{flex:1,padding:"5px 0",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:6,color:"rgba(255,255,255,0.4)",fontSize:11,fontFamily:"'Outfit'",fontWeight:600,cursor:"pointer",textAlign:"center"},sca:{background:"rgba(46,204,113,0.18)",borderColor:"#2ecc71",color:"#2ecc71"}};

/* ──── YouTube Discover Card ──── */
function DiscoverCard({ playerName, playerNameEn, clubDesc, onAddVideo, playerId, clubId }) {
  const [offset, setOffset] = useState(0);
  const [quickUrl, setQuickUrl] = useState("");
  const [quickTitle, setQuickTitle] = useState("");
  const [showQuick, setShowQuick] = useState(false);
  const query = getSearchQueryText(playerNameEn, clubDesc, offset);
  const quickVideoId = extractYouTubeId(quickUrl);
  const handleQuickAdd = (bk) => { if (!quickVideoId) return; onAddVideo({ id: `v_${Date.now()}`, playerId, clubId, videoId: quickVideoId, url: quickUrl, title: quickTitle.trim() || "스윙 영상", bookmarked: bk, addedAt: Date.now() }); setQuickUrl(""); setQuickTitle(""); setShowQuick(false); };
  return (
    <div style={dc.w}>
      <div style={dc.sa}><div style={dc.ic}>🔍</div><div style={{flex:1}}><p style={dc.hd}>{playerName}의 스윙 영상 찾기</p><p style={dc.sub}>YouTube에서 마음에 드는 영상을 찾아 등록하세요</p></div></div>
      <div style={dc.qb}><span style={dc.qBdg}>추천 검색어</span><span style={dc.qt}>{query}</span><button onClick={()=>setOffset(o=>o+1)} style={dc.rb}>🔄</button></div>
      <a href={getYTSearchUrl(query)} target="_blank" rel="noopener noreferrer" style={dc.yb}>▶ YouTube에서 검색하기</a>
      {!showQuick ? <button onClick={()=>setShowQuick(true)} style={dc.pt}>📋 영상 URL 빠른 등록</button> : (
        <div style={dc.qf}>
          <p style={dc.tip}>YouTube에서 영상의 <strong>공유</strong> → <strong>복사</strong> → 아래에 붙여넣기</p>
          <input style={dc.inp} value={quickUrl} onChange={e=>setQuickUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." autoFocus />
          {quickUrl && !quickVideoId && <p style={{fontSize:11,color:"#e74c3c",marginBottom:4}}>올바른 YouTube URL을 입력해주세요</p>}
          {quickVideoId && <div style={{marginTop:8}}><div style={dc.pvt}><img src={`https://img.youtube.com/vi/${quickVideoId}/mqdefault.jpg`} alt="" style={{width:"100%",display:"block",objectFit:"cover"}} /></div><input style={dc.inp} value={quickTitle} onChange={e=>setQuickTitle(e.target.value)} placeholder="영상 제목 (선택)" /><div style={{display:"flex",gap:6,marginTop:6}}><button onClick={()=>handleQuickAdd(false)} style={dc.ab}>등록</button><button onClick={()=>handleQuickAdd(true)} style={dc.abk}>⭐ 컬렉션에도 저장</button></div></div>}
          <button onClick={()=>{setShowQuick(false);setQuickUrl("");setQuickTitle("");}} style={dc.cb}>닫기</button>
        </div>
      )}
    </div>
  );
}
const dc={w:{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:20,textAlign:"center"},sa:{display:"flex",alignItems:"center",gap:14,marginBottom:16,textAlign:"left"},ic:{fontSize:28,width:52,height:52,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(46,204,113,0.1)",borderRadius:14,flexShrink:0},hd:{fontSize:15,fontWeight:700,marginBottom:3},sub:{fontSize:12,color:"rgba(255,255,255,0.45)",lineHeight:1.4},qb:{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",background:"rgba(46,204,113,0.05)",border:"1px solid rgba(46,204,113,0.12)",borderRadius:10,marginBottom:14},qBdg:{fontSize:10,fontWeight:700,color:"#2ecc71",background:"rgba(46,204,113,0.15)",padding:"3px 8px",borderRadius:5,whiteSpace:"nowrap"},qt:{flex:1,fontSize:12,color:"rgba(255,255,255,0.6)",fontStyle:"italic",textAlign:"left",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},rb:{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,width:32,height:32,cursor:"pointer",fontSize:14,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},yb:{display:"block",padding:"12px 0",background:"linear-gradient(135deg,#c4302b,#e74c3c)",border:"none",borderRadius:12,color:"#fff",fontSize:14,fontWeight:600,textDecoration:"none",cursor:"pointer",fontFamily:"'Noto Sans KR'",boxShadow:"0 4px 16px rgba(231,76,60,0.25)",marginBottom:12},pt:{width:"100%",padding:"10px 0",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,color:"rgba(255,255,255,0.6)",fontSize:13,fontWeight:500,cursor:"pointer",fontFamily:"'Noto Sans KR'"},qf:{marginTop:12,padding:14,background:"rgba(46,204,113,0.04)",border:"1px solid rgba(46,204,113,0.15)",borderRadius:12,textAlign:"left"},tip:{fontSize:11,color:"rgba(255,255,255,0.55)",lineHeight:1.5,marginBottom:8},inp:{width:"100%",padding:"10px 12px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,color:"#fff",fontSize:13,fontFamily:"'Noto Sans KR'",outline:"none",marginBottom:6},pvt:{borderRadius:10,overflow:"hidden",marginBottom:8,background:"#000",aspectRatio:"16/9"},ab:{flex:1,padding:"8px 0",background:"rgba(46,204,113,0.12)",border:"1px solid rgba(46,204,113,0.3)",borderRadius:8,color:"#2ecc71",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'"},abk:{flex:1.3,padding:"8px 0",background:"rgba(241,196,15,0.1)",border:"1px solid rgba(241,196,15,0.3)",borderRadius:8,color:"#f1c40f",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'"},cb:{width:"100%",padding:"6px 0",background:"none",border:"none",color:"rgba(255,255,255,0.3)",fontSize:11,cursor:"pointer",fontFamily:"'Noto Sans KR'",marginTop:6}};

/* ──── Modals ──── */
function AddPlayerModal({ onAdd, onClose, hiddenDefaults, onRestore }) {
  const [name, setName] = useState(""), [nameEn, setNameEn] = useState(""), [country, setCountry] = useState("🇰🇷"), [emoji, setEmoji] = useState("🏌️");
  const [showF, setShowF] = useState(false), [showE, setShowE] = useState(false);
  const [tab, setTab] = useState("add");
  const submit = () => { if (!name.trim()) return; onAdd({ id: `c_${Date.now()}`, name: name.trim(), nameEn: nameEn.trim() || name.trim(), country, emoji, custom: true }); };
  return (
    <div style={md.o} onClick={onClose}><div style={md.b} onClick={e=>e.stopPropagation()}>
      <div style={md.h}><h3 style={{fontSize:16,fontWeight:700}}>선수 추가</h3><button onClick={onClose} style={md.cb}>✕</button></div>
      {hiddenDefaults.length > 0 && (
        <div style={{display:"flex",borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
          <button onClick={()=>setTab("add")} style={{...md.mtab,...(tab==="add"?md.mtabA:{})}}>새 선수 추가</button>
          <button onClick={()=>setTab("restore")} style={{...md.mtab,...(tab==="restore"?md.mtabA:{})}}>삭제된 선수 복원 ({hiddenDefaults.length})</button>
        </div>
      )}
      {tab === "add" ? (
        <div style={{padding:"16px 20px"}}>
          <label style={md.l}>선수 이름 (한글) *</label>
          <input style={md.i} value={name} onChange={e=>setName(e.target.value)} placeholder="예: 임성재" />
          <label style={md.l}>선수 이름 (영문)</label>
          <input style={md.i} value={nameEn} onChange={e=>setNameEn(e.target.value)} placeholder="예: Im Sung-jae" />
          <div style={{display:"flex",gap:12,marginTop:4}}>
            <div style={{flex:1}}><label style={md.l}>국가</label><div style={{position:"relative"}}><button style={md.pb} onClick={()=>{setShowF(!showF);setShowE(false);}}>{country} 변경</button>{showF&&<div style={md.pd}>{COUNTRY_FLAGS.map(f=><button key={f} onClick={()=>{setCountry(f);setShowF(false);}} style={md.pi}>{f}</button>)}</div>}</div></div>
            <div style={{flex:1}}><label style={md.l}>아이콘</label><div style={{position:"relative"}}><button style={md.pb} onClick={()=>{setShowE(!showE);setShowF(false);}}>{emoji} 변경</button>{showE&&<div style={md.pd}>{PLAYER_EMOJIS.map(e=><button key={e} onClick={()=>{setEmoji(e);setShowE(false);}} style={md.pi}>{e}</button>)}</div>}</div></div>
          </div>
          <div style={md.f}><button onClick={onClose} style={md.cancel}>취소</button><button onClick={submit} style={{...md.add,opacity:name.trim()?1:0.4}}>추가</button></div>
        </div>
      ) : (
        <div style={{padding:"16px 20px"}}>
          <p style={{fontSize:12,color:"rgba(255,255,255,0.45)",marginBottom:12}}>삭제했던 기본 선수를 복원할 수 있어요</p>
          <div style={{display:"flex",flexDirection:"column",gap:6}}>
            {hiddenDefaults.map(p => (
              <div key={p.id} style={md.restoreRow}>
                <span style={{fontSize:20}}>{p.emoji}</span>
                <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600}}>{p.country} {p.name}</div><div style={{fontSize:11,color:"rgba(255,255,255,0.35)"}}>{p.nameEn}</div></div>
                <button onClick={()=>onRestore(p.id)} style={md.restoreBtn}>복원</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div></div>
  );
}
const md={o:{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100,padding:16},b:{background:"#131917",borderRadius:18,border:"1px solid rgba(255,255,255,0.1)",width:"100%",maxWidth:440,overflow:"hidden",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.6)"},h:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px",borderBottom:"1px solid rgba(255,255,255,0.06)"},cb:{background:"rgba(255,255,255,0.06)",border:"none",color:"rgba(255,255,255,0.5)",width:28,height:28,borderRadius:"50%",cursor:"pointer",fontSize:13},l:{display:"block",fontSize:12,fontWeight:600,color:"rgba(255,255,255,0.45)",marginBottom:6,marginTop:12},i:{width:"100%",padding:"10px 14px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,color:"#fff",fontSize:14,fontFamily:"'Noto Sans KR'",outline:"none"},pb:{width:"100%",padding:"8px 12px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,color:"#fff",fontSize:14,cursor:"pointer",textAlign:"left",fontFamily:"'Noto Sans KR'"},pd:{position:"absolute",top:"100%",left:0,right:0,background:"#1a1f1c",border:"1px solid rgba(255,255,255,0.1)",borderRadius:10,padding:8,display:"flex",flexWrap:"wrap",gap:4,zIndex:10,marginTop:4,boxShadow:"0 8px 24px rgba(0,0,0,0.5)"},pi:{width:36,height:36,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,cursor:"pointer",fontSize:18},f:{display:"flex",justifyContent:"flex-end",gap:8,paddingTop:16},cancel:{padding:"8px 18px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,color:"rgba(255,255,255,0.6)",fontSize:13,cursor:"pointer",fontFamily:"'Noto Sans KR'"},add:{padding:"8px 24px",background:"linear-gradient(135deg,#1a9c54,#2ecc71)",border:"none",borderRadius:8,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'"},mtab:{flex:1,padding:"10px 0",background:"transparent",border:"none",color:"rgba(255,255,255,0.4)",fontSize:12,fontFamily:"'Noto Sans KR'",cursor:"pointer",fontWeight:500},mtabA:{color:"#2ecc71",fontWeight:600,borderBottom:"2px solid #2ecc71"},restoreRow:{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:10},restoreBtn:{padding:"6px 14px",background:"rgba(46,204,113,0.12)",border:"1px solid rgba(46,204,113,0.3)",borderRadius:8,color:"#2ecc71",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'"}};

/* ──── Swing Memo ──── */
function SwingMemo({ playerId, clubId, memos, onUpdate }) {
  const key = `${playerId}-${clubId}`; const data = memos[key] || { checkpoints: {}, freeNote: "" };
  const [expanded, setExpanded] = useState(null);
  const update = (p) => onUpdate(key, { ...data, ...p });
  const updateCp = (id, t) => update({ checkpoints: { ...data.checkpoints, [id]: t } });
  const cnt = Object.values(data.checkpoints).filter(v => v?.trim()).length + (data.freeNote?.trim() ? 1 : 0);
  return (
    <div style={sm.w}>
      <div style={sm.h}><div><h4 style={sm.t}>📌 스윙 체크포인트 메모</h4><p style={sm.sub}>선수 자세의 관찰 포인트를 기록하세요</p></div>{cnt > 0 && <span style={sm.cnt}>{cnt}개</span>}</div>
      <div style={sm.g}>{CHECKPOINTS.map(cp => {
        const t = data.checkpoints[cp.id] || ""; const o = expanded === cp.id; const has = t.trim().length > 0;
        return <div key={cp.id} style={{...sm.cb,...(has?sm.cf:{})}}><button onClick={()=>setExpanded(o?null:cp.id)} style={sm.cBtn}><span style={{fontSize:16}}>{cp.icon}</span><div style={{flex:1,textAlign:"left"}}><div style={sm.cn}>{cp.name}</div><div style={sm.ch}>{has?t.split("\n")[0].slice(0,30)+(t.length>30?"...":""):cp.hint}</div></div><span style={{...sm.ar,transform:o?"rotate(180deg)":""}}>▾</span></button>{o&&<div style={sm.ce}><textarea value={t} onChange={e=>updateCp(cp.id,e.target.value)} placeholder={`${cp.name} 관련 관찰...\n예: ${cp.hint}`} style={sm.ta} rows={3} /></div>}</div>;
      })}</div>
      <div style={sm.fr}><label style={sm.fl}>💭 자유 메모</label><textarea value={data.freeNote||""} onChange={e=>update({freeNote:e.target.value})} placeholder="이 선수 스윙에서 느낀 점..." style={sm.ta} rows={2} /></div>
    </div>
  );
}
const sm={w:{marginTop:20,padding:16,background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:16},h:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14,gap:12},t:{fontSize:14,fontWeight:700,marginBottom:2},sub:{fontSize:11,color:"rgba(255,255,255,0.4)"},cnt:{fontSize:10,fontWeight:700,color:"#2ecc71",background:"rgba(46,204,113,0.12)",padding:"3px 8px",borderRadius:6,whiteSpace:"nowrap"},g:{display:"flex",flexDirection:"column",gap:6},cb:{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:10,overflow:"hidden"},cf:{borderColor:"rgba(46,204,113,0.25)",background:"rgba(46,204,113,0.04)"},cBtn:{width:"100%",display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:"transparent",border:"none",cursor:"pointer",fontFamily:"'Noto Sans KR'",color:"#e8efe9"},cn:{fontSize:13,fontWeight:600},ch:{fontSize:11,color:"rgba(255,255,255,0.4)",marginTop:2},ar:{fontSize:12,color:"rgba(255,255,255,0.3)",transition:"transform 0.2s"},ce:{padding:"0 12px 12px"},ta:{width:"100%",padding:"10px 12px",background:"rgba(0,0,0,0.3)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,color:"#fff",fontSize:13,fontFamily:"'Noto Sans KR'",outline:"none",resize:"vertical",lineHeight:1.5},fr:{marginTop:12,paddingTop:14,borderTop:"1px solid rgba(255,255,255,0.05)"},fl:{display:"block",fontSize:12,fontWeight:600,color:"rgba(255,255,255,0.55)",marginBottom:6}};

/* ──── Journal Form ──── */
function JournalForm({ entry, onSave, onClose, players }) {
  const [date, setDate] = useState(entry?.date || todayStr());
  const [clubId, setClubId] = useState(entry?.clubId || "driver");
  const [duration, setDuration] = useState(entry?.duration || 60);
  const [balls, setBalls] = useState(entry?.balls || 50);
  const [rating, setRating] = useState(entry?.rating || 3);
  const [good, setGood] = useState(entry?.good || "");
  const [improve, setImprove] = useState(entry?.improve || "");
  const [note, setNote] = useState(entry?.note || "");
  const [refPlayer, setRefPlayer] = useState(entry?.refPlayer || "");
  const submit = () => { onSave({ id: entry?.id || `j_${Date.now()}`, date, clubId, duration: Number(duration), balls: Number(balls), rating, good: good.trim(), improve: improve.trim(), note: note.trim(), refPlayer, createdAt: entry?.createdAt || Date.now() }); };
  return (
    <div style={md.o} onClick={onClose}><div style={{...md.b,maxWidth:500,maxHeight:"90vh",display:"flex",flexDirection:"column"}} onClick={e=>e.stopPropagation()}>
      <div style={md.h}><h3 style={{fontSize:16,fontWeight:700}}>{entry?"연습 일지 수정":"새 연습 일지"}</h3><button onClick={onClose} style={md.cb}>✕</button></div>
      <div style={{padding:"16px 20px",overflowY:"auto",flex:1}}>
        <div style={{display:"flex",gap:10}}><div style={{flex:1}}><label style={md.l}>날짜</label><input type="date" value={date} onChange={e=>setDate(e.target.value)} style={md.i} /></div><div style={{flex:1}}><label style={md.l}>클럽</label><select value={clubId} onChange={e=>setClubId(e.target.value)} style={{...md.i,cursor:"pointer"}}>{CLUBS.map(c=><option key={c.id} value={c.id} style={{background:"#1a1f1c"}}>{c.icon} {c.name}</option>)}</select></div></div>
        <div style={{display:"flex",gap:10}}><div style={{flex:1}}><label style={md.l}>시간 (분)</label><input type="number" value={duration} onChange={e=>setDuration(e.target.value)} style={md.i} min="0" /></div><div style={{flex:1}}><label style={md.l}>볼 개수</label><input type="number" value={balls} onChange={e=>setBalls(e.target.value)} style={md.i} min="0" /></div></div>
        <label style={md.l}>컨디션</label>
        <div style={{display:"flex",alignItems:"center",gap:2,padding:"6px 0"}}>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setRating(n)} style={{background:"none",border:"none",fontSize:28,cursor:"pointer",padding:2,color:n<=rating?"#f1c40f":"rgba(255,255,255,0.2)"}}>★</button>)}<span style={{fontSize:12,color:"rgba(255,255,255,0.5)",marginLeft:10}}>{["","아쉬웠어요","어려웠어요","무난했어요","좋았어요","최고!"][rating]}</span></div>
        <label style={md.l}>참고한 선수</label><select value={refPlayer} onChange={e=>setRefPlayer(e.target.value)} style={{...md.i,cursor:"pointer"}}><option value="" style={{background:"#1a1f1c"}}>선택 안함</option>{players.map(p=><option key={p.id} value={p.id} style={{background:"#1a1f1c"}}>{p.country} {p.name}</option>)}</select>
        <label style={md.l}>✅ 잘된 점</label><textarea value={good} onChange={e=>setGood(e.target.value)} placeholder="잘 된 부분?" style={{...md.i,minHeight:60,resize:"vertical",lineHeight:1.5}} rows={2} />
        <label style={md.l}>🎯 개선할 점</label><textarea value={improve} onChange={e=>setImprove(e.target.value)} placeholder="다음에 신경 쓸 부분?" style={{...md.i,minHeight:60,resize:"vertical",lineHeight:1.5}} rows={2} />
        <label style={md.l}>💭 메모</label><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="기타 기록..." style={{...md.i,minHeight:50,resize:"vertical",lineHeight:1.5}} rows={2} />
      </div>
      <div style={{display:"flex",justifyContent:"flex-end",gap:8,padding:"12px 20px",borderTop:"1px solid rgba(255,255,255,0.06)"}}><button onClick={onClose} style={md.cancel}>취소</button><button onClick={submit} style={md.add}>저장</button></div>
    </div></div>
  );
}

/* ════════ Main App ════════ */
export default function App() {
  const [activeTab, setActiveTab] = useState("library");
  const [players, setPlayers] = useState(DEFAULT_PLAYERS);
  const [hiddenIds, setHiddenIds] = useState([]);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [registeredVideos, setRegisteredVideos] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [journal, setJournal] = useState([]);
  const [memos, setMemos] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [selectedClub, setSelectedClub] = useState("driver");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [activeVidIdx, setActiveVidIdx] = useState(-1);
  const [userVideo, setUserVideo] = useState(null);
  const [comparePlayer, setComparePlayer] = useState(null);
  const [compareClub, setCompareClub] = useState("driver");
  const [compareVidIdx, setCompareVidIdx] = useState(-1);
  const [compareSearch, setCompareSearch] = useState("");
  const [showJournalForm, setShowJournalForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [journalFilter, setJournalFilter] = useState("all");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const fileInputRef = useRef(null);

  useEffect(() => {
    const data = loadFromStorage();
    if (data) {
      const customs = data.players?.filter(p => p.custom) || [];
      const order = data.playerOrder || [];
      const all = [...DEFAULT_PLAYERS, ...customs];
      if (order.length > 0) {
        const ordered = []; const remaining = [...all];
        order.forEach(id => { const idx = remaining.findIndex(p => p.id === id); if (idx >= 0) { ordered.push(remaining[idx]); remaining.splice(idx, 1); } });
        ordered.push(...remaining);
        setPlayers(ordered);
      } else { setPlayers(all); }
      if (data.hiddenIds) setHiddenIds(data.hiddenIds);
      if (data.pinnedIds) setPinnedIds(data.pinnedIds);
      if (data.videos) setRegisteredVideos(data.videos);
      if (data.favorites) setFavorites(data.favorites);
      if (data.journal) setJournal(data.journal);
      if (data.memos) setMemos(data.memos);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      saveToStorage({
        players: players.filter(p => p.custom),
        playerOrder: players.map(p => p.id),
        hiddenIds, pinnedIds,
        videos: registeredVideos, favorites, journal, memos,
      });
    }, 500);
    return () => clearTimeout(t);
  }, [players, hiddenIds, pinnedIds, registeredVideos, favorites, journal, memos, loaded]);

  // Visible players: not hidden, pinned first
  const visiblePlayers = useMemo(() => {
    const visible = players.filter(p => !hiddenIds.includes(p.id));
    const pinned = visible.filter(p => pinnedIds.includes(p.id));
    const unpinned = visible.filter(p => !pinnedIds.includes(p.id));
    return [...pinned, ...unpinned];
  }, [players, hiddenIds, pinnedIds]);

  const filteredPlayers = useMemo(() => {
    if (!searchQuery.trim()) return visiblePlayers;
    const q = searchQuery.toLowerCase();
    return visiblePlayers.filter(p => p.name.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q));
  }, [searchQuery, visiblePlayers]);

  const allVisibleForCompare = useMemo(() => {
    if (!compareSearch.trim()) return visiblePlayers;
    const q = compareSearch.toLowerCase();
    return visiblePlayers.filter(p => p.name.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q));
  }, [compareSearch, visiblePlayers]);

  const hiddenDefaults = useMemo(() => DEFAULT_PLAYERS.filter(p => hiddenIds.includes(p.id)), [hiddenIds]);

  const getVideos = useCallback((pid, cid) => registeredVideos.filter(v => v.playerId === pid && v.clubId === cid), [registeredVideos]);
  const countVideos = useCallback((pid) => registeredVideos.filter(v => v.playerId === pid).length, [registeredVideos]);
  const bookmarkedVideos = useMemo(() => registeredVideos.filter(v => v.bookmarked), [registeredVideos]);

  const currentVideos = selectedPlayer ? getVideos(selectedPlayer.id, selectedClub) : [];
  const compVideos = comparePlayer ? getVideos(comparePlayer.id, compareClub) : [];

  const addVideo = (vid) => { setRegisteredVideos(prev => [...prev, vid]); setActiveVidIdx(registeredVideos.filter(v => v.playerId === vid.playerId && v.clubId === vid.clubId).length); };
  const removeVideo = (vidId) => { setRegisteredVideos(prev => prev.filter(v => v.id !== vidId)); setActiveVidIdx(-1); };
  const toggleBookmark = (vidId) => setRegisteredVideos(prev => prev.map(v => v.id === vidId ? { ...v, bookmarked: !v.bookmarked } : v));

  const addPlayer = (p) => { setPlayers(prev => [...prev, p]); setShowAddPlayer(false); };
  const hidePlayer = (pid) => {
    const isCustom = players.find(p => p.id === pid)?.custom;
    if (isCustom) { setPlayers(prev => prev.filter(p => p.id !== pid)); setRegisteredVideos(prev => prev.filter(v => v.playerId !== pid)); }
    else { setHiddenIds(prev => [...prev, pid]); }
    setPinnedIds(prev => prev.filter(id => id !== pid));
    if (selectedPlayer?.id === pid) setSelectedPlayer(null);
  };
  const restorePlayer = (pid) => setHiddenIds(prev => prev.filter(id => id !== pid));
  const togglePin = (pid) => setPinnedIds(prev => prev.includes(pid) ? prev.filter(id => id !== pid) : [...prev, pid]);
  const movePlayer = (pid, dir) => {
    setPlayers(prev => {
      const idx = prev.findIndex(p => p.id === pid);
      if (idx < 0) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const arr = [...prev];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  };

  const toggleFavorite = useCallback((pid, cid) => { setFavorites(prev => { const k = `${pid}-${cid}`; if (prev.find(f => f.key === k)) return prev.filter(f => f.key !== k); const p = players.find(x => x.id === pid), c = CLUBS.find(x => x.id === cid); return [...prev, { key: k, playerId: pid, clubId: cid, playerName: p?.name, clubName: c?.name }]; }); }, [players]);
  const isFav = useCallback((pid, cid) => favorites.some(f => f.key === `${pid}-${cid}`), [favorites]);
  const updateMemo = useCallback((key, data) => setMemos(prev => ({ ...prev, [key]: data })), []);

  const saveJournal = (entry) => { setJournal(prev => { const exists = prev.find(e => e.id === entry.id); return exists ? prev.map(e => e.id === entry.id ? entry : e) : [entry, ...prev]; }); setShowJournalForm(false); setEditingEntry(null); };
  const deleteJournal = (id) => setJournal(prev => prev.filter(e => e.id !== id));
  const handleVideoUpload = (e) => { const f = e.target.files?.[0]; if (f?.type.startsWith("video/")) setUserVideo({ url: URL.createObjectURL(f), name: f.name }); };

  const filteredJournal = useMemo(() => journalFilter === "all" ? journal : journal.filter(e => e.clubId === journalFilter), [journal, journalFilter]);
  const journalStats = useMemo(() => ({ total: journal.length, totalMinutes: journal.reduce((s, e) => s + (e.duration || 0), 0), totalBalls: journal.reduce((s, e) => s + (e.balls || 0), 0), avgRating: journal.length ? (journal.reduce((s, e) => s + (e.rating || 0), 0) / journal.length).toFixed(1) : "-" }), [journal]);
  const filteredCollection = useMemo(() => collectionFilter === "all" ? bookmarkedVideos : bookmarkedVideos.filter(v => v.clubId === collectionFilter), [bookmarkedVideos, collectionFilter]);

  return (
    <div style={st.app}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Noto+Sans+KR:wght@300;400;500;600;700;900&display=swap');*{box-sizing:border-box;margin:0;padding:0}::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:rgba(255,255,255,0.03)}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.15);border-radius:3px}input::placeholder,textarea::placeholder{color:rgba(255,255,255,0.3)}@keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:none}select{appearance:none;background-image:url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23999' d='M6 9L1 4h10z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:32px!important}`}</style>

      {showAddPlayer && <AddPlayerModal onAdd={addPlayer} onClose={() => setShowAddPlayer(false)} hiddenDefaults={hiddenDefaults} onRestore={restorePlayer} />}
      {showJournalForm && <JournalForm entry={editingEntry} onSave={saveJournal} onClose={() => { setShowJournalForm(false); setEditingEntry(null); }} players={visiblePlayers} />}

      <header style={st.header}><div style={st.hi}><div style={st.la}><div style={st.li}>⛳</div><div><h1 style={st.t1}>Swing Lab</h1><p style={st.t2}>프로 스윙 분석 & 트레이닝</p></div></div></div></header>

      <nav style={st.tb}>{tabList.map(t => <button key={t.id} onClick={() => { setActiveTab(t.id); setEditMode(false); }} style={{...st.ti,...(activeTab===t.id?st.ta:{})}}><span style={{fontSize:15}}>{t.icon}</span><span>{t.label}</span>{t.id==="collection"&&bookmarkedVideos.length>0&&<span style={st.bg}>{bookmarkedVideos.length}</span>}{t.id==="journal"&&journal.length>0&&<span style={st.bg}>{journal.length}</span>}</button>)}</nav>

      <main style={st.mn}>

        {/* ═══ LIBRARY ═══ */}
        {activeTab === "library" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            {!editMode && <div style={st.sb}><span style={st.si}>🔍</span><input type="text" placeholder="선수 이름으로 검색" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setSelectedPlayer(null); }} style={st.sin} />{searchQuery && <button onClick={() => { setSearchQuery(""); setSelectedPlayer(null); }} style={st.xb}>✕</button>}</div>}

            {!selectedPlayer ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 8 }}>
                  <p style={st.sl}>{editMode ? "선수 관리" : (searchQuery ? `검색 결과 (${filteredPlayers.length})` : `선수 목록 (${visiblePlayers.length})`)}</p>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => setEditMode(!editMode)} style={{...st.editBtn,...(editMode?st.editBtnActive:{})}}>{editMode ? "✓ 완료" : "✎ 편집"}</button>
                    {!editMode && <button onClick={() => setShowAddPlayer(true)} style={st.addP}>+ 추가</button>}
                  </div>
                </div>

                {/* EDIT MODE */}
                {editMode ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {visiblePlayers.map((p, idx) => {
                      const isPinned = pinnedIds.includes(p.id);
                      return (
                        <div key={p.id} style={{...em.row,...(isPinned?em.pinned:{})}}>
                          <span style={{ fontSize: 20 }}>{p.emoji}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{p.country} {p.name}</div>
                            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{p.nameEn}{isPinned ? " · 📌 고정됨" : ""}</div>
                          </div>
                          <div style={em.actions}>
                            <button onClick={() => togglePin(p.id)} style={{...em.btn,...(isPinned?em.pinBtn:{})}} title={isPinned?"고정 해제":"상단 고정"}>📌</button>
                            <button onClick={() => movePlayer(p.id, -1)} style={em.btn} title="위로" disabled={idx===0}>↑</button>
                            <button onClick={() => movePlayer(p.id, 1)} style={em.btn} title="아래로" disabled={idx===visiblePlayers.length-1}>↓</button>
                            <button onClick={() => hidePlayer(p.id)} style={em.delBtn} title="삭제">✕</button>
                          </div>
                        </div>
                      );
                    })}
                    {hiddenDefaults.length > 0 && <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", textAlign: "center", marginTop: 8 }}>삭제된 기본 선수 {hiddenDefaults.length}명 · "+" 버튼에서 복원 가능</p>}
                  </div>
                ) : (
                  <>
                    <div style={st.pg}>{filteredPlayers.map((p, i) => (
                      <button key={p.id} onClick={() => { setSelectedPlayer(p); setActiveVidIdx(countVideos(p.id) > 0 ? 0 : -1); }} style={{...st.pc,animationDelay:`${i*0.03}s`}}
                        onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.borderColor="#2ecc71";}}
                        onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.borderColor="rgba(255,255,255,0.06)";}}>
                        {pinnedIds.includes(p.id) && <span style={st.pinBadge}>📌</span>}
                        <div style={st.pe}>{p.emoji}</div>
                        <div style={st.pi}><span style={st.pn}>{p.country} {p.name}</span><span style={st.pne}>{p.nameEn}</span></div>
                        {countVideos(p.id) > 0 && <span style={st.vc}>{countVideos(p.id)}</span>}
                      </button>
                    ))}</div>
                    {filteredPlayers.length === 0 && <div style={st.es}><p style={{ fontSize: 40 }}>🔍</p><p style={{ color: "rgba(255,255,255,0.5)" }}>검색 결과가 없습니다</p></div>}
                  </>
                )}
              </>
            ) : (
              /* Player Detail (same as before) */
              <div style={{ animation: "slideUp 0.35s ease" }}>
                <button onClick={() => setSelectedPlayer(null)} style={st.bb}>← 선수 목록</button>
                <div style={st.ph}><div style={st.pa}>{selectedPlayer.emoji}</div><div style={{flex:1}}><h2 style={st.pdn}>{selectedPlayer.country} {selectedPlayer.name}</h2><p style={st.pdne}>{selectedPlayer.nameEn}</p></div></div>
                <div style={st.clb}>{CLUBS.map(c=>{const cnt=getVideos(selectedPlayer.id,c.id).length;return<button key={c.id} onClick={()=>{setSelectedClub(c.id);setActiveVidIdx(cnt>0?0:-1);}} style={{...st.clbi,...(selectedClub===c.id?st.clba:{})}}><span>{c.icon}</span><span>{c.name}</span>{cnt>0&&<span style={st.clbCnt}>{cnt}</span>}</button>;})}</div>
                <div style={{animation:"slideUp 0.3s ease"}}>
                  <div style={st.vh}><h3 style={st.vt}>{selectedPlayer.name} — {CLUBS.find(c=>c.id===selectedClub)?.name}</h3><button onClick={()=>toggleFavorite(selectedPlayer.id,selectedClub)} style={{...st.fb,color:isFav(selectedPlayer.id,selectedClub)?"#f1c40f":"rgba(255,255,255,0.4)"}}>{isFav(selectedPlayer.id,selectedClub)?"★":"☆"}</button></div>
                  {currentVideos.length > 0 && <div style={st.vidTabs}>{currentVideos.map((v,i)=><div key={v.id} style={{display:"flex",alignItems:"center",gap:2}}><button onClick={()=>setActiveVidIdx(i)} style={{...st.vidTab,...(activeVidIdx===i?st.vidTabActive:{})}}>{v.bookmarked?"⭐":"🎬"} {v.title}</button><button onClick={()=>toggleBookmark(v.id)} style={{...st.bkBtn,color:v.bookmarked?"#f1c40f":"rgba(255,255,255,0.3)"}}>{v.bookmarked?"★":"☆"}</button><button onClick={()=>removeVideo(v.id)} style={st.vidTabDel}>✕</button></div>)}<button onClick={()=>setActiveVidIdx(-1)} style={{...st.vidTab,...(activeVidIdx===-1?st.vidTabActive:{})}}>🔍 영상 찾기</button></div>}
                  {activeVidIdx >= 0 && currentVideos.length > 0 && <div style={st.vcBox}><iframe src={getYTEmbed(currentVideos[Math.min(activeVidIdx,currentVideos.length-1)].videoId)} allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowFullScreen /></div>}
                  {(activeVidIdx===-1||currentVideos.length===0) && <DiscoverCard playerName={selectedPlayer.name} playerNameEn={selectedPlayer.nameEn} clubDesc={CLUBS.find(c=>c.id===selectedClub)?.desc||""} playerId={selectedPlayer.id} clubId={selectedClub} onAddVideo={addVideo} />}
                  <SwingMemo playerId={selectedPlayer.id} clubId={selectedClub} memos={memos} onUpdate={updateMemo} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ COMPARE ═══ */}
        {activeTab === "compare" && (
          <div style={{animation:"fadeIn 0.4s ease"}}>
            <div style={{marginBottom:24}}><h2 style={{fontSize:20,fontWeight:700,marginBottom:6}}>🔀 스윙 비교 모드</h2><p style={{fontSize:13,color:"rgba(255,255,255,0.45)"}}>프로와 나의 영상을 비교 · 속도 조절 · 프레임 분석</p></div>
            <div style={st.cs}>
              <div style={st.csh}><span style={st.csl}>🏌️ 프로 스윙</span></div>
              <div style={{...st.sb,marginBottom:10}}><span style={st.si}>🔍</span><input type="text" placeholder="선수 검색" value={compareSearch} onChange={e=>setCompareSearch(e.target.value)} style={st.sin} /></div>
              <div style={st.ml}>{allVisibleForCompare.map(p=><button key={p.id} onClick={()=>{setComparePlayer(p);setCompareSearch("");const v=registeredVideos.filter(v=>v.playerId===p.id);setCompareVidIdx(v.length>0?0:-1);}} style={{...st.mb,...(comparePlayer?.id===p.id?st.mba:{})}}>{p.country} {p.name}{registeredVideos.filter(v=>v.playerId===p.id).length>0?` (${registeredVideos.filter(v=>v.playerId===p.id).length})`:""}</button>)}</div>
              {comparePlayer && (<>
                <div style={st.mcb}>{CLUBS.map(c=>{const cnt=getVideos(comparePlayer.id,c.id).length;return<button key={c.id} onClick={()=>{setCompareClub(c.id);setCompareVidIdx(cnt>0?0:-1);}} style={{...st.mcbi,...(compareClub===c.id?st.mcba:{})}}>{c.icon} {c.name}{cnt>0?` (${cnt})`:""}</button>;})}</div>
                {compVideos.length>0?(<><div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:8}}>{compVideos.map((v,i)=><button key={v.id} onClick={()=>setCompareVidIdx(i)} style={{...st.vidTab,...(compareVidIdx===i?st.vidTabActive:{}),fontSize:11}}>{v.bookmarked?"⭐":"🎬"} {v.title}</button>)}</div><div style={st.vcsBox}><iframe src={getYTEmbed(compVideos[Math.min(compareVidIdx,compVideos.length-1)].videoId)} allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowFullScreen /></div></>):(<div style={{padding:"20px 0",textAlign:"center"}}><p style={{fontSize:13,color:"rgba(255,255,255,0.5)"}}>등록된 영상이 없습니다</p><p style={{fontSize:12,color:"rgba(255,255,255,0.35)"}}>라이브러리에서 먼저 영상을 등록해주세요</p></div>)}
              </>)}
            </div>
            <div style={st.cs}>
              <div style={st.csh}><span style={st.csl}>📱 나의 스윙</span><span style={st.feat}>속도·반복·프레임</span></div>
              {!userVideo ? (<div style={st.ua} onClick={()=>fileInputRef.current?.click()} onDragOver={e=>{e.preventDefault();e.currentTarget.style.borderColor="#2ecc71";}} onDragLeave={e=>{e.currentTarget.style.borderColor="rgba(255,255,255,0.12)";}} onDrop={e=>{e.preventDefault();e.currentTarget.style.borderColor="rgba(255,255,255,0.12)";const f=e.dataTransfer.files?.[0];if(f?.type.startsWith("video/"))setUserVideo({url:URL.createObjectURL(f),name:f.name});}}><div style={{fontSize:36,marginBottom:8}}>📤</div><p style={{fontSize:14,fontWeight:500,color:"rgba(255,255,255,0.6)"}}>영상을 드래그하거나 클릭하여 업로드</p><p style={{fontSize:12,color:"rgba(255,255,255,0.3)",marginTop:4}}>MP4, MOV, WebM</p><input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoUpload} style={{display:"none"}} /></div>) : (<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}><span style={{fontSize:13,fontWeight:600,color:"rgba(255,255,255,0.7)"}}>🎬 {userVideo.name}</span><button onClick={()=>{URL.revokeObjectURL(userVideo.url);setUserVideo(null);}} style={st.rb}>삭제</button></div><VideoPlayer src={userVideo.url} /></div>)}
            </div>
            {comparePlayer&&compVideos.length>0&&userVideo&&(<div style={st.sw}><h3 style={{fontSize:16,fontWeight:700,textAlign:"center",marginBottom:4}}>📐 상하 비교 뷰</h3><p style={{fontSize:12,color:"rgba(255,255,255,0.4)",textAlign:"center",marginBottom:16}}>두 영상을 동시에 재생하며 비교하세요</p><div style={st.sc}><div style={st.sp}><div style={st.sbar}><span style={st.stPro}>PRO</span><span style={st.sn}>{comparePlayer.name}·{CLUBS.find(c=>c.id===compareClub)?.name}</span></div><div style={st.sy}><iframe src={getYTEmbed(compVideos[Math.min(compareVidIdx,compVideos.length-1)].videoId)} allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowFullScreen /></div></div><div style={st.vd}><div style={st.vl}/><span style={st.vtx}>VS</span><div style={st.vl}/></div><div style={st.sp}><div style={st.sbar}><span style={st.stMy}>MY</span><span style={st.sn}>나의 스윙</span></div><VideoPlayer src={userVideo.url}/></div></div></div>)}
          </div>
        )}

        {/* ═══ JOURNAL ═══ */}
        {activeTab === "journal" && (
          <div style={{animation:"fadeIn 0.4s ease"}}>
            <div style={jl.hdr}><div><h2 style={{fontSize:20,fontWeight:700,marginBottom:4}}>📝 연습 일지</h2><p style={{fontSize:13,color:"rgba(255,255,255,0.45)"}}>연습 기록과 성장 추적</p></div><button onClick={()=>{setEditingEntry(null);setShowJournalForm(true);}} style={jl.addBtn}>+ 새 일지</button></div>
            {journal.length > 0 && <div style={jl.stats}><div style={jl.stat}><div style={jl.statN}>{journalStats.total}</div><div style={jl.statL}>세션</div></div><div style={jl.stat}><div style={jl.statN}>{Math.floor(journalStats.totalMinutes/60)}<span style={jl.statU}>h</span>{journalStats.totalMinutes%60}<span style={jl.statU}>m</span></div><div style={jl.statL}>연습시간</div></div><div style={jl.stat}><div style={jl.statN}>{journalStats.totalBalls.toLocaleString()}</div><div style={jl.statL}>볼 개수</div></div><div style={jl.stat}><div style={jl.statN}>{journalStats.avgRating}<span style={jl.statU}>/5</span></div><div style={jl.statL}>컨디션</div></div></div>}
            {journal.length > 0 && <div style={jl.filter}><button onClick={()=>setJournalFilter("all")} style={{...jl.fBtn,...(journalFilter==="all"?jl.fBtnA:{})}}>전체 ({journal.length})</button>{CLUBS.map(c=>{const cnt=journal.filter(e=>e.clubId===c.id).length;if(!cnt)return null;return<button key={c.id} onClick={()=>setJournalFilter(c.id)} style={{...jl.fBtn,...(journalFilter===c.id?jl.fBtnA:{})}}>{c.icon} {c.name} ({cnt})</button>;})}</div>}
            {journal.length===0?<div style={st.es}><p style={{fontSize:48,marginBottom:12}}>📝</p><p style={{color:"rgba(255,255,255,0.5)",fontSize:15}}>아직 연습 일지가 없습니다</p></div>:(
              <div style={{display:"flex",flexDirection:"column",gap:10}}>{filteredJournal.map(entry=>{const club=CLUBS.find(c=>c.id===entry.clubId);const refP=entry.refPlayer?players.find(p=>p.id===entry.refPlayer):null;return(<div key={entry.id} style={jl.entry}><div style={jl.eHdr}><div style={jl.eLeft}><div style={jl.eDate}>{fmtDate(entry.date)}</div><div style={jl.eClub}>{club?.icon} {club?.name}</div><div style={jl.eStars}>{"★".repeat(entry.rating)}<span style={{opacity:0.2}}>{"★".repeat(5-entry.rating)}</span></div></div><div style={{display:"flex",gap:4}}><button onClick={()=>{setEditingEntry(entry);setShowJournalForm(true);}} style={jl.eBtn}>✎</button><button onClick={()=>deleteJournal(entry.id)} style={jl.eBtnDel}>✕</button></div></div><div style={jl.eMeta}>{entry.duration>0&&<span>⏱️ {entry.duration}분</span>}{entry.balls>0&&<span>🏐 {entry.balls}볼</span>}{refP&&<span>👤 {refP.name}</span>}</div>{entry.good&&<div style={jl.eSec}><span style={jl.eSecLabel}>✅ 잘된 점</span><p style={jl.eText}>{entry.good}</p></div>}{entry.improve&&<div style={jl.eSec}><span style={jl.eSecLabel}>🎯 개선할 점</span><p style={jl.eText}>{entry.improve}</p></div>}{entry.note&&<div style={jl.eSec}><span style={jl.eSecLabel}>💭 메모</span><p style={jl.eText}>{entry.note}</p></div>}</div>);})}</div>
            )}
          </div>
        )}

        {/* ═══ COLLECTION ═══ */}
        {activeTab === "collection" && (
          <div style={{animation:"fadeIn 0.4s ease"}}>
            <div style={{marginBottom:16}}><h2 style={{fontSize:20,fontWeight:700,marginBottom:4}}>💎 내 컬렉션</h2><p style={{fontSize:13,color:"rgba(255,255,255,0.45)"}}>마음에 든 스윙 영상 모음</p></div>
            {bookmarkedVideos.length===0?(<div style={st.es}><p style={{fontSize:48,marginBottom:12}}>💎</p><p style={{color:"rgba(255,255,255,0.5)",fontSize:15}}>컬렉션이 비어있습니다</p><p style={{color:"rgba(255,255,255,0.3)",fontSize:13,marginTop:4,lineHeight:1.5}}>라이브러리에서 영상 등록 시<br/><span style={{color:"#f1c40f"}}>⭐ 컬렉션에도 저장</span>을 선택하세요</p></div>):(
              <><div style={jl.filter}><button onClick={()=>setCollectionFilter("all")} style={{...jl.fBtn,...(collectionFilter==="all"?jl.fBtnA:{})}}>전체 ({bookmarkedVideos.length})</button>{CLUBS.map(c=>{const cnt=bookmarkedVideos.filter(v=>v.clubId===c.id).length;if(!cnt)return null;return<button key={c.id} onClick={()=>setCollectionFilter(c.id)} style={{...jl.fBtn,...(collectionFilter===c.id?jl.fBtnA:{})}}>{c.icon} {c.name} ({cnt})</button>;})}</div>
              <div style={col.grid}>{filteredCollection.map(vid=>{const player=players.find(p=>p.id===vid.playerId);const club=CLUBS.find(c=>c.id===vid.clubId);return(<div key={vid.id} style={col.card}><div style={col.thumb}><iframe src={getYTEmbed(vid.videoId)} allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowFullScreen/></div><div style={col.info}><div style={col.title}>{vid.title}</div><div style={col.meta}><span>{player?.emoji} {player?.name}</span><span style={col.dot}>·</span><span>{club?.icon} {club?.name}</span></div><div style={col.actions}><button onClick={()=>{setSelectedPlayer(player);setSelectedClub(vid.clubId);const idx=getVideos(vid.playerId,vid.clubId).findIndex(v=>v.id===vid.id);setActiveVidIdx(idx);setActiveTab("library");}} style={col.openBtn}>▶ 열기</button><button onClick={()=>toggleBookmark(vid.id)} style={col.unbookmark}>★</button></div></div></div>);})}</div></>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

const em={row:{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:12,animation:"fadeIn 0.2s ease"},pinned:{borderColor:"rgba(46,204,113,0.25)",background:"rgba(46,204,113,0.04)"},actions:{display:"flex",gap:4},btn:{width:32,height:32,background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,color:"rgba(255,255,255,0.5)",fontSize:13,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"},pinBtn:{background:"rgba(46,204,113,0.12)",borderColor:"rgba(46,204,113,0.3)",color:"#2ecc71"},delBtn:{width:32,height:32,background:"rgba(231,76,60,0.1)",border:"1px solid rgba(231,76,60,0.2)",borderRadius:8,color:"#e74c3c",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}};

const st={app:{fontFamily:"'Noto Sans KR','Outfit',sans-serif",background:"linear-gradient(165deg,#0a0f0d 0%,#0d1a14 30%,#111b16 70%,#0a100e 100%)",minHeight:"100vh",color:"#e8efe9"},header:{background:"linear-gradient(180deg,rgba(46,204,113,0.08) 0%,transparent 100%)",borderBottom:"1px solid rgba(46,204,113,0.12)",padding:"16px 20px"},hi:{maxWidth:800,margin:"0 auto"},la:{display:"flex",alignItems:"center",gap:12},li:{fontSize:28,width:44,height:44,display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,#2ecc71,#1a9c54)",borderRadius:12,boxShadow:"0 4px 15px rgba(46,204,113,0.3)"},t1:{fontSize:22,fontFamily:"'Outfit'",fontWeight:800,background:"linear-gradient(135deg,#fff,#2ecc71)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"},t2:{fontSize:11,color:"rgba(255,255,255,0.4)"},tb:{display:"flex",gap:3,padding:"8px 12px",maxWidth:800,margin:"0 auto",borderBottom:"1px solid rgba(255,255,255,0.05)"},ti:{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:5,padding:"10px 4px",border:"none",background:"transparent",color:"rgba(255,255,255,0.4)",fontSize:12,fontFamily:"'Noto Sans KR'",fontWeight:500,borderRadius:10,cursor:"pointer"},ta:{background:"rgba(46,204,113,0.12)",color:"#2ecc71",fontWeight:600},bg:{background:"#2ecc71",color:"#000",fontSize:9,fontWeight:700,padding:"1px 5px",borderRadius:10},mn:{maxWidth:800,margin:"0 auto",padding:"16px 16px 40px"},sb:{position:"relative",marginBottom:20},si:{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",fontSize:15,zIndex:1},sin:{width:"100%",padding:"13px 40px 13px 42px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:14,color:"#fff",fontSize:14,fontFamily:"'Noto Sans KR'",outline:"none"},xb:{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"rgba(255,255,255,0.1)",border:"none",color:"rgba(255,255,255,0.5)",width:24,height:24,borderRadius:"50%",cursor:"pointer",fontSize:11},sl:{fontSize:13,color:"rgba(255,255,255,0.35)",fontWeight:500,margin:0},editBtn:{padding:"6px 14px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,color:"rgba(255,255,255,0.6)",fontSize:12,fontWeight:500,cursor:"pointer",fontFamily:"'Noto Sans KR'"},editBtnActive:{background:"rgba(46,204,113,0.15)",borderColor:"#2ecc71",color:"#2ecc71",fontWeight:600},addP:{padding:"6px 14px",background:"rgba(46,204,113,0.1)",border:"1px solid rgba(46,204,113,0.25)",borderRadius:8,color:"#2ecc71",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'"},pg:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:10},pc:{display:"flex",alignItems:"center",gap:10,padding:"12px 14px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,cursor:"pointer",transition:"all 0.25s",textAlign:"left",animation:"fadeIn 0.35s ease both",fontFamily:"'Noto Sans KR'",color:"#e8efe9",position:"relative"},pinBadge:{position:"absolute",top:6,right:8,fontSize:10},pe:{fontSize:24,width:40,height:40,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(46,204,113,0.1)",borderRadius:10,flexShrink:0},pi:{display:"flex",flexDirection:"column",gap:2,minWidth:0,flex:1},pn:{fontSize:13,fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},pne:{fontSize:11,color:"rgba(255,255,255,0.35)"},vc:{fontSize:10,fontWeight:700,color:"#2ecc71",background:"rgba(46,204,113,0.12)",padding:"2px 7px",borderRadius:6,flexShrink:0},es:{textAlign:"center",padding:"48px 20px"},bb:{background:"none",border:"none",color:"#2ecc71",fontSize:13,fontFamily:"'Noto Sans KR'",cursor:"pointer",marginBottom:16,fontWeight:500},ph:{display:"flex",alignItems:"center",gap:16,marginBottom:20},pa:{fontSize:36,width:60,height:60,display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,rgba(46,204,113,0.15),rgba(46,204,113,0.05))",borderRadius:16,border:"1px solid rgba(46,204,113,0.2)"},pdn:{fontSize:20,fontWeight:700},pdne:{fontSize:13,color:"rgba(255,255,255,0.4)",marginTop:2},clb:{display:"flex",gap:6,marginBottom:20,overflowX:"auto",paddingBottom:4},clbi:{display:"flex",alignItems:"center",gap:5,padding:"8px 14px",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,color:"rgba(255,255,255,0.5)",fontSize:13,fontFamily:"'Noto Sans KR'",cursor:"pointer",whiteSpace:"nowrap",fontWeight:500},clba:{background:"rgba(46,204,113,0.15)",borderColor:"#2ecc71",color:"#2ecc71",fontWeight:600},clbCnt:{fontSize:10,fontWeight:700,background:"rgba(46,204,113,0.2)",color:"#2ecc71",padding:"1px 6px",borderRadius:4},vh:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12},vt:{fontSize:15,fontWeight:600},fb:{background:"none",border:"none",fontSize:24,cursor:"pointer",padding:"4px 8px"},vidTabs:{display:"flex",gap:4,flexWrap:"wrap",marginBottom:10},vidTab:{padding:"5px 12px",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,color:"rgba(255,255,255,0.5)",fontSize:12,fontFamily:"'Noto Sans KR'",cursor:"pointer",fontWeight:500},vidTabActive:{background:"rgba(46,204,113,0.15)",borderColor:"#2ecc71",color:"#2ecc71",fontWeight:600},bkBtn:{background:"none",border:"none",fontSize:14,cursor:"pointer",padding:"2px 4px"},vidTabDel:{background:"none",border:"none",color:"rgba(255,255,255,0.25)",fontSize:10,cursor:"pointer",padding:"2px 4px"},vcBox:{position:"relative",paddingTop:"56.25%",background:"#000",borderRadius:14,overflow:"hidden",border:"1px solid rgba(255,255,255,0.08)",marginBottom:12},vcsBox:{position:"relative",paddingTop:"56.25%",background:"#000",borderRadius:12,overflow:"hidden",border:"1px solid rgba(255,255,255,0.06)"},cs:{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:16,padding:16,marginBottom:16},csh:{marginBottom:12,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8},csl:{fontSize:14,fontWeight:600},feat:{fontSize:10,fontWeight:600,color:"#2ecc71",background:"rgba(46,204,113,0.1)",border:"1px solid rgba(46,204,113,0.2)",padding:"3px 10px",borderRadius:20},ml:{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10,maxHeight:120,overflowY:"auto"},mb:{padding:"6px 12px",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:8,color:"rgba(255,255,255,0.6)",fontSize:12,fontFamily:"'Noto Sans KR'",cursor:"pointer",fontWeight:500},mba:{background:"rgba(46,204,113,0.15)",borderColor:"#2ecc71",color:"#2ecc71",fontWeight:600},mcb:{display:"flex",gap:4,flexWrap:"wrap",marginBottom:10},mcbi:{padding:"5px 10px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,color:"rgba(255,255,255,0.45)",fontSize:11,fontFamily:"'Noto Sans KR'",cursor:"pointer"},mcba:{background:"rgba(46,204,113,0.12)",borderColor:"rgba(46,204,113,0.4)",color:"#2ecc71"},ua:{border:"2px dashed rgba(255,255,255,0.12)",borderRadius:14,padding:"32px 20px",textAlign:"center",cursor:"pointer"},rb:{background:"rgba(231,76,60,0.15)",border:"1px solid rgba(231,76,60,0.3)",color:"#e74c3c",fontSize:11,padding:"4px 12px",borderRadius:6,cursor:"pointer",fontFamily:"'Noto Sans KR'",fontWeight:500},sw:{marginTop:8,padding:16,background:"rgba(46,204,113,0.03)",border:"1px solid rgba(46,204,113,0.1)",borderRadius:16},sc:{borderRadius:14,overflow:"hidden",border:"1px solid rgba(255,255,255,0.08)"},sp:{background:"#0a0d0b"},sbar:{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",background:"rgba(255,255,255,0.03)",borderBottom:"1px solid rgba(255,255,255,0.05)"},stPro:{fontSize:10,fontWeight:800,fontFamily:"'Outfit'",letterSpacing:"1px",padding:"2px 8px",background:"rgba(46,204,113,0.2)",borderRadius:4,color:"#2ecc71"},stMy:{fontSize:10,fontWeight:800,fontFamily:"'Outfit'",letterSpacing:"1px",padding:"2px 8px",background:"rgba(52,152,219,0.2)",borderRadius:4,color:"#3498db"},sn:{fontSize:12,fontWeight:600,color:"rgba(255,255,255,0.6)"},sy:{position:"relative",paddingTop:"42%",background:"#000"},vd:{display:"flex",alignItems:"center",gap:10,padding:"6px 16px",background:"rgba(46,204,113,0.08)"},vl:{flex:1,height:1,background:"rgba(46,204,113,0.25)"},vtx:{fontSize:11,fontWeight:800,fontFamily:"'Outfit'",color:"#2ecc71",letterSpacing:"2px"}};

const jl={hdr:{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:16},addBtn:{padding:"10px 18px",background:"linear-gradient(135deg,#1a9c54,#2ecc71)",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'",boxShadow:"0 4px 14px rgba(46,204,113,0.3)",whiteSpace:"nowrap"},stats:{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:16},stat:{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:12,padding:"14px 10px",textAlign:"center"},statN:{fontSize:20,fontFamily:"'Outfit'",fontWeight:800,color:"#2ecc71",lineHeight:1.1},statU:{fontSize:11,fontWeight:500,color:"rgba(255,255,255,0.5)",marginLeft:1},statL:{fontSize:10,color:"rgba(255,255,255,0.4)",marginTop:4,fontWeight:500},filter:{display:"flex",flexWrap:"wrap",gap:6,marginBottom:12},fBtn:{padding:"5px 12px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,color:"rgba(255,255,255,0.5)",fontSize:11,fontFamily:"'Noto Sans KR'",cursor:"pointer",whiteSpace:"nowrap",fontWeight:500},fBtnA:{background:"rgba(46,204,113,0.12)",borderColor:"rgba(46,204,113,0.4)",color:"#2ecc71",fontWeight:600},entry:{background:"rgba(255,255,255,0.025)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:14,animation:"fadeIn 0.3s ease"},eHdr:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8},eLeft:{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"},eDate:{fontSize:14,fontWeight:700},eClub:{fontSize:12,color:"rgba(255,255,255,0.5)",background:"rgba(255,255,255,0.04)",padding:"3px 10px",borderRadius:6,border:"1px solid rgba(255,255,255,0.06)"},eStars:{fontSize:14,color:"#f1c40f",letterSpacing:"1px"},eBtn:{background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)",color:"rgba(255,255,255,0.5)",width:28,height:28,borderRadius:8,cursor:"pointer",fontSize:12},eBtnDel:{background:"rgba(231,76,60,0.1)",border:"1px solid rgba(231,76,60,0.2)",color:"#e74c3c",width:28,height:28,borderRadius:8,cursor:"pointer",fontSize:11},eMeta:{display:"flex",flexWrap:"wrap",gap:10,fontSize:11,color:"rgba(255,255,255,0.4)",marginBottom:10},eSec:{marginTop:8},eSecLabel:{fontSize:11,fontWeight:600,color:"rgba(255,255,255,0.45)"},eText:{fontSize:13,color:"rgba(255,255,255,0.75)",lineHeight:1.5,marginTop:3,whiteSpace:"pre-wrap"}};

const col={grid:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:14},card:{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,overflow:"hidden",animation:"fadeIn 0.3s ease"},thumb:{position:"relative",paddingTop:"56.25%",background:"#000"},info:{padding:12},title:{fontSize:13,fontWeight:600,marginBottom:4,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},meta:{display:"flex",alignItems:"center",gap:6,fontSize:11,color:"rgba(255,255,255,0.5)",marginBottom:10,flexWrap:"wrap"},dot:{opacity:0.4},actions:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8},openBtn:{flex:1,padding:"7px 12px",background:"rgba(46,204,113,0.12)",border:"1px solid rgba(46,204,113,0.3)",borderRadius:8,color:"#2ecc71",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"'Noto Sans KR'"},unbookmark:{width:32,height:32,background:"rgba(241,196,15,0.1)",border:"1px solid rgba(241,196,15,0.25)",borderRadius:8,color:"#f1c40f",fontSize:16,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}};

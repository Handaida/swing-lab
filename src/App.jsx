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

// Search query variations — rotated daily & by "Next Video" button
const SEARCH_VARIATIONS = [
  "{club} swing slow motion",
  "{club} swing face on",
  "{club} swing down the line",
  "{club} swing analysis",
  "{club} swing tips",
  "{club} swing compilation",
  "{club} swing 2024",
  "{club} swing highlights",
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

// Day-based seed (changes once per day, same for all users on same day)
const getDaySeed = () => Math.floor(Date.now() / (1000 * 60 * 60 * 24));

// Pick search variation for given player/club combo, with optional manual index offset
function getSearchQuery(playerNameEn, clubDesc, variationIdx) {
  const base = SEARCH_VARIATIONS[variationIdx % SEARCH_VARIATIONS.length].replace("{club}", clubDesc);
  return `${playerNameEn} ${base}`;
}

// localStorage helpers
const saveToStorage = (data) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {} };
const loadFromStorage = () => { try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };

function extractYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/) || url.match(/^([a-zA-Z0-9_-]{11})$/);
  return m ? m[1] : null;
}
const getYTSearchUrl = (query) => `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
const getYTEmbedSearch = (query) => `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(query)}&enablejsapi=1`;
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
      <div ref={pRef} style={vp.pb} onClick={seek}><div style={{ ...vp.pf, width: `${progress}%` }} /><div style={{ ...vp.pt, left: `calc(${progress}% - 5px)` }} /></div>
      <div style={vp.cw}>
        <div style={vp.cr}>
          <button onClick={() => step(-1)} style={vp.ib}>⏮</button>
          <button onClick={toggle} style={vp.mp}>{playing ? "⏸" : "▶"}</button>
          <button onClick={() => step(1)} style={vp.ib}>⏭</button>
          <span style={vp.tc}>{fmt(cur)}<span style={{ margin: "0 2px", opacity: .4 }}>/</span>{fmt(dur)}</span>
          <button onClick={toggleLoop} style={{ ...vp.ib, ...(looping ? vp.ai : {}) }}>🔁</button>
        </div>
        <div style={vp.sb}>{SPEEDS.map(s => <button key={s} onClick={() => setSpd(s)} style={{ ...vp.sc, ...(speed === s ? vp.sca : {}) }}>{s}x</button>)}</div>
      </div>
    </div>
  );
}
const vp = {
  w: { borderRadius: 14, overflow: "hidden", background: "#080b09", border: "1px solid rgba(255,255,255,0.07)" },
  vb: { position: "relative", background: "#000", cursor: "pointer" },
  v: { display: "block", width: "100%", maxHeight: 380, objectFit: "contain", background: "#000" },
  ov: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.3)" },
  pc: { width: 54, height: 54, borderRadius: "50%", background: "rgba(46,204,113,0.9)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, color: "#fff", paddingLeft: 3, boxShadow: "0 4px 20px rgba(46,204,113,0.4)" },
  pb: { position: "relative", height: 5, background: "rgba(255,255,255,0.08)", cursor: "pointer" },
  pf: { height: "100%", background: "linear-gradient(90deg, #1a9c54, #2ecc71)", transition: "width 0.08s linear" },
  pt: { position: "absolute", top: -3, width: 11, height: 11, borderRadius: "50%", background: "#2ecc71", boxShadow: "0 0 8px rgba(46,204,113,0.5)", transition: "left 0.08s linear" },
  cw: { padding: "10px 12px" },
  cr: { display: "flex", alignItems: "center", gap: 5 },
  ib: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)", color: "#aaa", width: 32, height: 32, borderRadius: 8, cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  ai: { background: "rgba(46,204,113,0.15)", borderColor: "rgba(46,204,113,0.35)", color: "#2ecc71" },
  mp: { background: "linear-gradient(135deg, #1a9c54, #2ecc71)", border: "none", color: "#fff", width: 36, height: 36, borderRadius: 10, cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 12px rgba(46,204,113,0.3)", paddingLeft: 1, flexShrink: 0 },
  tc: { fontSize: 11, color: "rgba(255,255,255,0.4)", fontFamily: "'Outfit', monospace", flex: 1, marginLeft: 6 },
  sb: { display: "flex", gap: 3, marginTop: 8 },
  sc: { flex: 1, padding: "5px 0", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "'Outfit'", fontWeight: 600, cursor: "pointer", textAlign: "center" },
  sca: { background: "rgba(46,204,113,0.18)", borderColor: "#2ecc71", color: "#2ecc71" },
};

/* ──── Add Player Modal ──── */
function AddPlayerModal({ onAdd, onClose }) {
  const [name, setName] = useState(""), [nameEn, setNameEn] = useState(""), [country, setCountry] = useState("🇰🇷"), [emoji, setEmoji] = useState("🏌️");
  const [showF, setShowF] = useState(false), [showE, setShowE] = useState(false);
  const submit = () => { if (!name.trim()) return; onAdd({ id: `c_${Date.now()}`, name: name.trim(), nameEn: nameEn.trim() || name.trim(), country, emoji, custom: true }); };
  return (
    <div style={md.o} onClick={onClose}>
      <div style={md.b} onClick={e => e.stopPropagation()}>
        <div style={md.h}><h3 style={{ fontSize: 16, fontWeight: 700 }}>선수 추가</h3><button onClick={onClose} style={md.cb}>✕</button></div>
        <div style={{ padding: "16px 20px" }}>
          <label style={md.l}>선수 이름 (한글) *</label>
          <input style={md.i} value={name} onChange={e => setName(e.target.value)} placeholder="예: 임성재" />
          <label style={md.l}>선수 이름 (영문)</label>
          <input style={md.i} value={nameEn} onChange={e => setNameEn(e.target.value)} placeholder="예: Im Sung-jae" />
          <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
            <div style={{ flex: 1 }}>
              <label style={md.l}>국가</label>
              <div style={{ position: "relative" }}>
                <button style={md.pb} onClick={() => { setShowF(!showF); setShowE(false); }}>{country} 변경</button>
                {showF && <div style={md.pd}>{COUNTRY_FLAGS.map(f => <button key={f} onClick={() => { setCountry(f); setShowF(false); }} style={md.pi}>{f}</button>)}</div>}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <label style={md.l}>아이콘</label>
              <div style={{ position: "relative" }}>
                <button style={md.pb} onClick={() => { setShowE(!showE); setShowF(false); }}>{emoji} 변경</button>
                {showE && <div style={md.pd}>{PLAYER_EMOJIS.map(e => <button key={e} onClick={() => { setEmoji(e); setShowE(false); }} style={md.pi}>{e}</button>)}</div>}
              </div>
            </div>
          </div>
        </div>
        <div style={md.f}><button onClick={onClose} style={md.cancel}>취소</button><button onClick={submit} style={{ ...md.add, opacity: name.trim() ? 1 : 0.4 }}>추가</button></div>
      </div>
    </div>
  );
}
const md = {
  o: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 },
  b: { background: "#131917", borderRadius: 18, border: "1px solid rgba(255,255,255,0.1)", width: "100%", maxWidth: 440, overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" },
  h: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" },
  cb: { background: "rgba(255,255,255,0.06)", border: "none", color: "rgba(255,255,255,0.5)", width: 28, height: 28, borderRadius: "50%", cursor: "pointer", fontSize: 13 },
  l: { display: "block", fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.45)", marginBottom: 6, marginTop: 12 },
  i: { width: "100%", padding: "10px 14px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, color: "#fff", fontSize: 14, fontFamily: "'Noto Sans KR'", outline: "none" },
  pb: { width: "100%", padding: "8px 12px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, color: "#fff", fontSize: 14, cursor: "pointer", textAlign: "left", fontFamily: "'Noto Sans KR'" },
  pd: { position: "absolute", top: "100%", left: 0, right: 0, background: "#1a1f1c", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: 8, display: "flex", flexWrap: "wrap", gap: 4, zIndex: 10, marginTop: 4, boxShadow: "0 8px 24px rgba(0,0,0,0.5)" },
  pi: { width: 36, height: 36, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, cursor: "pointer", fontSize: 18 },
  f: { display: "flex", justifyContent: "flex-end", gap: 8, padding: "12px 20px", borderTop: "1px solid rgba(255,255,255,0.06)" },
  cancel: { padding: "8px 18px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "rgba(255,255,255,0.6)", fontSize: 13, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
  add: { padding: "8px 24px", background: "linear-gradient(135deg, #1a9c54, #2ecc71)", border: "none", borderRadius: 8, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
};

/* ──── Video Registration Form ──── */
function VideoRegForm({ playerId, clubId, onAdd, onClose, initialUrl = "", bookmarkOnAdd = false }) {
  const [url, setUrl] = useState(initialUrl), [title, setTitle] = useState("");
  const videoId = extractYouTubeId(url);
  const submit = () => { if (!videoId) return; onAdd({ id: `v_${Date.now()}`, playerId, clubId, videoId, url, title: title.trim() || "스윙 영상", bookmarked: bookmarkOnAdd, addedAt: Date.now() }); onClose(); };
  return (
    <div style={rf.w}>
      <div style={rf.h}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>{bookmarkOnAdd ? "⭐ 컬렉션에 영상 저장" : "🎥 YouTube 영상 등록"}</span>
        <button onClick={onClose} style={rf.c}>✕</button>
      </div>
      <div style={{ padding: "12px 16px" }}>
        <div style={rf.tip}>💡 YouTube에서 마음에 든 영상의 공유 버튼 → "복사" → 아래에 붙여넣기</div>
        <label style={rf.l}>YouTube URL *</label>
        <input style={rf.i} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." autoFocus />
        {url && !videoId && <p style={{ fontSize: 11, color: "#e74c3c", marginTop: 4 }}>올바른 YouTube URL을 입력해주세요</p>}
        {videoId && (
          <div style={{ marginTop: 10 }}>
            <div style={rf.pv}><iframe src={getYTEmbed(videoId)} style={{ width: "100%", height: "100%", border: "none" }} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>
            <p style={{ fontSize: 12, color: "#2ecc71", marginTop: 6 }}>✅ 영상이 확인되었습니다</p>
          </div>
        )}
        <label style={{ ...rf.l, marginTop: 10 }}>제목 (선택)</label>
        <input style={rf.i} value={title} onChange={e => setTitle(e.target.value)} placeholder="예: 드라이버 정면 슬로우 모션" />
      </div>
      <div style={rf.f}><button onClick={onClose} style={rf.cancel}>취소</button><button onClick={submit} style={{ ...rf.save, opacity: videoId ? 1 : 0.4 }}>{bookmarkOnAdd ? "⭐ 컬렉션에 저장" : "등록"}</button></div>
    </div>
  );
}
const rf = {
  w: { background: "rgba(46,204,113,0.04)", border: "1px solid rgba(46,204,113,0.15)", borderRadius: 14, overflow: "hidden", marginTop: 12 },
  h: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.05)" },
  c: { background: "rgba(255,255,255,0.06)", border: "none", color: "rgba(255,255,255,0.4)", width: 24, height: 24, borderRadius: "50%", cursor: "pointer", fontSize: 11 },
  tip: { fontSize: 11, color: "rgba(46,204,113,0.85)", background: "rgba(46,204,113,0.06)", padding: "8px 12px", borderRadius: 8, marginBottom: 10, lineHeight: 1.5 },
  l: { display: "block", fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.4)", marginBottom: 4 },
  i: { width: "100%", padding: "10px 12px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, color: "#fff", fontSize: 13, fontFamily: "'Noto Sans KR'", outline: "none" },
  pv: { position: "relative", paddingTop: "56.25%", borderRadius: 10, overflow: "hidden", background: "#000", border: "1px solid rgba(255,255,255,0.06)" },
  f: { display: "flex", justifyContent: "flex-end", gap: 8, padding: "10px 16px", borderTop: "1px solid rgba(255,255,255,0.05)" },
  cancel: { padding: "6px 14px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "rgba(255,255,255,0.5)", fontSize: 12, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
  save: { padding: "6px 20px", background: "linear-gradient(135deg, #1a9c54, #2ecc71)", border: "none", borderRadius: 8, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
};

/* ──── Swing Checkpoint Memo ──── */
function SwingMemo({ playerId, clubId, memos, onUpdate }) {
  const key = `${playerId}-${clubId}`;
  const data = memos[key] || { checkpoints: {}, freeNote: "" };
  const [expanded, setExpanded] = useState(null);
  const update = (patch) => onUpdate(key, { ...data, ...patch });
  const updateCp = (cpId, text) => update({ checkpoints: { ...data.checkpoints, [cpId]: text } });
  const filledCount = Object.values(data.checkpoints).filter(v => v && v.trim()).length + (data.freeNote?.trim() ? 1 : 0);
  return (
    <div style={sm.w}>
      <div style={sm.h}>
        <div>
          <h4 style={sm.t}>📌 스윙 체크포인트 메모</h4>
          <p style={sm.sub}>선수의 자세에서 관찰한 포인트를 기록하세요</p>
        </div>
        {filledCount > 0 && <span style={sm.cnt}>{filledCount}개 작성됨</span>}
      </div>
      <div style={sm.grid}>
        {CHECKPOINTS.map(cp => {
          const text = data.checkpoints[cp.id] || "";
          const isOpen = expanded === cp.id;
          const hasText = text.trim().length > 0;
          return (
            <div key={cp.id} style={{ ...sm.cpBox, ...(hasText ? sm.cpFilled : {}) }}>
              <button onClick={() => setExpanded(isOpen ? null : cp.id)} style={sm.cpBtn}>
                <span style={{ fontSize: 16 }}>{cp.icon}</span>
                <div style={{ flex: 1, textAlign: "left" }}>
                  <div style={sm.cpName}>{cp.name}</div>
                  <div style={sm.cpHint}>{hasText ? text.split("\n")[0].slice(0, 30) + (text.length > 30 ? "..." : "") : cp.hint}</div>
                </div>
                <span style={{ ...sm.arrow, transform: isOpen ? "rotate(180deg)" : "" }}>▾</span>
              </button>
              {isOpen && (
                <div style={sm.cpEdit}>
                  <textarea value={text} onChange={e => updateCp(cp.id, e.target.value)} placeholder={`${cp.name} 관련 관찰 내용을 입력하세요...\n예: ${cp.hint}`} style={sm.ta} rows={3} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={sm.free}>
        <label style={sm.freeLabel}>💭 자유 메모</label>
        <textarea value={data.freeNote || ""} onChange={e => update({ freeNote: e.target.value })} placeholder="이 선수의 스윙에서 느낀 점, 따라하고 싶은 포인트 등..." style={sm.ta} rows={2} />
      </div>
    </div>
  );
}
const sm = {
  w: { marginTop: 20, padding: 16, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 16 },
  h: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, gap: 12 },
  t: { fontSize: 14, fontWeight: 700, marginBottom: 2 },
  sub: { fontSize: 11, color: "rgba(255,255,255,0.4)" },
  cnt: { fontSize: 10, fontWeight: 700, color: "#2ecc71", background: "rgba(46,204,113,0.12)", padding: "3px 8px", borderRadius: 6, whiteSpace: "nowrap" },
  grid: { display: "flex", flexDirection: "column", gap: 6 },
  cpBox: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, overflow: "hidden", transition: "all 0.2s" },
  cpFilled: { borderColor: "rgba(46,204,113,0.25)", background: "rgba(46,204,113,0.04)" },
  cpBtn: { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "transparent", border: "none", cursor: "pointer", fontFamily: "'Noto Sans KR'", color: "#e8efe9" },
  cpName: { fontSize: 13, fontWeight: 600 },
  cpHint: { fontSize: 11, color: "rgba(255,255,255,0.4)", marginTop: 2 },
  arrow: { fontSize: 12, color: "rgba(255,255,255,0.3)", transition: "transform 0.2s" },
  cpEdit: { padding: "0 12px 12px" },
  ta: { width: "100%", padding: "10px 12px", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "#fff", fontSize: 13, fontFamily: "'Noto Sans KR'", outline: "none", resize: "vertical", lineHeight: 1.5 },
  free: { marginTop: 12, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.05)" },
  freeLabel: { display: "block", fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.55)", marginBottom: 6 },
};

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
  const submit = () => {
    onSave({ id: entry?.id || `j_${Date.now()}`, date, clubId, duration: Number(duration), balls: Number(balls), rating, good: good.trim(), improve: improve.trim(), note: note.trim(), refPlayer, createdAt: entry?.createdAt || Date.now() });
  };
  return (
    <div style={md.o} onClick={onClose}>
      <div style={{ ...md.b, maxWidth: 500, maxHeight: "90vh", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()}>
        <div style={md.h}><h3 style={{ fontSize: 16, fontWeight: 700 }}>{entry ? "연습 일지 수정" : "새 연습 일지"}</h3><button onClick={onClose} style={md.cb}>✕</button></div>
        <div style={{ padding: "16px 20px", overflowY: "auto", flex: 1 }}>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><label style={md.l}>날짜</label><input type="date" value={date} onChange={e => setDate(e.target.value)} style={md.i} /></div>
            <div style={{ flex: 1 }}><label style={md.l}>클럽</label><select value={clubId} onChange={e => setClubId(e.target.value)} style={{ ...md.i, cursor: "pointer" }}>{CLUBS.map(c => <option key={c.id} value={c.id} style={{ background: "#1a1f1c" }}>{c.icon} {c.name}</option>)}</select></div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><label style={md.l}>시간 (분)</label><input type="number" value={duration} onChange={e => setDuration(e.target.value)} style={md.i} min="0" /></div>
            <div style={{ flex: 1 }}><label style={md.l}>볼 개수</label><input type="number" value={balls} onChange={e => setBalls(e.target.value)} style={md.i} min="0" /></div>
          </div>
          <label style={md.l}>컨디션</label>
          <div style={jf.stars}>{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => setRating(n)} style={{ ...jf.star, color: n <= rating ? "#f1c40f" : "rgba(255,255,255,0.2)" }}>★</button>)}<span style={jf.ratingText}>{["", "아쉬웠어요", "조금 어려웠어요", "무난했어요", "좋았어요", "최고였어요!"][rating]}</span></div>
          <label style={md.l}>참고한 선수 (선택)</label>
          <select value={refPlayer} onChange={e => setRefPlayer(e.target.value)} style={{ ...md.i, cursor: "pointer" }}><option value="" style={{ background: "#1a1f1c" }}>선택 안함</option>{players.map(p => <option key={p.id} value={p.id} style={{ background: "#1a1f1c" }}>{p.country} {p.name}</option>)}</select>
          <label style={md.l}>✅ 잘된 점</label>
          <textarea value={good} onChange={e => setGood(e.target.value)} placeholder="오늘 잘 된 부분은 무엇인가요?" style={{ ...md.i, minHeight: 60, resize: "vertical", lineHeight: 1.5 }} rows={2} />
          <label style={md.l}>🎯 개선할 점</label>
          <textarea value={improve} onChange={e => setImprove(e.target.value)} placeholder="다음에 신경 쓸 부분은?" style={{ ...md.i, minHeight: 60, resize: "vertical", lineHeight: 1.5 }} rows={2} />
          <label style={md.l}>💭 자유 메모</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="기타 기록하고 싶은 내용..." style={{ ...md.i, minHeight: 50, resize: "vertical", lineHeight: 1.5 }} rows={2} />
        </div>
        <div style={md.f}><button onClick={onClose} style={md.cancel}>취소</button><button onClick={submit} style={md.add}>저장</button></div>
      </div>
    </div>
  );
}
const jf = {
  stars: { display: "flex", alignItems: "center", gap: 2, padding: "6px 0" },
  star: { background: "none", border: "none", fontSize: 28, cursor: "pointer", padding: 2 },
  ratingText: { fontSize: 12, color: "rgba(255,255,255,0.5)", marginLeft: 10, fontWeight: 500 },
};

/* ════════ Main App ════════ */
export default function App() {
  const [activeTab, setActiveTab] = useState("library");
  const [players, setPlayers] = useState(DEFAULT_PLAYERS);
  const [registeredVideos, setRegisteredVideos] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [journal, setJournal] = useState([]);
  const [memos, setMemos] = useState({});
  const [loaded, setLoaded] = useState(false);

  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [selectedClub, setSelectedClub] = useState("driver");
  const [searchQuery, setSearchQuery] = useState("");
  const [showRegForm, setShowRegForm] = useState(false);
  const [showBookmarkForm, setShowBookmarkForm] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [activeVidIdx, setActiveVidIdx] = useState(-1); // -1 means "YouTube search mode"
  const [searchVariationOffset, setSearchVariationOffset] = useState(0); // Manual "next video" offset
  const [userVideo, setUserVideo] = useState(null);
  const [comparePlayer, setComparePlayer] = useState(null);
  const [compareClub, setCompareClub] = useState("driver");
  const [compareVidIdx, setCompareVidIdx] = useState(-1);
  const [compareSearch, setCompareSearch] = useState("");
  const [compareVarOffset, setCompareVarOffset] = useState(0);
  const [showJournalForm, setShowJournalForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [journalFilter, setJournalFilter] = useState("all");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const fileInputRef = useRef(null);

  /* Load */
  useEffect(() => {
    const data = loadFromStorage();
    if (data) {
      if (data.players) setPlayers([...DEFAULT_PLAYERS, ...data.players.filter(p => p.custom)]);
      if (data.videos) setRegisteredVideos(data.videos);
      if (data.favorites) setFavorites(data.favorites);
      if (data.journal) setJournal(data.journal);
      if (data.memos) setMemos(data.memos);
    }
    setLoaded(true);
  }, []);

  /* Save */
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      saveToStorage({ players: players.filter(p => p.custom), videos: registeredVideos, favorites, journal, memos });
    }, 500);
    return () => clearTimeout(t);
  }, [players, registeredVideos, favorites, journal, memos, loaded]);

  /* Current daily variation index for selected player+club */
  const getDailyVariationIdx = useCallback((pid, cid, offset = 0) => {
    const seed = getDaySeed();
    const combined = pid.charCodeAt(0) + cid.charCodeAt(0) + seed;
    return (combined + offset) % SEARCH_VARIATIONS.length;
  }, []);

  const filteredPlayers = useMemo(() => {
    if (!searchQuery.trim()) return players;
    const q = searchQuery.toLowerCase();
    return players.filter(p => p.name.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q));
  }, [searchQuery, players]);

  const compareFilteredPlayers = useMemo(() => {
    if (!compareSearch.trim()) return players;
    const q = compareSearch.toLowerCase();
    return players.filter(p => p.name.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q));
  }, [compareSearch, players]);

  const getVideos = useCallback((pid, cid) => registeredVideos.filter(v => v.playerId === pid && v.clubId === cid), [registeredVideos]);
  const countVideos = useCallback((pid) => registeredVideos.filter(v => v.playerId === pid).length, [registeredVideos]);
  const bookmarkedVideos = useMemo(() => registeredVideos.filter(v => v.bookmarked), [registeredVideos]);

  const currentVideos = selectedPlayer ? getVideos(selectedPlayer.id, selectedClub) : [];
  const compVideos = comparePlayer ? getVideos(comparePlayer.id, compareClub) : [];

  const addVideo = (vid) => { setRegisteredVideos(prev => [...prev, vid]); setActiveVidIdx(0); };
  const removeVideo = (vidId) => { setRegisteredVideos(prev => prev.filter(v => v.id !== vidId)); setActiveVidIdx(-1); };
  const toggleBookmark = (vidId) => setRegisteredVideos(prev => prev.map(v => v.id === vidId ? { ...v, bookmarked: !v.bookmarked } : v));

  const addPlayer = (p) => { setPlayers(prev => [...prev, p]); setShowAddPlayer(false); };
  const removePlayer = (pid) => {
    setPlayers(prev => prev.filter(p => p.id !== pid));
    setRegisteredVideos(prev => prev.filter(v => v.playerId !== pid));
    if (selectedPlayer?.id === pid) setSelectedPlayer(null);
  };

  const toggleFavorite = useCallback((pid, cid) => {
    setFavorites(prev => {
      const k = `${pid}-${cid}`;
      if (prev.find(f => f.key === k)) return prev.filter(f => f.key !== k);
      const p = players.find(x => x.id === pid), c = CLUBS.find(x => x.id === cid);
      return [...prev, { key: k, playerId: pid, clubId: cid, playerName: p?.name, clubName: c?.name }];
    });
  }, [players]);
  const isFav = useCallback((pid, cid) => favorites.some(f => f.key === `${pid}-${cid}`), [favorites]);

  const updateMemo = useCallback((key, data) => setMemos(prev => ({ ...prev, [key]: data })), []);

  const saveJournal = (entry) => {
    setJournal(prev => { const exists = prev.find(e => e.id === entry.id); return exists ? prev.map(e => e.id === entry.id ? entry : e) : [entry, ...prev]; });
    setShowJournalForm(false); setEditingEntry(null);
  };
  const deleteJournal = (id) => setJournal(prev => prev.filter(e => e.id !== id));

  const handleVideoUpload = (e) => { const f = e.target.files?.[0]; if (f?.type.startsWith("video/")) setUserVideo({ url: URL.createObjectURL(f), name: f.name }); };

  const filteredJournal = useMemo(() => journalFilter === "all" ? journal : journal.filter(e => e.clubId === journalFilter), [journal, journalFilter]);
  const journalStats = useMemo(() => ({
    total: journal.length,
    totalMinutes: journal.reduce((s, e) => s + (e.duration || 0), 0),
    totalBalls: journal.reduce((s, e) => s + (e.balls || 0), 0),
    avgRating: journal.length ? (journal.reduce((s, e) => s + (e.rating || 0), 0) / journal.length).toFixed(1) : "-",
  }), [journal]);

  // Get current search query being used (for display)
  const currentSearchVariation = selectedPlayer
    ? SEARCH_VARIATIONS[getDailyVariationIdx(selectedPlayer.id, selectedClub, searchVariationOffset) % SEARCH_VARIATIONS.length].replace("{club}", CLUBS.find(c => c.id === selectedClub)?.desc || "")
    : "";

  const currentSearchUrl = selectedPlayer
    ? getSearchQuery(selectedPlayer.nameEn, CLUBS.find(c => c.id === selectedClub)?.desc || "", getDailyVariationIdx(selectedPlayer.id, selectedClub, searchVariationOffset))
    : "";

  const compareSearchUrl = comparePlayer
    ? getSearchQuery(comparePlayer.nameEn, CLUBS.find(c => c.id === compareClub)?.desc || "", getDailyVariationIdx(comparePlayer.id, compareClub, compareVarOffset))
    : "";

  const filteredCollection = useMemo(() => {
    if (collectionFilter === "all") return bookmarkedVideos;
    return bookmarkedVideos.filter(v => v.clubId === collectionFilter);
  }, [bookmarkedVideos, collectionFilter]);

  return (
    <div style={st.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Noto+Sans+KR:wght@300;400;500;600;700;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:rgba(255,255,255,0.03)} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.15);border-radius:3px}
        input::placeholder,textarea::placeholder{color:rgba(255,255,255,0.3)}
        @keyframes fadeIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:none}
        select{appearance:none;background-image:url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23999' d='M6 9L1 4h10z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:32px !important}
      `}</style>

      {showAddPlayer && <AddPlayerModal onAdd={addPlayer} onClose={() => setShowAddPlayer(false)} />}
      {showJournalForm && <JournalForm entry={editingEntry} onSave={saveJournal} onClose={() => { setShowJournalForm(false); setEditingEntry(null); }} players={players} />}

      <header style={st.header}><div style={st.hi}><div style={st.la}><div style={st.li}>⛳</div><div><h1 style={st.t1}>Swing Lab</h1><p style={st.t2}>프로 스윙 분석 & 트레이닝</p></div></div></div></header>

      <nav style={st.tb}>{tabList.map(t => (
        <button key={t.id} onClick={() => setActiveTab(t.id)} style={{ ...st.ti, ...(activeTab === t.id ? st.ta : {}) }}>
          <span style={{ fontSize: 15 }}>{t.icon}</span><span>{t.label}</span>
          {t.id === "collection" && bookmarkedVideos.length > 0 && <span style={st.bg}>{bookmarkedVideos.length}</span>}
          {t.id === "journal" && journal.length > 0 && <span style={st.bg}>{journal.length}</span>}
        </button>
      ))}</nav>

      <main style={st.mn}>

        {/* ═══ LIBRARY ═══ */}
        {activeTab === "library" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={st.sb}><span style={st.si}>🔍</span><input type="text" placeholder="선수 이름으로 검색 (한글/영문)" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setSelectedPlayer(null); }} style={st.sin} />{searchQuery && <button onClick={() => { setSearchQuery(""); setSelectedPlayer(null); }} style={st.cb}>✕</button>}</div>

            {!selectedPlayer ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <p style={st.sl}>{searchQuery ? `검색 결과 (${filteredPlayers.length})` : "선수를 선택하세요"}</p>
                  <button onClick={() => setShowAddPlayer(true)} style={st.addP}>+ 선수 추가</button>
                </div>
                <div style={st.pg}>{filteredPlayers.map((p, i) => (
                  <button key={p.id} onClick={() => { setSelectedPlayer(p); setActiveVidIdx(-1); setSearchVariationOffset(0); setShowRegForm(false); setShowBookmarkForm(false); }} style={{ ...st.pc, animationDelay: `${i * 0.03}s` }}
                    onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.borderColor = "#2ecc71"; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; }}>
                    <div style={st.pe}>{p.emoji}</div>
                    <div style={st.pi}><span style={st.pn}>{p.country} {p.name}</span><span style={st.pne}>{p.nameEn}</span></div>
                    {countVideos(p.id) > 0 && <span style={st.vc}>{countVideos(p.id)}</span>}
                  </button>
                ))}</div>
                {filteredPlayers.length === 0 && <div style={st.es}><p style={{ fontSize: 40 }}>🔍</p><p style={{ color: "rgba(255,255,255,0.5)" }}>검색 결과가 없습니다</p></div>}
              </>
            ) : (
              <div style={{ animation: "slideUp 0.35s ease" }}>
                <button onClick={() => { setSelectedPlayer(null); setShowRegForm(false); setShowBookmarkForm(false); }} style={st.bb}>← 선수 목록</button>
                <div style={st.ph}>
                  <div style={st.pa}>{selectedPlayer.emoji}</div>
                  <div style={{ flex: 1 }}>
                    <h2 style={st.pdn}>{selectedPlayer.country} {selectedPlayer.name}</h2>
                    <p style={st.pdne}>{selectedPlayer.nameEn}</p>
                  </div>
                  {selectedPlayer.custom && <button onClick={() => removePlayer(selectedPlayer.id)} style={st.delP}>선수 삭제</button>}
                </div>

                <div style={st.clb}>{CLUBS.map(c => {
                  const cnt = getVideos(selectedPlayer.id, c.id).length;
                  return (
                    <button key={c.id} onClick={() => { setSelectedClub(c.id); setActiveVidIdx(-1); setSearchVariationOffset(0); setShowRegForm(false); setShowBookmarkForm(false); }} style={{ ...st.clbi, ...(selectedClub === c.id ? st.clba : {}) }}>
                      <span>{c.icon}</span><span>{c.name}</span>{cnt > 0 && <span style={st.clbCnt}>{cnt}</span>}
                    </button>
                  );
                })}</div>

                <div style={{ animation: "slideUp 0.3s ease" }}>
                  <div style={st.vh}>
                    <h3 style={st.vt}>{selectedPlayer.name} — {CLUBS.find(c => c.id === selectedClub)?.name}</h3>
                    <button onClick={() => toggleFavorite(selectedPlayer.id, selectedClub)} style={{ ...st.fb, color: isFav(selectedPlayer.id, selectedClub) ? "#f1c40f" : "rgba(255,255,255,0.4)" }}>
                      {isFav(selectedPlayer.id, selectedClub) ? "★" : "☆"}
                    </button>
                  </div>

                  {/* Video Source Tabs */}
                  <div style={st.vidTabs}>
                    <button onClick={() => setActiveVidIdx(-1)} style={{ ...st.vidTab, ...(activeVidIdx === -1 ? st.vidTabActive : {}) }}>🔄 자동 추천</button>
                    {currentVideos.map((v, i) => (
                      <div key={v.id} style={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <button onClick={() => setActiveVidIdx(i)} style={{ ...st.vidTab, ...(activeVidIdx === i ? st.vidTabActive : {}) }}>
                          {v.bookmarked ? "⭐" : "🎬"} {v.title}
                        </button>
                        <button onClick={() => toggleBookmark(v.id)} style={{ ...st.bkBtn, color: v.bookmarked ? "#f1c40f" : "rgba(255,255,255,0.3)" }} title={v.bookmarked ? "컬렉션에서 제거" : "컬렉션에 추가"}>
                          {v.bookmarked ? "★" : "☆"}
                        </button>
                        <button onClick={() => removeVideo(v.id)} style={st.vidTabDel}>✕</button>
                      </div>
                    ))}
                  </div>

                  {/* Video */}
                  <div style={st.vcBox}>
                    <iframe
                      src={activeVidIdx >= 0 && currentVideos.length > 0 ? getYTEmbed(currentVideos[Math.min(activeVidIdx, currentVideos.length - 1)].videoId) : getYTEmbedSearch(currentSearchUrl)}
                      allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen
                    />
                  </div>

                  {/* Auto Recommend Info & Controls */}
                  {activeVidIdx === -1 && (
                    <div style={st.autoInfo}>
                      <div style={st.autoInfoLeft}>
                        <span style={st.autoBadge}>오늘의 추천</span>
                        <span style={st.autoQuery}>"{currentSearchVariation}"</span>
                      </div>
                      <button onClick={() => setSearchVariationOffset(o => o + 1)} style={st.nextBtn} title="다른 검색어로 새 영상 보기">
                        🔄 다음
                      </button>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div style={st.actionRow}>
                    {!showRegForm && !showBookmarkForm && (
                      <>
                        <button onClick={() => setShowBookmarkForm(true)} style={st.bookmarkBtn}>⭐ 지금 영상 저장</button>
                        <button onClick={() => setShowRegForm(true)} style={st.regBtn}>+ URL 등록</button>
                        <a href={getYTSearchUrl(currentSearchUrl)} target="_blank" rel="noopener noreferrer" style={st.yl}>🔗 YouTube</a>
                      </>
                    )}
                  </div>

                  {showBookmarkForm && (
                    <VideoRegForm playerId={selectedPlayer.id} clubId={selectedClub} onAdd={addVideo} onClose={() => setShowBookmarkForm(false)} bookmarkOnAdd={true} />
                  )}
                  {showRegForm && (
                    <VideoRegForm playerId={selectedPlayer.id} clubId={selectedClub} onAdd={addVideo} onClose={() => setShowRegForm(false)} />
                  )}

                  <SwingMemo playerId={selectedPlayer.id} clubId={selectedClub} memos={memos} onUpdate={updateMemo} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ COMPARE ═══ */}
        {activeTab === "compare" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>🔀 스윙 비교 모드</h2>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)" }}>프로와 나의 영상을 비교 · 속도 조절 · 프레임 분석</p>
            </div>

            <div style={st.cs}>
              <div style={st.csh}><span style={st.csl}>🏌️ 프로 스윙</span></div>
              <div style={{ ...st.sb, marginBottom: 10 }}><span style={st.si}>🔍</span><input type="text" placeholder="선수 검색" value={compareSearch} onChange={e => setCompareSearch(e.target.value)} style={st.sin} /></div>
              <div style={st.ml}>{compareFilteredPlayers.map(p => <button key={p.id} onClick={() => { setComparePlayer(p); setCompareSearch(""); setCompareVidIdx(-1); setCompareVarOffset(0); }} style={{ ...st.mb, ...(comparePlayer?.id === p.id ? st.mba : {}) }}>{p.country} {p.name}</button>)}</div>
              {comparePlayer && (
                <>
                  <div style={st.mcb}>{CLUBS.map(c => {
                    const cnt = getVideos(comparePlayer.id, c.id).length;
                    return <button key={c.id} onClick={() => { setCompareClub(c.id); setCompareVidIdx(-1); setCompareVarOffset(0); }} style={{ ...st.mcbi, ...(compareClub === c.id ? st.mcba : {}) }}>{c.icon} {c.name}{cnt > 0 ? ` (${cnt})` : ""}</button>;
                  })}</div>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
                    <button onClick={() => setCompareVidIdx(-1)} style={{ ...st.vidTab, ...(compareVidIdx === -1 ? st.vidTabActive : {}), fontSize: 11 }}>🔄 자동</button>
                    {compVideos.map((v, i) => <button key={v.id} onClick={() => setCompareVidIdx(i)} style={{ ...st.vidTab, ...(compareVidIdx === i ? st.vidTabActive : {}), fontSize: 11 }}>{v.bookmarked ? "⭐" : "🎬"} {v.title}</button>)}
                  </div>
                  <div style={st.vcsBox}><iframe src={compareVidIdx >= 0 && compVideos.length > 0 ? getYTEmbed(compVideos[Math.min(compareVidIdx, compVideos.length - 1)].videoId) : getYTEmbedSearch(compareSearchUrl)} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>
                  {compareVidIdx === -1 && (
                    <div style={{ ...st.autoInfo, marginTop: 8 }}>
                      <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>{comparePlayer.name} · {CLUBS.find(c => c.id === compareClub)?.name}</span>
                      <button onClick={() => setCompareVarOffset(o => o + 1)} style={st.nextBtn}>🔄 다음</button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div style={st.cs}>
              <div style={st.csh}><span style={st.csl}>📱 나의 스윙</span><span style={st.feat}>속도·반복·프레임</span></div>
              {!userVideo ? (
                <div style={st.ua} onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = "#2ecc71"; }}
                  onDragLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; }}
                  onDrop={e => { e.preventDefault(); e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; const f = e.dataTransfer.files?.[0]; if (f?.type.startsWith("video/")) setUserVideo({ url: URL.createObjectURL(f), name: f.name }); }}>
                  <div style={{ fontSize: 36, marginBottom: 8 }}>📤</div>
                  <p style={{ fontSize: 14, fontWeight: 500, color: "rgba(255,255,255,0.6)" }}>영상을 드래그하거나 클릭하여 업로드</p>
                  <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", marginTop: 4 }}>MP4, MOV, WebM</p>
                  <input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoUpload} style={{ display: "none" }} />
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.7)" }}>🎬 {userVideo.name}</span>
                    <button onClick={() => { URL.revokeObjectURL(userVideo.url); setUserVideo(null); }} style={st.rb}>삭제</button>
                  </div>
                  <VideoPlayer src={userVideo.url} />
                </div>
              )}
            </div>

            {comparePlayer && userVideo && (
              <div style={st.sw}>
                <h3 style={{ fontSize: 16, fontWeight: 700, textAlign: "center", marginBottom: 4 }}>📐 상하 비교 뷰</h3>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", textAlign: "center", marginBottom: 16 }}>두 영상을 동시에 재생하며 비교하세요</p>
                <div style={st.sc}>
                  <div style={st.sp}><div style={st.sbar}><span style={st.stPro}>PRO</span><span style={st.sn}>{comparePlayer.name} · {CLUBS.find(c => c.id === compareClub)?.name}</span></div><div style={st.sy}><iframe src={compareVidIdx >= 0 && compVideos.length > 0 ? getYTEmbed(compVideos[Math.min(compareVidIdx, compVideos.length - 1)].videoId) : getYTEmbedSearch(compareSearchUrl)} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div></div>
                  <div style={st.vd}><div style={st.vl} /><span style={st.vtx}>VS</span><div style={st.vl} /></div>
                  <div style={st.sp}><div style={st.sbar}><span style={st.stMy}>MY</span><span style={st.sn}>나의 스윙</span></div><VideoPlayer src={userVideo.url} /></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ JOURNAL ═══ */}
        {activeTab === "journal" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={jl.hdr}>
              <div><h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>📝 연습 일지</h2><p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)" }}>연습 기록을 남기고 성장을 추적하세요</p></div>
              <button onClick={() => { setEditingEntry(null); setShowJournalForm(true); }} style={jl.addBtn}>+ 새 일지</button>
            </div>
            {journal.length > 0 && (
              <div style={jl.stats}>
                <div style={jl.stat}><div style={jl.statN}>{journalStats.total}</div><div style={jl.statL}>세션</div></div>
                <div style={jl.stat}><div style={jl.statN}>{Math.floor(journalStats.totalMinutes / 60)}<span style={jl.statU}>시간</span> {journalStats.totalMinutes % 60}<span style={jl.statU}>분</span></div><div style={jl.statL}>총 연습시간</div></div>
                <div style={jl.stat}><div style={jl.statN}>{journalStats.totalBalls.toLocaleString()}</div><div style={jl.statL}>볼 개수</div></div>
                <div style={jl.stat}><div style={jl.statN}>{journalStats.avgRating}<span style={jl.statU}>/5</span></div><div style={jl.statL}>평균 컨디션</div></div>
              </div>
            )}
            {journal.length > 0 && (
              <div style={jl.filter}>
                <button onClick={() => setJournalFilter("all")} style={{ ...jl.fBtn, ...(journalFilter === "all" ? jl.fBtnA : {}) }}>전체 ({journal.length})</button>
                {CLUBS.map(c => { const cnt = journal.filter(e => e.clubId === c.id).length; if (cnt === 0) return null; return <button key={c.id} onClick={() => setJournalFilter(c.id)} style={{ ...jl.fBtn, ...(journalFilter === c.id ? jl.fBtnA : {}) }}>{c.icon} {c.name} ({cnt})</button>; })}
              </div>
            )}
            {journal.length === 0 ? (
              <div style={st.es}><p style={{ fontSize: 48, marginBottom: 12 }}>📝</p><p style={{ color: "rgba(255,255,255,0.5)", fontSize: 15 }}>아직 작성된 연습 일지가 없습니다</p><p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, marginTop: 4 }}>"+ 새 일지" 버튼으로 첫 기록을 남겨보세요</p></div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{filteredJournal.map(entry => {
                const club = CLUBS.find(c => c.id === entry.clubId);
                const refP = entry.refPlayer ? players.find(p => p.id === entry.refPlayer) : null;
                return (
                  <div key={entry.id} style={jl.entry}>
                    <div style={jl.eHdr}>
                      <div style={jl.eLeft}>
                        <div style={jl.eDate}>{fmtDate(entry.date)}</div>
                        <div style={jl.eClub}>{club?.icon} {club?.name}</div>
                        <div style={jl.eStars}>{"★".repeat(entry.rating)}<span style={{ opacity: 0.2 }}>{"★".repeat(5 - entry.rating)}</span></div>
                      </div>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => { setEditingEntry(entry); setShowJournalForm(true); }} style={jl.eBtn}>✎</button>
                        <button onClick={() => deleteJournal(entry.id)} style={jl.eBtnDel}>✕</button>
                      </div>
                    </div>
                    <div style={jl.eMeta}>{entry.duration > 0 && <span>⏱️ {entry.duration}분</span>}{entry.balls > 0 && <span>🏐 {entry.balls}볼</span>}{refP && <span>👤 {refP.name} 참고</span>}</div>
                    {entry.good && <div style={jl.eSec}><span style={jl.eSecLabel}>✅ 잘된 점</span><p style={jl.eText}>{entry.good}</p></div>}
                    {entry.improve && <div style={jl.eSec}><span style={jl.eSecLabel}>🎯 개선할 점</span><p style={jl.eText}>{entry.improve}</p></div>}
                    {entry.note && <div style={jl.eSec}><span style={jl.eSecLabel}>💭 메모</span><p style={jl.eText}>{entry.note}</p></div>}
                  </div>
                );
              })}</div>
            )}
          </div>
        )}

        {/* ═══ COLLECTION ═══ */}
        {activeTab === "collection" && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            <div style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>💎 내 컬렉션</h2>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.45)" }}>마음에 든 스윙 영상을 모아두는 곳</p>
            </div>

            {bookmarkedVideos.length === 0 ? (
              <div style={st.es}>
                <p style={{ fontSize: 48, marginBottom: 12 }}>💎</p>
                <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 15 }}>컬렉션이 비어있습니다</p>
                <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>라이브러리에서 <span style={{ color: "#f1c40f" }}>⭐ 지금 영상 저장</span> 버튼으로<br/>좋은 영상을 추가해보세요</p>
              </div>
            ) : (
              <>
                <div style={jl.filter}>
                  <button onClick={() => setCollectionFilter("all")} style={{ ...jl.fBtn, ...(collectionFilter === "all" ? jl.fBtnA : {}) }}>전체 ({bookmarkedVideos.length})</button>
                  {CLUBS.map(c => { const cnt = bookmarkedVideos.filter(v => v.clubId === c.id).length; if (cnt === 0) return null; return <button key={c.id} onClick={() => setCollectionFilter(c.id)} style={{ ...jl.fBtn, ...(collectionFilter === c.id ? jl.fBtnA : {}) }}>{c.icon} {c.name} ({cnt})</button>; })}
                </div>
                <div style={col.grid}>
                  {filteredCollection.map(vid => {
                    const player = players.find(p => p.id === vid.playerId);
                    const club = CLUBS.find(c => c.id === vid.clubId);
                    return (
                      <div key={vid.id} style={col.card}>
                        <div style={col.thumb}>
                          <iframe src={getYTEmbed(vid.videoId)} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                        </div>
                        <div style={col.info}>
                          <div style={col.title}>{vid.title}</div>
                          <div style={col.meta}>
                            <span>{player?.emoji} {player?.name}</span>
                            <span style={col.dot}>·</span>
                            <span>{club?.icon} {club?.name}</span>
                          </div>
                          <div style={col.actions}>
                            <button onClick={() => { setSelectedPlayer(player); setSelectedClub(vid.clubId); const idx = getVideos(vid.playerId, vid.clubId).findIndex(v => v.id === vid.id); setActiveVidIdx(idx); setActiveTab("library"); }} style={col.openBtn}>▶ 열기</button>
                            <button onClick={() => toggleBookmark(vid.id)} style={col.unbookmark} title="컬렉션에서 제거">★</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

const st = {
  app: { fontFamily: "'Noto Sans KR', 'Outfit', sans-serif", background: "linear-gradient(165deg, #0a0f0d 0%, #0d1a14 30%, #111b16 70%, #0a100e 100%)", minHeight: "100vh", color: "#e8efe9" },
  header: { background: "linear-gradient(180deg, rgba(46,204,113,0.08) 0%, transparent 100%)", borderBottom: "1px solid rgba(46,204,113,0.12)", padding: "16px 20px" },
  hi: { maxWidth: 800, margin: "0 auto" }, la: { display: "flex", alignItems: "center", gap: 12 },
  li: { fontSize: 28, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #2ecc71, #1a9c54)", borderRadius: 12, boxShadow: "0 4px 15px rgba(46,204,113,0.3)" },
  t1: { fontSize: 22, fontFamily: "'Outfit'", fontWeight: 800, background: "linear-gradient(135deg, #fff, #2ecc71)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  t2: { fontSize: 11, color: "rgba(255,255,255,0.4)" },
  tb: { display: "flex", gap: 3, padding: "8px 12px", maxWidth: 800, margin: "0 auto", borderBottom: "1px solid rgba(255,255,255,0.05)" },
  ti: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, padding: "10px 4px", border: "none", background: "transparent", color: "rgba(255,255,255,0.4)", fontSize: 12, fontFamily: "'Noto Sans KR'", fontWeight: 500, borderRadius: 10, cursor: "pointer" },
  ta: { background: "rgba(46,204,113,0.12)", color: "#2ecc71", fontWeight: 600 },
  bg: { background: "#2ecc71", color: "#000", fontSize: 9, fontWeight: 700, padding: "1px 5px", borderRadius: 10 },
  mn: { maxWidth: 800, margin: "0 auto", padding: "16px 16px 40px" },
  sb: { position: "relative", marginBottom: 20 },
  si: { position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 15, zIndex: 1 },
  sin: { width: "100%", padding: "13px 40px 13px 42px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, color: "#fff", fontSize: 14, fontFamily: "'Noto Sans KR'", outline: "none" },
  cb: { position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.1)", border: "none", color: "rgba(255,255,255,0.5)", width: 24, height: 24, borderRadius: "50%", cursor: "pointer", fontSize: 11 },
  sl: { fontSize: 13, color: "rgba(255,255,255,0.35)", fontWeight: 500, margin: 0 },
  addP: { padding: "6px 14px", background: "rgba(46,204,113,0.1)", border: "1px solid rgba(46,204,113,0.25)", borderRadius: 8, color: "#2ecc71", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
  pg: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 },
  pc: { display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, cursor: "pointer", transition: "all 0.25s", textAlign: "left", animation: "fadeIn 0.35s ease both", fontFamily: "'Noto Sans KR'", color: "#e8efe9", position: "relative" },
  pe: { fontSize: 24, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(46,204,113,0.1)", borderRadius: 10, flexShrink: 0 },
  pi: { display: "flex", flexDirection: "column", gap: 2, minWidth: 0, flex: 1 },
  pn: { fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  pne: { fontSize: 11, color: "rgba(255,255,255,0.35)" },
  vc: { fontSize: 10, fontWeight: 700, color: "#2ecc71", background: "rgba(46,204,113,0.12)", padding: "2px 7px", borderRadius: 6, flexShrink: 0 },
  es: { textAlign: "center", padding: "48px 20px" },
  bb: { background: "none", border: "none", color: "#2ecc71", fontSize: 13, fontFamily: "'Noto Sans KR'", cursor: "pointer", marginBottom: 16, fontWeight: 500 },
  ph: { display: "flex", alignItems: "center", gap: 16, marginBottom: 20 },
  pa: { fontSize: 36, width: 60, height: 60, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, rgba(46,204,113,0.15), rgba(46,204,113,0.05))", borderRadius: 16, border: "1px solid rgba(46,204,113,0.2)" },
  pdn: { fontSize: 20, fontWeight: 700 },
  pdne: { fontSize: 13, color: "rgba(255,255,255,0.4)", marginTop: 2 },
  delP: { padding: "5px 12px", background: "rgba(231,76,60,0.12)", border: "1px solid rgba(231,76,60,0.25)", borderRadius: 8, color: "#e74c3c", fontSize: 11, cursor: "pointer", fontFamily: "'Noto Sans KR'", fontWeight: 500, whiteSpace: "nowrap" },
  clb: { display: "flex", gap: 6, marginBottom: 20, overflowX: "auto", paddingBottom: 4 },
  clbi: { display: "flex", alignItems: "center", gap: 5, padding: "8px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, color: "rgba(255,255,255,0.5)", fontSize: 13, fontFamily: "'Noto Sans KR'", cursor: "pointer", whiteSpace: "nowrap", fontWeight: 500 },
  clba: { background: "rgba(46,204,113,0.15)", borderColor: "#2ecc71", color: "#2ecc71", fontWeight: 600 },
  clbCnt: { fontSize: 10, fontWeight: 700, background: "rgba(46,204,113,0.2)", color: "#2ecc71", padding: "1px 6px", borderRadius: 4 },
  vh: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  vt: { fontSize: 15, fontWeight: 600 },
  fb: { background: "none", border: "none", fontSize: 24, cursor: "pointer", padding: "4px 8px" },
  vidTabs: { display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 },
  vidTab: { padding: "5px 12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "rgba(255,255,255,0.5)", fontSize: 12, fontFamily: "'Noto Sans KR'", cursor: "pointer", fontWeight: 500 },
  vidTabActive: { background: "rgba(46,204,113,0.15)", borderColor: "#2ecc71", color: "#2ecc71", fontWeight: 600 },
  bkBtn: { background: "none", border: "none", fontSize: 14, cursor: "pointer", padding: "2px 4px" },
  vidTabDel: { background: "none", border: "none", color: "rgba(255,255,255,0.25)", fontSize: 10, cursor: "pointer", padding: "2px 4px" },
  vcBox: { position: "relative", paddingTop: "56.25%", background: "#000", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)" },
  vcsBox: { position: "relative", paddingTop: "56.25%", background: "#000", borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)" },
  autoInfo: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 10, padding: "10px 14px", background: "rgba(46,204,113,0.05)", border: "1px solid rgba(46,204,113,0.12)", borderRadius: 10 },
  autoInfoLeft: { display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 },
  autoBadge: { fontSize: 10, fontWeight: 700, color: "#2ecc71", background: "rgba(46,204,113,0.15)", padding: "3px 8px", borderRadius: 5, letterSpacing: "0.3px", whiteSpace: "nowrap" },
  autoQuery: { fontSize: 11, color: "rgba(255,255,255,0.5)", fontStyle: "italic", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  nextBtn: { padding: "6px 14px", background: "rgba(46,204,113,0.12)", border: "1px solid rgba(46,204,113,0.3)", borderRadius: 8, color: "#2ecc71", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'", whiteSpace: "nowrap" },
  actionRow: { display: "flex", alignItems: "center", gap: 8, marginTop: 12, flexWrap: "wrap" },
  bookmarkBtn: { padding: "8px 14px", background: "rgba(241,196,15,0.1)", border: "1px solid rgba(241,196,15,0.3)", borderRadius: 10, color: "#f1c40f", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
  regBtn: { padding: "8px 14px", background: "rgba(46,204,113,0.1)", border: "1px solid rgba(46,204,113,0.25)", borderRadius: 10, color: "#2ecc71", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
  yl: { color: "rgba(255,255,255,0.45)", fontSize: 12, textDecoration: "none", marginLeft: "auto" },
  cs: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 16, padding: 16, marginBottom: 16 },
  csh: { marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 },
  csl: { fontSize: 14, fontWeight: 600 },
  feat: { fontSize: 10, fontWeight: 600, color: "#2ecc71", background: "rgba(46,204,113,0.1)", border: "1px solid rgba(46,204,113,0.2)", padding: "3px 10px", borderRadius: 20 },
  ml: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10, maxHeight: 120, overflowY: "auto" },
  mb: { padding: "6px 12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "'Noto Sans KR'", cursor: "pointer", fontWeight: 500 },
  mba: { background: "rgba(46,204,113,0.15)", borderColor: "#2ecc71", color: "#2ecc71", fontWeight: 600 },
  mcb: { display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 10 },
  mcbi: { padding: "5px 10px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, color: "rgba(255,255,255,0.45)", fontSize: 11, fontFamily: "'Noto Sans KR'", cursor: "pointer" },
  mcba: { background: "rgba(46,204,113,0.12)", borderColor: "rgba(46,204,113,0.4)", color: "#2ecc71" },
  ua: { border: "2px dashed rgba(255,255,255,0.12)", borderRadius: 14, padding: "32px 20px", textAlign: "center", cursor: "pointer" },
  rb: { background: "rgba(231,76,60,0.15)", border: "1px solid rgba(231,76,60,0.3)", color: "#e74c3c", fontSize: 11, padding: "4px 12px", borderRadius: 6, cursor: "pointer", fontFamily: "'Noto Sans KR'", fontWeight: 500 },
  sw: { marginTop: 8, padding: 16, background: "rgba(46,204,113,0.03)", border: "1px solid rgba(46,204,113,0.1)", borderRadius: 16 },
  sc: { borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)" },
  sp: { background: "#0a0d0b" },
  sbar: { display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "rgba(255,255,255,0.03)", borderBottom: "1px solid rgba(255,255,255,0.05)" },
  stPro: { fontSize: 10, fontWeight: 800, fontFamily: "'Outfit'", letterSpacing: "1px", padding: "2px 8px", background: "rgba(46,204,113,0.2)", borderRadius: 4, color: "#2ecc71" },
  stMy: { fontSize: 10, fontWeight: 800, fontFamily: "'Outfit'", letterSpacing: "1px", padding: "2px 8px", background: "rgba(52,152,219,0.2)", borderRadius: 4, color: "#3498db" },
  sn: { fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.6)" },
  sy: { position: "relative", paddingTop: "42%", background: "#000" },
  vd: { display: "flex", alignItems: "center", gap: 10, padding: "6px 16px", background: "rgba(46,204,113,0.08)" },
  vl: { flex: 1, height: 1, background: "rgba(46,204,113,0.25)" },
  vtx: { fontSize: 11, fontWeight: 800, fontFamily: "'Outfit'", color: "#2ecc71", letterSpacing: "2px" },
};

const jl = {
  hdr: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 },
  addBtn: { padding: "10px 18px", background: "linear-gradient(135deg, #1a9c54, #2ecc71)", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'", boxShadow: "0 4px 14px rgba(46,204,113,0.3)", whiteSpace: "nowrap" },
  stats: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 16 },
  stat: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: "14px 10px", textAlign: "center" },
  statN: { fontSize: 20, fontFamily: "'Outfit'", fontWeight: 800, color: "#2ecc71", lineHeight: 1.1 },
  statU: { fontSize: 11, fontWeight: 500, color: "rgba(255,255,255,0.5)", marginLeft: 1 },
  statL: { fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 4, fontWeight: 500 },
  filter: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12, overflowX: "auto" },
  fBtn: { padding: "5px 12px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, color: "rgba(255,255,255,0.5)", fontSize: 11, fontFamily: "'Noto Sans KR'", cursor: "pointer", whiteSpace: "nowrap", fontWeight: 500 },
  fBtnA: { background: "rgba(46,204,113,0.12)", borderColor: "rgba(46,204,113,0.4)", color: "#2ecc71", fontWeight: 600 },
  entry: { background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, padding: 14, animation: "fadeIn 0.3s ease" },
  eHdr: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 },
  eLeft: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  eDate: { fontSize: 14, fontWeight: 700 },
  eClub: { fontSize: 12, color: "rgba(255,255,255,0.5)", background: "rgba(255,255,255,0.04)", padding: "3px 10px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.06)" },
  eStars: { fontSize: 14, color: "#f1c40f", letterSpacing: "1px" },
  eBtn: { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.5)", width: 28, height: 28, borderRadius: 8, cursor: "pointer", fontSize: 12 },
  eBtnDel: { background: "rgba(231,76,60,0.1)", border: "1px solid rgba(231,76,60,0.2)", color: "#e74c3c", width: 28, height: 28, borderRadius: 8, cursor: "pointer", fontSize: 11 },
  eMeta: { display: "flex", flexWrap: "wrap", gap: 10, fontSize: 11, color: "rgba(255,255,255,0.4)", marginBottom: 10 },
  eSec: { marginTop: 8 },
  eSecLabel: { fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.45)" },
  eText: { fontSize: 13, color: "rgba(255,255,255,0.75)", lineHeight: 1.5, marginTop: 3, whiteSpace: "pre-wrap" },
};

const col = {
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 },
  card: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, overflow: "hidden", animation: "fadeIn 0.3s ease" },
  thumb: { position: "relative", paddingTop: "56.25%", background: "#000" },
  info: { padding: 12 },
  title: { fontSize: 13, fontWeight: 600, marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  meta: { display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 10, flexWrap: "wrap" },
  dot: { opacity: 0.4 },
  actions: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 },
  openBtn: { flex: 1, padding: "7px 12px", background: "rgba(46,204,113,0.12)", border: "1px solid rgba(46,204,113,0.3)", borderRadius: 8, color: "#2ecc71", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'Noto Sans KR'" },
  unbookmark: { width: 32, height: 32, background: "rgba(241,196,15,0.1)", border: "1px solid rgba(241,196,15,0.25)", borderRadius: 8, color: "#f1c40f", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
};

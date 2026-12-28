// Admin authentication: email/password
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const ADMIN_EMAIL = "faitwofilm@gmail.com";

function whatsappUrl(value) {
  let phone = String(value || "").replace(/\\D/g, "");
  if (phone.startsWith("0")) phone = "60" + phone.slice(1);
  else if (!phone.startsWith("60")) phone = "60" + phone;
  return phone.length >= 10 ? "https://wa.me/" + phone : "";
}

const styles = {
  page:{maxWidth:1100,margin:"0 auto",padding:"24px 16px",fontFamily:"Arial,sans-serif",color:"#17243a"},
  card:{background:"#fff",border:"1px solid #e5e7eb",borderRadius:14,padding:18,marginBottom:16},
  input:{width:"100%",padding:13,border:"1px solid #d7dce3",borderRadius:9,fontSize:16,boxSizing:"border-box"},
  button:{padding:"12px 16px",border:0,borderRadius:9,background:"#17365b",color:"#fff",fontWeight:700,fontSize:14,cursor:"pointer"},
  muted:{color:"#687386",fontSize:13}
};

export default function Admin() {
  const [session,setSession] = useState(null);
  const [email,setEmail] = useState(ADMIN_EMAIL);
  const [password,setPassword] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [recoveryMode,setRecoveryMode] = useState(false);
  const [newPassword,setNewPassword] = useState("");
  const [rows,setRows] = useState([]);
  const [filter,setFilter] = useState("all");
  const [search,setSearch] = useState("");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((event,next) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
      setSession(next);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => { if (session) loadBookings(); }, [session]);

  async function signIn(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    if (!supabase) { setMessage("Sambungan Supabase belum dikonfigurasi pada Vercel. Sila tambah VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY."); setBusy(false); return; }
    const target = email.trim().toLowerCase();
    if (target !== ADMIN_EMAIL) {
      setMessage("Emel ini tidak dibenarkan sebagai pentadbir.");
      setBusy(false);
      return;
    }
    const {error} = await supabase.auth.signInWithPassword({email: target, password});
    if (error) {
      setMessage(error.message.includes("Invalid login credentials")
        ? "Emel atau kata laluan tidak tepat. Jika ini kali pertama, tetapkan kata laluan akaun admin di Supabase dahulu."
        : error.message);
    } else {
      setPassword("");
    }
    setBusy(false);
  }

  async function sendPasswordReset() {
    setBusy(true); setMessage("");
    if (!supabase) { setMessage("Sambungan Supabase belum dikonfigurasi."); setBusy(false); return; }
    const target = email.trim().toLowerCase();
    if (target !== ADMIN_EMAIL) {
      setMessage("Masukkan emel pentadbir yang betul terlebih dahulu.");
      setBusy(false);
      return;
    }
    const {error} = await supabase.auth.resetPasswordForEmail(target, {
      redirectTo: window.location.origin + "/admin"
    });
    setMessage(error
      ? "Tidak dapat menghantar emel reset: " + error.message
      : "Pautan reset kata laluan telah diminta. Semak Inbox dan Spam. Jika had emel Supabase masih aktif, tunggu sebelum cuba lagi.");
    setBusy(false);
  }

  async function updatePassword(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    if (newPassword.length < 8) {
      setMessage("Kata laluan baharu mesti sekurang-kurangnya 8 aksara.");
      setBusy(false); return;
    }
    const {error} = await supabase.auth.updateUser({password:newPassword});
    if (error) setMessage("Kata laluan tidak berjaya dikemas kini: " + error.message);
    else { setRecoveryMode(false); setNewPassword(""); setMessage("Kata laluan berjaya dikemas kini. Sila teruskan ke dashboard."); }
    setBusy(false);
  }

  async function loadBookings() {
    if (!supabase) { setMessage("Sambungan Supabase belum dikonfigurasi pada Vercel."); return; }
    setBusy(true); setMessage("");
    const {data,error} = await supabase.from("bookings").select("*").order("booking_date",{ascending:true}).order("booking_time",{ascending:true});
    if (error) setMessage("Tidak dapat memuatkan booking: " + error.message);
    else setRows(data || []);
    setBusy(false);
  }

  async function saveAddon(ref, value) {
    if (!supabase) return;
    const amount = Math.max(0, Number(value) || 0);
    const {error} = await supabase.from("bookings").update({add_on_amount: amount}).eq("booking_ref", ref);
    if (error) setMessage("Add-on tidak berjaya disimpan: " + error.message);
    else { setMessage("Nilai add-on berjaya disimpan."); await loadBookings(); }
  }

  async function saveTracking(ref, field, value) {
    if (!supabase) return;
    setMessage("");
    const {error} = await supabase.from("bookings").update({[field]: value}).eq("booking_ref",ref);
    if (error) setMessage("Status tidak berjaya disimpan: " + error.message);
    else { setMessage("Status pelanggan berjaya dikemas kini."); await loadBookings(); }
  }

  async function logout() { if (supabase) await supabase.auth.signOut(); setRows([]); }

  const visible = rows.filter(r => (filter==="all" || r.status===filter) &&
    [r.full_name,r.whatsapp,r.booking_ref,r.email].join(" ").toLowerCase().includes(search.toLowerCase()));
  const activeBookings = rows.filter(r => r.status !== "cancelled").length;
  const totalSales = rows.filter(r => r.status !== "cancelled").reduce((sum, r) => sum + 150 + (Number(r.add_on_amount) || 0), 0);
  const totalAddon = rows.filter(r => r.status !== "cancelled").reduce((sum, r) => sum + (Number(r.add_on_amount) || 0), 0);
  const money = new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(totalSales);
  const addonMoney = new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(totalAddon);

  if (!supabase) return <main style={styles.page}>
    <div style={{...styles.card,marginTop:50,maxWidth:520,marginInline:"auto"}}>
      <div style={{fontSize:12,letterSpacing:2,color:"#a17b3d",fontWeight:700}}>STUDIO RAYA CHANGKAT JERING 2027</div>
      <h1>Dashboard Admin</h1>
      <h2 style={{color:"#b42318",fontSize:18}}>Sambungan database belum dikonfigurasi</h2>
      <p>Projek Vercel ini belum menerima tetapan Supabase. Dalam Vercel, buka Settings → Environment Variables dan tambah:</p>
      <p><b>VITE_SUPABASE_URL</b><br/>URL projek Supabase</p>
      <p><b>VITE_SUPABASE_ANON_KEY</b><br/>Publishable key Supabase</p>
      <p style={styles.muted}>Selepas simpan, buat Redeploy supaya tetapan digunakan.</p>
    </div>
  </main>;

  if (recoveryMode) return <main style={styles.page}>
    <div style={{...styles.card,marginTop:50,maxWidth:480,marginInline:"auto"}}>
      <div style={{fontSize:12,letterSpacing:2,color:"#a17b3d",fontWeight:700}}>STUDIO RAYA CHANGKAT JERING 2027</div>
      <h1>Tetapkan kata laluan baharu</h1>
      <form onSubmit={updatePassword}>
        <label style={{display:"block",fontWeight:700,margin:"18px 0 8px"}}>Kata laluan baharu</label>
        <input style={styles.input} type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
        <button style={{...styles.button,width:"100%",marginTop:14}} disabled={busy}>{busy?"Menyimpan…":"Simpan kata laluan baharu"}</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  </main>;

  if (!session) return <main style={styles.page}>
    <div style={{...styles.card,marginTop:50,maxWidth:480,marginInline:"auto"}}>
      <div style={{fontSize:12,letterSpacing:2,color:"#a17b3d",fontWeight:700}}>STUDIO RAYA CHANGKAT JERING 2027</div>
      <h1>Dashboard Admin</h1>
      <p style={styles.muted}>Log masuk untuk menyemak dan mengurus tempahan keluarga.</p>
      <form onSubmit={signIn}>
        <label style={{display:"block",fontWeight:700,margin:"18px 0 8px"}}>Emel pentadbir</label>
        <input style={styles.input} type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username" />
        <label style={{display:"block",fontWeight:700,margin:"18px 0 8px"}}>Kata laluan</label>
        <input style={styles.input} type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password" />
        <button style={{...styles.button,width:"100%",marginTop:14}} disabled={busy}>{busy?"Sedang log masuk…":"Log masuk"}</button>
      </form>
      <button type="button" onClick={sendPasswordReset} disabled={busy} style={{marginTop:14,padding:0,border:0,background:"transparent",color:"#17365b",fontWeight:700,fontSize:14,textDecoration:"underline",cursor:"pointer"}}>Lupa kata laluan? Hantar pautan reset</button>
      {message && <p>{message}</p>}
    </div>
  </main>;

  if ((session.user.email || "").toLowerCase() !== ADMIN_EMAIL) return <main style={styles.page}>
    <div style={styles.card}><h2>Akses tidak dibenarkan</h2><p>Akaun ini bukan emel pentadbir.</p><button style={styles.button} onClick={logout}>Log keluar</button></div>
  </main>;

  return <main style={styles.page}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      <div><div style={{fontSize:12,letterSpacing:2,color:"#a17b3d",fontWeight:700}}>STUDIO RAYA CHANGKAT JERING 2027</div><h1 style={{margin:"6px 0"}}>Dashboard Booking</h1><p style={styles.muted}>Log masuk: {session.user.email}</p></div>
      <button style={styles.button} onClick={logout}>Log keluar</button>
    </header>
    <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12,margin:"20px 0"}}>
      <div style={styles.card}><div style={styles.muted}>Jumlah booking</div><strong style={{fontSize:30}}>{rows.length}</strong></div>
      <div style={{...styles.card,gridColumn:"1 / -1",background:"#f5f1e8",borderColor:"#d9c9a8"}}>
        <div style={{...styles.muted,color:"#806637",fontWeight:700,letterSpacing:1}}>ANGGARAN HASIL JUALAN</div>
        <strong style={{display:"block",fontSize:32,color:"#17365b",marginTop:5}}>{money}</strong>
        <div style={{...styles.muted,marginTop:6}}>{activeBookings} booking aktif × RM150 + add-on {addonMoney}. Booking dibatalkan tidak dikira; berdasarkan tempahan, bukan bayaran diterima.</div>
      </div>
    </section>
    <section style={styles.card}>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <input style={{...styles.input,flex:"1 1 220px"}} placeholder="Cari nama, WhatsApp atau rujukan" value={search} onChange={e=>setSearch(e.target.value)} />
        <select style={{...styles.input,flex:"0 1 190px"}} value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="all">Semua status</option><option value="pending_confirmation">Menunggu pengesahan</option><option value="confirmed">Disahkan</option><option value="cancelled">Dibatalkan</option>
        </select>
        <button style={styles.button} onClick={loadBookings}>Muat semula</button>
      </div>
    </section>
    {message && <p>{message}</p>}
    {busy && <p>Memuatkan…</p>}
    <div style={{overflowX:"auto",background:"#fff",borderRadius:14,border:"1px solid #e5e7eb"}}>
      <table style={{width:"100%",borderCollapse:"collapse",minWidth:760,fontSize:13}}>
        <thead><tr style={{background:"#f4f2ed",textAlign:"left"}}>{["ID","Rujukan","Nama","WhatsApp","Alamat","Negeri","Emel","Tarikh","Masa","Ahli","Add-on (RM)","Status Bayaran","Status Submit Link Gambar"].map(x=><th key={x} style={{padding:12}}>{x}</th>)}</tr></thead>
        <tbody>{visible.map(r=><tr key={r.booking_ref} style={{borderTop:"1px solid #edf0f2"}}>
          <td style={{padding:12,fontWeight:700}}>{String(r.customer_no ?? "").padStart(3,"0")}</td><td style={{padding:12}}>{r.booking_ref}</td><td style={{padding:12}}>{r.full_name}</td><td style={{padding:12}}>
            <div>{r.whatsapp}</div>
            {whatsappUrl(r.whatsapp) && <a href={whatsappUrl(r.whatsapp)} target="_blank" rel="noreferrer" style={{display:"inline-block",marginTop:6,color:"#087443",fontWeight:700}}>WhatsApp</a>}
          </td><td style={{padding:12,minWidth:180}}>{r.address || "—"}</td><td style={{padding:12}}>{r.state || "—"}</td><td style={{padding:12}}>{r.email || "—"}</td><td style={{padding:12}}>{r.booking_date}</td><td style={{padding:12}}>{String(r.booking_time).slice(0,5)}</td><td style={{padding:12}}>{r.family_size}</td>
          <td style={{padding:12,minWidth:110}}><input aria-label={"Nilai add-on " + r.booking_ref} type="number" min="0" step="0.01" defaultValue={Number(r.add_on_amount)||0} onBlur={e=>{if(Number(e.target.value)!==(Number(r.add_on_amount)||0)) saveAddon(r.booking_ref,e.target.value);}} style={{width:90,padding:8,border:"1px solid #d7dce3",borderRadius:7}} /></td>
          <td style={{padding:12,minWidth:130}}>
            <select aria-label={"Status bayaran " + r.booking_ref} value={r.payment_status || "unpaid"} onChange={e=>saveTracking(r.booking_ref,"payment_status",e.target.value)} style={{padding:8,border:"1px solid #d7dce3",borderRadius:7}}>
              <option value="unpaid">Belum bayar</option><option value="paid">Sudah bayar</option>
            </select>
          </td>
          <td style={{padding:12,minWidth:160}}>
            <select aria-label={"Status submit link gambar " + r.booking_ref} value={r.gallery_link_status || "pending"} onChange={e=>saveTracking(r.booking_ref,"gallery_link_status",e.target.value)} style={{padding:8,border:"1px solid #d7dce3",borderRadius:7}}>
              <option value="pending">Belum dihantar</option><option value="done">Done</option>
            </select>
          </td>
        </tr>)}</tbody>
      </table>
      {!visible.length && <p style={{padding:20,...styles.muted}}>Belum ada booking yang sepadan.</p>}
    </div>
  </main>;
}

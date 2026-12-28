import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import "./style.css";

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = URL && KEY ? createClient(URL, KEY) : null;

const START = "2027-02-10";
const END = "2027-03-31";
const pad = n => String(n).padStart(2, "0");
const slots = Array.from({ length: 24 }, (_, i) =>
  `${pad(10 + Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`
);
const dates = () => {
  const result = [];
  for (let d = new Date(`${START}T12:00:00`), end = new Date(`${END}T12:00:00`); d <= end; d.setDate(d.getDate() + 1)) {
    result.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }
  return result;
};
const formatDate = value => new Date(`${value}T12:00:00`).toLocaleDateString("ms-MY", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});
const emptyForm = { full_name: "", whatsapp: "", address: "", state: "", email: "", family_size: "", notes: "" };

export default function App() {
  const [date, setDate] = useState(START);
  const [calendarMonth, setCalendarMonth] = useState("2027-02");
  const [time, setTime] = useState("10:00");
  const [form, setForm] = useState(emptyForm);
  const [booked, setBooked] = useState([]);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(!supabase);
  const allDates = useMemo(dates, []);
  const calendarCells = useMemo(() => {
    const [year, month] = calendarMonth.split("-").map(Number);
    const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7;
    const count = new Date(year, month, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => {
      const day = year + "-" + pad(month) + "-" + pad(i + 1);
      return allDates.includes(day) ? day : null;
    })];
  }, [calendarMonth, allDates]);

  useEffect(() => { loadBooked(); }, [date]);

  async function loadBooked() {
    setError("");
    if (!supabase) { setBooked([]); return; }
    const { data, error } = await supabase
      .from("occupied_slots")
      .select("booking_date, booking_time")
      .eq("booking_date", date);
    if (error) {
      setError("Slot tidak dapat dimuatkan. Semak sambungan database.");
      return;
    }
    setBooked((data || []).map(row => String(row.booking_time).slice(0, 5)));
  }

  function update(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!supabase) {
      setError("Sistem belum disambungkan ke database. Tempahan ini belum disimpan.");
      return;
    }
    if (!form.full_name.trim() || !form.whatsapp.trim() || !form.address.trim() || !form.state.trim() || !form.email.trim() || !form.family_size) {
      setError("Sila lengkapkan nama, WhatsApp, alamat, negeri, emel dan bilangan ahli keluarga.");
      return;
    }
    setBusy(true);
    const ref = `SR27-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    try {
      const { error } = await supabase.from("bookings").insert({
        booking_ref: ref,
        booking_date: date,
        booking_time: time,
        full_name: form.full_name.trim(),
        whatsapp: form.whatsapp.trim(),
        address: form.address.trim(),
        state: form.state.trim(),
        email: form.email.trim(),
        family_size: Number(form.family_size),
        notes: form.notes.trim() || null,
        status: "pending_confirmation"
      });
      if (error) throw error;
      setReference(ref);
      setStep(3);
      await loadBooked();
    } catch (err) {
      setError(err.message || "Tempahan tidak berjaya. Sila cuba semula.");
    } finally {
      setBusy(false);
    }
  }

  const walkInOnly = date === "2027-03-10";
  const available = slots.filter(slot => !booked.includes(slot));
  const selectedEnd = slots[slots.indexOf(time) + 1] || "22:00";

  return (
    <main>
      <header className="top">
        <div className="brandmark">SR</div>
        <div>
          <div className="eyebrow">TEMPAHAN RASMI · CHANGKAT JERING</div>
          <h1>Studio Raya <span>Changkat Jering 2027</span></h1>
          <p>Abadikan kenangan Syawal bersama keluarga.</p>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="pill">10 FEBRUARI – 31 MAC 2027</span>
          <h2>Satu sesi. Satu keluarga.<br />Kenangan sepanjang hayat.</h2>
          <p>Pilih tarikh dan masa yang sesuai untuk sesi fotografi keluarga anda.</p>
        </div>
        <div className="price">
          <small>HARGA SESI</small>
          <strong>RM150</strong>
          <span>Tiada deposit semasa tempahan</span>
        </div>
      </section>

      <section className="panel">
        <div className="steps">
          <span className={step >= 1 ? "active" : ""}>1 <b>Pilih slot</b></span><i />
          <span className={step >= 2 ? "active" : ""}>2 <b>Maklumat</b></span><i />
          <span className={step >= 3 ? "active" : ""}>3 <b>Selesai</b></span>
        </div>

        {step === 1 && <>
          <h2>Pilih tarikh dan masa</h2>
          <p className="muted">Setiap sesi berlangsung selama 30 minit. Satu keluarga bagi setiap slot.</p>
          <label>Tarikh pilihan</label>
          <div className="calendar">
            <div className="calendar-head">
              <button type="button" className="month-nav" disabled={calendarMonth === "2027-02"} onClick={() => setCalendarMonth("2027-02")}>‹</button>
              <strong>{calendarMonth === "2027-02" ? "FEBRUARI 2027" : "MAC 2027"}</strong>
              <button type="button" className="month-nav" disabled={calendarMonth === "2027-03"} onClick={() => setCalendarMonth("2027-03")}>›</button>
            </div>
            <div className="calendar-grid">
              {["ISN","SEL","RAB","KHA","JUM","SAB","AHA"].map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
              {calendarCells.map((day, index) => day ? <button type="button" key={day} className={"calendar-day " + (date === day ? "selected " : "") + (day === "2027-03-10" ? "walkin-day" : "")} onClick={() => { setDate(day); setTime("10:00"); }}>
                {Number(day.slice(-2))}
                {day === "2027-03-10" && <small>Walk-in</small>}
              </button> : <span className="calendar-empty" key={"empty-" + index} />)}
            </div>
          </div>
          <p className="muted calendar-selected">Tarikh dipilih: <b>{formatDate(date)}</b></p>
          {walkInOnly ? <div className="notice" style={{margin:"18px 0",padding:18,borderRadius:12,background:"#f4f2ed",color:"#17365b",fontWeight:700}}>
            10 MAC 2027 · HARI RAYA PERTAMA — WALK-IN SAHAJA
            <p style={{fontWeight:400,marginBottom:0}}>Tempahan online tidak dibuka untuk tarikh ini. Sila hadir secara walk-in.</p>
          </div> : <>
          <label>Masa sesi</label>
          <div className="slots">
            {slots.map(slot => <button type="button" key={slot} disabled={!available.includes(slot)}
              className={time === slot ? "chosen" : ""}
              onClick={() => setTime(slot)}>
              {slot}{!available.includes(slot) ? " · Penuh" : ""}
            </button>)}
          </div>
          <div className="selection">
            <div><small>Tarikh dipilih</small><b>{formatDate(date)}</b></div>
            <div><small>Masa</small><b>{time}</b></div>
          </div>
          </>}
          <button className="primary" disabled={walkInOnly || !available.includes(time)} onClick={() => setStep(2)}>
            {walkInOnly ? "Walk-in sahaja" : <>Teruskan tempahan <span>→</span></>}
          </button>
        </>}

        {step === 2 && <>
          <h2>Maklumat keluarga</h2>
          <p className="muted">{formatDate(date)} · {time} – {selectedEnd}</p>
          <form onSubmit={submit}>
            <div className="field"><label htmlFor="name">Nama penuh</label>
              <input id="name" value={form.full_name} onChange={e => update("full_name", e.target.value)} required placeholder="Nama penuh" /></div>
            <div className="field"><label htmlFor="phone">Nombor WhatsApp</label>
              <input id="phone" value={form.whatsapp} onChange={e => update("whatsapp", e.target.value)} required placeholder="Contoh: 0123456789" /></div>
            <div className="field"><label htmlFor="address">Alamat penuh</label>
              <textarea id="address" value={form.address} onChange={e => update("address", e.target.value)} required placeholder="No. rumah, jalan, poskod dan bandar" /></div>
            <div className="field"><label htmlFor="state">Negeri</label>
              <select id="state" value={form.state} onChange={e => update("state", e.target.value)} required>
                <option value="">Pilih negeri</option>
                {["Johor","Kedah","Kelantan","Melaka","Negeri Sembilan","Pahang","Perak","Perlis","Pulau Pinang","Sabah","Sarawak","Selangor","Terengganu","Kuala Lumpur","Labuan","Putrajaya"].map(item => <option key={item} value={item}>{item}</option>)}
              </select></div>
            <div className="field"><label htmlFor="email">Alamat emel</label>
              <input id="email" type="email" value={form.email} onChange={e => update("email", e.target.value)} required placeholder="nama@email.com" /></div>
            <div className="field"><label htmlFor="family">Bilangan ahli keluarga</label>
              <input id="family" type="number" min="1" max="30" value={form.family_size} onChange={e => update("family_size", e.target.value)} required placeholder="Contoh: 5" /></div>
            <div className="field"><label htmlFor="notes">Catatan (pilihan)</label>
              <textarea id="notes" value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="Permintaan khas, jika ada" /></div>
            <div className="payment">
              <h3>Ringkasan sesi</h3>
              <div className="payrow"><span>Harga sesi fotografi</span><b>RM150</b></div>
              <p className="muted">Tiada deposit atau bayaran diperlukan semasa membuat tempahan. Pihak studio akan menghubungi anda untuk pengesahan.</p>
            </div>
            {error && <p className="error">{error}</p>}
            <div className="actions">
              <button type="button" className="secondary" onClick={() => setStep(1)}>Kembali</button>
              <button className="primary" disabled={busy}>{busy ? "Sedang dihantar…" : "Hantar tempahan"}</button>
            </div>
          </form>
        </>}

        {step === 3 && <div className="success">
          <div className="check">✓</div>
          <h2>Permohonan tempahan diterima</h2>
          <p>Nombor rujukan tempahan anda:</p>
          <strong className="ref">{reference}</strong>
          <p>Pihak studio akan menyemak permohonan dan menghubungi anda melalui WhatsApp untuk pengesahan.</p>
          <button className="secondary" onClick={() => { setStep(1); setForm(emptyForm); setReference(""); loadBooked(); }}>Buat tempahan lain</button>
        </div>}
        {error && step === 1 && <p className="error">{error}</p>}
      </section>

      <footer>
        <b>STUDIO RAYA CHANGKAT JERING 2027</b>
        <span>10.00 pagi – 10.00 malam · Sesi 30 minit</span>
        <small>Harga sesi RM150 · Tiada bayaran semasa booking</small>
      </footer>
      {demo && <div className="notice">Mod pratonton sahaja: sambungkan URL dan Publishable Key Supabase sebelum menerima tempahan sebenar.</div>}
    </main>
  );
}

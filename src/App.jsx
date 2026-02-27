import { useState, useEffect, useCallback } from "react";

const MESES = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"];
const MESES_FULL = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const CATEGORIAS = ["Expensas Extraordinarias","ARBA","Municipal","Arreglos/Mantenimiento","Administración","Vacancia","Expensas Ordinarias","Otros"];
const STORAGE_KEY = "mauro-inversiones-v1";

const emptyM = () => Array(12).fill(null);
const emptyG = () => CATEGORIAS.reduce((a, c) => ({ ...a, [c]: Array(12).fill(null) }), {});

const PROPS_DEFAULT = [
  {
    id: "lf", nombre: "Las Flores 535", unidad: "7E", barrio: "Wilde",
    valorUSD: 60000, color: "#f59e0b", activa: true,
    ingresos: [500000, 500000, null, null, null, null, null, null, null, null, null, null],
    tc: [1530, 1475, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500, 1500],
    gastos: {
      "Expensas Extraordinarias": emptyM(),
      "ARBA": [0,null,null,null,null,null,null,null,null,null,null,null],
      "Municipal": [0,null,null,null,null,null,null,null,null,null,null,null],
      "Arreglos/Mantenimiento": emptyM(), "Administración": emptyM(),
      "Vacancia": emptyM(), "Expensas Ordinarias": emptyM(), "Otros": emptyM(),
    },
  },
  {
    id: "vl", nombre: "VL907", unidad: "7C", barrio: "Quilmes Oeste",
    valorUSD: 84000, color: "#06b6d4", activa: false,
    ingresos: emptyM(), tc: Array(12).fill(1500), gastos: emptyG(),
  },
];

// ── Cálculos ──────────────────────────────────────────────────
function calc(p) {
  const ingARS = p.ingresos.map(v => v ?? 0);
  const gasARS = ingARS.map((_, m) => CATEGORIAS.reduce((s, c) => s + (p.gastos[c][m] ?? 0), 0));
  const netARS = ingARS.map((v, i) => v - gasARS[i]);
  const netUSD = netARS.map((v, i) => p.tc[i] > 0 ? v / p.tc[i] : 0);
  const meses  = p.ingresos.filter(v => v != null).length;
  const totUSD = netUSD.reduce((a, b) => a + b, 0);
  const rr     = meses > 0 ? (totUSD / meses) * 12 : 0;
  const ytd    = p.valorUSD > 0 ? totUSD / p.valorUSD : 0;
  const yld    = p.valorUSD > 0 ? rr / p.valorUSD : 0;
  return { ingARS, gasARS, netARS, netUSD, totUSD, rr, ytd, yld, meses };
}

// ── Helpers ───────────────────────────────────────────────────
const fm = (n, d = 0) => (n == null || isNaN(n)) ? "—" : n.toLocaleString("es-AR", { minimumFractionDigits: d, maximumFractionDigits: d });
const fu = (n, d = 0) => (n == null || isNaN(n)) ? "—" : `USD ${fm(n, d)}`;
const fp = (n) => (n == null || isNaN(n)) ? "—" : `${(n * 100).toFixed(2)}%`;

// ── Estilos ───────────────────────────────────────────────────
const BG    = "#0c0f17";
const CARD  = { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 16 };
const MONO  = { fontFamily: "'Syne Mono', monospace" };
const DIM   = { color: "rgba(255,255,255,0.32)" };
const INPUT = { width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, padding: "9px 12px", fontSize: 13, color: "white", outline: "none" };

// ── Componentes UI ────────────────────────────────────────────
function Stat({ label, val, sub, col }) {
  return (
    <div style={{ ...CARD, padding: 16 }}>
      <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 8 }}>{label}</p>
      <p style={{ ...MONO, fontSize: 20, fontWeight: 700, color: col || "#f1f5f9", lineHeight: 1.1 }}>{val}</p>
      {sub && <p style={{ ...DIM, fontSize: 11, marginTop: 4 }}>{sub}</p>}
    </div>
  );
}

function MiniBar({ vals, col, h = 36 }) {
  const max = Math.max(...vals.filter(v => v > 0), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: h }}>
      {vals.map((v, i) => (
        <div key={i} style={{ flex: 1, borderRadius: "3px 3px 0 0", height: v > 0 ? Math.max(4, (v / max) * h) : 3, background: v > 0 ? col : "rgba(255,255,255,0.07)" }} />
      ))}
    </div>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "20px 16px", overflowY: "auto" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "100%", maxWidth: 520, background: "#12161f", border: "1px solid rgba(255,255,255,0.11)", borderRadius: 20, padding: 24, marginTop: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <p style={{ fontWeight: 700, fontSize: 15, color: "white" }}>{title}</p>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.08)", border: "none", borderRadius: 8, color: "#94a3b8", fontSize: 18, cursor: "pointer", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Label({ ch }) {
  return <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>{ch}</p>;
}

function IField({ label, value, onChange, type = "text", placeholder }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <Label ch={label} />
      <input type={type} placeholder={placeholder} value={value ?? ""} onChange={onChange} style={INPUT} />
    </div>
  );
}

// ── Toast de guardado ─────────────────────────────────────────
function Toast({ msg }) {
  if (!msg) return null;
  return (
    <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: "#1a2035", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, padding: "10px 20px", fontSize: 13, color: "white", zIndex: 99999, display: "flex", alignItems: "center", gap: 8, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", whiteSpace: "nowrap" }}>
      <span style={{ color: "#10b981" }}>✓</span> {msg}
    </div>
  );
}

// ── Vista propiedad ───────────────────────────────────────────
function VistaProp({ prop, onUpdate, showToast }) {
  const c = calc(prop);
  const [editMes, setEditMes] = useState(null);
  const [form, setForm] = useState({});

  const abrirMes = (m) => {
    const f = {
      ingreso: prop.ingresos[m] != null ? String(prop.ingresos[m]) : "",
      tc: String(prop.tc[m] ?? 1500),
    };
    CATEGORIAS.forEach(cat => { f[cat] = prop.gastos[cat][m] != null ? String(prop.gastos[cat][m]) : ""; });
    setForm(f);
    setEditMes(m);
  };

  const guardar = () => {
    const next = {
      ...prop,
      ingresos: [...prop.ingresos],
      tc: [...prop.tc],
      gastos: CATEGORIAS.reduce((acc, cat) => ({ ...acc, [cat]: [...prop.gastos[cat]] }), {}),
    };
    next.ingresos[editMes] = form.ingreso === "" ? null : parseFloat(form.ingreso);
    next.tc[editMes] = parseFloat(form.tc) || 1500;
    CATEGORIAS.forEach(cat => {
      next.gastos[cat][editMes] = form[cat] === "" ? null : parseFloat(form[cat]);
    });
    onUpdate(next);
    setEditMes(null);
    showToast(`${MESES_FULL[editMes]} guardado ✓`);
  };

  const prevIng = parseFloat(form.ingreso) || 0;
  const prevGas = CATEGORIAS.reduce((s, c) => s + (parseFloat(form[c]) || 0), 0);
  const prevTC  = parseFloat(form.tc) || 1500;
  const prevNet = (prevIng - prevGas) / prevTC;

  return (
    <div>
      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        <Stat label="Valor inversión" val={fu(prop.valorUSD)} sub="Capital invertido" />
        <Stat label="Net Profit YTD" val={fu(c.totUSD, 0)} col={prop.color} sub={`${c.meses} ${c.meses === 1 ? "mes" : "meses"} cargados`} />
        <Stat label="Run Rate anual" val={fu(c.rr, 0)} col="#a3e635" sub="Proyección 12 meses" />
        <Stat label="Yield anual" val={fp(c.yld)} col={c.yld > 0.06 ? "#10b981" : "#f59e0b"} sub="Sobre capital invertido" />
      </div>

      {/* Gráfico */}
      <div style={{ ...CARD, padding: 16, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em" }}>Net USD mensual</p>
          <p style={{ ...MONO, fontSize: 13, fontWeight: 700, color: prop.color }}>YTD: {fp(c.ytd)}</p>
        </div>
        <MiniBar vals={c.netUSD.map(v => Math.max(0, v))} col={prop.color} h={44} />
        <div style={{ display: "flex", marginTop: 6 }}>
          {MESES.map((m, i) => (
            <p key={i} style={{ flex: 1, textAlign: "center", fontSize: 9, color: prop.ingresos[i] != null ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.15)" }}>{m}</p>
          ))}
        </div>
      </div>

      {/* Tabla mensual */}
      <div style={{ ...CARD, marginBottom: 16, overflow: "hidden" }}>
        <div style={{ padding: "14px 16px 10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em" }}>Detalle mensual 2026</p>
          <p style={{ ...DIM, fontSize: 11 }}>Tocá un mes para editar</p>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                {["Mes","Ingreso ARS","Gastos ARS","TC Blue","Net USD",""].map((h, i) => (
                  <th key={i} style={{ ...DIM, padding: "8px 10px", textAlign: i === 0 ? "left" : "right", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MESES.map((mes, i) => {
                const has = prop.ingresos[i] != null;
                const net = c.netUSD[i];
                return (
                  <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", opacity: has ? 1 : 0.5 }}>
                    <td style={{ ...MONO, padding: "10px 10px", color: has ? "white" : "rgba(255,255,255,0.4)", fontSize: 11, fontWeight: 700 }}>{mes}</td>
                    <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", color: "rgba(255,255,255,0.65)", fontSize: 11 }}>{has ? `$${fm(c.ingARS[i])}` : "—"}</td>
                    <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", color: c.gasARS[i] > 0 ? "#f87171" : "rgba(255,255,255,0.3)", fontSize: 11 }}>
                      {c.gasARS[i] > 0 ? `-$${fm(c.gasARS[i])}` : "—"}
                    </td>
                    <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", color: "rgba(255,255,255,0.4)", fontSize: 11 }}>{has ? fm(prop.tc[i]) : "—"}</td>
                    <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", fontWeight: 700, fontSize: 11, color: has ? (net >= 0 ? prop.color : "#f87171") : "rgba(255,255,255,0.2)" }}>
                      {has ? `$${fm(net, 0)}` : "—"}
                    </td>
                    <td style={{ padding: "10px 10px", textAlign: "center" }}>
                      <button onClick={() => abrirMes(i)}
                        style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: 12, padding: "4px 10px" }}
                        onMouseEnter={e => { e.currentTarget.style.background = `${prop.color}33`; e.currentTarget.style.color = prop.color; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.07)"; e.currentTarget.style.color = "rgba(255,255,255,0.5)"; }}>
                        {has ? "✎" : "+"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                <td style={{ padding: "10px 10px", color: "white", fontWeight: 700, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em" }}>ANUAL</td>
                <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", color: "white", fontWeight: 700, fontSize: 11 }}>${fm(c.ingARS.reduce((a, b) => a + b, 0))}</td>
                <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", color: "#f87171", fontWeight: 700, fontSize: 11 }}>{c.gasARS.some(v => v > 0) ? `-$${fm(c.gasARS.reduce((a, b) => a + b, 0))}` : "—"}</td>
                <td style={{ padding: "10px 10px", textAlign: "right", color: "rgba(255,255,255,0.3)" }}>—</td>
                <td style={{ ...MONO, padding: "10px 10px", textAlign: "right", color: prop.color, fontWeight: 700, fontSize: 11 }}>${fm(c.totUSD, 0)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Config */}
      <div style={{ ...CARD, padding: 16 }}>
        <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 12 }}>Configuración</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <Label ch="Valor inversión (USD)" />
            <input type="number" value={prop.valorUSD} style={INPUT}
              onChange={e => onUpdate({ ...prop, valorUSD: parseFloat(e.target.value) || 0 })} />
          </div>
          <div>
            <Label ch="Estado" />
            <select value={prop.activa ? "1" : "0"} style={{ ...INPUT, background: "#12161f" }}
              onChange={e => onUpdate({ ...prop, activa: e.target.value === "1" })}>
              <option value="1">✅ Activa / alquilada</option>
              <option value="0">⏳ Pendiente / en obra</option>
            </select>
          </div>
        </div>
      </div>

      {/* Modal editar mes */}
      {editMes !== null && (
        <Modal title={`${MESES_FULL[editMes]} 2026 — ${prop.nombre} ${prop.unidad}`} onClose={() => setEditMes(null)}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <IField label="Ingreso ARS" type="number" placeholder="500000"
              value={form.ingreso} onChange={e => setForm({ ...form, ingreso: e.target.value })} />
            <IField label="TC Blue (ARS/USD)" type="number" placeholder="1500"
              value={form.tc} onChange={e => setForm({ ...form, tc: e.target.value })} />
          </div>
          <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10, marginTop: 4 }}>Gastos — dejar vacío si no aplica</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {CATEGORIAS.map(cat => (
              <IField key={cat} label={cat} type="number" placeholder="0"
                value={form[cat]} onChange={e => setForm({ ...form, [cat]: e.target.value })} />
            ))}
          </div>
          {/* Preview */}
          <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 12, padding: "12px 16px", marginBottom: 16, marginTop: 4 }}>
            <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>Preview Net Profit USD</p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <p style={{ ...MONO, fontSize: 22, fontWeight: 700, color: prevNet >= 0 ? prop.color : "#f87171" }}>USD {fm(prevNet, 2)}</p>
              <div style={{ textAlign: "right" }}>
                <p style={{ ...DIM, fontSize: 11 }}>Ingreso: ${fm(prevIng)}</p>
                <p style={{ ...DIM, fontSize: 11, color: prevGas > 0 ? "#f87171" : "rgba(255,255,255,0.3)" }}>Gastos: -${fm(prevGas)}</p>
              </div>
            </div>
          </div>
          <button onClick={guardar} style={{ width: "100%", padding: 12, borderRadius: 12, fontWeight: 700, fontSize: 14, border: "none", cursor: "pointer", background: `linear-gradient(135deg, ${prop.color}, ${prop.color}99)`, color: "#000" }}>
            Guardar mes
          </button>
        </Modal>
      )}
    </div>
  );
}

// ── Vista portafolio ──────────────────────────────────────────
function VistaPortafolio({ props }) {
  const calcs = props.map(p => ({ ...calc(p), p }));
  const activas = calcs.filter(c => c.p.activa);
  const totInv = props.reduce((s, p) => s + p.valorUSD, 0);
  const totUSD = calcs.reduce((s, c) => s + c.totUSD, 0);
  const totRR  = activas.reduce((s, c) => s + c.rr, 0);
  const yldPf  = totInv > 0 ? totRR / totInv : 0;
  const netMens = Array(12).fill(0).map((_, m) => calcs.reduce((s, c) => s + c.netUSD[m], 0));
  const maxBar  = Math.max(...netMens.filter(v => v > 0), 1);

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        <Stat label="Capital total"    val={fu(totInv)}    sub={`${props.length} propiedades`} />
        <Stat label="Net Profit YTD"   val={fu(totUSD, 0)} col="#f59e0b" sub="Portafolio completo" />
        <Stat label="Run Rate total"   val={fu(totRR, 0)}  col="#a3e635" sub="Proyección anual" />
        <Stat label="Yield portafolio" val={fp(yldPf)}     col={yldPf > 0.06 ? "#10b981" : "#f59e0b"} sub="Sobre capital total" />
      </div>

      {/* Barras */}
      <div style={{ ...CARD, padding: 16, marginBottom: 16 }}>
        <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 12 }}>Net USD mensual — portafolio completo</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 56 }}>
          {netMens.map((v, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              {v > 0 && <p style={{ ...MONO, fontSize: 9, color: "#f59e0b", fontWeight: 700 }}>{Math.round(v)}</p>}
              <div style={{ width: "100%", borderRadius: "3px 3px 0 0", height: v > 0 ? Math.max(6, (v / maxBar) * 44) : 3, background: v > 0 ? "linear-gradient(180deg,#f59e0b,#d97706)" : "rgba(255,255,255,0.07)" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: 6 }}>
          {MESES.map((m, i) => <p key={i} style={{ flex: 1, textAlign: "center", fontSize: 9, color: "rgba(255,255,255,0.28)" }}>{m}</p>)}
        </div>
      </div>

      {/* Comparativa */}
      <div style={{ ...CARD, marginBottom: 16, overflow: "hidden" }}>
        <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", padding: "14px 16px 10px" }}>Comparativa</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              {["Propiedad","Inversión","Net YTD","Run Rate","Yield"].map((h, i) => (
                <th key={i} style={{ ...DIM, padding: "8px 12px", textAlign: i === 0 ? "left" : "right", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {calcs.map(({ p, totUSD, rr, yld }) => (
              <tr key={p.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <td style={{ padding: "12px 12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, flexShrink: 0 }} />
                    <div>
                      <p style={{ fontSize: 12, fontWeight: 700, color: "white" }}>{p.nombre} <span style={{ color: "rgba(255,255,255,0.5)" }}>{p.unidad}</span></p>
                      <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{p.barrio}</p>
                    </div>
                  </div>
                </td>
                <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", color: "rgba(255,255,255,0.6)", fontSize: 11 }}>{fu(p.valorUSD)}</td>
                <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", color: p.color, fontWeight: 700, fontSize: 11 }}>{fu(totUSD, 0)}</td>
                <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", color: p.activa ? "#a3e635" : "rgba(255,255,255,0.25)", fontSize: 11 }}>{p.activa ? fu(rr, 0) : "Pendiente"}</td>
                <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", fontWeight: 700, fontSize: 11, color: p.activa ? (yld > 0.06 ? "#10b981" : "#f59e0b") : "rgba(255,255,255,0.25)" }}>
                  {p.activa ? fp(yld) : "—"}
                </td>
              </tr>
            ))}
            <tr style={{ borderTop: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.02)" }}>
              <td style={{ padding: "12px 12px", fontSize: 11, fontWeight: 700, color: "white", textTransform: "uppercase", letterSpacing: "0.06em" }}>TOTAL</td>
              <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", fontWeight: 700, color: "white", fontSize: 11 }}>{fu(totInv)}</td>
              <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", fontWeight: 700, color: "#f59e0b", fontSize: 11 }}>{fu(totUSD, 0)}</td>
              <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", fontWeight: 700, color: "#a3e635", fontSize: 11 }}>{fu(totRR, 0)}</td>
              <td style={{ ...MONO, padding: "12px 12px", textAlign: "right", fontWeight: 700, fontSize: 11, color: yldPf > 0.06 ? "#10b981" : "#f59e0b" }}>{fp(yldPf)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Distribución */}
      <div style={{ ...CARD, padding: 16 }}>
        <p style={{ ...DIM, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 14 }}>Distribución del capital</p>
        {props.map(p => {
          const share = totInv > 0 ? p.valorUSD / totInv : 0;
          return (
            <div key={p.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "white" }}>{p.nombre} {p.unidad}</p>
                <p style={{ ...MONO, fontSize: 12, fontWeight: 700, color: p.color }}>{fp(share)}</p>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
                <div style={{ height: 6, borderRadius: 99, width: `${share * 100}%`, background: `linear-gradient(90deg, ${p.color}, ${p.color}66)`, transition: "width .6s ease" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── APP ────────────────────────────────────────────────────────
export default function App() {
  const [props, setProps]     = useState(PROPS_DEFAULT);
  const [vista, setVista]     = useState("lf");
  const [loading, setLoading] = useState(true);
  const [toast, setToast]     = useState("");

  // ── Cargar datos guardados al inicio ──
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved)) setProps(saved);
    } catch (e) {
      // Primera vez — usar defaults
    }
    setLoading(false);
  }, []);

  // ── Guardar automáticamente cuando props cambia ──
  const guardarStorage = useCallback((data) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Error guardando:", e);
    }
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const updateProp = useCallback((id, upd) => {
    setProps(prev => {
      const next = prev.map(p => p.id === id ? upd : p);
      guardarStorage(next);
      return next;
    });
  }, [guardarStorage]);

  const propActual = props.find(p => p.id === vista);

  const tabStyle = (active, col) => ({
    flexShrink: 0, borderRadius: 16, padding: "10px 16px", textAlign: "left",
    cursor: "pointer", border: "none", transition: "all .2s",
    background: active ? `linear-gradient(135deg, ${col}44, ${col}22)` : "rgba(255,255,255,0.04)",
    outline: active ? `1px solid ${col}55` : "1px solid rgba(255,255,255,0.07)",
    boxShadow: active ? `0 4px 20px ${col}22` : "none",
  });

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: BG, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
        <div style={{ width: 32, height: 32, border: "3px solid rgba(245,158,11,0.3)", borderTopColor: "#f59e0b", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>Cargando datos...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: BG, backgroundImage: "radial-gradient(ellipse at 15% 0%, rgba(245,158,11,0.09) 0%, transparent 55%), radial-gradient(ellipse at 85% 100%, rgba(6,182,212,0.07) 0%, transparent 55%)", fontFamily: "'DM Sans', sans-serif", color: "white" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne+Mono&display=swap" rel="stylesheet" />

      {/* HEADER */}
      <div style={{ padding: "28px 16px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.18em", color: "rgba(245,158,11,0.65)", marginBottom: 6 }}>MAURO · PORTFOLIO 2026</p>
            <h1 style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.15, margin: 0 }}>
              Inversiones<br /><span style={{ color: "#f59e0b" }}>Inmobiliarias</span>
            </h1>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginBottom: 2 }}>Bernal, GBA</p>
            <p style={{ fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.45)" }}>{props.filter(p => p.activa).length}/{props.length} activas</p>
            <p style={{ fontSize: 10, color: "rgba(16,185,129,0.6)", marginTop: 3 }}>● guardado automático</p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div style={{ padding: "0 16px 20px", overflowX: "auto" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setVista("portfolio")} style={tabStyle(vista === "portfolio", "#f59e0b")}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "white", marginBottom: 2 }}>📊 Portafolio</p>
            <p style={{ fontSize: 11, color: vista === "portfolio" ? "rgba(245,158,11,0.7)" : "rgba(255,255,255,0.3)" }}>Visión total</p>
          </button>
          {props.map(p => (
            <button key={p.id} onClick={() => setVista(p.id)} style={tabStyle(vista === p.id, p.color)}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: p.activa ? p.color : "rgba(255,255,255,0.25)" }} />
                <p style={{ fontSize: 12, fontWeight: 700, color: "white" }}>{p.nombre} {p.unidad}</p>
              </div>
              <p style={{ fontSize: 11, color: vista === p.id ? `${p.color}99` : "rgba(255,255,255,0.3)" }}>
                {p.activa ? p.barrio : "⏳ Pendiente"}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* CONTENIDO */}
      <div style={{ padding: "0 16px 60px" }}>
        {vista === "portfolio"
          ? <VistaPortafolio props={props} />
          : propActual
            ? <VistaProp key={propActual.id} prop={propActual} onUpdate={upd => updateProp(propActual.id, upd)} showToast={showToast} />
            : null
        }
      </div>

      <Toast msg={toast} />
    </div>
  );
}

import { useState, useEffect } from "react";
import * as XLSX from "xlsx";

const API = "http://localhost/employee-api/api";

async function callClaude(prompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  return data.content?.map(b => b.text || "").join("") || "";
}

const today    = () => new Date().toISOString().split("T")[0];
const fmtDate  = d  => d ? new Date(d).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" }) : "—";
const daysLeft = d  => { if (!d) return null; return Math.ceil((new Date(d) - new Date()) / 86400000); };
const uid      = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

function Badge({ status }) {
  const map = {
    assigned:  { bg:"#EEF2FF", color:"#4338CA", label:"Assigned"  },
    submitted: { bg:"#FEF9C3", color:"#A16207", label:"Submitted" },
    approved:  { bg:"#DCFCE7", color:"#15803D", label:"Approved"  },
    rejected:  { bg:"#FEE2E2", color:"#DC2626", label:"Rejected"  },
  };
  const s = map[status] || map.assigned;
  return (
    <span style={{ background:s.bg, color:s.color, padding:"3px 10px", borderRadius:99,
      fontSize:12, fontWeight:700, letterSpacing:".4px", textTransform:"uppercase" }}>
      {s.label}
    </span>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  // Persist session across refresh
  const [session,       setSession]       = useState(() => {
    try { return JSON.parse(localStorage.getItem("lms_session")) || null; } catch { return null; }
  });
  const [page,          setPage]          = useState(() => {
    const s = localStorage.getItem("lms_session");
    if (!s) return "home";
    const parsed = JSON.parse(s);
    return parsed?.role === "admin" ? "admin-dash" : "emp-dash";
  });
  const [employees,     setEmployees]     = useState([]);
  const [courses,       setCourses]       = useState([]);
  const [assignments,   setAssignments]   = useState([]);
  const [submissions,   setSubmissions]   = useState([]);
  const [notifications, setNotifications] = useState([]);

  const refreshEmployees     = () => fetch(`${API}/getEmployees.php`).then(r=>r.json()).then(d => setEmployees(d)).catch(()=>{});
  const refreshCourses       = () => fetch(`${API}/getTasks.php`).then(r=>r.json()).then(d => setCourses(d)).catch(()=>{});
  const refreshAssignments   = () => fetch(`${API}/getAssignments.php`).then(r=>r.json()).then(d => setAssignments(Array.isArray(d)?d:[])).catch(()=>{});
  const refreshSubmissions   = () => fetch(`${API}/getSubmissions.php`).then(r=>r.json()).then(d => setSubmissions(Array.isArray(d)?d:[])).catch(()=>{});
  const refreshNotifications = (email) => fetch(`${API}/getNotifications.php?email=${encodeURIComponent(email)}`).then(r=>r.json()).then(d => setNotifications(Array.isArray(d)?d:[])).catch(()=>{});

  useEffect(() => {
    refreshEmployees();
    refreshCourses();
    refreshAssignments();
    refreshSubmissions();
    // If employee session active, load their notifications
    const s = JSON.parse(localStorage.getItem("lms_session") || "null");
    if (s?.role === "employee") refreshNotifications(s.email);
  }, []);

  const doLogin = (s) => {
    localStorage.setItem("lms_session", JSON.stringify(s));
    setSession(s);
    setPage(s.role === "admin" ? "admin-dash" : "emp-dash");
  };

  const logout = () => {
    localStorage.removeItem("lms_session");
    setSession(null); setPage("home"); setNotifications([]);
  };

  const state  = { employees, courses, assignments, submissions, notifications };
  const update = { setAssignments, setSubmissions, setNotifications, refreshAssignments, refreshCourses, refreshEmployees, refreshSubmissions, refreshNotifications };

  if (!session) {
    if (page === "admin-login") return <AdminLogin onLogin={doLogin} onBack={() => setPage("home")} />;
    if (page === "emp-login")   return <EmpLogin   onLogin={doLogin} onBack={() => setPage("home")} />;
    return <Home onAdminLogin={() => setPage("admin-login")} onEmpLogin={() => setPage("emp-login")} />;
  }
  if (session.role === "admin")    return <AdminShell session={session} state={state} update={update} logout={logout} />;
  if (session.role === "employee") return <EmpShell   session={session} state={state} update={update} logout={logout} />;
}

// ─── HOME ─────────────────────────────────────────────────────────────────────
function Home({ onAdminLogin, onEmpLogin }) {
  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(135deg,#0F172A 0%,#1E3A5F 50%,#0F172A 100%)",
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontFamily:"'Segoe UI',sans-serif" }}>
      <div style={{ textAlign:"center", color:"#fff", maxWidth:680, padding:"0 24px" }}>
        <div style={{ fontSize:56, marginBottom:8 }}>🎓</div>
        <h1 style={{ fontSize:38, fontWeight:800, margin:"0 0 8px", letterSpacing:"-1px" }}>
          Employee Learning<br/>
          <span style={{ background:"linear-gradient(90deg,#38BDF8,#818CF8)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
            Compliance Tracker
          </span>
        </h1>
        <p style={{ color:"#94A3B8", fontSize:16, margin:"0 0 48px", lineHeight:1.6 }}>
          Assign eLearning &amp; mandatory courses · Track completion with screenshot proof
        </p>
        <div style={{ display:"flex", gap:16, justifyContent:"center", flexWrap:"wrap" }}>
          {[
            { label:"Admin Portal",    icon:"🛡️", sub:"Assign courses, review submissions", onClick:onAdminLogin, primary:true  },
            { label:"Employee Portal", icon:"👤", sub:"View assigned courses, upload completion proof", onClick:onEmpLogin, primary:false },
          ].map(b => (
            <button key={b.label} onClick={b.onClick} style={{
              background: b.primary ? "linear-gradient(135deg,#3B82F6,#6366F1)" : "rgba(255,255,255,.08)",
              border: b.primary ? "none" : "1px solid rgba(255,255,255,.15)",
              borderRadius:16, padding:"24px 32px", cursor:"pointer", color:"#fff",
              textAlign:"left", width:260, transition:"transform .15s",
            }}
              onMouseOver={e => e.currentTarget.style.transform="translateY(-3px)"}
              onMouseOut={e  => e.currentTarget.style.transform="translateY(0)"}
            >
              <div style={{ fontSize:32, marginBottom:8 }}>{b.icon}</div>
              <div style={{ fontWeight:700, fontSize:18, marginBottom:4 }}>{b.label}</div>
              <div style={{ color:"#CBD5E1", fontSize:13, lineHeight:1.5 }}>{b.sub}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── LOGIN FORMS ──────────────────────────────────────────────────────────────
function AdminLogin({ onLogin, onBack }) {
  const [email, setEmail] = useState("");
  const [pw,    setPw]    = useState("");
  const [err,   setErr]   = useState("");
  const submit = async () => {
    try {
      const res  = await fetch(`${API}/adminLogin.php`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ email, password:pw }) });
      const data = await res.json();
      if (data.status === "success") onLogin({ role:"admin", name:email });
      else setErr("Invalid credentials.");
    } catch { setErr("Cannot reach server. Is XAMPP running?"); }
  };
  return <LoginForm title="Admin Login" icon="🛡️" hint="Use your admin email & password" showPassword={true}
    email={email} pw={pw} setEmail={setEmail} setPw={setPw} err={err} onSubmit={submit} onBack={onBack} />;
}

function EmpLogin({ onLogin, onBack }) {
  const [email, setEmail] = useState("");
  const [err,   setErr]   = useState("");
  const submit = async () => {
    try {
      const res  = await fetch(`${API}/login.php`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ email }) });
      const data = await res.json();
      if (data.status === "success") onLogin({ role:"employee", id:Number(data.user.id), name:data.user.name, email:data.user.email });
      else setErr("Email not found. Use your registered work email.");
    } catch { setErr("Cannot reach server. Is XAMPP running?"); }
  };
  return <LoginForm title="Employee Login" icon="👤" hint="Enter your registered work email" showPassword={false}
    email={email} pw="" setEmail={setEmail} setPw={()=>{}} err={err} onSubmit={submit} onBack={onBack} />;
}

function LoginForm({ title, icon, hint, showPassword, email, pw, setEmail, setPw, err, onSubmit, onBack }) {
  return (
    <div style={{ minHeight:"100vh", background:"#0F172A", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"'Segoe UI',sans-serif" }}>
      <div style={{ background:"#1E293B", borderRadius:20, padding:"40px 44px", width:380, boxShadow:"0 25px 60px rgba(0,0,0,.5)" }}>
        <button onClick={onBack} style={{ background:"none", border:"none", color:"#64748B", cursor:"pointer", fontSize:13, marginBottom:24, padding:0 }}>← Back</button>
        <div style={{ fontSize:40, marginBottom:12 }}>{icon}</div>
        <h2 style={{ color:"#F1F5F9", margin:"0 0 6px", fontWeight:800 }}>{title}</h2>
        <p style={{ color:"#64748B", fontSize:13, margin:"0 0 28px" }}>{hint}</p>
        {err && <div style={{ background:"#450A0A", color:"#FCA5A5", borderRadius:8, padding:"10px 14px", fontSize:13, marginBottom:16 }}>{err}</div>}
        <div style={{ marginBottom:16 }}>
          <label style={{ color:"#94A3B8", fontSize:13, display:"block", marginBottom:6 }}>Email</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&onSubmit()}
            style={{ width:"100%", background:"#0F172A", border:"1px solid #334155", borderRadius:8, padding:"10px 14px", color:"#F1F5F9", fontSize:15, boxSizing:"border-box", outline:"none" }} />
        </div>
        {showPassword && (
          <div style={{ marginBottom:16 }}>
            <label style={{ color:"#94A3B8", fontSize:13, display:"block", marginBottom:6 }}>Password</label>
            <input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&onSubmit()}
              style={{ width:"100%", background:"#0F172A", border:"1px solid #334155", borderRadius:8, padding:"10px 14px", color:"#F1F5F9", fontSize:15, boxSizing:"border-box", outline:"none" }} />
          </div>
        )}
        <button onClick={onSubmit} style={{ width:"100%", background:"linear-gradient(135deg,#3B82F6,#6366F1)", border:"none", borderRadius:8, padding:"12px", color:"#fff", fontWeight:700, fontSize:15, cursor:"pointer", marginTop:8 }}>
          Sign In
        </button>
      </div>
    </div>
  );
}

// ─── ADMIN SHELL ──────────────────────────────────────────────────────────────
function AdminShell({ session, state, update, logout }) {
  const [tab, setTab] = useState("dashboard");
  const tabs = [
    { id:"dashboard", label:"Dashboard", icon:"📊" },
    { id:"courses",   label:"Courses",   icon:"📚" },
    { id:"assign",    label:"Assign",    icon:"➕" },
    { id:"reviews",   label:"Reviews",   icon:"🔍" },
  ];
  return (
    <div style={{ minHeight:"100vh", background:"#F8FAFC", fontFamily:"'Segoe UI',sans-serif", display:"flex" }}>
      <div style={{ width:220, background:"#0F172A", padding:"24px 0", display:"flex", flexDirection:"column", flexShrink:0 }}>
        <div style={{ padding:"0 20px 24px", borderBottom:"1px solid #1E293B" }}>
          <div style={{ fontSize:22, marginBottom:4 }}>🎓</div>
          <div style={{ color:"#F1F5F9", fontWeight:800, fontSize:15 }}>LMS Admin</div>
          <div style={{ color:"#64748B", fontSize:12 }}>{session.name}</div>
        </div>
        <nav style={{ padding:"16px 0", flex:1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              width:"100%", textAlign:"left", padding:"10px 20px", border:"none", cursor:"pointer",
              background: tab===t.id ? "linear-gradient(90deg,#3B82F6,#6366F1)" : "none",
              color: tab===t.id ? "#fff" : "#94A3B8", fontWeight: tab===t.id ? 700 : 400,
              fontSize:14, display:"flex", alignItems:"center", gap:10, borderRadius: tab===t.id ? "0 8px 8px 0" : 0,
            }}>{t.icon} {t.label}</button>
          ))}
        </nav>
        <button onClick={logout} style={{ margin:"0 16px 24px", background:"none", border:"1px solid #1E293B", color:"#64748B", borderRadius:8, padding:"8px", cursor:"pointer", fontSize:13 }}>← Logout</button>
      </div>
      <div style={{ flex:1, overflow:"auto", padding:"32px" }}>
        {tab==="dashboard" && <AdminDashboard state={state} update={update} />}
        {tab==="courses"   && <AdminCourses   state={state} update={update} />}
        {tab==="assign"    && <AdminAssign    state={state} update={update} />}
        {tab==="reviews"   && <AdminReviews   state={state} update={update} />}
      </div>
    </div>
  );
}

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
function AdminDashboard({ state, update }) {
  const { assignments, employees } = state;

  const total     = assignments.length;
  const approved  = assignments.filter(a => a.status === "approved").length;
  const submitted = assignments.filter(a => a.status === "submitted").length;
  const pending   = assignments.filter(a => a.status === "assigned").length;

  const empRows = employees.map(emp => {
    const mine = assignments.filter(a => Number(a.empId) === Number(emp.id));
    return { ...emp, total:mine.length, done:mine.filter(a=>a.status==="approved").length,
      submitted:mine.filter(a=>a.status==="submitted").length, pending:mine.filter(a=>a.status==="assigned").length };
  }).filter(e => e.total > 0);

  // ── Download Excel Report ──
  const downloadReport = () => {
    const rows = assignments.map(a => ({
      "Employee":        a.empName,
      "Department":      a.department,
      "Course":          a.courseName,
      "Course Type":     a.courseType,
      "Deadline":        a.deadline || "—",
      "Status":          a.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    // Column widths
    ws["!cols"] = [20,15,25,12,15,12].map(w => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Course Report");
    XLSX.writeFile(wb, `Course_Report_${today()}.xlsx`);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
        <div>
          <h2 style={{ margin:"0 0 4px", color:"#0F172A", fontWeight:800, fontSize:26 }}>Dashboard Overview</h2>
          <p style={{ color:"#64748B", margin:0 }}>Monitor all employee course assignments and completion status.</p>
        </div>
        <button onClick={downloadReport} style={{ background:"linear-gradient(135deg,#10B981,#059669)", border:"none",
          borderRadius:10, padding:"10px 20px", color:"#fff", fontWeight:700, cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", gap:8 }}>
          📥 Download Excel Report
        </button>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:16, margin:"24px 0 32px" }}>
        {[
          { label:"Total Assigned",  value:total,     color:"#3B82F6", icon:"📋" },
          { label:"Approved",        value:approved,  color:"#10B981", icon:"✅" },
          { label:"Awaiting Review", value:submitted, color:"#F59E0B", icon:"🔍" },
          { label:"Pending",         value:pending,   color:"#6366F1", icon:"⏳" },
        ].map(c => (
          <div key={c.label} style={{ background:"#fff", borderRadius:14, padding:"20px 22px",
            boxShadow:"0 1px 4px rgba(0,0,0,.06)", borderTop:`4px solid ${c.color}` }}>
            <div style={{ fontSize:28, marginBottom:6 }}>{c.icon}</div>
            <div style={{ fontSize:32, fontWeight:800, color:c.color }}>{c.value}</div>
            <div style={{ color:"#64748B", fontSize:13 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <h3 style={{ margin:"0 0 16px", color:"#1E293B", fontWeight:700 }}>Employee Status Overview</h3>
      {empRows.length === 0
        ? <EmptyState icon="📋" msg="No assignments yet." />
        : (
          <div style={{ background:"#fff", borderRadius:14, boxShadow:"0 1px 4px rgba(0,0,0,.06)", overflow:"hidden" }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#F8FAFC" }}>
                  {["Employee","Department","Total","Approved","Submitted","Pending"].map(h => (
                    <th key={h} style={{ padding:"12px 16px", textAlign:"left", color:"#64748B", fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:".5px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {empRows.map((e, i) => (
                  <tr key={e.id} style={{ borderTop:"1px solid #F1F5F9", background:i%2===0?"#fff":"#FAFAFA" }}>
                    <td style={{ padding:"14px 16px", fontWeight:600, color:"#1E293B" }}>{e.name}</td>
                    <td style={{ padding:"14px 16px", color:"#64748B", fontSize:13 }}>{e.department}</td>
                    <td style={{ padding:"14px 16px", fontWeight:700 }}>{e.total}</td>
                    <td style={{ padding:"14px 16px", color:"#10B981", fontWeight:700 }}>{e.done}</td>
                    <td style={{ padding:"14px 16px", color:"#F59E0B", fontWeight:700 }}>{e.submitted}</td>
                    <td style={{ padding:"14px 16px", color:"#6366F1", fontWeight:700 }}>{e.pending}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    </div>
  );
}

// ─── ADMIN COURSES ────────────────────────────────────────────────────────────
function AdminCourses({ state, update }) {
  const [adding,   setAdding]   = useState(false);
  const [editing,  setEditing]  = useState(null); // course being edited
  const [form,     setForm]     = useState({ name:"", type:"elearning", duration:"", description:"" });
  const [editForm, setEditForm] = useState({ deadline:"", empIds:[] });
  const [saving,   setSaving]   = useState(false);
  const [toast,    setToast]    = useState("");

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const saveCourse = async () => {
    if (!form.name.trim()) { showToast("⚠️ Course name is required."); return; }
    setSaving(true);
    const fd = new FormData();
    fd.append("task",        form.name);
    fd.append("type",        form.type);
    fd.append("duration",    form.duration);
    fd.append("description", form.description);
    await fetch(`${API}/createCourse.php`, { method:"POST", body:fd }).catch(()=>{});
    await update.refreshCourses();
    await update.refreshAssignments();
    setForm({ name:"", type:"elearning", duration:"", description:"" });
    setAdding(false); setSaving(false);
    showToast("✅ Course added!");
  };

  const openEdit = (course) => {
    setEditing(course);
    // Pre-fill deadline from existing assignments for this course
    const existing = state.assignments.filter(a => String(a.courseId) === String(course.id));
    const dl = existing.length > 0 ? (existing[0].deadline || "") : "";
    const assignedEmpIds = existing.map(a => Number(a.empId));
    setEditForm({ deadline: dl, empIds: assignedEmpIds });
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    // Find new employees not yet assigned
    const existing = state.assignments.filter(a => String(a.courseId) === String(editing.id)).map(a => Number(a.empId));
    const newEmpIds = editForm.empIds.filter(id => !existing.includes(id));

    await fetch(`${API}/updateAssignment.php`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ taskId: editing.id, deadline: editForm.deadline, empIds: newEmpIds }),
    }).catch(()=>{});

    await update.refreshAssignments();
    await update.refreshCourses();
    setEditing(null); setSaving(false);
    showToast("✅ Course updated!");
  };

  const toggleEditEmp = (id) => {
    setEditForm(f => ({
      ...f,
      empIds: f.empIds.includes(id) ? f.empIds.filter(e=>e!==id) : [...f.empIds, id],
    }));
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
        <div>
          <h2 style={{ margin:"0 0 4px", color:"#0F172A", fontWeight:800, fontSize:26 }}>Course Library</h2>
          <p style={{ color:"#64748B", margin:0 }}>Manage eLearning and mandatory courses. Click ✏️ to edit deadline or assign employees.</p>
        </div>
        <button onClick={() => setAdding(true)} style={{ background:"linear-gradient(135deg,#3B82F6,#6366F1)",
          border:"none", borderRadius:10, padding:"10px 22px", color:"#fff", fontWeight:700, cursor:"pointer", fontSize:14 }}>
          + Add Course
        </button>
      </div>

      {toast && <div style={{ background:toast.startsWith("⚠️")?"#FEF9C3":"#DCFCE7",
        color:toast.startsWith("⚠️")?"#A16207":"#15803D",
        borderRadius:10, padding:"12px 18px", margin:"16px 0", fontWeight:600 }}>{toast}</div>}

      {adding && (
        <div style={{ background:"#fff", borderRadius:14, padding:24, margin:"16px 0 24px", boxShadow:"0 2px 12px rgba(0,0,0,.08)" }}>
          <h3 style={{ margin:"0 0 20px", color:"#1E293B" }}>New Course</h3>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <Field label="Course Name *" value={form.name} onChange={v=>setForm({...form,name:v})} />
            <div>
              <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:6, fontWeight:600 }}>Type</label>
              <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}
                style={{ width:"100%", border:"1px solid #E2E8F0", borderRadius:8, padding:"9px 12px", fontSize:14 }}>
                <option value="elearning">eLearning</option>
                <option value="mandatory">Mandatory</option>
              </select>
            </div>
            <Field label="Duration (e.g. 2 hours)" value={form.duration}    onChange={v=>setForm({...form,duration:v})} />
            <Field label="Description"              value={form.description} onChange={v=>setForm({...form,description:v})} />
          </div>
          <div style={{ display:"flex", gap:10, marginTop:16 }}>
            <button onClick={saveCourse} disabled={saving} style={{ background:"#10B981", border:"none", borderRadius:8,
              padding:"9px 22px", color:"#fff", fontWeight:700, cursor:"pointer", opacity:saving?0.7:1 }}>
              {saving ? "Saving..." : "✓ Save Course"}
            </button>
            <button onClick={() => setAdding(false)} style={{ background:"none", border:"1px solid #E2E8F0",
              borderRadius:8, padding:"9px 22px", color:"#64748B", cursor:"pointer" }}>Cancel</button>
          </div>
        </div>
      )}

      {state.courses.length === 0
        ? <EmptyState icon="📚" msg="No courses yet. Add your first course above." />
        : (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))", gap:16, marginTop:16 }}>
            {state.courses.map((c, i) => {
              const courseAssignments = state.assignments.filter(a => String(a.courseId) === String(c.id));
              const dl = courseAssignments.length > 0 ? courseAssignments[0].deadline : null;
              return (
                <div key={i} style={{ background:"#fff", borderRadius:14, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,.06)" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <span style={{ background:c.type==="mandatory"?"#FEE2E2":"#EEF2FF",
                      color:c.type==="mandatory"?"#DC2626":"#4338CA",
                      fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:99, textTransform:"uppercase" }}>
                      {c.type}
                    </span>
                    <button onClick={() => openEdit(c)} title="Edit course"
                      style={{ background:"#F1F5F9", border:"none", borderRadius:8, padding:"5px 12px",
                        cursor:"pointer", color:"#1E293B", fontWeight:600, fontSize:13 }}>✏️ Edit</button>
                  </div>
                  <h3 style={{ margin:"8px 0 4px", color:"#1E293B", fontSize:16 }}>{c.task}</h3>
                  {c.duration    && <p style={{ color:"#94A3B8", fontSize:12, margin:"4px 0" }}>⏱ {c.duration}</p>}
                  {c.description && <p style={{ color:"#64748B",  fontSize:13, margin:"4px 0" }}>{c.description}</p>}
                  <p style={{ color:"#94A3B8", fontSize:12, margin:"4px 0" }}>
                    👥 {c.count || 0} employee(s){c.employees ? ` — ${c.employees}` : ""}
                  </p>
                  {dl && <p style={{ color:"#6366F1", fontSize:12, margin:"4px 0", fontWeight:600 }}>📅 Deadline: {fmtDate(dl)}</p>}
                  {!dl && <p style={{ color:"#EF4444", fontSize:12, margin:"4px 0" }}>⚠️ No deadline set — click Edit</p>}
                </div>
              );
            })}
          </div>
        )
      }

      {/* ── Edit Modal ── */}
      {editing && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.6)", display:"flex", alignItems:"center",
          justifyContent:"center", zIndex:1000 }} onClick={() => setEditing(null)}>
          <div style={{ background:"#fff", borderRadius:16, padding:28, maxWidth:560, width:"90%", maxHeight:"85vh", overflow:"auto" }}
            onClick={e => e.stopPropagation()}>
            <h3 style={{ margin:"0 0 4px", color:"#1E293B", fontSize:20 }}>✏️ Edit: {editing.task}</h3>
            <p style={{ color:"#64748B", fontSize:13, margin:"0 0 20px" }}>Update deadline and assign additional employees.</p>

            <Field label="Deadline" type="date" value={editForm.deadline} onChange={v=>setEditForm({...editForm,deadline:v})} min={today()} />

            <div style={{ marginTop:20 }}>
              <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:10, fontWeight:600 }}>
                Assign Employees (already assigned shown as locked)
              </label>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {state.employees.filter((emp, idx, arr) => arr.findIndex(e => Number(e.id) === Number(emp.id)) === idx).map(emp => {
                  const alreadyHas = state.assignments.some(a => String(a.courseId) === String(editing.id) && Number(a.empId) === Number(emp.id));
                  const selected   = editForm.empIds.includes(emp.id);
                  return (
                    <div key={emp.id} onClick={() => !alreadyHas && toggleEditEmp(emp.id)} style={{
                      border:`2px solid ${alreadyHas?"#10B981":selected?"#3B82F6":"#E2E8F0"}`,
                      borderRadius:10, padding:"10px 14px",
                      cursor: alreadyHas ? "default" : "pointer",
                      background: alreadyHas?"#F0FDF4":selected?"#EEF2FF":"#fff",
                    }}>
                      <div style={{ fontWeight:600, color:"#1E293B", fontSize:14 }}>{emp.name}</div>
                      <div style={{ color:"#94A3B8", fontSize:12 }}>{emp.department}</div>
                      {alreadyHas && <div style={{ color:"#10B981", fontSize:11, fontWeight:700, marginTop:3 }}>✓ Already assigned</div>}
                      {!alreadyHas && selected && <div style={{ color:"#3B82F6", fontSize:11, fontWeight:700, marginTop:3 }}>✓ Will be assigned</div>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display:"flex", gap:10, marginTop:24 }}>
              <button onClick={saveEdit} disabled={saving} style={{ flex:1, background:"linear-gradient(135deg,#3B82F6,#6366F1)",
                border:"none", borderRadius:10, padding:"11px", color:"#fff", fontWeight:700, cursor:"pointer", opacity:saving?0.7:1 }}>
                {saving ? "Saving..." : "✓ Save Changes"}
              </button>
              <button onClick={() => setEditing(null)} style={{ flex:1, background:"none", border:"1px solid #E2E8F0",
                borderRadius:10, padding:"11px", color:"#64748B", cursor:"pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ADMIN ASSIGN ─────────────────────────────────────────────────────────────
function AdminAssign({ state, update }) {
  const [form,    setForm]    = useState({ courseId:"", empIds:[], deadline:"" });
  const [sending, setSending] = useState(false);
  const [toast,   setToast]   = useState("");

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 5000); };

  const alreadyAssigned = (empId, courseId) =>
    state.assignments.some(a => Number(a.empId) === Number(empId) && Number(a.courseId) === Number(courseId));

  const assign = async () => {
    if (!form.courseId || form.empIds.length === 0 || !form.deadline) {
      showToast("⚠️ Please fill all fields."); return;
    }
    const duplicates = form.empIds.filter(id => alreadyAssigned(id, form.courseId));
    const toAssign   = form.empIds.filter(id => !alreadyAssigned(id, form.courseId));

    if (toAssign.length === 0) {
      const names = duplicates.map(id => state.employees.find(e=>Number(e.id)===Number(id))?.name).join(", ");
      showToast(`⚠️ Course already assigned to: ${names}`); return;
    }

    setSending(true);
    for (const empId of toAssign) {
      const fd = new FormData();
      fd.append("employee_id", empId);
      fd.append("task_id",     form.courseId);
      fd.append("deadline",    form.deadline);
      await fetch(`${API}/assignTask.php`, { method:"POST", body:fd }).catch(()=>{});
    }
    await update.refreshAssignments();
    setForm({ courseId:"", empIds:[], deadline:"" });
    setSending(false);
    let msg = `✅ Course assigned to ${toAssign.length} employee(s)!`;
    if (duplicates.length > 0) {
      const names = duplicates.map(id => state.employees.find(e=>Number(e.id)===Number(id))?.name).join(", ");
      msg += ` (Skipped duplicates: ${names})`;
    }
    showToast(msg);
  };

  const toggleEmp = id => setForm(f => ({
    ...f, empIds: f.empIds.includes(id) ? f.empIds.filter(e=>e!==id) : [...f.empIds, id],
  }));

  return (
    <div>
      <h2 style={{ margin:"0 0 8px", color:"#0F172A", fontWeight:800, fontSize:26 }}>Assign Courses</h2>
      <p style={{ color:"#64748B", margin:"0 0 28px" }}>Select a course, set a deadline, and assign it to employees.</p>

      {toast && <div style={{ background:toast.startsWith("⚠️")?"#FEF9C3":"#DCFCE7",
        color:toast.startsWith("⚠️")?"#A16207":"#15803D",
        borderRadius:10, padding:"12px 18px", marginBottom:16, fontWeight:600 }}>{toast}</div>}

      <div style={{ background:"#fff", borderRadius:14, padding:28, boxShadow:"0 1px 4px rgba(0,0,0,.06)" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, marginBottom:20 }}>
          <div>
            <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:8, fontWeight:600 }}>Select Course</label>
            <select value={form.courseId} onChange={e=>setForm({...form,courseId:e.target.value})}
              style={{ width:"100%", border:"1px solid #E2E8F0", borderRadius:8, padding:"10px 12px", fontSize:14 }}>
              <option value="">— Choose a course —</option>
              {state.courses.map((c,i) => <option key={i} value={c.id}>{c.task} ({c.type})</option>)}
            </select>
          </div>
          <Field label="Deadline" type="date" value={form.deadline} onChange={v=>setForm({...form,deadline:v})} min={today()} />
        </div>

        <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:10, fontWeight:600 }}>
          Assign To Employees ({form.empIds.length} selected)
        </label>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:10 }}>
          {/* Deduplicate by id in case DB has duplicates */}
          {state.employees.filter((emp, idx, arr) => arr.findIndex(e => Number(e.id) === Number(emp.id)) === idx).map(emp => {
            const checked   = form.empIds.includes(emp.id);
            const duplicate = form.courseId && alreadyAssigned(emp.id, form.courseId);
            return (
              <div key={emp.id} onClick={() => !duplicate && toggleEmp(emp.id)} style={{
                border:`2px solid ${duplicate?"#E2E8F0":checked?"#3B82F6":"#E2E8F0"}`,
                borderRadius:10, padding:"12px 14px", cursor:duplicate?"not-allowed":"pointer",
                background:duplicate?"#F8FAFC":checked?"#EEF2FF":"#fff", opacity:duplicate?0.55:1, transition:"all .15s",
              }}>
                <div style={{ fontWeight:600, color:"#1E293B", fontSize:14 }}>{emp.name}</div>
                <div style={{ color:"#94A3B8", fontSize:12 }}>{emp.department}</div>
                {duplicate && <div style={{ color:"#EF4444", fontSize:11, marginTop:4, fontWeight:600 }}>Already assigned</div>}
                {!duplicate && checked && <div style={{ color:"#3B82F6", fontSize:12, marginTop:4 }}>✓ Selected</div>}
              </div>
            );
          })}
        </div>

        <button onClick={assign} disabled={sending} style={{
          marginTop:24, background:"linear-gradient(135deg,#3B82F6,#6366F1)", border:"none",
          borderRadius:10, padding:"12px 28px", color:"#fff", fontWeight:700, fontSize:15, cursor:"pointer", opacity:sending?0.7:1,
        }}>
          {sending ? "⏳ Assigning..." : "🚀 Assign Course"}
        </button>
      </div>
    </div>
  );
}

// ─── ADMIN REVIEWS ────────────────────────────────────────────────────────────
function AdminReviews({ state, update }) {
  const [selected,   setSelected]   = useState(null);
  const [reminding,  setReminding]  = useState(null);
  const [toast,      setToast]      = useState("");

  useEffect(() => { update.refreshSubmissions(); }, []);

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 4000); };

  const pending   = state.assignments.filter(a => a.status === "submitted");
  const allActive = state.assignments.filter(a => ["assigned","rejected"].includes(a.status));

  // Match submission to assignment — coerce both to string for safe comparison
  const getSubForAssign = (aId) => state.submissions.find(s => String(s.assignId) === String(aId));

  const decide = async (aId, decision) => {
    await fetch(`${API}/updateStatus.php`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ id:aId, status:decision }),
    }).catch(()=>{});
    await update.refreshAssignments();
    setSelected(null);
    showToast(decision === "approved" ? "✅ Submission approved!" : "❌ Submission rejected.");
  };

  // Send reminder notification — shows in employee Notifications tab
  const sendReminder = async (assignment) => {
    setReminding(assignment.id);
    const dl      = daysLeft(assignment.deadline);
    const urgency = dl === null   ? "Please complete it as soon as possible."
                  : dl < 0       ? `This course is ${Math.abs(dl)} day(s) overdue. Please complete it immediately.`
                  : dl === 0     ? "This course is due TODAY. Please submit your proof before end of day."
                  : dl <= 3      ? `Only ${dl} day(s) remaining — please complete this urgently.`
                  :                `You have ${dl} day(s) left to complete this course.`;

    const firstName = assignment.empName.split(" ")[0];
    const subject   = `⏰ Reminder: Complete "${assignment.courseName}" by ${fmtDate(assignment.deadline)}`;
    const body = `Hi ${firstName},

This is a reminder that you have a pending course assigned to you:

📚 Course: ${assignment.courseName} (${assignment.courseType})
📅 Deadline: ${fmtDate(assignment.deadline)}

${urgency}

To complete this course, please log in to the Employee Portal, go to "My Courses", and submit your screenshot proof once done.

Thank you,
LMS Admin`;

    // Save to DB so employee can see it after login
    await fetch(`${API}/saveNotification.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ empEmail: assignment.empEmail, subject, body }),
    }).catch(() => {});

    showToast(`📧 Reminder sent to ${assignment.empName}!`);
    setReminding(null);
  };

  // Download Excel Report
  const downloadReport = () => {
    const rows = state.assignments.map(a => ({
      "Employee":    a.empName,
      "Department":  a.department,
      "Course":      a.courseName,
      "Course Type": a.courseType,
      "Deadline":    a.deadline || "—",
      "Status":      a.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [20,15,25,12,15,12].map(w => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Course Report");
    XLSX.writeFile(wb, `Course_Report_${today()}.xlsx`);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
        <div>
          <h2 style={{ margin:"0 0 4px", color:"#0F172A", fontWeight:800, fontSize:26 }}>Reviews & Reminders</h2>
          <p style={{ color:"#64748B", margin:0 }}>Review submissions and send reminders to pending employees.</p>
        </div>
        <button onClick={downloadReport} style={{ background:"linear-gradient(135deg,#10B981,#059669)", border:"none",
          borderRadius:10, padding:"10px 20px", color:"#fff", fontWeight:700, cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", gap:8 }}>
          📥 Download Excel
        </button>
      </div>

      {toast && <div style={{ background:toast.startsWith("⚠️")?"#FEF9C3":"#DCFCE7",
        color:toast.startsWith("⚠️")?"#A16207":"#15803D",
        borderRadius:10, padding:"12px 18px", margin:"16px 0", fontWeight:600 }}>{toast}</div>}

      {/* ── Pending Submissions ── */}
      <h3 style={{ margin:"20px 0 12px", color:"#1E293B" }}>🔍 Pending Submissions ({pending.length})</h3>
      {pending.length === 0
        ? <div style={{ background:"#F8FAFC", borderRadius:12, padding:"20px", color:"#94A3B8", textAlign:"center", marginBottom:24 }}>No submissions awaiting review.</div>
        : (
          <div style={{ display:"grid", gap:12, marginBottom:32 }}>
            {pending.map(a => {
              const sub = getSubForAssign(a.id);
              return (
                <div key={a.id} style={{ background:"#fff", borderRadius:14, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,.06)",
                  display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12 }}>
                  <div>
                    <div style={{ fontWeight:700, color:"#1E293B", fontSize:15 }}>{a.empName}</div>
                    <div style={{ color:"#64748B", fontSize:13 }}>{a.courseName} · Due {fmtDate(a.deadline)}</div>
                    {sub?.note && <div style={{ color:"#94A3B8", fontSize:12, marginTop:4 }}>"{sub.note}"</div>}
                  </div>
                  <div style={{ display:"flex", gap:10 }}>
                    <button onClick={() => setSelected({...a, sub})} style={{ background:"#F1F5F9", border:"none",
                      borderRadius:8, padding:"8px 14px", cursor:"pointer", fontWeight:600, fontSize:13 }}>
                      {sub?.screenshotUrl ? "👁 View Proof" : "📋 Review"}
                    </button>
                    <button onClick={() => decide(a.id,"approved")} style={{ background:"#DCFCE7", border:"none",
                      borderRadius:8, padding:"8px 14px", cursor:"pointer", color:"#15803D", fontWeight:700 }}>✓ Approve</button>
                    <button onClick={() => decide(a.id,"rejected")} style={{ background:"#FEE2E2", border:"none",
                      borderRadius:8, padding:"8px 14px", cursor:"pointer", color:"#DC2626", fontWeight:700 }}>✕ Reject</button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      }

      {/* ── Send Reminders ── */}
      <h3 style={{ margin:"0 0 12px", color:"#1E293B" }}>⏰ Send Reminders — Pending Courses ({allActive.length})</h3>
      {allActive.length === 0
        ? <div style={{ background:"#DCFCE7", borderRadius:12, padding:"20px", color:"#15803D", textAlign:"center", fontWeight:600 }}>🎉 All employees have completed their courses!</div>
        : (
          <div style={{ display:"grid", gap:12 }}>
            {allActive.map(a => {
              const dl = daysLeft(a.deadline);
              return (
                <div key={a.id} style={{ background:"#fff", borderRadius:14, padding:20, boxShadow:"0 1px 4px rgba(0,0,0,.06)",
                  display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:12,
                  borderLeft:`4px solid ${dl !== null && dl < 0 ? "#EF4444" : dl !== null && dl <= 3 ? "#F59E0B" : "#6366F1"}` }}>
                  <div>
                    <div style={{ fontWeight:700, color:"#1E293B", fontSize:15 }}>{a.empName}
                      <span style={{ marginLeft:8, color:"#64748B", fontWeight:400, fontSize:13 }}>{a.department}</span>
                    </div>
                    <div style={{ color:"#64748B", fontSize:13, marginTop:2 }}>{a.courseName}</div>
                    <div style={{ fontSize:12, marginTop:4, display:"flex", gap:12 }}>
                      <span style={{ color:"#94A3B8" }}>📅 Due: {fmtDate(a.deadline)}</span>
                      {dl !== null && (
                        <span style={{ fontWeight:700, color: dl<0?"#DC2626":dl<=3?"#F59E0B":"#6366F1" }}>
                          {dl<0 ? `${Math.abs(dl)} days overdue` : dl===0 ? "Due today!" : `${dl} days left`}
                        </span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => sendReminder(a)} disabled={reminding===a.id} style={{
                    background:"linear-gradient(135deg,#8B5CF6,#6366F1)", border:"none", borderRadius:8,
                    padding:"9px 18px", color:"#fff", fontWeight:700, cursor:"pointer", fontSize:13,
                    opacity: reminding===a.id ? 0.6 : 1, whiteSpace:"nowrap",
                  }}>
                    {reminding===a.id ? "Sending..." : "📩 Send Reminder"}
                  </button>
                </div>
              );
            })}
          </div>
        )
      }

      {/* Screenshot modal */}
      {selected && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000 }}
          onClick={() => setSelected(null)}>
          <div style={{ background:"#fff", borderRadius:16, padding:28, maxWidth:560, width:"90%", maxHeight:"80vh", overflow:"auto" }}
            onClick={e => e.stopPropagation()}>
            <h3 style={{ margin:"0 0 16px" }}>Proof: {selected.empName} — {selected.courseName}</h3>
            {selected.sub?.screenshotUrl
              ? <img src={selected.sub.screenshotUrl} alt="proof" style={{ width:"100%", borderRadius:8, marginBottom:16 }} />
              : <div style={{ background:"#F1F5F9", borderRadius:8, padding:32, textAlign:"center", color:"#94A3B8", marginBottom:16 }}>📸 Screenshot uploaded</div>
            }
            <p style={{ color:"#64748B", marginBottom:20 }}><strong>Note:</strong> {selected.sub?.note || "—"}</p>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={() => decide(selected.id,"approved")} style={{ flex:1, background:"#10B981", border:"none", borderRadius:8, padding:"11px", color:"#fff", fontWeight:700, cursor:"pointer" }}>✓ Approve</button>
              <button onClick={() => decide(selected.id,"rejected")} style={{ flex:1, background:"#EF4444", border:"none", borderRadius:8, padding:"11px", color:"#fff", fontWeight:700, cursor:"pointer" }}>✕ Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── EMPLOYEE SHELL ───────────────────────────────────────────────────────────
function EmpShell({ session, state, update, logout }) {
  const [tab, setTab] = useState("my-courses");

  useEffect(() => {
    update.refreshAssignments();
    update.refreshSubmissions();
    update.refreshNotifications(session.email);
  }, []);

  // Mark all as read when employee opens Notifications tab
  const openNotifications = () => {
    setTab("notifications");
    fetch(`${API}/markNotificationsRead.php`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ email: session.email }),
    }).then(() => update.refreshNotifications(session.email)).catch(()=>{});
  };

  const unreadCount = state.notifications.filter(n => !n.isRead).length;
  const tabs = [
    { id:"my-courses",    label:"My Courses",    icon:"📚",  onClick: () => setTab("my-courses") },
    { id:"notifications", label:`Notifications${unreadCount>0?` (${unreadCount})`:""}`, icon:"🔔", onClick: openNotifications },
  ];
  return (
    <div style={{ minHeight:"100vh", background:"#F8FAFC", fontFamily:"'Segoe UI',sans-serif", display:"flex" }}>
      <div style={{ width:240, background:"#0F172A", padding:"24px 0", display:"flex", flexDirection:"column", flexShrink:0 }}>
        <div style={{ padding:"0 20px 24px", borderBottom:"1px solid #1E293B" }}>
          <div style={{ fontSize:22, marginBottom:4 }}>👤</div>
          <div style={{ color:"#F1F5F9", fontWeight:800, fontSize:15 }}>{session.name}</div>
          <div style={{ color:"#64748B", fontSize:12 }}>Employee Portal</div>
        </div>
        <nav style={{ padding:"16px 0", flex:1 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={t.onClick} style={{
              width:"100%", textAlign:"left", padding:"10px 20px", border:"none", cursor:"pointer",
              background: tab===t.id ? "linear-gradient(90deg,#3B82F6,#6366F1)" : "none",
              color: tab===t.id ? "#fff" : "#94A3B8", fontWeight: tab===t.id ? 700 : 400,
              fontSize:14, display:"flex", alignItems:"center", gap:10, borderRadius: tab===t.id ? "0 8px 8px 0" : 0,
            }}>{t.icon} {t.label}</button>
          ))}
        </nav>
        <button onClick={logout} style={{ margin:"0 16px 24px", background:"none", border:"1px solid #1E293B", color:"#64748B", borderRadius:8, padding:"8px", cursor:"pointer", fontSize:13 }}>← Logout</button>
      </div>
      <div style={{ flex:1, overflow:"auto", padding:"32px" }}>
        {tab==="my-courses"    && <EmpCourses session={session} state={state} update={update} />}
        {tab==="notifications" && <EmpNotifications session={session} state={state} update={update} />}
      </div>
    </div>
  );
}

// ─── EMPLOYEE COURSES ─────────────────────────────────────────────────────────
function EmpCourses({ session, state, update }) {
  const [submitting,  setSubmitting]  = useState(null);
  const [note,        setNote]        = useState("");
  const [filePreview, setFilePreview] = useState(null);
  const [toast,       setToast]       = useState("");

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 4000); };

  const myAssignments = state.assignments
    .filter(a => Number(a.empId) === Number(session.id))
    .map(a => ({ ...a, dl: daysLeft(a.deadline) }));

  const handleFile = e => {
    const f = e.target.files[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setFilePreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const submitProof = async (aId) => {
    // Save submission (note + screenshot) to DB
    const fd = new FormData();
    fd.append("assign_id",  aId);
    fd.append("note",       note);
    fd.append("screenshot", filePreview || "");
    await fetch(`${API}/saveSubmission.php`, { method:"POST", body:fd }).catch(()=>{});

    // Update assignment status to submitted
    await fetch(`${API}/updateStatus.php`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ id:aId, status:"submitted" }),
    }).catch(()=>{});

    await update.refreshAssignments();
    await update.refreshSubmissions();
    setSubmitting(null); setNote(""); setFilePreview(null);
    showToast("✅ Proof submitted! Admin will review it.");
  };

  const grouped = {
    active: myAssignments.filter(a => ["assigned","rejected"].includes(a.status)),
    review: myAssignments.filter(a => a.status === "submitted"),
    done:   myAssignments.filter(a => a.status === "approved"),
  };

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", color:"#0F172A", fontWeight:800, fontSize:26 }}>My Courses</h2>
      <p style={{ color:"#64748B", margin:"0 0 28px" }}>View and complete your assigned eLearning and mandatory courses.</p>

      {toast && <div style={{ background:"#DCFCE7", color:"#15803D", borderRadius:10, padding:"12px 18px", marginBottom:16, fontWeight:600 }}>{toast}</div>}

      {myAssignments.length === 0
        ? <EmptyState icon="🎉" msg="No courses assigned to you yet." />
        : (
          <>
            {[
              { key:"active", title:"📋 Action Required" },
              { key:"review", title:"🔍 Under Review"    },
              { key:"done",   title:"✅ Completed"       },
            ].map(group => grouped[group.key].length > 0 && (
              <div key={group.key} style={{ marginBottom:32 }}>
                <h3 style={{ margin:"0 0 14px", color:"#1E293B" }}>{group.title}</h3>
                <div style={{ display:"grid", gap:14 }}>
                  {grouped[group.key].map(a => (
                    <div key={a.id} style={{ background:"#fff", borderRadius:14, padding:22,
                      boxShadow:"0 1px 4px rgba(0,0,0,.06)",
                      borderLeft:`4px solid ${group.key==="done"?"#10B981":group.key==="review"?"#F59E0B":"#3B82F6"}` }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:12 }}>
                        <div>
                          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
                            <span style={{ background:a.courseType==="mandatory"?"#FEE2E2":"#EEF2FF",
                              color:a.courseType==="mandatory"?"#DC2626":"#4338CA",
                              fontSize:11, fontWeight:700, padding:"2px 8px", borderRadius:99, textTransform:"uppercase" }}>
                              {a.courseType || "course"}
                            </span>
                            <Badge status={a.status} />
                          </div>
                          <h3 style={{ margin:"0 0 4px", color:"#1E293B", fontSize:17 }}>{a.courseName}</h3>
                          <div style={{ display:"flex", gap:16, fontSize:13, marginTop:6 }}>
                            <span style={{ color:"#94A3B8" }}>📅 Due: {fmtDate(a.deadline)}</span>
                            {a.dl !== null && a.status==="assigned" && (
                              <span style={{ color:a.dl<0?"#DC2626":a.dl<=3?"#F59E0B":"#10B981", fontWeight:600 }}>
                                {a.dl<0?`${Math.abs(a.dl)} days overdue`:a.dl===0?"Due today!":`${a.dl} days left`}
                              </span>
                            )}
                          </div>
                          {a.status==="rejected" && <div style={{ marginTop:6, color:"#DC2626", fontSize:13, fontWeight:600 }}>⚠️ Rejected — please resubmit your proof.</div>}
                        </div>
                        {(a.status==="assigned"||a.status==="rejected") && (
                          <button onClick={() => { setSubmitting(a.id); setNote(""); setFilePreview(null); }}
                            style={{ background:"linear-gradient(135deg,#3B82F6,#6366F1)", border:"none",
                              borderRadius:10, padding:"10px 20px", color:"#fff", fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                            📸 Submit Proof
                          </button>
                        )}
                      </div>

                      {submitting === a.id && (
                        <div style={{ marginTop:20, borderTop:"1px solid #F1F5F9", paddingTop:18 }}>
                          <h4 style={{ margin:"0 0 14px", color:"#1E293B" }}>Submit Completion Proof</h4>
                          <div style={{ marginBottom:14 }}>
                            <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:6 }}>Completion Note</label>
                            <textarea value={note} rows={3} onChange={e=>setNote(e.target.value)} placeholder="Describe how you completed this course..."
                              style={{ width:"100%", border:"1px solid #E2E8F0", borderRadius:8, padding:"10px 12px", fontSize:14, fontFamily:"inherit", resize:"vertical", boxSizing:"border-box" }} />
                          </div>
                          <div style={{ marginBottom:14 }}>
                            <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:6 }}>Screenshot Proof</label>
                            <input type="file" accept="image/*" onChange={handleFile}
                              style={{ border:"1px solid #E2E8F0", borderRadius:8, padding:"8px 12px", fontSize:13, width:"100%", boxSizing:"border-box" }} />
                            {filePreview && <img src={filePreview} alt="preview" style={{ marginTop:10, maxHeight:180, borderRadius:8, border:"1px solid #E2E8F0" }} />}
                          </div>
                          <div style={{ display:"flex", gap:10 }}>
                            <button onClick={() => submitProof(a.id)} style={{ background:"#10B981", border:"none", borderRadius:8, padding:"10px 22px", color:"#fff", fontWeight:700, cursor:"pointer" }}>✓ Submit for Review</button>
                            <button onClick={() => setSubmitting(null)} style={{ background:"none", border:"1px solid #E2E8F0", borderRadius:8, padding:"10px 22px", color:"#64748B", cursor:"pointer" }}>Cancel</button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </>
        )
      }
    </div>
  );
}

// ─── EMPLOYEE NOTIFICATIONS ───────────────────────────────────────────────────
function EmpNotifications({ session, state, update }) {
  const notifs = state.notifications;

  // Auto-clean old notifications on mount
  useEffect(() => {
    fetch(`${API}/autoCleanNotifications.php`).catch(()=>{});
  }, []);

  const deleteNotif = async (id) => {
    await fetch(`${API}/deleteNotification.php`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ id }),
    }).catch(()=>{});
    update.refreshNotifications(session.email);
  };

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", color:"#0F172A", fontWeight:800, fontSize:26 }}>Notifications</h2>
      <p style={{ color:"#64748B", margin:"0 0 6px" }}>Reminders and messages sent to you by the admin.</p>
      <p style={{ color:"#94A3B8", fontSize:12, margin:"0 0 24px" }}>ℹ️ Notifications are automatically deleted after 7 days.</p>
      {notifs.length === 0
        ? <EmptyState icon="🔔" msg="No notifications yet." />
        : (
          <div style={{ display:"grid", gap:14 }}>
            {notifs.map(n => (
              <div key={n.id} style={{ background:"#fff", borderRadius:14, padding:24, boxShadow:"0 1px 4px rgba(0,0,0,.06)",
                borderLeft:"4px solid #8B5CF6", position:"relative" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                  <div style={{ fontWeight:700, color:"#1E293B", fontSize:15, paddingRight:40 }}>{n.subject}</div>
                  <div style={{ display:"flex", alignItems:"center", gap:12, flexShrink:0 }}>
                    <span style={{ color:"#94A3B8", fontSize:12 }}>{fmtDate(n.sentAt)}</span>
                    <button onClick={() => deleteNotif(n.id)} title="Delete notification"
                      style={{ background:"#FEE2E2", border:"none", borderRadius:6, padding:"4px 10px",
                        color:"#DC2626", cursor:"pointer", fontSize:13, fontWeight:700 }}>✕</button>
                  </div>
                </div>
                <div style={{ color:"#374151", fontSize:14, lineHeight:1.75, whiteSpace:"pre-wrap" }}>{n.body}</div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}

// ─── SHARED ───────────────────────────────────────────────────────────────────
function Field({ label, value, onChange, type="text", min }) {
  return (
    <div>
      <label style={{ color:"#64748B", fontSize:13, display:"block", marginBottom:6, fontWeight:600 }}>{label}</label>
      <input type={type} value={value} min={min} onChange={e=>onChange(e.target.value)}
        style={{ width:"100%", border:"1px solid #E2E8F0", borderRadius:8, padding:"9px 12px", fontSize:14, boxSizing:"border-box", outline:"none" }} />
    </div>
  );
}

function EmptyState({ icon, msg }) {
  return (
    <div style={{ textAlign:"center", padding:"60px 20px", color:"#94A3B8" }}>
      <div style={{ fontSize:48, marginBottom:12 }}>{icon}</div>
      <div style={{ fontSize:15 }}>{msg}</div>
    </div>
  );
}
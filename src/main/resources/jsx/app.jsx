    const { useState, useEffect, useRef } = React;
    const APP_NAME = "Stack ICT Academy";
    const CONTACT_PHONE = "0703974113";
    // WhatsApp uses the international format: 0703974113 -> +94 703974113
    const WHATSAPP_NUMBER = "94703974113";
    const waLink = (text) => "https://wa.me/" + WHATSAPP_NUMBER + (text ? "?text=" + encodeURIComponent(text) : "");
    const WHATSAPP = waLink("Hi, I'd like to know about the ICT classes.");
    const TOKEN_KEY = "lms_token";
    // Separate exam site — its own login, so it opens in a new tab.
    const EXAMS_URL = "https://stack-exams-ten.vercel.app/login";

    // ============================================================
    //  API helper
    // ============================================================
    // Auth token lives in sessionStorage (NOT localStorage) so it is cleared
    // when the window/tab is closed. On a shared classroom PC this means the
    // next person must log in again instead of inheriting the previous session.
    const api = {
      token: () => sessionStorage.getItem(TOKEN_KEY),
      setToken: (t) => sessionStorage.setItem(TOKEN_KEY, t),
      clear: () => sessionStorage.removeItem(TOKEN_KEY),

      async request(path, opts = {}) {
        const headers = Object.assign({}, opts.headers);
        if (api.token()) headers["Authorization"] = "Bearer " + api.token();
        if (opts.body && !(opts.body instanceof FormData)) headers["Content-Type"] = "application/json";
        const res = await fetch(path, Object.assign({}, opts, { headers }));
        if (!res.ok) {
          let msg = "Request failed (" + res.status + ")";
          try { const j = await res.json(); if (j.message) msg = j.message; } catch (e) {}
          throw new Error(msg);
        }
        const ct = res.headers.get("content-type") || "";
        return ct.includes("application/json") ? res.json() : res;
      },

      // Download a protected file (sends the JWT, then saves the blob).
      async downloadFile(url, filename) {
        const headers = {};
        if (api.token()) headers["Authorization"] = "Bearer " + api.token();
        const res = await fetch(url, { headers });
        if (!res.ok) { alert("Download failed (" + res.status + ")"); return; }
        const blob = await res.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename || "download";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      },

      login: (email, password) =>
        api.request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
      me: () => api.request("/api/auth/me"),

      lessons: {
        list: (grade) => api.request("/api/lessons" + (grade ? "?grade=" + grade : "")),
        create: (data) => api.request("/api/lessons", { method: "POST", body: JSON.stringify(data) }),
        remove: (id) => api.request("/api/lessons/" + id, { method: "DELETE" }),
      },
      resources: {
        list: (grade, category) => {
          const p = new URLSearchParams();
          if (grade) p.set("grade", grade);
          if (category) p.set("category", category);
          const qs = p.toString();
          return api.request("/api/resources" + (qs ? "?" + qs : ""));
        },
        upload: (formData) => api.request("/api/resources", { method: "POST", body: formData }),
        remove: (id) => api.request("/api/resources/" + id, { method: "DELETE" }),
        downloadUrl: (id) => "/api/resources/" + id + "/download",
      },
      assignments: {
        list: (grade) => api.request("/api/assignments" + (grade ? "?grade=" + grade : "")),
        create: (formData) => api.request("/api/assignments", { method: "POST", body: formData }),
        remove: (id) => api.request("/api/assignments/" + id, { method: "DELETE" }),
        questionUrl: (id) => "/api/assignments/" + id + "/question",
      },
      students: {
        list: () => api.request("/api/students"),
        create: (data) => api.request("/api/students", { method: "POST", body: JSON.stringify(data) }),
        update: (id, data) => api.request("/api/students/" + id, { method: "PUT", body: JSON.stringify(data) }),
        remove: (id) => api.request("/api/students/" + id, { method: "DELETE" }),
        fees: (id) => api.request("/api/students/" + id + "/fees"),
        duesTotal: () => api.request("/api/students/dues-total"),
      },
      income: {
        monthly: () => api.request("/api/income/monthly"),
      },
      registrations: {
        list: () => api.request("/api/registrations"),
        setStatus: (id, status) => api.request("/api/registrations/" + id + "/status", { method: "PUT", body: JSON.stringify({ status }) }),
        remove: (id) => api.request("/api/registrations/" + id, { method: "DELETE" }),
        approve: (id) => api.request("/api/registrations/" + id + "/approve", { method: "POST" }),
        enroll: (id, classId) => api.request("/api/registrations/" + id + "/enroll", { method: "POST", body: JSON.stringify({ classId }) }),
        resetPassword: (id) => api.request("/api/registrations/" + id + "/reset-password", { method: "POST" }),
      },
      teachers: {
        list: () => api.request("/api/teachers"),
        create: (data) => api.request("/api/teachers", { method: "POST", body: JSON.stringify(data) }),
        update: (id, data) => api.request("/api/teachers/" + id, { method: "PUT", body: JSON.stringify(data) }),
        remove: (id) => api.request("/api/teachers/" + id, { method: "DELETE" }),
      },
      submissions: {
        mine: () => api.request("/api/submissions/mine"),
        submit: (formData) => api.request("/api/submissions", { method: "POST", body: formData }),
        forAssignment: (assignmentId) => api.request("/api/submissions/assignment/" + assignmentId),
        grade: (id, data) => api.request("/api/submissions/" + id + "/grade", { method: "POST", body: JSON.stringify(data) }),
        downloadUrl: (id) => "/api/submissions/" + id + "/download",
      },
      notifications: {
        list: () => api.request("/api/notifications"),
        unreadCount: () => api.request("/api/notifications/unread-count"),
        markAllRead: () => api.request("/api/notifications/read-all", { method: "POST" }),
        clearAll: () => api.request("/api/notifications", { method: "DELETE" }),
      },
      classes: {
        list: () => api.request("/api/classes"),
        reorder: (classIds) => api.request("/api/classes/reorder", { method: "PUT", body: JSON.stringify({ classIds }) }),
        create: (data) => api.request("/api/classes", { method: "POST", body: JSON.stringify(data) }),
        update: (id, data) => api.request("/api/classes/" + id, { method: "PUT", body: JSON.stringify(data) }),
        remove: (id) => api.request("/api/classes/" + id, { method: "DELETE" }),
        sessions: (id) => api.request("/api/classes/" + id + "/sessions"),
        calendar: () => api.request("/api/classes/calendar"),
        addSession: (id, date) => api.request("/api/classes/" + id + "/sessions", { method: "POST", body: JSON.stringify({ date }) }),
        editSession: (id, sid, date) => api.request("/api/classes/" + id + "/sessions/" + sid, { method: "PUT", body: JSON.stringify({ date }) }),
        deleteSession: (id, sid) => api.request("/api/classes/" + id + "/sessions/" + sid, { method: "DELETE" }),
        fees: (id) => api.request("/api/classes/" + id + "/fees"),
        setFee: (id, studentId, status) => api.request("/api/classes/" + id + "/fees/" + studentId, { method: "PUT", body: JSON.stringify({ status }) }),
        available: (id) => api.request("/api/classes/" + id + "/available"),
        enroll: (id, studentId) => api.request("/api/classes/" + id + "/students", { method: "POST", body: JSON.stringify({ studentId }) }),
        unenroll: (id, studentId) => api.request("/api/classes/" + id + "/students/" + studentId, { method: "DELETE" }),
        sessionPayments: (id) => api.request("/api/classes/" + id + "/session-payments"),
        setSessionPayment: (id, sessionId, studentId, status, amount, paidOn) => api.request("/api/classes/" + id + "/session-payments", { method: "PUT", body: JSON.stringify({ sessionId, studentId, status, amount, paidOn }) }),
      },
      myFees: () => api.request("/api/my-fees"),
      game: {
        question: (tier, exclude) => api.request("/api/game/question?tier=" + tier + "&exclude=" + exclude.join(",")),
        answer: (questionId, choice) => api.request("/api/game/answer", { method: "POST", body: JSON.stringify({ questionId, choice }) }),
      },
      ai: {
        status: () => api.request("/api/ai/status"),
        ask: (messages) => api.request("/api/ai/ask", { method: "POST", body: JSON.stringify({ messages }) }),
        quiz: (unit) => api.request("/api/ai/quiz", { method: "POST", body: JSON.stringify({ unit }) }),
      },
      progress: { me: () => api.request("/api/progress/me") },
      parentSummaries: { list: (month) => api.request("/api/parent-summaries?month=" + month) },
    };

    // Older builds stored the token in localStorage (persisted across window
    // closes). Remove any leftover so it can never auto-log-in the next person.
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}

    // ============================================================
    //  App root
    // ============================================================
    function App() {
      const [user, setUser] = useState(null);
      const [loading, setLoading] = useState(true);
      const [showLogin, setShowLogin] = useState(false);

      useEffect(() => {
        if (!api.token()) { setLoading(false); return; }
        api.me().then(setUser).catch(() => api.clear()).finally(() => setLoading(false));
      }, []);

      if (loading) return <Centered><p className="subtitle" style={{ margin: 0 }}>Loading…</p></Centered>;
      if (user) return <Dashboard user={user} onLogout={() => { api.clear(); setUser(null); }} />;
      if (showLogin) return <Login onLogin={setUser} onBack={() => setShowLogin(false)} />;
      return <Home onLogin={() => setShowLogin(true)} />;
    }

    function Centered({ children }) {
      return <div className="center-wrap"><div className="card" style={{ textAlign: "center" }}>{children}</div></div>;
    }

    // ============================================================
    //  Login
    // ============================================================
    function Login({ onLogin, onBack }) {
      const [email, setEmail] = useState("");
      const [password, setPassword] = useState("");
      const [msg, setMsg] = useState("");
      const [busy, setBusy] = useState(false);

      async function submit(e) {
        e.preventDefault();
        setBusy(true); setMsg("");
        try {
          const res = await api.login(email.trim(), password);
          api.setToken(res.token);
          onLogin(res.user);
        } catch (err) { setMsg(err.message); } finally { setBusy(false); }
      }

      return (
        <div className="center-wrap">
          <div className="live-bg" aria-hidden="true">
            <span className="blob b1"></span>
            <span className="blob b2"></span>
            <span className="blob b3"></span>
          </div>
          <form className="card" onSubmit={submit}>
            <img src="/img/logo.jpg" alt={APP_NAME} className="login-logo" />
            <p className="subtitle">Sign in to continue</p>
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
            {msg && <p className="message error">{msg}</p>}
            {onBack && <p style={{ textAlign: "center", marginTop: 14 }}>
              <button type="button" className="text-link" onClick={onBack}>← Back to home</button>
            </p>}
          </form>
        </div>
      );
    }

    // ============================================================
    //  Public home / landing page
    // ============================================================
    // ---- small shared helpers for the public pages ----
    // "19:00" -> "7:00 PM";  ("19:00","21:00") -> "7:00 – 9:00 PM"
    function fmtTime(hhmm) {
      if (!hhmm) return "";
      const [h, m] = hhmm.split(":").map(Number);
      return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
    }
    function fmtRange(a, b) {
      if (!a) return "";
      if (!b) return fmtTime(a);
      const A = fmtTime(a), B = fmtTime(b);
      return A.slice(-2) === B.slice(-2) ? A.slice(0, -3) + " – " + B : A + " – " + B;
    }
    // "2026-11-25" -> "Wed 25 Nov"
    function fmtShortDate(iso) {
      const [y, m, d] = iso.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
    }

    function WhatsAppIcon({ size = 24 }) {
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      );
    }

    /** WhatsApp-green call-to-action showing the number; opens a chat with an optional ready-typed message. */
    function WhatsAppButton({ text, label = "Chat on WhatsApp", big }) {
      return (
        <a className={"wa-btn" + (big ? " big" : "")} href={text ? waLink(text) : WHATSAPP} target="_blank" rel="noopener noreferrer">
          <span className="wa-ico"><WhatsAppIcon size={big ? 30 : 26} /></span>
          <span className="wa-text">
            <span className="wa-label">{label}</span>
            <span className="wa-num">{CONTACT_PHONE}</span>
          </span>
        </a>
      );
    }

    /** Public: the active classes by day, with times and the next few class dates (no fees). */
    function Timetable() {
      const [items, setItems] = useState(null);   // null = loading
      useEffect(() => {
        api.request("/api/public/timetable").then(setItems).catch(() => setItems([]));
      }, []);
      const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

      if (items === null) return <p className="muted tt-note">Loading timetable…</p>;
      if (items.length === 0) return <p className="muted tt-note">The class timetable will be announced soon. Message us on WhatsApp for details.</p>;

      const known = CLASS_DAYS;
      const byDay = (d) => items.filter(c => (c.dayOfWeek || "").trim() === d);
      const other = items.filter(c => !known.includes((c.dayOfWeek || "").trim()));
      const card = (c, i) => (
        <div className={"tt-class g" + c.grade} key={i}>
          <div className="tt-time">🕒 {c.startTime ? fmtRange(c.startTime, c.endTime) : "Time to be announced"}</div>
          <div className="tt-title">Grade {c.grade}{c.medium ? " · " + c.medium : ""}</div>
          {c.subject && <div className="tt-sub">{c.subject}</div>}
          {c.upcomingDates && c.upcomingDates.length > 0 && (
            <div className="tt-dates">
              <span className="tt-next">Next class: {fmtShortDate(c.upcomingDates[0])}</span>
              {c.upcomingDates.length > 1 && <span className="tt-more">Then {c.upcomingDates.slice(1).map(fmtShortDate).join(" · ")}</span>}
            </div>
          )}
        </div>
      );
      // Weekends only appear when there is actually a class on them.
      const days = known.filter(d => !["Saturday", "Sunday"].includes(d) || byDay(d).length > 0);
      return (
        <div className={"tt-grid cols-" + (days.length + (other.length > 0 ? 1 : 0))}>
          {days.map(d => {
            const list = byDay(d);
            return (
              <div className={"tt-day" + (d === todayName ? " today" : "")} key={d}>
                <div className="tt-dayhead"><span>{d}</span>{d === todayName && <em>Today</em>}</div>
                {list.length === 0 ? <div className="tt-empty">No classes</div> : list.map(card)}
              </div>
            );
          })}
          {other.length > 0 && (
            <div className="tt-day">
              <div className="tt-dayhead"><span>Other</span></div>
              {other.map(card)}
            </div>
          )}
        </div>
      );
    }

    /** Public: student registration (name, mobile, email, grade, medium). */
    function RegisterForm() {
      const blank = { fullName: "", mobile: "", email: "", grade: 10, medium: "Sinhala", website: "" };
      const [f, setF] = useState(blank);
      const [busy, setBusy] = useState(false);
      const [err, setErr] = useState("");
      const [doneName, setDoneName] = useState(null);
      const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

      async function submit(e) {
        e.preventDefault(); setBusy(true); setErr("");
        try {
          await api.request("/api/public/register", { method: "POST", body: JSON.stringify({ ...f, grade: Number(f.grade) }) });
          setDoneName(f.fullName.trim()); setF(blank);
        } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
      }

      if (doneName) {
        return (
          <div className="reg-done">
            <div className="reg-tick">✓</div>
            <h3>Thank you{doneName ? ", " + doneName : ""}!</h3>
            <p className="muted">We've received your registration. We'll contact you soon on the mobile number you gave.</p>
            <WhatsAppButton text={"Hi, I just registered " + doneName + " for the ICT classes."} label="Message us on WhatsApp" />
            <p><button type="button" className="text-link" onClick={() => setDoneName(null)}>Register another student</button></p>
          </div>
        );
      }
      return (
        <form className="reg-form" onSubmit={submit} noValidate>
          <div className="field">
            <label>Student's full name</label>
            <input value={f.fullName} onChange={set("fullName")} placeholder="e.g. Kasun Perera" maxLength={100} required />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Mobile number</label>
              <input value={f.mobile} onChange={set("mobile")} placeholder="07X XXX XXXX" inputMode="tel" required />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={f.email} onChange={set("email")} placeholder="name@example.com" required />
            </div>
          </div>
          <div className="field">
            <label>Grade</label>
            <div className="seg">
              {STUDENT_GRADES.map(g => (
                <button type="button" key={g} className={"seg-btn" + (Number(f.grade) === g ? " on" : "")} onClick={() => setF({ ...f, grade: g })}>{g}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Medium</label>
            <div className="seg">
              {["Sinhala", "English"].map(m => (
                <button type="button" key={m} className={"seg-btn" + (f.medium === m ? " on" : "")} onClick={() => setF({ ...f, medium: m })}>{m}</button>
              ))}
            </div>
          </div>
          {/* honeypot: hidden from people, bots fill it and get ignored */}
          <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} />
          {err && <p className="message error" style={{ textAlign: "left", margin: "4px 0 0" }}>{err}</p>}
          <button className="btn-login lg reg-submit" disabled={busy}>{busy ? "Sending…" : "Register now"}</button>
          <p className="reg-consent">Your mobile number and email are only seen by the teacher, to contact you about classes.</p>
        </form>
      );
    }

    function Home({ onLogin }) {
      const go = (id) => (e) => {
        e.preventDefault();
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      const rootRef = useRef(null);

      // Gentle fade/slide-up as sections scroll into view (content stays visible if this can't run).
      useEffect(() => {
        const root = rootRef.current;
        const els = root ? root.querySelectorAll(".reveal") : [];
        if (!("IntersectionObserver" in window) || els.length === 0) return;
        root.classList.add("reveal-ready");
        const io = new IntersectionObserver((entries) => entries.forEach(en => {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        }), { threshold: 0.1 });
        els.forEach(el => io.observe(el));
        return () => io.disconnect();
      }, []);

      return (
        <div className="home" ref={rootRef}>
          <div className="home-bg" aria-hidden="true">
            <span className="blob hb1"></span>
            <span className="blob hb2"></span>
            <span className="blob hb3"></span>
          </div>

          <header className="home-header">
            <img src="/img/logo.jpg" alt={APP_NAME} className="home-logo" />
            <nav className="home-nav">
              <a href="#about" onClick={go("about")}>About</a>
              <a href="#timetable" onClick={go("timetable")}>Timetable</a>
              <a href="#register" onClick={go("register")}>Register</a>
              <a href="#contact" onClick={go("contact")}>Contact</a>
              <button className="btn-login" onClick={onLogin}>Login</button>
            </nav>
          </header>

          <section className="hero">
            <div className="hero-text">
              <span className="badge">STACK ICT ACADEMY</span>
              <h1 className="hero-title">Master <span className="accent">ICT</span> — Now At Your Fingertips!</h1>
              <div className="teacher-block">
                <p className="t-name">Dushan Samarawickrama</p>
                <p className="t-role">Senior Software Engineer</p>
                <p className="t-qual">MSc in Advanced Software Engineering</p>
                <p className="t-qual">BSc in Software Engineering</p>
              </div>
              <div className="cta-row">
                <a className="btn-login lg" href="#register" onClick={go("register")}>Register now</a>
                <button className="btn-ghost lg" onClick={onLogin}>Student login</button>
              </div>
              <div className="hero-wa"><WhatsAppButton big text="Hi, I'd like to know about the ICT classes." /></div>
            </div>
            <div className="hero-photo">
              <div className="photo-blob"></div>
              <img src="/img/teacher.jpg" alt="Dushan Samarawickrama" />
            </div>
          </section>

          <section className="tt-sec reveal" id="timetable">
            <h2 className="section-title">Class timetable</h2>
            <p className="section-sub">Our current weekly classes and the next class dates.</p>
            <Timetable />
          </section>

          <section className="reg-sec reveal" id="register">
            <div className="reg-card">
              <div className="reg-pitch">
                <h2>Join the classes</h2>
                <p>Register in a minute and we'll contact you with the class details.</p>
                <ul>
                  <li>Grade 6 – 11, Sinhala &amp; English medium</li>
                  <li>Lecture notes, past &amp; model papers online</li>
                  <li>Assignments marked with personal feedback</li>
                </ul>
                <WhatsAppButton text="Hi, I'd like to join the ICT classes." label="Prefer to chat?" />
              </div>
              <div className="reg-formwrap"><RegisterForm /></div>
            </div>
          </section>

          <section className="about-sec reveal" id="about">
            <h2 className="section-title">About the Teacher</h2>
            <div className="about-card">
              <p className="t-name">Dushan Samarawickrama</p>
              <p className="t-role">Senior Software Engineer</p>
              <ul className="qual-list">
                <li>🎓 MSc in Advanced Software Engineering</li>
                <li>🎓 BSc in Software Engineering</li>
              </ul>
              <p className="muted" style={{ marginBottom: 0 }}>
                Learn O/L ICT for Grade 10 &amp; 11 with structured lecture notes,
                past &amp; model papers, and assignments marked with personal feedback.
              </p>
            </div>
          </section>

          <h2 className="section-title reveal" style={{ textAlign: "center" }}>What you get</h2>
          <section className="offer reveal" id="offer">
            <div className="offer-card">
              <div className="offer-icon">📚</div>
              <h3>Notes, lecture-wise</h3>
              <p>All your class notes organised by lesson, ready to download anytime.</p>
            </div>
            <div className="offer-card">
              <div className="offer-icon">📝</div>
              <h3>Past &amp; model papers</h3>
              <p>Practice with a growing library of papers for Grade 10 &amp; 11.</p>
            </div>
            <div className="offer-card">
              <div className="offer-icon">✅</div>
              <h3>Assignments &amp; feedback</h3>
              <p>Submit your answers online and get marks with personal feedback.</p>
            </div>
          </section>

          <footer className="home-footer" id="contact">
            <div>
              <div className="foot-brand">Stack ICT Academy</div>
              <p className="muted">Dushan Samarawickrama · Senior Software Engineer</p>
            </div>
            <WhatsAppButton text="Hi, I'd like to know about the ICT classes." />
          </footer>

          <a className="wa-float" href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label={"Chat on WhatsApp " + CONTACT_PHONE}>
            <span className="wa-float-ico"><WhatsAppIcon size={30} /></span>
            <span className="wa-float-text">Chat on WhatsApp · {CONTACT_PHONE}</span>
          </a>
        </div>
      );
    }

    // ============================================================
    //  Dashboard shell
    // ============================================================
    function Dashboard({ user, onLogout }) {
      const [theme, setTheme] = useState(() => localStorage.getItem("lms_theme") || "light");
      useEffect(() => { localStorage.setItem("lms_theme", theme); }, [theme]);
      const roleClass = user.role === "TEACHER" ? "role-teacher" : "role-student";
      // Students go straight into Stack Exams already signed in (single sign-on); teachers keep the plain link.
      async function openExams(e) {
        if (user.role !== "STUDENT") return;
        e.preventDefault();
        const w = window.open("", "_blank");      // open now so the pop-up isn't blocked
        try {
          const r = await api.request("/api/exam-link", { method: "POST" });
          if (w) w.location.href = r.url; else window.location.href = r.url;
        } catch (err) {
          if (w) w.location.href = EXAMS_URL;     // fall back to the normal login page
        }
      }
      return (
        <div className={"dash " + roleClass} data-theme={theme}>
          <div className="dash-bg" aria-hidden="true">
            <span className="blob db1"></span>
            <span className="blob db2"></span>
            <span className="blob db3"></span>
            <span className="blob db4"></span>
            <span className="blob db5"></span>
          </div>
          <div className="topbar">
            <img src="/img/logo.jpg" alt={APP_NAME} className="topbar-logo" />
            <div className="topbar-right">
              <span className="who">{user.name} · {user.role}{user.grade ? " · Grade " + user.grade : ""}</span>
              {user.role === "TEACHER" && <NotificationBell />}
              <a className="exams-btn" href={EXAMS_URL} target="_blank" rel="noopener noreferrer" onClick={openExams}
                title={user.role === "STUDENT" ? "Open Stack Exams — you'll be signed in automatically" : "Open Stack Exams — a separate site with its own login"}>
                🎯 Exams
              </a>
              <button className="icon-btn" title="Switch light / dark theme"
                onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}>
                {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
              </button>
              <button className="link-btn" onClick={onLogout}>Log out</button>
            </div>
          </div>
          <div className="container">
            {user.role === "TEACHER" ? <TeacherHome user={user} /> : <StudentHome user={user} />}
          </div>
        </div>
      );
    }

    // ============================================================
    //  Teacher notification centre (bell + dropdown)
    // ============================================================
    function timeAgo(iso) {
      const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
      if (s < 60) return "just now";
      const m = Math.floor(s / 60); if (m < 60) return m + "m ago";
      const h = Math.floor(m / 60); if (h < 24) return h + "h ago";
      const d = Math.floor(h / 24); if (d < 7) return d + "d ago";
      return new Date(iso).toLocaleDateString();
    }

    function NotificationBell() {
      const [open, setOpen] = useState(false);
      const [items, setItems] = useState([]);
      const [count, setCount] = useState(0);
      const wrapRef = useRef();

      async function refreshCount() {
        try { const r = await api.notifications.unreadCount(); setCount(r.count || 0); } catch (e) {}
      }
      // Poll the unread count on mount and every 30s.
      useEffect(() => {
        refreshCount();
        const t = setInterval(refreshCount, 30000);
        return () => clearInterval(t);
      }, []);
      // Close when clicking outside the bell/dropdown.
      useEffect(() => {
        function onDoc(e) { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); }
        document.addEventListener("mousedown", onDoc);
        return () => document.removeEventListener("mousedown", onDoc);
      }, []);

      async function toggle() {
        if (open) { setOpen(false); return; }
        setOpen(true);
        try {
          setItems(await api.notifications.list());
          await api.notifications.markAllRead();   // opening the centre clears the badge
          setCount(0);
        } catch (e) { alert(e.message); }
      }
      async function clearAll() {
        try { await api.notifications.clearAll(); setItems([]); setCount(0); } catch (e) { alert(e.message); }
      }

      return (
        <div className="notif" ref={wrapRef}>
          <button className="icon-btn notif-bell" title="Notifications" onClick={toggle}>
            🔔{count > 0 && <span className="notif-badge">{count > 99 ? "99+" : count}</span>}
          </button>
          {open && (
            <div className="notif-panel">
              <div className="notif-head">
                <b>Notifications</b>
                {items.length > 0 && <button className="link-btn" onClick={clearAll}>Clear all</button>}
              </div>
              {items.length === 0
                ? <p className="muted" style={{ padding: "14px 16px", margin: 0 }}>No notifications yet.</p>
                : <ul className="notif-list">
                    {items.map(n => (
                      <li key={n.id} className={n.read ? "" : "unread"}>
                        <div className="notif-msg">{n.message}</div>
                        <div className="notif-meta">
                          <span className="muted">{timeAgo(n.createdAt)}</span>
                          {n.submissionId &&
                            <button className="link-btn" onClick={() => api.downloadFile(api.submissions.downloadUrl(n.submissionId), n.fileName || "submission")}>Download</button>}
                        </div>
                      </li>
                    ))}
                  </ul>}
            </div>
          )}
        </div>
      );
    }

    // ============================================================
    //  Small shared bits
    // ============================================================
    function GradeTabs({ grade, setGrade }) {
      return (
        <div className="grade-tabs">
          {[10, 11].map((g) => (
            <button key={g} className={"pill" + (grade === g ? " active" : "")} onClick={() => setGrade(g)}>Grade {g}</button>
          ))}
        </div>
      );
    }

    // ============================================================
    //  Teacher dashboard
    // ============================================================
    function TeacherHome({ user }) {
      const [tab, setTab] = useState("lessons");
      const [newRegs, setNewRegs] = useState(0);       // registrations still marked NEW (tab badge)
      const [prefill, setPrefill] = useState(null);     // "Create login" from a registration -> Students form
      const tabs = [
        ["lessons", "Lessons & Notes"],
        ["papers", "Papers"],
        ["assignments", "Assignments"],
        ["classes", "Classes & Fees"],
        ["calendar", "Calendar"],
        ["dues", "Dues"],
        ["income", "Income"],
        ["students", "Students"],
        ["parents", "Parent summaries"],
        ["registrations", "Registrations"],
        ["teachers", "Teachers"],
      ];
      async function refreshRegs() {
        try { const r = await api.registrations.list(); setNewRegs(r.filter(x => x.status === "NEW").length); } catch (e) { /* badge is best-effort */ }
      }
      useEffect(() => { refreshRegs(); }, []);
      return (
        <div>
          <div className="tabs">
            {tabs.map(([key, label]) => (
              <button key={key} className={"tab" + (tab === key ? " active" : "")} onClick={() => setTab(key)}>
                {label}{key === "registrations" && newRegs > 0 && <span className="tab-badge">{newRegs}</span>}
              </button>
            ))}
          </div>
          {tab === "lessons" && <LessonsPanel />}
          {tab === "papers" && <PapersPanel />}
          {tab === "assignments" && <AssignmentsPanel />}
          {tab === "classes" && <ClassesPanel />}
          {tab === "calendar" && <CalendarPanel />}
          {tab === "dues" && <DuesPanel />}
          {tab === "income" && <IncomePanel />}
          {tab === "students" && <StudentsPanel prefill={prefill} onPrefillUsed={() => setPrefill(null)} />}
          {tab === "parents" && <ParentSummariesPanel goStudents={() => setTab("students")} />}
          {tab === "registrations" && <RegistrationsPanel onChange={refreshRegs} />}
          {tab === "teachers" && <TeachersPanel me={user} />}
        </div>
      );
    }

    /** Teacher: the inbox of public registrations (name, mobile, email, grade, medium) with follow-up status. */
    function RegistrationsPanel({ onChange }) {
      const [items, setItems] = useState([]);
      const [classList, setClassList] = useState([]);
      const [pickClass, setPickClass] = useState({});   // registrationId -> chosen classId
      const [copied, setCopied] = useState(null);
      useEffect(() => { api.classes.list().then(setClassList).catch(() => {}); }, []);

      const [resetPw, setResetPw] = useState({});   // registrationId -> password we just set for an existing account
      const pwOf = (r) => r.defaultPassword || resetPw[r.id];
      async function makeMessage(r) {
        if (!confirm("This account already exists. Set its password to the default (" + r.fullName.split(" ")[0] + "…@22 style) so you can send it on WhatsApp?\nThe student's current password will stop working.")) return;
        try {
          const res = await api.registrations.resetPassword(r.id);
          setResetPw(p => ({ ...p, [r.id]: res.password }));
          await copyText(r, loginText(r, res.password));   // copied straight away
        } catch (e) { alert(e.message); }
      }
      const loginText = (r, pw) => "Stack ICT Academy – LMS login\nURL: " + location.origin +
        "\nEmail: " + r.email + "\nPassword: " + (pw || pwOf(r) || "your existing password");
      const copyLogin = (r) => copyText(r, loginText(r));
      async function copyText(r, text) {
        try { await navigator.clipboard.writeText(text); }
        catch (e) {
          const ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); } catch (e2) { /* ignore */ }
          document.body.removeChild(ta);
        }
        setCopied(r.id); setTimeout(() => setCopied(null), 2000);
      }
      async function approve(r) {
        try { await api.registrations.approve(r.id); await load(); onChange && onChange(); } catch (e) { alert(e.message); }
      }
      async function enroll(r) {
        const classId = pickClass[r.id];
        if (!classId) { alert("Please choose a class"); return; }
        try { await api.registrations.enroll(r.id, Number(classId)); await load(); onChange && onChange(); } catch (e) { alert(e.message); }
      }
      // Active classes of the student's grade first, then the rest.
      const classOptions = (r) => {
        const act = classList.filter(c => c.status === "ACTIVE");
        return [...act.filter(c => c.grade === r.grade), ...act.filter(c => c.grade !== r.grade)];
      };
      const [loading, setLoading] = useState(true);
      const [filter, setFilter] = useState("ALL");
      const [q, setQ] = useState("");

      async function load() {
        setLoading(true);
        try { setItems(await api.registrations.list()); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, []);

      async function setStatus(id, status) {
        setItems(list => list.map(r => r.id === id ? { ...r, status } : r));
        try { await api.registrations.setStatus(id, status); onChange && onChange(); }
        catch (e) { alert(e.message); load(); }
      }
      async function del(r) {
        if (!confirm("Delete the registration for " + r.fullName + "?")) return;
        try { await api.registrations.remove(r.id); await load(); onChange && onChange(); } catch (e) { alert(e.message); }
      }

      const STATUS = [["NEW", "New"], ["CONTACTED", "Contacted"], ["ENROLLED", "Enrolled"]];
      const count = (s) => s === "ALL" ? items.length : items.filter(r => r.status === s).length;
      const needle = q.trim().toLowerCase();
      const shown = items.filter(r =>
        (filter === "ALL" || r.status === filter) &&
        (!needle || (r.fullName + " " + r.mobile + " " + r.email).toLowerCase().includes(needle)));
      const waChat = (mobile) => "https://wa.me/94" + mobile.replace(/^0/, "");
      const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");
      const when = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

      return (
        <div className="card">
          <div className="reg-head">
            <h3 style={{ margin: 0 }}>Registrations <span className="muted" style={{ fontWeight: 400, fontSize: "0.8rem" }}> · from the public form</span></h3>
            <input className="reg-search" placeholder="Search name, mobile or email…" value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div className="reg-chips">
            {[["ALL", "All"], ...STATUS].map(([k, l]) => (
              <button key={k} className={"reg-chip" + (filter === k ? " on" : "")} onClick={() => setFilter(k)}>{l} <b>{count(k)}</b></button>
            ))}
          </div>
          {loading ? <p className="muted">Loading…</p> :
            shown.length === 0 ? <p className="muted">{items.length === 0 ? "No registrations yet. They appear here when someone fills in the form on the home page." : "No registrations match."}</p> :
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Student</th><th>Mobile</th><th>Login</th><th>Grade</th><th>Medium</th><th>Registered</th><th>Status</th><th>Approve / Class</th><th></th></tr></thead>
                <tbody>
                  {shown.map(r => (
                    <tr key={r.id}>
                      <td><span className="avatar">{initials(r.fullName)}</span> <b>{r.fullName}</b></td>
                      <td><a className="wa-chip" href={waChat(r.mobile)} target="_blank" rel="noopener noreferrer" title="Open WhatsApp chat">💬 {r.mobile}</a></td>
                      <td>
                        <div className="login-box">
                          <div>{r.email}</div>
                          {pwOf(r)
                            ? <div className="muted">Password: <b>{pwOf(r)}</b></div>
                            : <div className="muted">{r.hasLogin ? "Email already has an account" : "No login created"}</div>}
                          {!pwOf(r) && r.hasLogin && <div className="login-actions">
                            <button className="link-btn" onClick={() => copyLogin(r)}>{copied === r.id ? "Copied ✓" : "Copy message"}</button>
                            <button className="link-btn" onClick={() => makeMessage(r)}>Reset password &amp; copy</button>
                            <a className="wa-chip" href={waChat(r.mobile) + "?text=" + encodeURIComponent(loginText(r))} target="_blank" rel="noopener noreferrer">Send</a></div>}
                          {pwOf(r) && <div className="login-actions">
                            <button className="link-btn" onClick={() => copyLogin(r)}>{copied === r.id ? "Copied ✓" : "Copy for WhatsApp"}</button>
                            <a className="wa-chip" href={waChat(r.mobile) + "?text=" + encodeURIComponent(loginText(r))} target="_blank" rel="noopener noreferrer">Send</a>
                          </div>}
                        </div>
                      </td>
                      <td>{r.grade}</td>
                      <td>{r.medium}</td>
                      <td className="muted">{when(r.createdAt)}</td>
                      <td>
                        <select className={"reg-status st-" + r.status.toLowerCase()} value={r.status} onChange={e => setStatus(r.id, e.target.value)}>
                          {STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      </td>
                      <td>
                        {!r.hasLogin ? <span className="muted">—</span> :
                          !r.approved ? <button className="btn" onClick={() => approve(r)}>Approve</button> :
                          r.className ? <span className="approved-tag">✓ Approved · {r.className}</span> :
                          <div className="enroll-row">
                            <span className="approved-tag">✓ Approved</span>
                            <select value={pickClass[r.id] || ""} onChange={e => setPickClass(p => ({ ...p, [r.id]: e.target.value }))}>
                              <option value="">Add to class…</option>
                              {classOptions(r).map(c => <option key={c.id} value={c.id}>{c.name} · Gr {c.grade}{c.grade === r.grade ? "" : " (other grade)"}</option>)}
                            </select>
                            <button className="btn" onClick={() => enroll(r)}>Add</button>
                          </div>}
                      </td>
                      <td className="reg-actions">
                        <button className="link-btn danger" onClick={() => del(r)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        </div>
      );
    }

    /** Teacher: money received per calendar month (by received date). */
    function IncomePanel() {
      const [report, setReport] = useState(null);
      const [loading, setLoading] = useState(true);
      useEffect(() => {
        (async () => {
          try { setReport(await api.income.monthly()); } catch (e) { alert(e.message); }
          finally { setLoading(false); }
        })();
      }, []);

      // "2026-01" -> "January 2026"
      const monthLabel = (ym) => {
        const [y, m] = ym.split("-").map(Number);
        return new Date(y, m - 1, 1).toLocaleString("en", { month: "long", year: "numeric" });
      };

      return (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Income <span className="muted" style={{ fontWeight: 400, fontSize: "0.8rem" }}> · money received, month by month</span></h3>
          {loading ? <p className="muted">Loading…</p> :
            !report || report.months.length === 0 ? <p className="muted">No payments recorded yet.</p> :
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Month</th><th className="num">Total received</th><th className="num">Expected</th></tr></thead>
                <tbody>
                  {report.months.map(m => (
                    <tr key={m.month}>
                      <td>{monthLabel(m.month)}</td>
                      <td className="num">{money(m.total)}</td>
                      <td className="num">{m.expected != null ? money(m.expected) : "—"}</td>
                    </tr>
                  ))}
                  <tr className="income-total">
                    <td>Total</td>
                    <td className="num">{money(report.grandTotal)}</td>
                    <td className="num"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          }
          {report && report.uncounted > 0 &&
            <p className="muted" style={{ marginBottom: 0 }}>
              {report.uncounted} older paid day{report.uncounted === 1 ? "" : "s"} not counted (no amount/date recorded).
            </p>
          }
        </div>
      );
    }

    /** Teacher: pick a student → see their pending days + pending total, class by class. */
    function DuesPanel() {
      const [students, setStudents] = useState([]);
      const [sel, setSel] = useState("");
      const [classes, setClasses] = useState([]);
      const [loading, setLoading] = useState(false);
      const [overall, setOverall] = useState(null);   // academy-wide outstanding

      useEffect(() => {
        (async () => {
          try { setStudents(await api.students.list()); } catch (e) { alert(e.message); }
          try { setOverall(await api.students.duesTotal()); } catch (e) { /* headline is best-effort */ }
        })();
      }, []);

      async function pick(id) {
        setSel(id);
        if (!id) { setClasses([]); return; }
        setLoading(true);
        try { setClasses(await api.students.fees(Number(id))); }
        catch (e) { alert(e.message); setClasses([]); }
        finally { setLoading(false); }
      }

      // Per class: pending days + total (pending days × class fee).
      const perClass = classes.map(c => {
        const pendingDays = c.days.filter(d => d.status === "PENDING" && isDue(d));
        const fee = c.monthlyFee || 0;
        return { ...c, pendingDays, pendingCount: pendingDays.length, pendingTotal: pendingDays.length * fee };
      });
      const grandDays = perClass.reduce((n, c) => n + c.pendingCount, 0);
      const grandTotal = perClass.reduce((n, c) => n + c.pendingTotal, 0);
      const chosen = students.find(s => String(s.id) === String(sel));

      return (
        <div className="card">
          <div className="dues-head">
            <div>
              <h3 style={{ marginTop: 0 }}>Student Dues <span className="muted" style={{ fontWeight: 400, fontSize: "0.8rem" }}> · pending fees, class by class</span></h3>
              <select value={sel} onChange={e => pick(e.target.value)} style={{ maxWidth: 360 }}>
                <option value="">Select a student…</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.name}{s.grade ? " · Grade " + s.grade : ""}</option>)}
              </select>
            </div>
            {overall && (
              <div className="dues-overall">
                <div className="dues-overall-label">Total due (all students)</div>
                <div className="dues-overall-amt">{money(overall.totalAmount)}</div>
                <div className="muted">{overall.totalDays} pending day{overall.totalDays === 1 ? "" : "s"} · {overall.studentsOwing} student{overall.studentsOwing === 1 ? "" : "s"}</div>
              </div>
            )}
          </div>
          {!sel ? null :
            loading ? <p className="muted" style={{ marginTop: 14 }}>Loading…</p> :
            classes.length === 0 ? <p className="muted" style={{ marginTop: 14 }}>{chosen && chosen.name} is not enrolled in any class.</p> :
            <div style={{ marginTop: 16 }}>
              <div className="dues-summary">
                <span>Total pending for <b>{chosen && chosen.name}</b>:</span>
                <span className="dues-grand">{money(grandTotal)}</span>
                <span className="muted">· {grandDays} day{grandDays === 1 ? "" : "s"} across {perClass.filter(c => c.pendingCount > 0).length} class{perClass.filter(c => c.pendingCount > 0).length === 1 ? "" : "es"}</span>
              </div>

              {perClass.map(c => (
                <div className="dues-class" key={c.classId}>
                  <div className="row-between">
                    <h4 style={{ margin: 0 }}>{c.className}
                      <span className="muted" style={{ fontWeight: 400, fontSize: "0.8rem" }}>
                        {" "}· {[c.subject, c.dayOfWeek, money(c.monthlyFee) + "/day"].filter(Boolean).join(" · ")}
                      </span>
                    </h4>
                    <span className={c.pendingCount > 0 ? "dues-amt" : "muted"}>
                      {c.pendingCount > 0 ? money(c.pendingTotal) + " · " + c.pendingCount + " day" + (c.pendingCount === 1 ? "" : "s") : "No dues ✓"}
                    </span>
                  </div>
                  {c.pendingCount > 0 &&
                    <div className="dues-days">
                      {c.pendingDays.map((d, i) => <span className="dues-chip" key={i}>🔴 {fmtDate(d.date)}</span>)}
                    </div>
                  }
                </div>
              ))}
            </div>
          }
        </div>
      );
    }

    function LessonsPanel() {
      const [grade, setGrade] = useState(10);
      const [lessons, setLessons] = useState([]);
      const [notes, setNotes] = useState([]);
      const [loading, setLoading] = useState(true);
      const [err, setErr] = useState("");
      const [title, setTitle] = useState("");
      const [lessonNo, setLessonNo] = useState("");
      const [desc, setDesc] = useState("");

      async function load() {
        setLoading(true); setErr("");
        try {
          const [ls, ns] = await Promise.all([api.lessons.list(grade), api.resources.list(grade, "NOTE")]);
          setLessons(ls); setNotes(ns);
        } catch (e) { setErr(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, [grade]);

      async function addLesson(e) {
        e.preventDefault();
        try {
          await api.lessons.create({ title, description: desc, grade, lessonNo: lessonNo ? Number(lessonNo) : null });
          setTitle(""); setLessonNo(""); setDesc(""); load();
        } catch (e) { alert(e.message); }
      }
      async function delLesson(id) {
        if (!confirm("Delete this lesson and all its notes?")) return;
        try { await api.lessons.remove(id); load(); } catch (e) { alert(e.message); }
      }

      return (
        <div>
          <GradeTabs grade={grade} setGrade={setGrade} />
          <div className="card">
            <h3>Add a lesson</h3>
            <form onSubmit={addLesson} className="form-grid">
              <input placeholder="No." type="number" value={lessonNo} onChange={e => setLessonNo(e.target.value)} style={{ maxWidth: 90 }} />
              <input placeholder="Title (e.g. Number Systems)" value={title} onChange={e => setTitle(e.target.value)} required />
              <input placeholder="Short description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
              <button className="btn-inline">Add lesson</button>
            </form>
          </div>

          {loading ? <p className="muted">Loading…</p> :
            err ? <p className="message error">{err}</p> :
            lessons.length === 0 ? <p className="muted">No lessons yet for Grade {grade}.</p> :
            lessons.map((l) => (
              <LessonCard key={l.id} lesson={l} grade={grade}
                notes={notes.filter(n => n.lessonId === l.id)}
                onChange={load} onDelete={() => delLesson(l.id)} />
            ))
          }
        </div>
      );
    }

    function LessonCard({ lesson, notes, onChange, onDelete, grade }) {
      const [file, setFile] = useState(null);
      const [title, setTitle] = useState("");
      const [busy, setBusy] = useState(false);
      const fileRef = useRef();

      async function upload(e) {
        e.preventDefault();
        if (!file) { alert("Choose a file first"); return; }
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("title", title || file.name);
          fd.append("category", "NOTE");
          fd.append("grade", grade);
          fd.append("lessonId", lesson.id);
          await api.resources.upload(fd);
          setTitle(""); setFile(null); if (fileRef.current) fileRef.current.value = "";
          onChange();
        } catch (e) { alert(e.message); } finally { setBusy(false); }
      }
      async function delNote(id) {
        if (!confirm("Delete this note?")) return;
        try { await api.resources.remove(id); onChange(); } catch (e) { alert(e.message); }
      }

      return (
        <div className="card">
          <div className="row-between">
            <h3 style={{ margin: 0 }}>{lesson.lessonNo ? "Lesson " + lesson.lessonNo + ": " : ""}{lesson.title}</h3>
            <button className="link-btn danger" onClick={onDelete}>Delete lesson</button>
          </div>
          {lesson.description && <p className="muted">{lesson.description}</p>}

          {notes.length === 0 ? <p className="muted">No notes uploaded yet.</p> :
            <ul className="file-list">
              {notes.map(n => (
                <li key={n.id}>
                  <span>📄 {n.title} <span className="muted">({n.originalName})</span></span>
                  <span className="actions">
                    <button className="link-btn" onClick={() => api.downloadFile(api.resources.downloadUrl(n.id), n.originalName)}>Download</button>
                    <button className="link-btn danger" onClick={() => delNote(n.id)}>Delete</button>
                  </span>
                </li>
              ))}
            </ul>
          }

          <form onSubmit={upload} className="form-inline">
            <input type="file" ref={fileRef} onChange={e => setFile(e.target.files[0])} />
            <input placeholder="Note title (optional)" value={title} onChange={e => setTitle(e.target.value)} />
            <button className="btn-inline" disabled={busy}>{busy ? "Uploading…" : "Upload note"}</button>
          </form>
        </div>
      );
    }

    function PapersPanel() {
      const [grade, setGrade] = useState(10);
      const [papers, setPapers] = useState([]);
      const [loading, setLoading] = useState(true);
      const [file, setFile] = useState(null);
      const [title, setTitle] = useState("");
      const [busy, setBusy] = useState(false);
      const fileRef = useRef();

      async function load() {
        setLoading(true);
        try { setPapers(await api.resources.list(grade, "PAPER")); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, [grade]);

      async function upload(e) {
        e.preventDefault();
        if (!file) { alert("Choose a file first"); return; }
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append("file", file); fd.append("title", title || file.name);
          fd.append("category", "PAPER"); fd.append("grade", grade);
          await api.resources.upload(fd);
          setTitle(""); setFile(null); if (fileRef.current) fileRef.current.value = "";
          load();
        } catch (e) { alert(e.message); } finally { setBusy(false); }
      }
      async function del(id) {
        if (!confirm("Delete this paper?")) return;
        try { await api.resources.remove(id); load(); } catch (e) { alert(e.message); }
      }

      return (
        <div>
          <GradeTabs grade={grade} setGrade={setGrade} />
          <div className="card">
            <h3>Upload a paper (Grade {grade})</h3>
            <form onSubmit={upload} className="form-inline">
              <input type="file" ref={fileRef} onChange={e => setFile(e.target.files[0])} />
              <input placeholder="Paper title (e.g. 2024 Model Paper)" value={title} onChange={e => setTitle(e.target.value)} />
              <button className="btn-inline" disabled={busy}>{busy ? "Uploading…" : "Upload paper"}</button>
            </form>
          </div>
          <div className="card">
            <h3>Papers — Grade {grade}</h3>
            {loading ? <p className="muted">Loading…</p> :
              papers.length === 0 ? <p className="muted">No papers yet.</p> :
              <ul className="file-list">
                {papers.map(p => (
                  <li key={p.id}>
                    <span>📝 {p.title} <span className="muted">({p.originalName})</span></span>
                    <span className="actions">
                      <button className="link-btn" onClick={() => api.downloadFile(api.resources.downloadUrl(p.id), p.originalName)}>Download</button>
                      <button className="link-btn danger" onClick={() => del(p.id)}>Delete</button>
                    </span>
                  </li>
                ))}
              </ul>
            }
          </div>
        </div>
      );
    }

    function AssignmentsPanel() {
      const [grade, setGrade] = useState(10);
      const [items, setItems] = useState([]);
      const [loading, setLoading] = useState(true);
      const [title, setTitle] = useState("");
      const [desc, setDesc] = useState("");
      const [dueDate, setDueDate] = useState("");
      const [file, setFile] = useState(null);
      const [busy, setBusy] = useState(false);
      const fileRef = useRef();

      async function load() {
        setLoading(true);
        try { setItems(await api.assignments.list(grade)); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, [grade]);

      async function create(e) {
        e.preventDefault(); setBusy(true);
        try {
          const fd = new FormData();
          fd.append("title", title); fd.append("description", desc); fd.append("grade", grade);
          if (dueDate) fd.append("dueDate", dueDate);
          if (file) fd.append("questionFile", file);
          await api.assignments.create(fd);
          setTitle(""); setDesc(""); setDueDate(""); setFile(null); if (fileRef.current) fileRef.current.value = "";
          load();
        } catch (e) { alert(e.message); } finally { setBusy(false); }
      }
      async function del(id) {
        if (!confirm("Delete this assignment and all its submissions?")) return;
        try { await api.assignments.remove(id); load(); } catch (e) { alert(e.message); }
      }

      return (
        <div>
          <GradeTabs grade={grade} setGrade={setGrade} />
          <div className="card">
            <h3>Create assignment (Grade {grade})</h3>
            <form onSubmit={create} className="form-grid">
              <input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} required />
              <input placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
              <label className="mini">Due date<input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} /></label>
              <label className="mini">Question file (optional)<input type="file" ref={fileRef} onChange={e => setFile(e.target.files[0])} /></label>
              <button className="btn-inline" disabled={busy}>{busy ? "Saving…" : "Create assignment"}</button>
            </form>
          </div>
          <h3 style={{ margin: "18px 0 10px" }}>Assignments — Grade {grade}</h3>
          {loading ? <p className="muted">Loading…</p> :
            items.length === 0 ? <p className="muted">No assignments yet.</p> :
            items.map(a => <TeacherAssignmentRow key={a.id} a={a} onDelete={() => del(a.id)} />)
          }
        </div>
      );
    }

    function TeacherAssignmentRow({ a, onDelete }) {
      const [showSubs, setShowSubs] = useState(false);
      return (
        <div className="card">
          <div className="row-between">
            <span>
              🗒️ <b>{a.title}</b>{a.dueDate ? <span className="muted"> · due {a.dueDate}</span> : ""}
              {a.description ? <div className="muted">{a.description}</div> : null}
            </span>
            <span className="actions">
              {a.hasQuestionFile && <button className="link-btn" onClick={() => api.downloadFile(api.assignments.questionUrl(a.id), a.questionOriginalName)}>Question</button>}
              <button className="link-btn" onClick={() => setShowSubs(s => !s)}>{showSubs ? "Hide submissions" : "Submissions"}</button>
              <button className="link-btn danger" onClick={onDelete}>Delete</button>
            </span>
          </div>
          {showSubs && <TeacherSubmissions assignmentId={a.id} />}
        </div>
      );
    }

    function TeacherSubmissions({ assignmentId }) {
      const [subs, setSubs] = useState([]);
      const [loading, setLoading] = useState(true);
      async function load() {
        setLoading(true);
        try { setSubs(await api.submissions.forAssignment(assignmentId)); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, [assignmentId]);
      if (loading) return <p className="muted" style={{ marginTop: 10 }}>Loading submissions…</p>;
      if (subs.length === 0) return <p className="muted" style={{ marginTop: 10 }}>No submissions yet.</p>;
      return <div className="subs">{subs.map(s => <GradeRow key={s.id} s={s} onGraded={load} />)}</div>;
    }

    function GradeRow({ s, onGraded }) {
      const [marks, setMarks] = useState(s.marks != null ? s.marks : "");
      const [feedback, setFeedback] = useState(s.feedback || "");
      const [busy, setBusy] = useState(false);
      async function save(e) {
        e.preventDefault(); setBusy(true);
        try {
          await api.submissions.grade(s.id, { marks: marks === "" ? null : Number(marks), feedback });
          onGraded();
        } catch (e) { alert(e.message); } finally { setBusy(false); }
      }
      return (
        <div className="sub-row">
          <div className="row-between">
            <span>👩‍🎓 <b>{s.studentName}</b> <span className="muted">· {new Date(s.submittedAt).toLocaleString()}</span></span>
            <button className="link-btn" onClick={() => api.downloadFile(api.submissions.downloadUrl(s.id), s.originalName)}>Download ({s.originalName})</button>
          </div>
          <form onSubmit={save} className="form-inline" style={{ marginTop: 8 }}>
            <input type="number" placeholder="Marks" value={marks} onChange={e => setMarks(e.target.value)} style={{ maxWidth: 100 }} />
            <input placeholder="Feedback" value={feedback} onChange={e => setFeedback(e.target.value)} />
            <button className="btn-inline" disabled={busy}>{busy ? "Saving…" : (s.marks != null ? "Update" : "Save marks")}</button>
            {s.gradedAt && <span className="muted">✓ graded</span>}
          </form>
        </div>
      );
    }

    function StudentsPanel({ prefill, onPrefillUsed }) {
      const [students, setStudents] = useState([]);
      const [loading, setLoading] = useState(true);
      const [fullName, setFullName] = useState("");
      const [email, setEmail] = useState("");
      const [grade, setGrade] = useState(10);
      const [password, setPassword] = useState("");
      const [parentPhone, setParentPhone] = useState("");
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState("");

      // "Create login" from a registration: fill the Add-a-student form, teacher just adds a password.
      useEffect(() => {
        if (!prefill) return;
        setFullName(prefill.fullName); setEmail(prefill.email); setGrade(prefill.grade);
        setMsg("Pre-filled from a registration. Type a temporary password, then click Add student.");
        onPrefillUsed && onPrefillUsed();
      }, [prefill]);

      async function load() {
        setLoading(true);
        try { setStudents(await api.students.list()); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, []);

      async function create(e) {
        e.preventDefault(); setBusy(true); setMsg("");
        try {
          await api.students.create({ fullName, email, grade: Number(grade), password, parentPhone: parentPhone.trim() || null });
          setMsg("✓ Student added: " + email);
          setFullName(""); setEmail(""); setPassword(""); setParentPhone(""); setGrade(10);
          load();
        } catch (e) { setMsg("⚠ " + e.message); } finally { setBusy(false); }
      }
      async function del(id) {
        if (!confirm("Delete this student account?")) return;
        try { await api.students.remove(id); load(); } catch (e) { alert(e.message); }
      }

      // ---- inline edit ----
      const [editId, setEditId] = useState(null);
      const [ed, setEd] = useState({ fullName: "", email: "", grade: 10, password: "", parentPhone: "" });
      const [saving, setSaving] = useState(false);
      function startEdit(s) { setEditId(s.id); setEd({ fullName: s.name, email: s.email, grade: s.grade || 10, password: "", parentPhone: s.parentPhone || "" }); }
      async function saveEdit(e) {
        e.preventDefault(); setSaving(true);
        try {
          await api.students.update(editId, {
            fullName: ed.fullName, email: ed.email, grade: Number(ed.grade),
            password: ed.password.trim() === "" ? null : ed.password,   // blank = keep current password
            parentPhone: ed.parentPhone.trim() || null,
          });
          setEditId(null); setMsg("✓ Student updated"); load();
        } catch (e) { alert(e.message); } finally { setSaving(false); }
      }
      // Esc closes the edit popup
      useEffect(() => {
        if (editId == null) return;
        const onKey = (e) => { if (e.key === "Escape") setEditId(null); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
      }, [editId]);

      return (
        <div>
          {editId != null && (
            <div className="modal-overlay" onClick={() => setEditId(null)}>
              <form className="modal-card modal-form" onClick={e => e.stopPropagation()} onSubmit={saveEdit}>
                <h3 style={{ margin: "0 0 14px" }}>Edit student</h3>
                <label>Full name</label>
                <input value={ed.fullName} onChange={e => setEd({ ...ed, fullName: e.target.value })} required autoFocus />
                <label>Email (their login)</label>
                <input type="email" value={ed.email} onChange={e => setEd({ ...ed, email: e.target.value })} required />
                <label>Grade</label>
                <select value={ed.grade} onChange={e => setEd({ ...ed, grade: e.target.value })}>
                  {STUDENT_GRADES.map(g => <option key={g} value={g}>Grade {g}</option>)}
                </select>
                <label>Parent mobile <span className="muted" style={{ fontWeight: 400 }}>(for the monthly summary on WhatsApp)</span></label>
                <input value={ed.parentPhone} onChange={e => setEd({ ...ed, parentPhone: e.target.value })} placeholder="07XXXXXXXX" inputMode="tel" />
                <label>New password <span className="muted" style={{ fontWeight: 400 }}>(leave blank to keep the current one)</span></label>
                <input value={ed.password} onChange={e => setEd({ ...ed, password: e.target.value })} placeholder="••••••••" />
                <div className="modal-actions" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="link-btn" onClick={() => setEditId(null)}>Cancel</button>
                  <button className="btn-inline" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
                </div>
              </form>
            </div>
          )}
          <div className="card">
            <h3>Add a student</h3>
            <form onSubmit={create} className="form-grid">
              <input placeholder="Full name" value={fullName} onChange={e => setFullName(e.target.value)} required />
              <input placeholder="Email (their login)" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
              <select value={grade} onChange={e => setGrade(e.target.value)}>
                {STUDENT_GRADES.map(g => <option key={g} value={g}>Grade {g}</option>)}
              </select>
              <input placeholder="Temporary password" value={password} onChange={e => setPassword(e.target.value)} required />
              <input placeholder="Parent mobile (optional)" value={parentPhone} onChange={e => setParentPhone(e.target.value)} inputMode="tel" />
              <button className="btn-inline" disabled={busy}>{busy ? "Adding…" : "Add student"}</button>
            </form>
            {msg && <p className="message" style={{ textAlign: "left" }}>{msg}</p>}
          </div>
          <div className="card">
            <h3>Students</h3>
            {loading ? <p className="muted">Loading…</p> :
              students.length === 0 ? <p className="muted">No students yet.</p> :
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Name</th><th>Email</th><th>Grade</th><th>Parent mobile</th><th></th></tr></thead>
                  <tbody>
                    {students.map(s => (
                      <tr key={s.id}>
                        <td>{s.name}</td><td>{s.email}</td><td>{s.grade}</td>
                        <td>{s.parentPhone || <span className="muted">—</span>}</td>
                        <td>
                          <button className="link-btn" onClick={() => startEdit(s)}>Edit</button>
                          <button className="link-btn danger" onClick={() => del(s.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      );
    }

    function TeachersPanel({ me }) {
      const [teachers, setTeachers] = useState([]);
      const [loading, setLoading] = useState(true);
      const [fullName, setFullName] = useState("");
      const [email, setEmail] = useState("");
      const [password, setPassword] = useState("");
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState("");

      async function load() {
        setLoading(true);
        try { setTeachers(await api.teachers.list()); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, []);

      async function create(e) {
        e.preventDefault(); setBusy(true); setMsg("");
        try {
          await api.teachers.create({ fullName, email, password });
          setMsg("✓ Teacher added: " + email);
          setFullName(""); setEmail(""); setPassword("");
          load();
        } catch (e) { setMsg("⚠ " + e.message); } finally { setBusy(false); }
      }
      async function del(id) {
        if (!confirm("Remove this teacher account?")) return;
        try { await api.teachers.remove(id); load(); } catch (e) { alert(e.message); }
      }

      // ---- edit popup ----
      const [editId, setEditId] = useState(null);
      const [ed, setEd] = useState({ fullName: "", email: "", password: "" });
      const [saving, setSaving] = useState(false);
      function startEdit(t) { setEditId(t.id); setEd({ fullName: t.name, email: t.email, password: "" }); }
      async function saveEdit(e) {
        e.preventDefault(); setSaving(true);
        try {
          await api.teachers.update(editId, {
            fullName: ed.fullName, email: ed.email,
            password: ed.password.trim() === "" ? null : ed.password,   // blank = keep current password
          });
          setEditId(null); setMsg("✓ Teacher updated"); load();
        } catch (e) { alert(e.message); } finally { setSaving(false); }
      }
      useEffect(() => {
        if (editId == null) return;
        const onKey = (e) => { if (e.key === "Escape") setEditId(null); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
      }, [editId]);

      return (
        <div>
          {editId != null && (
            <div className="modal-overlay" onClick={() => setEditId(null)}>
              <form className="modal-card modal-form" onClick={e => e.stopPropagation()} onSubmit={saveEdit}>
                <h3 style={{ margin: "0 0 14px" }}>Edit teacher</h3>
                <label>Full name</label>
                <input value={ed.fullName} onChange={e => setEd({ ...ed, fullName: e.target.value })} required autoFocus />
                <label>Email (their login)</label>
                <input type="email" value={ed.email} onChange={e => setEd({ ...ed, email: e.target.value })} required />
                <label>New password <span className="muted" style={{ fontWeight: 400 }}>(leave blank to keep the current one)</span></label>
                <input value={ed.password} onChange={e => setEd({ ...ed, password: e.target.value })} placeholder="••••••••" />
                {editId === me.id && <p className="muted" style={{ margin: "12px 0 0", fontSize: "0.85rem" }}>You're editing your own account. Changes to your name show after you next log in.</p>}
                <div className="modal-actions" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="link-btn" onClick={() => setEditId(null)}>Cancel</button>
                  <button className="btn-inline" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
                </div>
              </form>
            </div>
          )}
          <div className="card">
            <h3>Add a teacher</h3>
            <p className="muted" style={{ marginTop: 0 }}>
              A new teacher can manage all lessons, papers, assignments, students and marking.
            </p>
            <form onSubmit={create} className="form-grid">
              <input placeholder="Full name" value={fullName} onChange={e => setFullName(e.target.value)} required />
              <input placeholder="Email (their login)" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
              <input placeholder="Temporary password" value={password} onChange={e => setPassword(e.target.value)} required />
              <button className="btn-inline" disabled={busy}>{busy ? "Adding…" : "Add teacher"}</button>
            </form>
            {msg && <p className="message" style={{ textAlign: "left" }}>{msg}</p>}
          </div>
          <div className="card">
            <h3>Teachers</h3>
            {loading ? <p className="muted">Loading…</p> :
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Name</th><th>Email</th><th></th></tr></thead>
                  <tbody>
                    {teachers.map(t => (
                      <tr key={t.id}>
                        <td>{t.name}{t.id === me.id ? " (you)" : ""}</td>
                        <td>{t.email}</td>
                        <td>
                          <button className="link-btn" onClick={() => startEdit(t)}>Edit</button>
                          {t.id !== me.id && <button className="link-btn danger" onClick={() => del(t.id)}>Remove</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      );
    }

    // ============================================================
    //  Classes & Fees (teacher)
    // ============================================================
    const CLASS_MEDIUMS = ["Sinhala", "English", "Tamil"];
    const CLASS_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const STUDENT_GRADES = [6, 7, 8, 9, 10, 11];   // grades a student can be enrolled in
    // A class day counts as owed only once it has happened (auto-added future dates are not due yet).
    const isoToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    const isDue = (d) => String(d.date).slice(0, 10) <= isoToday();
    const FEE_OPTIONS =[["PAID", "🟢 Paid"], ["PARTIAL", "🟡 Absent"], ["PENDING", "🔴 Pending"], ["WAIVED", "🔵 Waived"]];

    function money(v) { return v == null || v === "" ? "—" : "Rs. " + Number(v).toLocaleString(); }
    function fmtDate(iso) {
      if (!iso) return "";
      const [y, m, d] = iso.split("-");
      return d + "/" + m + "/" + y;
    }

    /** Teacher: large month calendar of every class date, labelled like "Grade 10 EM". */
    function CalendarPanel() {
      const now = new Date();
      const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });   // m = 0..11
      const [entries, setEntries] = useState([]);
      const [loading, setLoading] = useState(true);

      useEffect(() => {
        (async () => {
          try { setEntries(await api.classes.calendar()); } catch (e) { alert(e.message); }
          finally { setLoading(false); }
        })();
      }, []);

      const pad = (n) => String(n).padStart(2, "0");
      const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
      const todayIso = iso(new Date());
      const MED = { english: "EM", sinhala: "SM", tamil: "TM" };
      const label = (c) => "Grade " + c.grade + (c.medium ? " " + (MED[c.medium.trim().toLowerCase()] || c.medium) : "")
        + (c.startTime ? " · " + fmtTime(c.startTime) : "");

      // date -> entries
      const byDate = {};
      entries.forEach(e => { (byDate[e.date] = byDate[e.date] || []).push(e); });

      // Build the weeks (Mon-first) covering the visible month.
      const first = new Date(ym.y, ym.m, 1);
      const offset = (first.getDay() + 6) % 7;                 // Mon=0 … Sun=6
      const start = new Date(ym.y, ym.m, 1 - offset);
      const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
      const weeks = Math.ceil((offset + daysInMonth) / 7);
      const cells = Array.from({ length: weeks * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));

      const monthCount = cells.filter(d => d.getMonth() === ym.m).reduce((n, d) => n + (byDate[iso(d)] || []).length, 0);
      const shift = (delta) => setYm(({ y, m }) => { const d = new Date(y, m + delta, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
      const title = new Date(ym.y, ym.m, 1).toLocaleString("en", { month: "long", year: "numeric" });

      return (
        <div className="card">
          <div className="cal-head">
            <h3 style={{ margin: 0 }}>Class calendar</h3>
            <div className="cal-nav">
              <button className="link-btn" onClick={() => shift(-1)} aria-label="Previous month">◀</button>
              <span className="cal-title">{title}</span>
              <button className="link-btn" onClick={() => shift(1)} aria-label="Next month">▶</button>
              <button className="link-btn" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>Today</button>
            </div>
          </div>
          {loading ? <p className="muted">Loading…</p> :
            <div className="cal-scroll">
              <div className="cal-grid">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <div className="cal-dow" key={d}>{d}</div>)}
                {cells.map(d => {
                  const key = iso(d);
                  const inMonth = d.getMonth() === ym.m;
                  return (
                    <div key={key} className={"cal-cell" + (inMonth ? "" : " out") + (key === todayIso ? " today" : "")}>
                      <div className="cal-daynum">{d.getDate()}</div>
                      {(byDate[key] || []).map((c, i) => (
                        <div key={i} className={"cal-chip g" + c.grade + (c.status !== "ACTIVE" ? " off" : "")} title={c.className}>{label(c)}</div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          }
          {!loading && monthCount === 0 && <p className="muted" style={{ marginBottom: 0 }}>No class dates this month.</p>}
        </div>
      );
    }

    function ClassesPanel() {
      const [classes, setClasses] = useState([]);
      const [loading, setLoading] = useState(true);
      const [selectedId, setSelectedId] = useState(null);
      const [editing, setEditing] = useState(null); // class object, {} for new, or null
      const [dragId, setDragId] = useState(null);
      const [overId, setOverId] = useState(null);

      async function load() {
        setLoading(true);
        try { setClasses(await api.classes.list()); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, []);

      // Drag-to-reorder the class grid. Reorders optimistically, then persists the
      // whole new sequence so it's remembered next time the page loads.
      function onCardDragStart(c) { setDragId(c.id); }
      function onCardDragOver(e, c) {
        e.preventDefault();
        if (c.id !== dragId) setOverId(c.id);
      }
      function onCardDrop(c) {
        if (dragId == null || dragId === c.id) return;
        const from = classes.findIndex(x => x.id === dragId);
        const to = classes.findIndex(x => x.id === c.id);
        if (from === -1 || to === -1) return;
        const reordered = classes.slice();
        const [moved] = reordered.splice(from, 1);
        reordered.splice(to, 0, moved);
        setClasses(reordered);
        api.classes.reorder(reordered.map(x => x.id)).catch(e => { alert(e.message); load(); });
      }
      function onCardDragEnd() { setDragId(null); setOverId(null); }

      const selected = classes.find(c => c.id === selectedId) || null;

      async function saveClass(data, id) {
        if (id) await api.classes.update(id, data); else await api.classes.create(data);
        setEditing(null); await load();
      }
      // One-tap switches on the class card (Active/Inactive, show on timetable).
      async function quick(c, patch) {
        try {
          await api.classes.update(c.id, { name: c.name, subject: c.subject, grade: c.grade, medium: c.medium,
            monthlyFee: c.monthlyFee, dayOfWeek: c.dayOfWeek, status: c.status, startTime: c.startTime, endTime: c.endTime,
            showOnTimetable: c.showOnTimetable, autoDates: c.autoDates, ...patch });
          await load();
        } catch (e) { alert(e.message); }
      }
      async function delClass(c) {
        if (!confirm('Delete class "' + c.name + '" and all its dates & fee records?')) return;
        try { await api.classes.remove(c.id); if (selectedId === c.id) setSelectedId(null); await load(); }
        catch (e) { alert(e.message); }
      }

      return (
        <div>
          <div className="row-between" style={{ marginBottom: 14 }}>
            <h2 style={{ margin: 0 }}>Classes &amp; Fees</h2>
            {!editing && <button className="btn-inline" onClick={() => setEditing({})}>+ New class</button>}
          </div>

          {editing && <ClassForm initial={editing} onSave={saveClass} onCancel={() => setEditing(null)} />}

          {loading ? <p className="muted">Loading…</p> :
            classes.length === 0 ? (!editing && <div className="card"><p className="muted" style={{ margin: 0 }}>No classes yet. Click “+ New class” to add one.</p></div>) :
            <div className="class-grid">
              {classes.map(c => (
                <ClassCard key={c.id} c={c} selected={selectedId === c.id}
                  onSelect={() => setSelectedId(selectedId === c.id ? null : c.id)}
                  onEdit={() => setEditing(c)} onDelete={() => delClass(c)} onQuick={(patch) => quick(c, patch)}
                  dragging={dragId === c.id} dragOver={overId === c.id}
                  onDragStart={() => onCardDragStart(c)} onDragOver={(e) => onCardDragOver(e, c)}
                  onDrop={() => onCardDrop(c)} onDragEnd={onCardDragEnd} />
              ))}
            </div>
          }

          {selected && (
            <div className="class-detail">
              <h3 className="detail-title">{selected.name}{selected.grade ? " · Grade " + selected.grade : ""}</h3>
              <div className="detail-grid">
                <ClassSessions classId={selected.id} />
                <ClassFees classId={selected.id} monthlyFee={selected.monthlyFee} />
              </div>
            </div>
          )}
        </div>
      );
    }

    function ClassCard({ c, selected, onSelect, onEdit, onDelete, onQuick,
                         dragging, dragOver, onDragStart, onDragOver, onDrop, onDragEnd }) {
      return (
        <div className={"class-card" + (selected ? " selected" : "") + (dragging ? " dragging" : "") + (dragOver ? " drag-over" : "")}
          onClick={onSelect} draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}>
          <div className="cc-top">
            <span className="cc-left-group">
              <span className="cc-drag-handle" title="Drag to reorder" onClick={e => e.stopPropagation()}>⠿</span>
              <span className="cc-switches" onClick={e => e.stopPropagation()}>
              <button type="button" className={"status-badge cc-toggle " + (c.status === "ACTIVE" ? "st-active" : "st-inactive")}
                title="Tap to switch Active / Inactive" onClick={() => onQuick({ status: c.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })}>
                {c.status === "ACTIVE" ? "Active" : "Inactive"}</button>
              <button type="button" className={"cc-toggle tt-toggle" + (c.showOnTimetable ? " on" : "")}
                title="Tap to show / hide on the home-page timetable" onClick={() => onQuick({ showOnTimetable: !c.showOnTimetable })}>
                {c.showOnTimetable ? "✓ On timetable" : "Hidden"}</button>
              </span>
            </span>
            <span className="cc-actions" onClick={e => e.stopPropagation()}>
              <button className="link-btn" onClick={onEdit}>Edit</button>
              <button className="link-btn danger" onClick={onDelete}>Delete</button>
            </span>
          </div>
          <h3 className="cc-name">{c.name}</h3>
          <p className="cc-sub muted">{[c.subject, c.grade ? "Grade " + c.grade : null, c.medium].filter(Boolean).join(" · ") || "—"}</p>
          <div className="cc-meta">
            <span>📅 {c.dayOfWeek || "—"}{c.startTime ? " · " + fmtRange(c.startTime, c.endTime) : ""}{c.autoDates && <span className="auto-tag" title="Class dates are added automatically">⟳ Auto dates</span>}</span>
            <span className="cc-fee">{money(c.monthlyFee)}/mo</span>
          </div>
          <div className="cc-hint muted">{selected ? "▲ Selected — details below" : "Tap to manage dates & fees"}</div>
        </div>
      );
    }

    function ClassForm({ initial, onSave, onCancel }) {
      const isEdit = !!initial.id;
      const [name, setName] = useState(initial.name || "");
      const [subject, setSubject] = useState(initial.subject || "");
      const [grade, setGrade] = useState(initial.grade || 11);
      const [medium, setMedium] = useState(initial.medium || "English");
      const [monthlyFee, setMonthlyFee] = useState(initial.monthlyFee != null ? initial.monthlyFee : "");
      const [dayOfWeek, setDayOfWeek] = useState(initial.dayOfWeek || "Monday");
      const [status, setStatus] = useState(initial.status || "ACTIVE");
      const [startTime, setStartTime] = useState(initial.startTime || "");
      const [endTime, setEndTime] = useState(initial.endTime || "");
      const [showOnTimetable, setShowOnTimetable] = useState(initial.showOnTimetable !== false);
      const [autoDates, setAutoDates] = useState(initial.id ? !!initial.autoDates : true);
      const [busy, setBusy] = useState(false);

      async function submit(e) {
        e.preventDefault();
        if (!name.trim()) { alert("Class name is required"); return; }
        if (startTime && endTime && endTime <= startTime) { alert("End time must be after the start time"); return; }
        setBusy(true);
        try {
          await onSave({ name, subject, grade: Number(grade), medium,
            monthlyFee: monthlyFee === "" ? null : Number(monthlyFee), dayOfWeek, status,
            startTime: startTime || null, endTime: endTime || null, showOnTimetable, autoDates }, initial.id);
        } catch (e) { alert(e.message); } finally { setBusy(false); }
      }
      return (
        <div className="card class-form">
          <h3 style={{ marginTop: 0 }}>{isEdit ? "Edit class" : "New class"}</h3>
          <form onSubmit={submit} className="cf-grid">
            <label>Class name<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Mathematics - Grade 11" required /></label>
            <label>Subject<input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Mathematics" /></label>
            <label>Grade<select value={grade} onChange={e => setGrade(e.target.value)}>{STUDENT_GRADES.map(g => <option key={g} value={g}>Grade {g}</option>)}</select></label>
            <label>Medium<select value={medium} onChange={e => setMedium(e.target.value)}>{CLASS_MEDIUMS.map(m => <option key={m} value={m}>{m}</option>)}</select></label>
            <label>Monthly fee (Rs.)<input type="number" min="0" value={monthlyFee} onChange={e => setMonthlyFee(e.target.value)} placeholder="e.g. 2500" /></label>
            <label>Day of week<select value={dayOfWeek} onChange={e => setDayOfWeek(e.target.value)}>{CLASS_DAYS.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
            <label>Start time<input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} /></label>
            <label>End time<input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} /></label>
            <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
            <label className="cf-check"><input type="checkbox" checked={autoDates} onChange={e => setAutoDates(e.target.checked)} />
              <span>Auto-add class dates <span className="muted" style={{ fontWeight: 400 }}>(every {dayOfWeek}, 2 months at a time — you can still add or delete dates by hand)</span></span></label>
            <label className="cf-check"><input type="checkbox" checked={showOnTimetable} onChange={e => setShowOnTimetable(e.target.checked)} />
              <span>Show on the home-page timetable <span className="muted" style={{ fontWeight: 400 }}>(untick for private classes)</span></span></label>
            <div className="cf-actions">
              <button className="btn-inline" disabled={busy}>{busy ? "Saving…" : (isEdit ? "Save changes" : "Create class")}</button>
              <button type="button" className="link-btn" onClick={onCancel}>Cancel</button>
            </div>
          </form>
        </div>
      );
    }

    function ClassSessions({ classId }) {
      const [items, setItems] = useState([]);
      const [loading, setLoading] = useState(true);
      const [newDate, setNewDate] = useState("");
      const [editId, setEditId] = useState(null);
      const [editDate, setEditDate] = useState("");

      async function load() {
        setLoading(true);
        try { setItems(await api.classes.sessions(classId)); } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, [classId]);

      async function add(e) {
        e.preventDefault();
        if (!newDate) return;
        try { await api.classes.addSession(classId, newDate); setNewDate(""); load(); } catch (e) { alert(e.message); }
      }
      async function saveEdit(id) {
        if (!editDate) return;
        try { await api.classes.editSession(classId, id, editDate); setEditId(null); load(); } catch (e) { alert(e.message); }
      }
      async function del(id) {
        if (!confirm("Delete this class date?")) return;
        try { await api.classes.deleteSession(classId, id); load(); } catch (e) { alert(e.message); }
      }

      return (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Class Sessions</h3>
          <form onSubmit={add} className="form-inline" style={{ marginBottom: 12 }}>
            <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} />
            <button className="btn-inline">Add date</button>
          </form>
          {loading ? <p className="muted">Loading…</p> :
            items.length === 0 ? <p className="muted">No dates yet.</p> :
            <ul className="date-list">
              {items.map(s => (
                <li key={s.id}>
                  {editId === s.id ? (
                    <React.Fragment>
                      <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} />
                      <span className="date-actions">
                        <button className="link-btn" onClick={() => saveEdit(s.id)}>Save</button>
                        <button className="link-btn" onClick={() => setEditId(null)}>Cancel</button>
                      </span>
                    </React.Fragment>
                  ) : (
                    <React.Fragment>
                      <span>📅 {fmtDate(s.date)}</span>
                      <span className="date-actions">
                        <button className="link-btn" onClick={() => { setEditId(s.id); setEditDate(s.date); }}>Edit</button>
                        <button className="link-btn danger" onClick={() => del(s.id)}>Delete</button>
                      </span>
                    </React.Fragment>
                  )}
                </li>
              ))}
            </ul>
          }
        </div>
      );
    }

    function ClassFees({ classId, monthlyFee }) {
      const [students, setStudents] = useState([]);   // enrolled students
      const [dates, setDates] = useState([]);          // class sessions
      const [entries, setEntries] = useState({});      // "sessionId_studentId" -> {status, amount, paidOn}
      const [avail, setAvail] = useState([]);
      const [pick, setPick] = useState("");
      const [selected, setSelected] = useState(null);  // which student's date-list is shown
      const [loading, setLoading] = useState(true);

      const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
      const keyOf = (sid, stid) => sid + "_" + stid;
      const entryOf = (sid, stid) => entries[keyOf(sid, stid)] || { status: "PENDING", amount: null, paidOn: null };

      async function load() {
        setLoading(true);
        try {
          const [fs, ss, sp, av] = await Promise.all([
            api.classes.fees(classId), api.classes.sessions(classId),
            api.classes.sessionPayments(classId), api.classes.available(classId),
          ]);
          setStudents(fs); setDates(ss); setAvail(av); setPick("");
          const map = {};
          sp.forEach(p => { map[keyOf(p.sessionId, p.studentId)] = { status: p.status, amount: p.amount, paidOn: p.paidOn }; });
          setEntries(map);
          setSelected(prev => (prev && fs.some(f => f.studentId === prev)) ? prev : (fs[0] ? fs[0].studentId : null));
        } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, [classId]);

      // Persist an entry (optimistic; reload on error).
      async function save(sessionId, studentId, entry) {
        setEntries(m => ({ ...m, [keyOf(sessionId, studentId)]: entry }));
        try { await api.classes.setSessionPayment(classId, sessionId, studentId, entry.status, entry.amount, entry.paidOn); }
        catch (e) { alert(e.message); load(); }
      }
      // Changing the status: marking PAID pre-fills the monthly fee + today's date.
      function changeStatus(sessionId, studentId, status) {
        const prev = entryOf(sessionId, studentId);
        const entry = (status === "PAID")
          ? { status, amount: prev.amount != null ? prev.amount : (monthlyFee ?? null), paidOn: prev.paidOn || todayISO() }
          : { status, amount: null, paidOn: null };
        save(sessionId, studentId, entry);
      }
      async function addStudent(e) {
        e.preventDefault();
        if (!pick) return;
        try { await api.classes.enroll(classId, Number(pick)); load(); } catch (e) { alert(e.message); }
      }
      async function remove(studentId, name) {
        if (!confirm("Remove " + name + " from this class?")) return;
        try { await api.classes.unenroll(classId, studentId); load(); } catch (e) { alert(e.message); }
      }

      const current = students.find(s => s.studentId === selected);

      // Payment log for the selected student — most recently received first.
      const history = dates
        .map(d => ({ date: d.date, ...entryOf(d.id, selected) }))
        .filter(x => x.status === "PAID" && x.paidOn)
        .sort((a, b) => (a.paidOn < b.paidOn ? 1 : -1));
      const totalReceived = history.reduce((n, h) => n + (h.amount || 0), 0);

      return (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Student Fees
            <span className="muted" style={{ fontWeight: 400, fontSize: "0.8rem" }}> · {money(monthlyFee)}/mo · status per date</span>
          </h3>
          <form onSubmit={addStudent} className="form-inline" style={{ marginBottom: 12 }}>
            <select value={pick} onChange={e => setPick(e.target.value)}>
              <option value="">{avail.length ? "Select a student to add…" : "No more students to add"}</option>
              {avail.map(s => <option key={s.id} value={s.id}>{s.name}{s.grade ? " · Grade " + s.grade : ""}</option>)}
            </select>
            <button className="btn-inline" disabled={!pick}>+ Add student</button>
          </form>
          {loading ? <p className="muted">Loading…</p> :
            students.length === 0 ? <p className="muted">No students added yet — use the dropdown above to add students to this class.</p> :
            <div>
              <div className="stu-bars">
                {students.map(s => {
                  const pend = dates.filter(d => isDue(d) && entryOf(d.id, s.studentId).status === "PENDING").length;
                  return (
                    <button key={s.studentId} type="button"
                      className={"stu-bar" + (selected === s.studentId ? " on" : "")}
                      onClick={() => setSelected(s.studentId)}>
                      <span className="stu-name">{s.studentName}</span>
                      {dates.length > 0 && <span className={"stu-pend" + (pend ? " has" : "")}>{pend ? pend + " pending" : "All clear"}</span>}
                    </button>
                  );
                })}
              </div>
              {current && <div style={{ textAlign: "right", marginBottom: 8 }}>
                <button className="link-btn danger" onClick={() => remove(current.studentId, current.studentName)}>Remove {current.studentName} from class</button>
              </div>}
              {dates.length === 0 ? <p className="muted">Add class dates on the left to record day-wise fees.</p> :
                <div className="table-wrap">
                  <table className="table fee-table">
                    <thead><tr><th>Date</th><th>Payment Status</th><th>Amount</th><th>Received on</th></tr></thead>
                    <tbody>
                      {dates.map(d => {
                        const e = entryOf(d.id, selected);
                        const paid = e.status === "PAID";
                        return (
                          <tr key={d.id}>
                            <td>{fmtDate(d.date)}</td>
                            <td>
                              <select className={"fee-badge fee-" + e.status.toLowerCase()}
                                value={e.status} onChange={ev => changeStatus(d.id, selected, ev.target.value)}>
                                {FEE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                              </select>
                            </td>
                            <td>{paid
                              ? <input type="number" className="pay-amt" min="0" placeholder={monthlyFee || "0"}
                                  value={e.amount ?? ""}
                                  onChange={ev => setEntries(m => ({ ...m, [keyOf(d.id, selected)]: { ...e, amount: ev.target.value === "" ? null : Number(ev.target.value) } }))}
                                  onBlur={ev => save(d.id, selected, { status: "PAID", amount: ev.target.value === "" ? null : Number(ev.target.value), paidOn: e.paidOn })} />
                              : <span className="muted">—</span>}</td>
                            <td>{paid
                              ? <input type="date" className="pay-date" value={e.paidOn || ""}
                                  onChange={ev => save(d.id, selected, { status: "PAID", amount: e.amount, paidOn: ev.target.value || null })} />
                              : <span className="muted">—</span>}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              }
              {history.length > 0 && (
                <div className="pay-history">
                  <div className="row-between">
                    <h4 style={{ margin: "0 0 6px" }}>Payment history — {current && current.studentName}</h4>
                    <span className="muted">Total received: {money(totalReceived)}</span>
                  </div>
                  <ul className="file-list" style={{ margin: 0 }}>
                    {history.map((h, i) => (
                      <li key={i}>
                        <span>💰 Received <b>{fmtDate(h.paidOn)}</b> <span className="muted">· {money(h.amount)}</span></span>
                        <span className="muted">for class on {fmtDate(h.date)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          }
        </div>
      );
    }

    // ============================================================
    //  Student dashboard
    // ============================================================

    /** Student: Kung Fu mini-game. 20 fights; after each win an MCQ must be answered correctly to unlock the next level. */
    function KungFuGame() {
      const canvasRef = useRef(null);
      const engine = useRef(null);
      const [phase, setPhase] = useState("menu");     // menu | playing | question | lost | victory
      const [level, setLevel] = useState(1);
      const [q, setQ] = useState(null);
      const [used, setUsed] = useState([]);
      const [msg, setMsg] = useState("");
      const [busy, setBusy] = useState(false);
      const levelRef = useRef(1);

      useEffect(() => {
        if (!window.KungFu) return;
        engine.current = window.KungFu.create(canvasRef.current, {
          onWin: (n) => loadQuestion(n, []),
          onLose: () => setPhase("lost"),
        });
        return () => { engine.current && engine.current.stop(); };
      }, []);

      async function loadQuestion(n, usedIds) {
        try {
          const tier = Math.min(4, Math.ceil(n / 5));
          const next = await api.game.question(tier, usedIds);
          setQ(next); setUsed(usedIds.concat(next.id)); setPhase("question");
        } catch (e) { alert(e.message); setPhase("menu"); }
      }
      function fight(n) {
        levelRef.current = n; setLevel(n); setMsg(""); setQ(null); setPhase("playing");
        engine.current.startLevel(n);
      }
      async function choose(i) {
        if (busy) return;
        setBusy(true);
        try {
          const r = await api.game.answer(q.id, i);
          if (r.correct) {
            const n = levelRef.current;
            if (n >= 20) { setPhase("victory"); engine.current.celebrate(); }
            else fight(n + 1);
          } else {
            setMsg("Not quite — try this one!");
            await loadQuestion(levelRef.current, used);
          }
        } catch (e) { alert(e.message); }
        finally { setBusy(false); }
      }
      const press = (k, down) => (e) => { e.preventDefault(); engine.current && engine.current.press(k, down); };
      const btn = (k, label, cls) => (
        <button type="button" className={"kf-btn " + (cls || "")} onPointerDown={press(k, true)} onPointerUp={press(k, false)}
          onPointerLeave={press(k, false)} onPointerCancel={press(k, false)} onContextMenu={e => e.preventDefault()}>{label}</button>
      );
      const tier = ["Easy", "Medium", "Hard", "Expert"][Math.min(3, Math.ceil(level / 5) - 1)];

      return (
        <div className="card kf-card">
          <div className="kf-head">
            <h3 style={{ margin: 0 }}>🥋 Kung Fu Challenge</h3>
            <span className="muted">Win the fight, then answer the question to unlock the next of 20 levels</span>
          </div>
          <div className="kf-layout">
          <div className="kf-stage">
            <canvas ref={canvasRef} className="kf-canvas" />
            {phase === "menu" && (
              <div className="kf-overlay">
                <div className="kf-panel">
                  <div className="kf-big">🥋</div>
                  <h2 style={{ margin: "0 0 6px" }}>Kung Fu Challenge</h2>
                  <p className="muted" style={{ margin: "0 0 12px" }}>20 levels · beat the fighter · answer the ICT question to move on</p>
                  <p className="kf-keys"><b>← →</b> move &nbsp; <b>↑ / Space</b> jump &nbsp; <b>J</b> punch &nbsp; <b>K</b> kick &nbsp; <b>L</b> block</p>
                  <button className="btn-inline kf-go" onClick={() => fight(1)} disabled={!window.KungFu}>Start Level 1</button>
                </div>
              </div>
            )}
            {phase === "lost" && (
              <div className="kf-overlay">
                <div className="kf-panel">
                  <div className="kf-big">💥</div>
                  <h2 style={{ margin: "0 0 6px" }}>You were defeated</h2>
                  <p className="muted">Tip: jump over attacks, block with L, and hit when the enemy's swing ends.</p>
                  <button className="btn-inline kf-go" onClick={() => fight(level)}>Try Level {level} again</button>
                </div>
              </div>
            )}
            {phase === "victory" && (
              <div className="kf-overlay">
                <div className="kf-panel">
                  <div className="kf-big">🏆</div>
                  <h2 style={{ margin: "0 0 6px" }}>Grand Master!</h2>
                  <p className="muted">You cleared all 20 levels and answered every question. Amazing!</p>
                  <button className="btn-inline kf-go" onClick={() => fight(1)}>Play again</button>
                </div>
              </div>
            )}
            {phase === "question" && q && (
              <div className="kf-overlay">
                <div className="kf-panel kf-q">
                  <div className="kf-badge">Level {level} cleared! 🎉 · {tier}</div>
                  <h3 style={{ margin: "8px 0 12px" }}>Answer correctly to unlock Level {level + 1}</h3>
                  {msg && <div className="kf-wrong">{msg}</div>}
                  <p className="kf-qtext">{q.question}</p>
                  <div className="kf-options">
                    {q.options.map((o, i) => (
                      <button key={i} className={"kf-opt kf-opt" + i} disabled={busy} onClick={() => choose(i)}>
                        <b>{"ABCD"[i]}</b> {o}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          <aside className="kf-help">
            <h4>🎮 Controls</h4>
            <ul>
              <li><span className="kf-keys2"><kbd>←</kbd><kbd>→</kbd></span> Move</li>
              <li><span className="kf-keys2"><kbd>↑</kbd> / <kbd>Space</kbd></span> Jump (dodges hits)</li>
              <li><span className="kf-keys2"><kbd>J</kbd></span> Punch (fast)</li>
              <li><span className="kf-keys2"><kbd>K</kbd></span> Kick (strong)</li>
              <li><span className="kf-keys2"><kbd>L</kbd></span> Block (takes less damage)</li>
            </ul>
            <h4>💡 Tips</h4>
            <ul className="kf-tips">
              <li>A yellow <b>!</b> means the enemy is about to strike.</li>
              <li>Win the fight, then answer the question to unlock the next level.</li>
            </ul>
          </aside>
          </div>
          <div className="kf-touch">
            <div className="kf-pad">{btn("left", "◀")}{btn("right", "▶")}{btn("jump", "⤒", "kf-jump")}</div>
            <div className="kf-pad">{btn("block", "🛡", "kf-block")}{btn("punch", "👊", "kf-punch")}{btn("kick", "🦵", "kf-kick")}</div>
          </div>
        </div>
      );
    }

    /** Animated study-buddy robot. state: "idle" (floats, blinks, waves) | "think" (looks around) | "talk" (mouth moves). */
    function Mascot({ size = 64, state = "idle" }) {
      return (
        <svg className={"mascot ms-" + state} width={size} height={size * 1.08} viewBox="0 0 120 130" role="img" aria-label="Study buddy robot">
          <defs>
            <linearGradient id="msHead" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#818cf8" /><stop offset="1" stopColor="#4f46e5" /></linearGradient>
          </defs>
          <g className="ms-body">
            <line x1="60" y1="24" x2="60" y2="12" stroke="#a5b4fc" strokeWidth="4" strokeLinecap="round" />
            <circle className="ms-ant" cx="60" cy="9" r="6" fill="#fbbf24" />
            <rect x="34" y="88" width="52" height="30" rx="12" fill="#4338ca" />
            <circle cx="60" cy="103" r="6" fill="#fbbf24" opacity="0.9" />
            <rect x="24" y="92" width="10" height="22" rx="5" fill="#6366f1" />
            <g className="ms-arm"><rect x="86" y="92" width="10" height="22" rx="5" fill="#6366f1" /></g>
            <circle cx="18" cy="55" r="7" fill="#a5b4fc" /><circle cx="102" cy="55" r="7" fill="#a5b4fc" />
            <rect x="20" y="24" width="80" height="64" rx="24" fill="url(#msHead)" />
            <rect x="30" y="35" width="60" height="40" rx="17" fill="#0f172a" />
            <g className="ms-eyes">
              <ellipse className="ms-eye" cx="47" cy="53" rx="6" ry="8" fill="#67e8f9" />
              <ellipse className="ms-eye" cx="73" cy="53" rx="6" ry="8" fill="#67e8f9" />
            </g>
            <circle cx="38" cy="66" r="4" fill="#f9a8d4" opacity="0.55" /><circle cx="82" cy="66" r="4" fill="#f9a8d4" opacity="0.55" />
            <ellipse className="ms-mouth" cx="60" cy="67" rx="8" ry="2.6" fill="#67e8f9" />
          </g>
        </svg>
      );
    }

    /** "Quiz me": the AI writes 5 MCQs for a syllabus unit; played in the browser, nothing is saved. */
    function AiQuiz({ info, setInfo, setBot }) {
      const [unit, setUnit] = useState("");
      const [qs, setQs] = useState(null);
      const [idx, setIdx] = useState(0);
      const [picked, setPicked] = useState(null);
      const [wrong, setWrong] = useState([]);
      const [busy, setBusy] = useState(false);
      const [err, setErr] = useState("");
      const units = (info && info.units) || [];
      const done = qs && idx >= qs.length;
      useEffect(() => { setBot(busy ? "think" : done && wrong.length <= 1 ? "talk" : "idle"); }, [busy, done]);
      async function start(u) {
        const topic = u || unit;
        if (!topic || busy) return;
        setBusy(true); setErr("");
        try {
          const r = await api.ai.quiz(topic);
          setUnit(topic); setQs(r.questions); setIdx(0); setPicked(null); setWrong([]);
          setInfo(i => Object.assign({}, i, { remaining: r.remaining }));
        } catch (ex) { setErr(ex.message); }
        finally { setBusy(false); }
      }
      function choose(i) {
        if (picked !== null) return;
        setPicked(i);
        if (i !== qs[idx].answer) setWrong(w => w.concat({ q: qs[idx], mine: i }));
      }
      function next() { setPicked(null); setIdx(idx + 1); }
      function reset() { setQs(null); setErr(""); }
      const noLeft = info && info.enabled && info.remaining <= 0;

      if (!qs) return (
        <div className="aic-body">
          <div className="aic-welcome">
            <h3>📝 Quiz me</h3>
            <p>Pick a unit and I'll make a 5-question quiz. Each quiz uses 1 of your daily AI questions.</p>
            <div className="aiq-pick">
              <select value={unit} onChange={e => setUnit(e.target.value)} disabled={busy}>
                <option value="">Choose a unit…</option>
                {units.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
              <button className="btn-inline" disabled={!unit || busy || noLeft} onClick={() => start()}>{busy ? "Making your quiz…" : "Start quiz"}</button>
            </div>
            {noLeft && <div className="aic-err">You have used all your AI questions for today.</div>}
            {err && <div className="aic-err">{err}</div>}
          </div>
        </div>
      );

      if (done) {
        const score = qs.length - wrong.length;
        const msg = score === qs.length ? "Perfect! 🏆" : score >= 3 ? "Great job! 🎉" : "Keep practising 💪";
        return (
          <div className="aic-body">
            <div className="aiq-result">
              <div className={"aiq-ring" + (score >= 3 ? " good" : "")}><b>{score}</b>/{qs.length}</div>
              <h3>{msg}</h3>
              <p className="aiq-unit">{unit}</p>
              {wrong.length > 0 && <div className="aiq-review">
                <h4>Review your mistakes</h4>
                {wrong.map((w, i) => (
                  <div key={i} className="aiq-card">
                    <p className="aiq-q">{w.q.question}</p>
                    <p className="aiq-bad">✗ Your answer: {w.q.options[w.mine]}</p>
                    <p className="aiq-ok">✓ Correct: {w.q.options[w.q.answer]}</p>
                    <p className="aiq-exp">{w.q.explanation}</p>
                  </div>
                ))}
              </div>}
              {err && <div className="aic-err">{err}</div>}
              <div className="aiq-actions">
                <button className="btn-inline" disabled={busy || noLeft} onClick={() => start(unit)}>{busy ? "Making…" : "Another quiz on this unit"}</button>
                <button className="btn-inline aiq-sec" onClick={reset}>Pick another unit</button>
              </div>
            </div>
          </div>
        );
      }

      const q = qs[idx];
      return (
        <div className="aic-body">
          <div className="aiq-top"><span>{unit}</span><span>Question {idx + 1} of {qs.length}</span></div>
          <div className="aiq-bar"><i style={{ width: ((idx + (picked !== null ? 1 : 0)) / qs.length * 100) + "%" }} /></div>
          <p className="aiq-qtext">{q.question}</p>
          <div className="aiq-opts">
            {q.options.map((o, i) => {
              const cls = picked === null ? "" : i === q.answer ? " ok" : i === picked ? " bad" : " dim";
              return <button key={i} className={"aiq-opt" + cls} disabled={picked !== null} onClick={() => choose(i)}><b>{"ABCD"[i]}</b><span>{o}</span></button>;
            })}
          </div>
          {picked !== null && (
            <div className={"aiq-fb " + (picked === q.answer ? "ok" : "bad")}>
              <b>{picked === q.answer ? "Correct! ✅" : "Not quite ❌"}</b> {q.explanation}
              <button className="btn-inline" onClick={next}>{idx + 1 < qs.length ? "Next ➜" : "See results"}</button>
            </div>
          )}
        </div>
      );
    }

    /** Student: AI study helper chat. Nothing is saved: the chat exists only in this open tab,
     *  is wiped when you leave the tab / log out / press New chat, and auto-clears after 10 idle minutes. */
    function AiHelper() {
      const [msgs, setMsgs] = useState([]);
      const [text, setText] = useState("");
      const [busy, setBusy] = useState(false);
      const [info, setInfo] = useState(null);
      const [err, setErr] = useState("");
      const [talking, setTalking] = useState(false);
      const chatRef = useRef(null);
      const idleRef = useRef(null);
      const IDLE_MS = 10 * 60 * 1000;
      const tips = ["What is the difference between RAM and ROM?", "Explain binary to decimal", "What is a database?", "ෆයර්වෝල් එකක් කියන්නේ මොකක්ද?"];
      useEffect(() => { api.ai.status().then(setInfo).catch(() => setInfo({ enabled: false, remaining: 0 })); }, []);
      useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [msgs, busy]);
      // auto-delete the conversation after a quiet period (and always on unmount)
      useEffect(() => {
        clearTimeout(idleRef.current);
        if (msgs.length) idleRef.current = setTimeout(() => { setMsgs([]); setErr(""); }, IDLE_MS);
        return () => clearTimeout(idleRef.current);
      }, [msgs]);
      function newChat() { setMsgs([]); setText(""); setErr(""); }

      async function ask(q) {
        q = q.trim();
        if (!q || busy) return;
        const next = msgs.concat({ role: "user", content: q });
        setMsgs(next); setText(""); setErr(""); setBusy(true);
        try {
          const r = await api.ai.ask(next);
          setMsgs(next.concat({ role: "assistant", content: r.answer }));
          setInfo(i => Object.assign({}, i, { remaining: r.remaining }));
          setTalking(true); setTimeout(() => setTalking(false), Math.min(6000, 1500 + r.answer.length * 18));
        } catch (ex) { setErr(ex.message); }
        finally { setBusy(false); }
      }
      function onKey(e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }
      const off = info && !info.enabled;
      const left = info && info.enabled ? info.remaining : null;
      return (
        <div className="aic">
          <div className="aic-head">
            <Mascot size={44} state={busy ? "think" : talking ? "talk" : "idle"} />
            <div className="aic-title"><b>ICT Study Buddy</b><span><i className={"aic-dot" + (off ? " off" : "")} />{off ? "Not set up" : busy ? "Thinking…" : "Online"}</span></div>
            {left !== null && <span className="aic-left" title="Questions left today">{left} left today</span>}
            <button type="button" className="aic-new" onClick={newChat} disabled={!msgs.length} title="Delete this chat">🗑 New chat</button>
          </div>
          <div className="aic-body" ref={chatRef}>
            {msgs.length === 0 && !off && (
              <div className="aic-welcome">
                <Mascot size={92} state="idle" />
                <h3>Hi! How can I help you study?</h3>
                <p>Ask about your O/L ICT lessons — in English or Sinhala.</p>
                <div className="aic-chips">{tips.map(t => <button key={t} type="button" className="aic-chip" onClick={() => ask(t)}>{t}</button>)}</div>
              </div>
            )}
            {off && <div className="aic-welcome"><p>The AI helper is not set up yet. Please ask your teacher.</p></div>}
            {msgs.map((m, i) => (
              <div key={i} className={"aic-row aic-" + m.role}>
                {m.role === "assistant" && <span className="aic-av">🤖</span>}
                <div className="aic-bubble">{m.content}</div>
              </div>
            ))}
            {busy && <div className="aic-row aic-assistant"><span className="aic-av">🤖</span><div className="aic-bubble aic-typing"><i /><i /><i /></div></div>}
          </div>
          {err && <div className="aic-err">{err}</div>}
          <form className="aic-form" onSubmit={e => { e.preventDefault(); ask(text); }}>
            <textarea rows={1} value={text} maxLength={500} onChange={e => setText(e.target.value)} onKeyDown={onKey} placeholder="Type your question… (Enter to send)" disabled={off} />
            <button className="aic-send" disabled={busy || off || !text.trim()} aria-label="Send">➤</button>
          </form>
          <p className="aic-note">🔒 Chats are never saved — they're deleted when you leave this tab or after 10 idle minutes. AI can make mistakes; check with your teacher.</p>
        </div>
      );
    }

    /** Student tab: "Quiz me" (separate from the chat). */
    function QuizPage() {
      const [info, setInfo] = useState(null);
      const [bot, setBot] = useState("idle");
      useEffect(() => { api.ai.status().then(setInfo).catch(() => setInfo({ enabled: false, remaining: 0 })); }, []);
      const off = info && !info.enabled;
      return (
        <div className="aic">
          <div className="aic-head">
            <Mascot size={44} state={bot} />
            <div className="aic-title"><b>Quiz me</b><span><i className={"aic-dot" + (off ? " off" : "")} />{off ? "Not set up" : "5 questions · pick a unit"}</span></div>
            {info && info.enabled && <span className="aic-left" title="Questions left today">{info.remaining} left today</span>}
          </div>
          {off ? <div className="aic-body"><div className="aic-welcome"><p>The AI helper is not set up yet. Please ask your teacher.</p></div></div>
               : <AiQuiz info={info} setInfo={setInfo} setBot={setBot} />}
          <p className="aic-note">🔒 Quizzes are never saved. Each quiz uses 1 of your daily AI questions. AI can make mistakes; check with your teacher.</p>
        </div>
      );
    }

    function StudentHome({ user }) {
      const [tab, setTab] = useState("notes");
      const [pendingDays, setPendingDays] = useState(0);
      const [showPay, setShowPay] = useState(false);
      const tabs = [["notes", "Notes"], ["papers", "Papers"], ["assignments", "Assignments"], ["progress", "My Progress"], ["fees", "My Fees"], ["ai", "Ask AI 🤖"], ["quiz", "Quiz me 📝"], ["kungfu", "Kung Fu 🥋"]];

      // On login, check for pending fee days and pop a reminder.
      useEffect(() => {
        (async () => {
          try {
            const cls = await api.myFees();
            const pending = cls.reduce((n, c) => n + c.days.filter(d => d.status === "PENDING" && isDue(d)).length, 0);
            // Only nag once it piles up: 4+ pending days.
            if (pending >= 4) { setPendingDays(pending); setShowPay(true); }
          } catch (e) { /* reminder is best-effort */ }
        })();
      }, []);

      return (
        <div>
          {showPay && (
            <div className="modal-overlay" onClick={() => setShowPay(false)}>
              <div className="modal-card" onClick={e => e.stopPropagation()}>
                <div className="modal-icon">🔴</div>
                <h3 style={{ margin: "0 0 6px" }}>Payment reminder</h3>
                <p className="muted" style={{ marginTop: 0 }}>
                  You have <b>{pendingDays}</b> pending payment {pendingDays === 1 ? "day" : "days"}.
                </p>
                <div className="modal-actions">
                  <button className="link-btn" onClick={() => setShowPay(false)}>Dismiss</button>
                  <button className="btn-inline" onClick={() => { setShowPay(false); setTab("fees"); }}>View my fees</button>
                </div>
              </div>
            </div>
          )}
          <div className="tabs">
            {tabs.map(([k, l]) => (
              <button key={k} className={"tab" + (tab === k ? " active" : "")} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          {tab === "notes" && <StudentNotes />}
          {tab === "papers" && <StudentPapers />}
          {tab === "assignments" && <StudentAssignments />}
          {tab === "progress" && <StudentProgress />}
          {tab === "fees" && <StudentFees />}
          {tab === "ai" && <AiHelper />}
          {tab === "quiz" && <QuizPage />}
          {tab === "kungfu" && <KungFuGame />}
          {tab !== "ai" && (
            <button className="mascot-fab" onClick={() => setTab("ai")} title="Ask the ICT helper" aria-label="Ask the ICT helper">
              <span className="mascot-bubble">Need help? Ask me! 💬</span>
              <Mascot size={62} />
            </button>
          )}
        </div>
      );
    }


    // ============================================================
    //  Student: class ranking + week-by-week improvement
    // ============================================================
    function TrendChart({ weeks }) {
      const W = 960, H = 250, L = 38, R = 34, T = 14, B = 30;
      const iw = W - L - R, ih = H - T - B;
      const x = i => L + (weeks.length === 1 ? iw / 2 : (i * iw) / (weeks.length - 1));
      const y = v => T + (1 - v / 100) * ih;
      // consecutive non-null points form one line; a week with no marks leaves a gap
      const runs = (key) => {
        const out = []; let cur = [];
        weeks.forEach((w, i) => {
          if (w[key] == null) { if (cur.length) out.push(cur); cur = []; }
          else cur.push([x(i), y(w[key])]);
        });
        if (cur.length) out.push(cur);
        return out;
      };
      const path = pts => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
      return (
        <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label="Average marks per week">
          {[0, 25, 50, 75, 100].map(v => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="tc-grid" />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" className="tc-label">{v}</text>
            </g>
          ))}
          {runs("cohort").map((r, i) => <path key={"c" + i} d={path(r)} className="tc-class" />)}
          {runs("mine").map((r, i) => <path key={"m" + i} d={path(r)} className="tc-mine" />)}
          {weeks.map((w, i) => w.mine != null && (
            <circle key={"d" + i} cx={x(i)} cy={y(w.mine)} r="5" className="tc-dot"><title>{w.label}: {w.mine}%</title></circle>
          ))}
          {weeks.map((w, i) => <text key={"l" + i} x={x(i)} y={H - 8} textAnchor="middle" className="tc-label">{w.label}</text>)}
        </svg>
      );
    }

    function StudentProgress() {
      const [p, setP] = useState(null);
      const [err, setErr] = useState("");
      useEffect(() => { api.progress.me().then(setP).catch(e => setErr(e.message)); }, []);
      if (err) return <p className="message">⚠ {err}</p>;
      if (!p) return <p className="muted">Loading…</p>;

      const delta = p.monthAverage != null && p.prevMonthAverage != null
        ? Math.round((p.monthAverage - p.prevMonthAverage) * 10) / 10 : null;
      const vsClass = p.average != null && p.cohortAverage != null
        ? Math.round((p.average - p.cohortAverage) * 10) / 10 : null;
      const sign = n => (n > 0 ? "+" : "") + n;
      const medal = r => (r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : r);
      const hasWeeks = p.weeks.some(w => w.mine != null);

      return (
        <div>
          <section className="pg-hero">
            {p.hasData ? (
              <>
                <div className="pg-rank">
                  <span className="pg-eyebrow">Your class rank</span>
                  <b>#{p.rank}</b>
                  <span>of {p.rankedCount} {p.rankedCount === 1 ? "student" : "students"} in Grade {p.grade}</span>
                  <em className="pg-chip">{p.rank === 1 ? "🏆 You're leading the class!" : "Top " + p.topPercent + "%"}</em>
                </div>
                <div className="pg-stats">
                  <div>
                    <span>My average</span>
                    <b>{p.average}%</b>
                    <small>{p.gradedCount} marked {p.gradedCount === 1 ? "assignment" : "assignments"}</small>
                  </div>
                  <div>
                    <span>Class average</span>
                    <b>{p.cohortAverage}%</b>
                    <small>{vsClass === 0 ? "Right on the average" : vsClass > 0 ? "You're " + vsClass + " points above" : "You're " + Math.abs(vsClass) + " points below"}</small>
                  </div>
                  <div>
                    <span>This month vs last</span>
                    <b className={delta == null ? "" : delta >= 0 ? "pg-up" : "pg-down"}>
                      {delta == null ? "—" : (delta > 0 ? "▲ " : delta < 0 ? "▼ " : "") + sign(delta) + "%"}
                    </b>
                    <small>{delta == null ? (p.monthAverage == null ? "No marks yet this month" : "Needs a month of history") : "Month average " + p.monthAverage + "%"}</small>
                  </div>
                </div>
              </>
            ) : (
              <div className="pg-empty">
                <b>🏁 Your ranking starts with your first marked assignment</b>
                <span>Submit an assignment — once it's marked, you'll see where you stand in Grade {p.grade} and how you improve week by week.</span>
              </div>
            )}
          </section>

          <div className="card">
            <div className="row-between">
              <h3 style={{ margin: 0 }}>📈 Week by week</h3>
              <div className="pg-legend"><i className="lg-mine" /> Me <i className="lg-class" /> Class average</div>
            </div>
            {hasWeeks ? <div className="pg-chart"><TrendChart weeks={p.weeks} /></div>
              : <p className="muted">Your weekly line appears once you have marked assignments. Weeks without marks are left blank.</p>}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>🏅 Class leaderboard</h3>
            {p.leaderboard.length === 0 ? <p className="muted">No marked assignments in your grade yet.</p> : (
              <ol className="lb-list">
                {p.leaderboard.map(r => (
                  <li key={r.rank + r.name + r.me} className={"lb-row" + (r.me ? " me" : "")}>
                    <span className="lb-pos">{medal(r.rank)}</span>
                    <span className="lb-name">{r.me ? "You" : r.name}{r.me && <em className="lb-you">me</em>}</span>
                    <div className="lb-bar"><div className="lb-fill" style={{ width: Math.min(100, r.average) + "%" }} /></div>
                    <b className="lb-score">{r.average}%</b>
                  </li>
                ))}
              </ol>
            )}
            <p className="muted" style={{ fontSize: "0.8rem", marginBottom: 0 }}>
              Ranked by average assignment marks in your grade. Classmates' names are shortened.
            </p>
          </div>
        </div>
      );
    }

    // ============================================================
    //  Teacher: month-end parent summaries (sent via WhatsApp)
    // ============================================================
    const monthStr = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const monthLabel = m => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1)
      .toLocaleString("en", { month: "long", year: "numeric" });

    const shiftMonth = (m, n) => monthStr(new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1));
    /** Current month and the 35 before it (plus the selected one if it is older), newest first. */
    const monthOptions = (selected) => {
      const now = monthStr(new Date());
      const list = Array.from({ length: 36 }, (_, i) => shiftMonth(now, -i));
      return list.includes(selected) ? list : [...list, selected].sort().reverse();
    };

    function ParentSummariesPanel({ goStudents }) {
      const [month, setMonth] = useState(monthStr(new Date()));
      const [rows, setRows] = useState([]);
      const [loading, setLoading] = useState(true);
      const [err, setErr] = useState("");
      const [lang, setLang] = useState("en");
      const [open, setOpen] = useState(null);
      const [copied, setCopied] = useState(null);
      const sentKey = "lms_parent_sent_" + month;
      const [sent, setSent] = useState([]);

      useEffect(() => {
        try { setSent(JSON.parse(localStorage.getItem(sentKey) || "[]")); } catch (e) { setSent([]); }
      }, [month]);
      useEffect(() => {
        let alive = true;
        setLoading(true); setErr("");
        api.parentSummaries.list(month)
          .then(r => { if (alive) setRows(r); })
          .catch(e => { if (alive) setErr(e.message); })
          .finally(() => { if (alive) setLoading(false); });
        return () => { alive = false; };
      }, [month]);

      const text = r => (lang === "si" ? r.messageSi : r.messageEn);
      function markSent(id) {
        const next = sent.includes(id) ? sent : [...sent, id];
        setSent(next);
        try { localStorage.setItem(sentKey, JSON.stringify(next)); } catch (e) { /* tick is a convenience only */ }
      }
      function send(r) {
        if (!r.whatsappNumber) return;
        window.open("https://wa.me/" + r.whatsappNumber + "?text=" + encodeURIComponent(text(r)), "_blank", "noopener");
        markSent(r.studentId);
      }
      async function copy(r) {
        try { await navigator.clipboard.writeText(text(r)); setCopied(r.studentId); setTimeout(() => setCopied(null), 1500); }
        catch (e) { alert("Couldn't copy — open the preview and copy it manually."); }
      }
      const reachable = rows.filter(r => r.whatsappNumber);
      const next = reachable.find(r => !sent.includes(r.studentId));
      const noPhone = rows.length - reachable.length;
      const sentCount = rows.filter(r => sent.includes(r.studentId)).length;

      return (
        <div>
          <div className="card">
            <div className="row-between">
              <div>
                <h3 style={{ margin: 0 }}>📨 Parent summaries</h3>
                <p className="muted" style={{ margin: "4px 0 0" }}>A short progress report for each student, ready to send to their parent on WhatsApp.</p>
              </div>
              <div className="ps-controls">
                <div className="ps-month">
                  <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
                  <select value={month} onChange={e => setMonth(e.target.value)} aria-label="Month">
                    {monthOptions(month).map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
                  </select>
                  <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= monthStr(new Date())}>›</button>
                </div>
                <div className="ps-lang" role="tablist">
                  <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>English</button>
                  <button className={lang === "si" ? "on" : ""} onClick={() => setLang("si")}>සිංහල</button>
                </div>
              </div>
            </div>
            {!loading && rows.length > 0 && (
              <div className="ps-bar">
                <span><b>{rows.length}</b> students</span>
                <span><b>{sentCount}</b> sent</span>
                {noPhone > 0 && <span className="ps-warn"><b>{noPhone}</b> without a parent number</span>}
                <button className="btn-inline" disabled={!next} onClick={() => next && send(next)}>
                  {next ? "Send next → " + next.name : "All sent ✓"}
                </button>
              </div>
            )}
          </div>

          {err && <p className="message">⚠ {err}</p>}
          {loading ? <p className="muted">Loading…</p> : rows.length === 0 ? (
            <div className="card"><p className="muted" style={{ margin: 0 }}>No students yet.</p></div>
          ) : (
            <div className="ps-list">
              {rows.map(r => {
                const done = sent.includes(r.studentId);
                const delta = r.average != null && r.prevMonthAverage != null ? Math.round((r.average - r.prevMonthAverage) * 10) / 10 : null;
                return (
                  <div key={r.studentId} className={"ps-item" + (done ? " done" : "")}>
                    <div className="ps-head">
                      <div className="ps-who">
                        <b>{r.name}</b>
                        <span className="muted">Grade {r.grade} · {r.parentPhone ? r.parentPhone : "no parent number"}</span>
                      </div>
                      <div className="ps-chips">
                        <span className="ps-chip">📊 {r.average != null ? r.average + "%" : "no marks"}</span>
                        {r.rank != null && <span className="ps-chip">🏅 {r.rank}/{r.rankedCount}</span>}
                        <span className="ps-chip">📝 {r.submitted}{r.assignmentsTotal > 0 ? "/" + r.assignmentsTotal : ""}</span>
                        {delta != null && <span className={"ps-chip " + (delta >= 0 ? "up" : "down")}>{delta >= 0 ? "▲ +" : "▼ "}{delta}%</span>}
                        {r.hasFees && <span className={"ps-chip " + (r.unpaidDays ? "down" : "up")}>💰 {r.unpaidDays ? r.unpaidDays + " unpaid" : "paid"}</span>}
                      </div>
                      <div className="ps-actions">
                        {r.whatsappNumber
                          ? <button className="btn-inline wa" onClick={() => send(r)}>{done ? "✓ Sent · resend" : "Send on WhatsApp"}</button>
                          : <button className="link-btn" onClick={goStudents}>Add parent number →</button>}
                        <button className="link-btn" onClick={() => copy(r)}>{copied === r.studentId ? "Copied ✓" : "Copy"}</button>
                        <button className="link-btn" onClick={() => setOpen(open === r.studentId ? null : r.studentId)}>{open === r.studentId ? "Hide" : "Preview"}</button>
                      </div>
                    </div>
                    {open === r.studentId && <div className="wa-bubble">{text(r)}</div>}
                  </div>
                );
              })}
            </div>
          )}
          <p className="muted" style={{ fontSize: "0.8rem" }}>
            {monthLabel(month)} · Marks are the assignment marks you entered (as percentages). "Sent" ticks are remembered on this device only.
          </p>
        </div>
      );
    }

    /** Read-only day-wise fee view for the logged-in student. */
    function StudentFees() {
      const [classes, setClasses] = useState([]);
      const [loading, setLoading] = useState(true);
      useEffect(() => {
        (async () => {
          try { setClasses(await api.myFees()); } catch (e) { alert(e.message); } finally { setLoading(false); }
        })();
      }, []);

      const FEE_LABELS = Object.fromEntries(FEE_OPTIONS);   // PAID -> "🟢 Paid" etc.

      // Days still marked PENDING across every class the student is in.
      const pendingCount = classes.reduce(
        (n, c) => n + c.days.filter(d => d.status === "PENDING" && isDue(d)).length, 0);

      if (loading) return <p className="muted">Loading…</p>;
      if (classes.length === 0) return <div className="card"><p className="muted" style={{ margin: 0 }}>You are not added to any class yet.</p></div>;
      return (
        <div>
          {pendingCount > 0 && (
            <div className="fee-alert">
              <span>🔴</span>
              <span>You have <b>{pendingCount}</b> pending payment {pendingCount === 1 ? "day" : "days"}.</span>
            </div>
          )}
          {classes.map(c => {
            const paid = c.days.filter(d => d.status === "PAID" || d.status === "WAIVED").length;
            return (
              <div className="card" key={c.classId}>
                <div className="row-between">
                  <h3 style={{ margin: 0 }}>{c.className}
                    <span className="muted" style={{ fontWeight: "normal", fontSize: "0.8em" }}>
                      {" "}· {[c.subject, c.dayOfWeek, money(c.monthlyFee) + "/mo"].filter(Boolean).join(" · ")}
                    </span>
                  </h3>
                  {c.days.length > 0 && <span className="muted">{paid}/{c.days.length} settled</span>}
                </div>
                {c.days.length === 0 ? <p className="muted">No class dates yet.</p> :
                  <div className="table-wrap">
                    <table className="table fee-table">
                      <thead><tr><th>Date</th><th>Payment Status</th></tr></thead>
                      <tbody>
                        {c.days.map((d, i) => (
                          <tr key={i}>
                            <td>{fmtDate(d.date)}</td>
                            <td><span className={"fee-pill fee-" + d.status.toLowerCase()}>{FEE_LABELS[d.status] || d.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                }
              </div>
            );
          })}
        </div>
      );
    }

    function StudentNotes() {
      const [lessons, setLessons] = useState([]);
      const [notes, setNotes] = useState([]);
      const [loading, setLoading] = useState(true);
      const [filterGrade, setFilterGrade] = useState(null); // null = All
      useEffect(() => {
        (async () => {
          try {
            const [ls, ns] = await Promise.all([api.lessons.list(), api.resources.list(null, "NOTE")]);
            setLessons(ls); setNotes(ns);
          } catch (e) { alert(e.message); } finally { setLoading(false); }
        })();
      }, []);
      if (loading) return <p className="muted">Loading…</p>;
      if (lessons.length === 0) return <div className="card"><p className="muted">No lessons yet.</p></div>;
      const grades = [...new Set(lessons.map(l => l.grade))].sort();
      const shown = filterGrade === null ? lessons : lessons.filter(l => l.grade === filterGrade);
      return (
        <div>
          {grades.length > 1 && (
            <div className="grade-tabs">
              <button className={"pill" + (filterGrade === null ? " active" : "")} onClick={() => setFilterGrade(null)}>All</button>
              {grades.map(g => (
                <button key={g} className={"pill" + (filterGrade === g ? " active" : "")} onClick={() => setFilterGrade(g)}>Grade {g}</button>
              ))}
            </div>
          )}
          {shown.map(l => {
            const ln = notes.filter(n => n.lessonId === l.id);
            return (
              <div className="card" key={l.id}>
                <h3>{l.lessonNo ? "Lesson " + l.lessonNo + ": " : ""}{l.title} <span className="muted" style={{ fontWeight: "normal", fontSize: "0.8em" }}>· Grade {l.grade}</span></h3>
                {l.description && <p className="muted">{l.description}</p>}
                {ln.length === 0 ? <p className="muted">No notes yet.</p> :
                  <ul className="file-list">
                    {ln.map(n => (
                      <li key={n.id}>
                        <span>📄 {n.title} <span className="muted">({n.originalName})</span></span>
                        <button className="link-btn" onClick={() => api.downloadFile(api.resources.downloadUrl(n.id), n.originalName)}>Download</button>
                      </li>
                    ))}
                  </ul>
                }
              </div>
            );
          })}
        </div>
      );
    }

    function StudentPapers() {
      const [papers, setPapers] = useState([]);
      const [loading, setLoading] = useState(true);
      useEffect(() => {
        (async () => {
          try { setPapers(await api.resources.list(null, "PAPER")); } catch (e) { alert(e.message); } finally { setLoading(false); }
        })();
      }, []);
      return (
        <div className="card">
          <h3>Papers</h3>
          {loading ? <p className="muted">Loading…</p> :
            papers.length === 0 ? <p className="muted">No papers yet.</p> :
            <ul className="file-list">
              {papers.map(p => (
                <li key={p.id}>
                  <span>📝 {p.title} <span className="muted">· Grade {p.grade} · {p.originalName}</span></span>
                  <button className="link-btn" onClick={() => api.downloadFile(api.resources.downloadUrl(p.id), p.originalName)}>Download</button>
                </li>
              ))}
            </ul>
          }
        </div>
      );
    }

    function StudentAssignments() {
      const [items, setItems] = useState([]);
      const [subs, setSubs] = useState([]);
      const [loading, setLoading] = useState(true);
      async function load() {
        setLoading(true);
        try {
          const [as, ms] = await Promise.all([api.assignments.list(), api.submissions.mine()]);
          setItems(as); setSubs(ms);
        } catch (e) { alert(e.message); } finally { setLoading(false); }
      }
      useEffect(() => { load(); }, []);
      if (loading) return <p className="muted">Loading…</p>;
      if (items.length === 0) return <div className="card"><p className="muted">No assignments yet.</p></div>;
      return (
        <div>
          {items.map(a => (
            <StudentAssignmentItem key={a.id} a={a} sub={subs.find(s => s.assignmentId === a.id)} onChange={load} />
          ))}
        </div>
      );
    }

    function StudentAssignmentItem({ a, sub, onChange }) {
      const [file, setFile] = useState(null);
      const [busy, setBusy] = useState(false);
      const fileRef = useRef();
      async function submit(e) {
        e.preventDefault();
        if (!file) { alert("Choose your answer file first"); return; }
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append("assignmentId", a.id);
          fd.append("file", file);
          await api.submissions.submit(fd);
          setFile(null); if (fileRef.current) fileRef.current.value = "";
          onChange();
        } catch (e) { alert(e.message); } finally { setBusy(false); }
      }
      return (
        <div className="card">
          <div className="row-between">
            <h3 style={{ margin: 0 }}>{a.title} <span className="muted" style={{ fontWeight: "normal", fontSize: "0.8em" }}>· Grade {a.grade}</span></h3>
            {a.dueDate && <span className="muted">Due {a.dueDate}</span>}
          </div>
          {a.description && <p className="muted">{a.description}</p>}
          {a.hasQuestionFile &&
            <button className="link-btn" style={{ marginLeft: 0 }} onClick={() => api.downloadFile(api.assignments.questionUrl(a.id), a.questionOriginalName)}>Download question</button>}
          <hr className="sep" />
          {sub ? (
            <div>
              <p style={{ margin: "6px 0" }}>✅ Submitted: <b>{sub.originalName}</b> <span className="muted">on {new Date(sub.submittedAt).toLocaleString()}</span></p>
              {sub.marks != null ? (
                <div className="graded">
                  <b>Marks: {sub.marks}</b>
                  {sub.feedback && <p style={{ margin: "6px 0 0" }}><span className="muted">Feedback:</span> {sub.feedback}</p>}
                </div>
              ) : <p className="muted">Not marked yet.</p>}
            </div>
          ) : <p className="muted">Not submitted yet.</p>}
          <form onSubmit={submit} className="form-inline" style={{ marginTop: 10 }}>
            <input type="file" ref={fileRef} onChange={e => setFile(e.target.files[0])} />
            <button className="btn-inline" disabled={busy}>{busy ? "Uploading…" : (sub ? "Re-submit" : "Submit answer")}</button>
          </form>
        </div>
      );
    }

    ReactDOM.createRoot(document.getElementById("root")).render(<App />);

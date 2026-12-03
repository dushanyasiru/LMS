/* Compiled from src/main/resources/jsx/app.jsx - run tools/compile-jsx.sh after editing the JSX. */
const {
  useState,
  useEffect,
  useRef
} = React;
const APP_NAME = "Stack ICT Academy";
const CONTACT_PHONE = "0703974113";
const WHATSAPP_NUMBER = "94703974113";
const waLink = text => "https://wa.me/" + WHATSAPP_NUMBER + (text ? "?text=" + encodeURIComponent(text) : "");
const WHATSAPP = waLink("Hi, I'd like to know about the ICT classes.");
const TOKEN_KEY = "lms_token";
const EXAMS_URL = "https://stack-exams-ten.vercel.app/login";
const api = {
  token: () => sessionStorage.getItem(TOKEN_KEY),
  setToken: t => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
  async request(path, opts = {}) {
    const headers = Object.assign({}, opts.headers);
    if (api.token()) headers["Authorization"] = "Bearer " + api.token();
    if (opts.body && !(opts.body instanceof FormData)) headers["Content-Type"] = "application/json";
    const res = await fetch(path, Object.assign({}, opts, {
      headers
    }));
    if (!res.ok) {
      let msg = "Request failed (" + res.status + ")";
      try {
        const j = await res.json();
        if (j.message) msg = j.message;
      } catch (e) {}
      throw new Error(msg);
    }
    const ct = res.headers.get("content-type") || "";
    return ct.includes("application/json") ? res.json() : res;
  },
  async downloadFile(url, filename) {
    const headers = {};
    if (api.token()) headers["Authorization"] = "Bearer " + api.token();
    const res = await fetch(url, {
      headers
    });
    if (!res.ok) {
      alert("Download failed (" + res.status + ")");
      return;
    }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename || "download";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  login: (email, password) => api.request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password
    })
  }),
  me: () => api.request("/api/auth/me"),
  lessons: {
    list: grade => api.request("/api/lessons" + (grade ? "?grade=" + grade : "")),
    create: data => api.request("/api/lessons", {
      method: "POST",
      body: JSON.stringify(data)
    }),
    remove: id => api.request("/api/lessons/" + id, {
      method: "DELETE"
    })
  },
  resources: {
    list: (grade, category) => {
      const p = new URLSearchParams();
      if (grade) p.set("grade", grade);
      if (category) p.set("category", category);
      const qs = p.toString();
      return api.request("/api/resources" + (qs ? "?" + qs : ""));
    },
    upload: formData => api.request("/api/resources", {
      method: "POST",
      body: formData
    }),
    remove: id => api.request("/api/resources/" + id, {
      method: "DELETE"
    }),
    downloadUrl: id => "/api/resources/" + id + "/download"
  },
  assignments: {
    list: grade => api.request("/api/assignments" + (grade ? "?grade=" + grade : "")),
    create: formData => api.request("/api/assignments", {
      method: "POST",
      body: formData
    }),
    remove: id => api.request("/api/assignments/" + id, {
      method: "DELETE"
    }),
    questionUrl: id => "/api/assignments/" + id + "/question"
  },
  students: {
    list: () => api.request("/api/students"),
    create: data => api.request("/api/students", {
      method: "POST",
      body: JSON.stringify(data)
    }),
    update: (id, data) => api.request("/api/students/" + id, {
      method: "PUT",
      body: JSON.stringify(data)
    }),
    remove: id => api.request("/api/students/" + id, {
      method: "DELETE"
    }),
    fees: id => api.request("/api/students/" + id + "/fees"),
    duesTotal: () => api.request("/api/students/dues-total")
  },
  income: {
    monthly: () => api.request("/api/income/monthly")
  },
  registrations: {
    list: () => api.request("/api/registrations"),
    setStatus: (id, status) => api.request("/api/registrations/" + id + "/status", {
      method: "PUT",
      body: JSON.stringify({
        status
      })
    }),
    remove: id => api.request("/api/registrations/" + id, {
      method: "DELETE"
    }),
    approve: id => api.request("/api/registrations/" + id + "/approve", {
      method: "POST"
    }),
    enroll: (id, classId) => api.request("/api/registrations/" + id + "/enroll", {
      method: "POST",
      body: JSON.stringify({
        classId
      })
    }),
    resetPassword: id => api.request("/api/registrations/" + id + "/reset-password", {
      method: "POST"
    })
  },
  teachers: {
    list: () => api.request("/api/teachers"),
    create: data => api.request("/api/teachers", {
      method: "POST",
      body: JSON.stringify(data)
    }),
    update: (id, data) => api.request("/api/teachers/" + id, {
      method: "PUT",
      body: JSON.stringify(data)
    }),
    remove: id => api.request("/api/teachers/" + id, {
      method: "DELETE"
    })
  },
  submissions: {
    mine: () => api.request("/api/submissions/mine"),
    submit: formData => api.request("/api/submissions", {
      method: "POST",
      body: formData
    }),
    forAssignment: assignmentId => api.request("/api/submissions/assignment/" + assignmentId),
    grade: (id, data) => api.request("/api/submissions/" + id + "/grade", {
      method: "POST",
      body: JSON.stringify(data)
    }),
    downloadUrl: id => "/api/submissions/" + id + "/download"
  },
  notifications: {
    list: () => api.request("/api/notifications"),
    unreadCount: () => api.request("/api/notifications/unread-count"),
    markAllRead: () => api.request("/api/notifications/read-all", {
      method: "POST"
    }),
    clearAll: () => api.request("/api/notifications", {
      method: "DELETE"
    })
  },
  classes: {
    list: () => api.request("/api/classes"),
    reorder: classIds => api.request("/api/classes/reorder", {
      method: "PUT",
      body: JSON.stringify({
        classIds
      })
    }),
    create: data => api.request("/api/classes", {
      method: "POST",
      body: JSON.stringify(data)
    }),
    update: (id, data) => api.request("/api/classes/" + id, {
      method: "PUT",
      body: JSON.stringify(data)
    }),
    remove: id => api.request("/api/classes/" + id, {
      method: "DELETE"
    }),
    sessions: id => api.request("/api/classes/" + id + "/sessions"),
    calendar: () => api.request("/api/classes/calendar"),
    addSession: (id, date) => api.request("/api/classes/" + id + "/sessions", {
      method: "POST",
      body: JSON.stringify({
        date
      })
    }),
    editSession: (id, sid, date) => api.request("/api/classes/" + id + "/sessions/" + sid, {
      method: "PUT",
      body: JSON.stringify({
        date
      })
    }),
    deleteSession: (id, sid) => api.request("/api/classes/" + id + "/sessions/" + sid, {
      method: "DELETE"
    }),
    fees: id => api.request("/api/classes/" + id + "/fees"),
    setFee: (id, studentId, status) => api.request("/api/classes/" + id + "/fees/" + studentId, {
      method: "PUT",
      body: JSON.stringify({
        status
      })
    }),
    available: id => api.request("/api/classes/" + id + "/available"),
    enroll: (id, studentId) => api.request("/api/classes/" + id + "/students", {
      method: "POST",
      body: JSON.stringify({
        studentId
      })
    }),
    unenroll: (id, studentId) => api.request("/api/classes/" + id + "/students/" + studentId, {
      method: "DELETE"
    }),
    sessionPayments: id => api.request("/api/classes/" + id + "/session-payments"),
    setSessionPayment: (id, sessionId, studentId, status, amount, paidOn) => api.request("/api/classes/" + id + "/session-payments", {
      method: "PUT",
      body: JSON.stringify({
        sessionId,
        studentId,
        status,
        amount,
        paidOn
      })
    })
  },
  myFees: () => api.request("/api/my-fees"),
  game: {
    question: (tier, exclude) => api.request("/api/game/question?tier=" + tier + "&exclude=" + exclude.join(",")),
    answer: (questionId, choice) => api.request("/api/game/answer", {
      method: "POST",
      body: JSON.stringify({
        questionId,
        choice
      })
    })
  },
  ai: {
    status: () => api.request("/api/ai/status"),
    ask: messages => api.request("/api/ai/ask", {
      method: "POST",
      body: JSON.stringify({
        messages
      })
    }),
    quiz: unit => api.request("/api/ai/quiz", {
      method: "POST",
      body: JSON.stringify({
        unit
      })
    })
  },
  progress: {
    me: () => api.request("/api/progress/me")
  },
  parentSummaries: {
    list: month => api.request("/api/parent-summaries?month=" + month)
  }
};
try {
  localStorage.removeItem(TOKEN_KEY);
} catch (e) {}
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  useEffect(() => {
    if (!api.token()) {
      setLoading(false);
      return;
    }
    api.me().then(setUser).catch(() => api.clear()).finally(() => setLoading(false));
  }, []);
  if (loading) return React.createElement(Centered, null, React.createElement("p", {
    className: "subtitle",
    style: {
      margin: 0
    }
  }, "Loading…"));
  if (user) return React.createElement(Dashboard, {
    user: user,
    onLogout: () => {
      api.clear();
      setUser(null);
    }
  });
  if (showLogin) return React.createElement(Login, {
    onLogin: setUser,
    onBack: () => setShowLogin(false)
  });
  return React.createElement(Home, {
    onLogin: () => setShowLogin(true)
  });
}
function Centered({
  children
}) {
  return React.createElement("div", {
    className: "center-wrap"
  }, React.createElement("div", {
    className: "card",
    style: {
      textAlign: "center"
    }
  }, children));
}
function Login({
  onLogin,
  onBack
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await api.login(email.trim(), password);
      api.setToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }
  return React.createElement("div", {
    className: "center-wrap"
  }, React.createElement("div", {
    className: "live-bg",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "blob b1"
  }), React.createElement("span", {
    className: "blob b2"
  }), React.createElement("span", {
    className: "blob b3"
  })), React.createElement("form", {
    className: "card",
    onSubmit: submit
  }, React.createElement("img", {
    src: "/img/logo.jpg",
    alt: APP_NAME,
    className: "login-logo"
  }), React.createElement("p", {
    className: "subtitle"
  }, "Sign in to continue"), React.createElement("label", null, "Email"), React.createElement("input", {
    type: "email",
    value: email,
    onChange: e => setEmail(e.target.value),
    required: true,
    autoFocus: true
  }), React.createElement("label", null, "Password"), React.createElement("input", {
    type: "password",
    value: password,
    onChange: e => setPassword(e.target.value),
    required: true
  }), React.createElement("button", {
    className: "btn",
    disabled: busy
  }, busy ? "Signing in…" : "Sign in"), msg && React.createElement("p", {
    className: "message error"
  }, msg), onBack && React.createElement("p", {
    style: {
      textAlign: "center",
      marginTop: 14
    }
  }, React.createElement("button", {
    type: "button",
    className: "text-link",
    onClick: onBack
  }, "← Back to home"))));
}
function fmtTime(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  return (h % 12 || 12) + ":" + String(m).padStart(2, "0") + " " + (h >= 12 ? "PM" : "AM");
}
function fmtRange(a, b) {
  if (!a) return "";
  if (!b) return fmtTime(a);
  const A = fmtTime(a),
    B = fmtTime(b);
  return A.slice(-2) === B.slice(-2) ? A.slice(0, -3) + " – " + B : A + " – " + B;
}
function fmtShortDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short"
  }).replace(",", "");
}
function WhatsAppIcon({
  size = 24
}) {
  return React.createElement("svg", {
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "currentColor",
    "aria-hidden": "true"
  }, React.createElement("path", {
    d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
  }));
}
function WhatsAppButton({
  text,
  label = "Chat on WhatsApp",
  big
}) {
  return React.createElement("a", {
    className: "wa-btn" + (big ? " big" : ""),
    href: text ? waLink(text) : WHATSAPP,
    target: "_blank",
    rel: "noopener noreferrer"
  }, React.createElement("span", {
    className: "wa-ico"
  }, React.createElement(WhatsAppIcon, {
    size: big ? 30 : 26
  })), React.createElement("span", {
    className: "wa-text"
  }, React.createElement("span", {
    className: "wa-label"
  }, label), React.createElement("span", {
    className: "wa-num"
  }, CONTACT_PHONE)));
}
function Timetable() {
  const [items, setItems] = useState(null);
  useEffect(() => {
    api.request("/api/public/timetable").then(setItems).catch(() => setItems([]));
  }, []);
  const todayName = new Date().toLocaleDateString("en-US", {
    weekday: "long"
  });
  if (items === null) return React.createElement("p", {
    className: "muted tt-note"
  }, "Loading timetable…");
  if (items.length === 0) return React.createElement("p", {
    className: "muted tt-note"
  }, "The class timetable will be announced soon. Message us on WhatsApp for details.");
  const known = CLASS_DAYS;
  const byDay = d => items.filter(c => (c.dayOfWeek || "").trim() === d);
  const other = items.filter(c => !known.includes((c.dayOfWeek || "").trim()));
  const card = (c, i) => React.createElement("div", {
    className: "tt-class g" + c.grade,
    key: i
  }, React.createElement("div", {
    className: "tt-time"
  }, "🕒 ", c.startTime ? fmtRange(c.startTime, c.endTime) : "Time to be announced"), React.createElement("div", {
    className: "tt-title"
  }, "Grade ", c.grade, c.medium ? " · " + c.medium : ""), c.subject && React.createElement("div", {
    className: "tt-sub"
  }, c.subject), c.upcomingDates && c.upcomingDates.length > 0 && React.createElement("div", {
    className: "tt-dates"
  }, React.createElement("span", {
    className: "tt-next"
  }, "Next class: ", fmtShortDate(c.upcomingDates[0])), c.upcomingDates.length > 1 && React.createElement("span", {
    className: "tt-more"
  }, "Then ", c.upcomingDates.slice(1).map(fmtShortDate).join(" · "))));
  const days = known.filter(d => !["Saturday", "Sunday"].includes(d) || byDay(d).length > 0);
  return React.createElement("div", {
    className: "tt-grid cols-" + (days.length + (other.length > 0 ? 1 : 0))
  }, days.map(d => {
    const list = byDay(d);
    return React.createElement("div", {
      className: "tt-day" + (d === todayName ? " today" : ""),
      key: d
    }, React.createElement("div", {
      className: "tt-dayhead"
    }, React.createElement("span", null, d), d === todayName && React.createElement("em", null, "Today")), list.length === 0 ? React.createElement("div", {
      className: "tt-empty"
    }, "No classes") : list.map(card));
  }), other.length > 0 && React.createElement("div", {
    className: "tt-day"
  }, React.createElement("div", {
    className: "tt-dayhead"
  }, React.createElement("span", null, "Other")), other.map(card)));
}
function RegisterForm() {
  const blank = {
    fullName: "",
    mobile: "",
    email: "",
    grade: 10,
    medium: "Sinhala",
    website: ""
  };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [doneName, setDoneName] = useState(null);
  const set = k => e => setF({
    ...f,
    [k]: e.target.value
  });
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api.request("/api/public/register", {
        method: "POST",
        body: JSON.stringify({
          ...f,
          grade: Number(f.grade)
        })
      });
      setDoneName(f.fullName.trim());
      setF(blank);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }
  if (doneName) {
    return React.createElement("div", {
      className: "reg-done"
    }, React.createElement("div", {
      className: "reg-tick"
    }, "✓"), React.createElement("h3", null, "Thank you", doneName ? ", " + doneName : "", "!"), React.createElement("p", {
      className: "muted"
    }, "We've received your registration. We'll contact you soon on the mobile number you gave."), React.createElement(WhatsAppButton, {
      text: "Hi, I just registered " + doneName + " for the ICT classes.",
      label: "Message us on WhatsApp"
    }), React.createElement("p", null, React.createElement("button", {
      type: "button",
      className: "text-link",
      onClick: () => setDoneName(null)
    }, "Register another student")));
  }
  return React.createElement("form", {
    className: "reg-form",
    onSubmit: submit,
    noValidate: true
  }, React.createElement("div", {
    className: "field"
  }, React.createElement("label", null, "Student's full name"), React.createElement("input", {
    value: f.fullName,
    onChange: set("fullName"),
    placeholder: "e.g. Kasun Perera",
    maxLength: 100,
    required: true
  })), React.createElement("div", {
    className: "field-row"
  }, React.createElement("div", {
    className: "field"
  }, React.createElement("label", null, "Mobile number"), React.createElement("input", {
    value: f.mobile,
    onChange: set("mobile"),
    placeholder: "07X XXX XXXX",
    inputMode: "tel",
    required: true
  })), React.createElement("div", {
    className: "field"
  }, React.createElement("label", null, "Email"), React.createElement("input", {
    type: "email",
    value: f.email,
    onChange: set("email"),
    placeholder: "name@example.com",
    required: true
  }))), React.createElement("div", {
    className: "field"
  }, React.createElement("label", null, "Grade"), React.createElement("div", {
    className: "seg"
  }, STUDENT_GRADES.map(g => React.createElement("button", {
    type: "button",
    key: g,
    className: "seg-btn" + (Number(f.grade) === g ? " on" : ""),
    onClick: () => setF({
      ...f,
      grade: g
    })
  }, g)))), React.createElement("div", {
    className: "field"
  }, React.createElement("label", null, "Medium"), React.createElement("div", {
    className: "seg"
  }, ["Sinhala", "English"].map(m => React.createElement("button", {
    type: "button",
    key: m,
    className: "seg-btn" + (f.medium === m ? " on" : ""),
    onClick: () => setF({
      ...f,
      medium: m
    })
  }, m)))), React.createElement("input", {
    className: "hp",
    tabIndex: -1,
    autoComplete: "off",
    "aria-hidden": "true",
    value: f.website,
    onChange: set("website")
  }), err && React.createElement("p", {
    className: "message error",
    style: {
      textAlign: "left",
      margin: "4px 0 0"
    }
  }, err), React.createElement("button", {
    className: "btn-login lg reg-submit",
    disabled: busy
  }, busy ? "Sending…" : "Register now"), React.createElement("p", {
    className: "reg-consent"
  }, "Your mobile number and email are only seen by the teacher, to contact you about classes."));
}
function Home({
  onLogin
}) {
  const go = id => e => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };
  const rootRef = useRef(null);
  useEffect(() => {
    const root = rootRef.current;
    const els = root ? root.querySelectorAll(".reveal") : [];
    if (!("IntersectionObserver" in window) || els.length === 0) return;
    root.classList.add("reveal-ready");
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("in");
        io.unobserve(en.target);
      }
    }), {
      threshold: 0.1
    });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  return React.createElement("div", {
    className: "home",
    ref: rootRef
  }, React.createElement("div", {
    className: "home-bg",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "blob hb1"
  }), React.createElement("span", {
    className: "blob hb2"
  }), React.createElement("span", {
    className: "blob hb3"
  })), React.createElement("header", {
    className: "home-header"
  }, React.createElement("img", {
    src: "/img/logo.jpg",
    alt: APP_NAME,
    className: "home-logo"
  }), React.createElement("nav", {
    className: "home-nav"
  }, React.createElement("a", {
    href: "#about",
    onClick: go("about")
  }, "About"), React.createElement("a", {
    href: "#timetable",
    onClick: go("timetable")
  }, "Timetable"), React.createElement("a", {
    href: "#register",
    onClick: go("register")
  }, "Register"), React.createElement("a", {
    href: "#contact",
    onClick: go("contact")
  }, "Contact"), React.createElement("button", {
    className: "btn-login",
    onClick: onLogin
  }, "Login"))), React.createElement("section", {
    className: "hero"
  }, React.createElement("div", {
    className: "hero-text"
  }, React.createElement("span", {
    className: "badge"
  }, "STACK ICT ACADEMY"), React.createElement("h1", {
    className: "hero-title"
  }, "Master ", React.createElement("span", {
    className: "accent"
  }, "ICT"), " — Now At Your Fingertips!"), React.createElement("div", {
    className: "teacher-block"
  }, React.createElement("p", {
    className: "t-name"
  }, "Dushan Samarawickrama"), React.createElement("p", {
    className: "t-role"
  }, "Senior Software Engineer"), React.createElement("p", {
    className: "t-qual"
  }, "MSc in Advanced Software Engineering"), React.createElement("p", {
    className: "t-qual"
  }, "BSc in Software Engineering")), React.createElement("div", {
    className: "cta-row"
  }, React.createElement("a", {
    className: "btn-login lg",
    href: "#register",
    onClick: go("register")
  }, "Register now"), React.createElement("button", {
    className: "btn-ghost lg",
    onClick: onLogin
  }, "Student login")), React.createElement("div", {
    className: "hero-wa"
  }, React.createElement(WhatsAppButton, {
    big: true,
    text: "Hi, I'd like to know about the ICT classes."
  }))), React.createElement("div", {
    className: "hero-photo"
  }, React.createElement("div", {
    className: "photo-blob"
  }), React.createElement("img", {
    src: "/img/teacher.jpg",
    alt: "Dushan Samarawickrama"
  }))), React.createElement("section", {
    className: "tt-sec reveal",
    id: "timetable"
  }, React.createElement("h2", {
    className: "section-title"
  }, "Class timetable"), React.createElement("p", {
    className: "section-sub"
  }, "Our current weekly classes and the next class dates."), React.createElement(Timetable, null)), React.createElement("section", {
    className: "reg-sec reveal",
    id: "register"
  }, React.createElement("div", {
    className: "reg-card"
  }, React.createElement("div", {
    className: "reg-pitch"
  }, React.createElement("h2", null, "Join the classes"), React.createElement("p", null, "Register in a minute and we'll contact you with the class details."), React.createElement("ul", null, React.createElement("li", null, "Grade 6 – 11, Sinhala & English medium"), React.createElement("li", null, "Lecture notes, past & model papers online"), React.createElement("li", null, "Assignments marked with personal feedback")), React.createElement(WhatsAppButton, {
    text: "Hi, I'd like to join the ICT classes.",
    label: "Prefer to chat?"
  })), React.createElement("div", {
    className: "reg-formwrap"
  }, React.createElement(RegisterForm, null)))), React.createElement("section", {
    className: "about-sec reveal",
    id: "about"
  }, React.createElement("h2", {
    className: "section-title"
  }, "About the Teacher"), React.createElement("div", {
    className: "about-card"
  }, React.createElement("p", {
    className: "t-name"
  }, "Dushan Samarawickrama"), React.createElement("p", {
    className: "t-role"
  }, "Senior Software Engineer"), React.createElement("ul", {
    className: "qual-list"
  }, React.createElement("li", null, "🎓 MSc in Advanced Software Engineering"), React.createElement("li", null, "🎓 BSc in Software Engineering")), React.createElement("p", {
    className: "muted",
    style: {
      marginBottom: 0
    }
  }, "Learn O/L ICT for Grade 10 & 11 with structured lecture notes, past & model papers, and assignments marked with personal feedback."))), React.createElement("h2", {
    className: "section-title reveal",
    style: {
      textAlign: "center"
    }
  }, "What you get"), React.createElement("section", {
    className: "offer reveal",
    id: "offer"
  }, React.createElement("div", {
    className: "offer-card"
  }, React.createElement("div", {
    className: "offer-icon"
  }, "📚"), React.createElement("h3", null, "Notes, lecture-wise"), React.createElement("p", null, "All your class notes organised by lesson, ready to download anytime.")), React.createElement("div", {
    className: "offer-card"
  }, React.createElement("div", {
    className: "offer-icon"
  }, "📝"), React.createElement("h3", null, "Past & model papers"), React.createElement("p", null, "Practice with a growing library of papers for Grade 10 & 11.")), React.createElement("div", {
    className: "offer-card"
  }, React.createElement("div", {
    className: "offer-icon"
  }, "✅"), React.createElement("h3", null, "Assignments & feedback"), React.createElement("p", null, "Submit your answers online and get marks with personal feedback."))), React.createElement("footer", {
    className: "home-footer",
    id: "contact"
  }, React.createElement("div", null, React.createElement("div", {
    className: "foot-brand"
  }, "Stack ICT Academy"), React.createElement("p", {
    className: "muted"
  }, "Dushan Samarawickrama · Senior Software Engineer")), React.createElement(WhatsAppButton, {
    text: "Hi, I'd like to know about the ICT classes."
  })), React.createElement("a", {
    className: "wa-float",
    href: WHATSAPP,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": "Chat on WhatsApp " + CONTACT_PHONE
  }, React.createElement("span", {
    className: "wa-float-ico"
  }, React.createElement(WhatsAppIcon, {
    size: 30
  })), React.createElement("span", {
    className: "wa-float-text"
  }, "Chat on WhatsApp · ", CONTACT_PHONE)));
}
function Dashboard({
  user,
  onLogout
}) {
  const [theme, setTheme] = useState(() => localStorage.getItem("lms_theme") || "light");
  useEffect(() => {
    localStorage.setItem("lms_theme", theme);
  }, [theme]);
  const roleClass = user.role === "TEACHER" ? "role-teacher" : "role-student";
  async function openExams(e) {
    if (user.role !== "STUDENT") return;
    e.preventDefault();
    const w = window.open("", "_blank");
    try {
      const r = await api.request("/api/exam-link", {
        method: "POST"
      });
      if (w) w.location.href = r.url;else window.location.href = r.url;
    } catch (err) {
      if (w) w.location.href = EXAMS_URL;
    }
  }
  return React.createElement("div", {
    className: "dash " + roleClass,
    "data-theme": theme
  }, React.createElement("div", {
    className: "dash-bg",
    "aria-hidden": "true"
  }, React.createElement("span", {
    className: "blob db1"
  }), React.createElement("span", {
    className: "blob db2"
  }), React.createElement("span", {
    className: "blob db3"
  }), React.createElement("span", {
    className: "blob db4"
  }), React.createElement("span", {
    className: "blob db5"
  })), React.createElement("div", {
    className: "topbar"
  }, React.createElement("img", {
    src: "/img/logo.jpg",
    alt: APP_NAME,
    className: "topbar-logo"
  }), React.createElement("div", {
    className: "topbar-right"
  }, React.createElement("span", {
    className: "who"
  }, user.name, " · ", user.role, user.grade ? " · Grade " + user.grade : ""), user.role === "TEACHER" && React.createElement(NotificationBell, null), React.createElement("a", {
    className: "exams-btn",
    href: EXAMS_URL,
    target: "_blank",
    rel: "noopener noreferrer",
    onClick: openExams,
    title: user.role === "STUDENT" ? "Open Stack Exams — you'll be signed in automatically" : "Open Stack Exams — a separate site with its own login"
  }, "🎯 Exams"), React.createElement("button", {
    className: "icon-btn",
    title: "Switch light / dark theme",
    onClick: () => setTheme(t => t === "dark" ? "light" : "dark")
  }, theme === "dark" ? "☀️ Light" : "🌙 Dark"), React.createElement("button", {
    className: "link-btn",
    onClick: onLogout
  }, "Log out"))), React.createElement("div", {
    className: "container"
  }, user.role === "TEACHER" ? React.createElement(TeacherHome, {
    user: user
  }) : React.createElement(StudentHome, {
    user: user
  })));
}
function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  const d = Math.floor(h / 24);
  if (d < 7) return d + "d ago";
  return new Date(iso).toLocaleDateString();
}
function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const wrapRef = useRef();
  async function refreshCount() {
    try {
      const r = await api.notifications.unreadCount();
      setCount(r.count || 0);
    } catch (e) {}
  }
  useEffect(() => {
    refreshCount();
    const t = setInterval(refreshCount, 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    function onDoc(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    try {
      setItems(await api.notifications.list());
      await api.notifications.markAllRead();
      setCount(0);
    } catch (e) {
      alert(e.message);
    }
  }
  async function clearAll() {
    try {
      await api.notifications.clearAll();
      setItems([]);
      setCount(0);
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", {
    className: "notif",
    ref: wrapRef
  }, React.createElement("button", {
    className: "icon-btn notif-bell",
    title: "Notifications",
    onClick: toggle
  }, "🔔", count > 0 && React.createElement("span", {
    className: "notif-badge"
  }, count > 99 ? "99+" : count)), open && React.createElement("div", {
    className: "notif-panel"
  }, React.createElement("div", {
    className: "notif-head"
  }, React.createElement("b", null, "Notifications"), items.length > 0 && React.createElement("button", {
    className: "link-btn",
    onClick: clearAll
  }, "Clear all")), items.length === 0 ? React.createElement("p", {
    className: "muted",
    style: {
      padding: "14px 16px",
      margin: 0
    }
  }, "No notifications yet.") : React.createElement("ul", {
    className: "notif-list"
  }, items.map(n => React.createElement("li", {
    key: n.id,
    className: n.read ? "" : "unread"
  }, React.createElement("div", {
    className: "notif-msg"
  }, n.message), React.createElement("div", {
    className: "notif-meta"
  }, React.createElement("span", {
    className: "muted"
  }, timeAgo(n.createdAt)), n.submissionId && React.createElement("button", {
    className: "link-btn",
    onClick: () => api.downloadFile(api.submissions.downloadUrl(n.submissionId), n.fileName || "submission")
  }, "Download")))))));
}
function GradeTabs({
  grade,
  setGrade
}) {
  return React.createElement("div", {
    className: "grade-tabs"
  }, [10, 11].map(g => React.createElement("button", {
    key: g,
    className: "pill" + (grade === g ? " active" : ""),
    onClick: () => setGrade(g)
  }, "Grade ", g)));
}
function TeacherHome({
  user
}) {
  const [tab, setTab] = useState("lessons");
  const [newRegs, setNewRegs] = useState(0);
  const [prefill, setPrefill] = useState(null);
  const tabs = [["lessons", "Lessons & Notes"], ["papers", "Papers"], ["assignments", "Assignments"], ["classes", "Classes & Fees"], ["calendar", "Calendar"], ["dues", "Dues"], ["income", "Income"], ["students", "Students"], ["parents", "Parent summaries"], ["registrations", "Registrations"], ["teachers", "Teachers"]];
  async function refreshRegs() {
    try {
      const r = await api.registrations.list();
      setNewRegs(r.filter(x => x.status === "NEW").length);
    } catch (e) {}
  }
  useEffect(() => {
    refreshRegs();
  }, []);
  return React.createElement("div", null, React.createElement("div", {
    className: "tabs"
  }, tabs.map(([key, label]) => React.createElement("button", {
    key: key,
    className: "tab" + (tab === key ? " active" : ""),
    onClick: () => setTab(key)
  }, label, key === "registrations" && newRegs > 0 && React.createElement("span", {
    className: "tab-badge"
  }, newRegs)))), tab === "lessons" && React.createElement(LessonsPanel, null), tab === "papers" && React.createElement(PapersPanel, null), tab === "assignments" && React.createElement(AssignmentsPanel, null), tab === "classes" && React.createElement(ClassesPanel, null), tab === "calendar" && React.createElement(CalendarPanel, null), tab === "dues" && React.createElement(DuesPanel, null), tab === "income" && React.createElement(IncomePanel, null), tab === "students" && React.createElement(StudentsPanel, {
    prefill: prefill,
    onPrefillUsed: () => setPrefill(null)
  }), tab === "parents" && React.createElement(ParentSummariesPanel, {
    goStudents: () => setTab("students")
  }), tab === "registrations" && React.createElement(RegistrationsPanel, {
    onChange: refreshRegs
  }), tab === "teachers" && React.createElement(TeachersPanel, {
    me: user
  }));
}
function RegistrationsPanel({
  onChange
}) {
  const [items, setItems] = useState([]);
  const [classList, setClassList] = useState([]);
  const [pickClass, setPickClass] = useState({});
  const [copied, setCopied] = useState(null);
  useEffect(() => {
    api.classes.list().then(setClassList).catch(() => {});
  }, []);
  const [resetPw, setResetPw] = useState({});
  const pwOf = r => r.defaultPassword || resetPw[r.id];
  async function makeMessage(r) {
    if (!confirm("This account already exists. Set its password to the default (" + r.fullName.split(" ")[0] + "…@22 style) so you can send it on WhatsApp?\nThe student's current password will stop working.")) return;
    try {
      const res = await api.registrations.resetPassword(r.id);
      setResetPw(p => ({
        ...p,
        [r.id]: res.password
      }));
      await copyText(r, loginText(r, res.password));
    } catch (e) {
      alert(e.message);
    }
  }
  const loginText = (r, pw) => "Stack ICT Academy – LMS login\nURL: " + location.origin + "\nEmail: " + r.email + "\nPassword: " + (pw || pwOf(r) || "your existing password");
  const copyLogin = r => copyText(r, loginText(r));
  async function copyText(r, text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch (e2) {}
      document.body.removeChild(ta);
    }
    setCopied(r.id);
    setTimeout(() => setCopied(null), 2000);
  }
  async function approve(r) {
    try {
      await api.registrations.approve(r.id);
      await load();
      onChange && onChange();
    } catch (e) {
      alert(e.message);
    }
  }
  async function enroll(r) {
    const classId = pickClass[r.id];
    if (!classId) {
      alert("Please choose a class");
      return;
    }
    try {
      await api.registrations.enroll(r.id, Number(classId));
      await load();
      onChange && onChange();
    } catch (e) {
      alert(e.message);
    }
  }
  const classOptions = r => {
    const act = classList.filter(c => c.status === "ACTIVE");
    return [...act.filter(c => c.grade === r.grade), ...act.filter(c => c.grade !== r.grade)];
  };
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [q, setQ] = useState("");
  async function load() {
    setLoading(true);
    try {
      setItems(await api.registrations.list());
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function setStatus(id, status) {
    setItems(list => list.map(r => r.id === id ? {
      ...r,
      status
    } : r));
    try {
      await api.registrations.setStatus(id, status);
      onChange && onChange();
    } catch (e) {
      alert(e.message);
      load();
    }
  }
  async function del(r) {
    if (!confirm("Delete the registration for " + r.fullName + "?")) return;
    try {
      await api.registrations.remove(r.id);
      await load();
      onChange && onChange();
    } catch (e) {
      alert(e.message);
    }
  }
  const STATUS = [["NEW", "New"], ["CONTACTED", "Contacted"], ["ENROLLED", "Enrolled"]];
  const count = s => s === "ALL" ? items.length : items.filter(r => r.status === s).length;
  const needle = q.trim().toLowerCase();
  const shown = items.filter(r => (filter === "ALL" || r.status === filter) && (!needle || (r.fullName + " " + r.mobile + " " + r.email).toLowerCase().includes(needle)));
  const waChat = mobile => "https://wa.me/94" + mobile.replace(/^0/, "");
  const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  const when = iso => new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "reg-head"
  }, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, "Registrations ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400,
      fontSize: "0.8rem"
    }
  }, " · from the public form")), React.createElement("input", {
    className: "reg-search",
    placeholder: "Search name, mobile or email…",
    value: q,
    onChange: e => setQ(e.target.value)
  })), React.createElement("div", {
    className: "reg-chips"
  }, [["ALL", "All"], ...STATUS].map(([k, l]) => React.createElement("button", {
    key: k,
    className: "reg-chip" + (filter === k ? " on" : ""),
    onClick: () => setFilter(k)
  }, l, " ", React.createElement("b", null, count(k))))), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : shown.length === 0 ? React.createElement("p", {
    className: "muted"
  }, items.length === 0 ? "No registrations yet. They appear here when someone fills in the form on the home page." : "No registrations match.") : React.createElement("div", {
    className: "table-wrap"
  }, React.createElement("table", {
    className: "table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Student"), React.createElement("th", null, "Mobile"), React.createElement("th", null, "Login"), React.createElement("th", null, "Grade"), React.createElement("th", null, "Medium"), React.createElement("th", null, "Registered"), React.createElement("th", null, "Status"), React.createElement("th", null, "Approve / Class"), React.createElement("th", null))), React.createElement("tbody", null, shown.map(r => React.createElement("tr", {
    key: r.id
  }, React.createElement("td", null, React.createElement("span", {
    className: "avatar"
  }, initials(r.fullName)), " ", React.createElement("b", null, r.fullName)), React.createElement("td", null, React.createElement("a", {
    className: "wa-chip",
    href: waChat(r.mobile),
    target: "_blank",
    rel: "noopener noreferrer",
    title: "Open WhatsApp chat"
  }, "💬 ", r.mobile)), React.createElement("td", null, React.createElement("div", {
    className: "login-box"
  }, React.createElement("div", null, r.email), pwOf(r) ? React.createElement("div", {
    className: "muted"
  }, "Password: ", React.createElement("b", null, pwOf(r))) : React.createElement("div", {
    className: "muted"
  }, r.hasLogin ? "Email already has an account" : "No login created"), !pwOf(r) && r.hasLogin && React.createElement("div", {
    className: "login-actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => copyLogin(r)
  }, copied === r.id ? "Copied ✓" : "Copy message"), React.createElement("button", {
    className: "link-btn",
    onClick: () => makeMessage(r)
  }, "Reset password & copy"), React.createElement("a", {
    className: "wa-chip",
    href: waChat(r.mobile) + "?text=" + encodeURIComponent(loginText(r)),
    target: "_blank",
    rel: "noopener noreferrer"
  }, "Send")), pwOf(r) && React.createElement("div", {
    className: "login-actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => copyLogin(r)
  }, copied === r.id ? "Copied ✓" : "Copy for WhatsApp"), React.createElement("a", {
    className: "wa-chip",
    href: waChat(r.mobile) + "?text=" + encodeURIComponent(loginText(r)),
    target: "_blank",
    rel: "noopener noreferrer"
  }, "Send")))), React.createElement("td", null, r.grade), React.createElement("td", null, r.medium), React.createElement("td", {
    className: "muted"
  }, when(r.createdAt)), React.createElement("td", null, React.createElement("select", {
    className: "reg-status st-" + r.status.toLowerCase(),
    value: r.status,
    onChange: e => setStatus(r.id, e.target.value)
  }, STATUS.map(([v, l]) => React.createElement("option", {
    key: v,
    value: v
  }, l)))), React.createElement("td", null, !r.hasLogin ? React.createElement("span", {
    className: "muted"
  }, "—") : !r.approved ? React.createElement("button", {
    className: "btn",
    onClick: () => approve(r)
  }, "Approve") : r.className ? React.createElement("span", {
    className: "approved-tag"
  }, "✓ Approved · ", r.className) : React.createElement("div", {
    className: "enroll-row"
  }, React.createElement("span", {
    className: "approved-tag"
  }, "✓ Approved"), React.createElement("select", {
    value: pickClass[r.id] || "",
    onChange: e => setPickClass(p => ({
      ...p,
      [r.id]: e.target.value
    }))
  }, React.createElement("option", {
    value: ""
  }, "Add to class…"), classOptions(r).map(c => React.createElement("option", {
    key: c.id,
    value: c.id
  }, c.name, " · Gr ", c.grade, c.grade === r.grade ? "" : " (other grade)"))), React.createElement("button", {
    className: "btn",
    onClick: () => enroll(r)
  }, "Add"))), React.createElement("td", {
    className: "reg-actions"
  }, React.createElement("button", {
    className: "link-btn danger",
    onClick: () => del(r)
  }, "Delete"))))))));
}
function IncomePanel() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        setReport(await api.income.monthly());
      } catch (e) {
        alert(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  const monthLabel = ym => {
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleString("en", {
      month: "long",
      year: "numeric"
    });
  };
  return React.createElement("div", {
    className: "card"
  }, React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, "Income ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400,
      fontSize: "0.8rem"
    }
  }, " · money received, month by month")), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : !report || report.months.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No payments recorded yet.") : React.createElement("div", {
    className: "table-wrap"
  }, React.createElement("table", {
    className: "table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Month"), React.createElement("th", {
    className: "num"
  }, "Total received"), React.createElement("th", {
    className: "num"
  }, "Expected"))), React.createElement("tbody", null, report.months.map(m => React.createElement("tr", {
    key: m.month
  }, React.createElement("td", null, monthLabel(m.month)), React.createElement("td", {
    className: "num"
  }, money(m.total)), React.createElement("td", {
    className: "num"
  }, m.expected != null ? money(m.expected) : "—"))), React.createElement("tr", {
    className: "income-total"
  }, React.createElement("td", null, "Total"), React.createElement("td", {
    className: "num"
  }, money(report.grandTotal)), React.createElement("td", {
    className: "num"
  }))))), report && report.uncounted > 0 && React.createElement("p", {
    className: "muted",
    style: {
      marginBottom: 0
    }
  }, report.uncounted, " older paid day", report.uncounted === 1 ? "" : "s", " not counted (no amount/date recorded)."));
}
function DuesPanel() {
  const [students, setStudents] = useState([]);
  const [sel, setSel] = useState("");
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [overall, setOverall] = useState(null);
  useEffect(() => {
    (async () => {
      try {
        setStudents(await api.students.list());
      } catch (e) {
        alert(e.message);
      }
      try {
        setOverall(await api.students.duesTotal());
      } catch (e) {}
    })();
  }, []);
  async function pick(id) {
    setSel(id);
    if (!id) {
      setClasses([]);
      return;
    }
    setLoading(true);
    try {
      setClasses(await api.students.fees(Number(id)));
    } catch (e) {
      alert(e.message);
      setClasses([]);
    } finally {
      setLoading(false);
    }
  }
  const perClass = classes.map(c => {
    const pendingDays = c.days.filter(d => d.status === "PENDING" && isDue(d));
    const fee = c.monthlyFee || 0;
    return {
      ...c,
      pendingDays,
      pendingCount: pendingDays.length,
      pendingTotal: pendingDays.length * fee
    };
  });
  const grandDays = perClass.reduce((n, c) => n + c.pendingCount, 0);
  const grandTotal = perClass.reduce((n, c) => n + c.pendingTotal, 0);
  const chosen = students.find(s => String(s.id) === String(sel));
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "dues-head"
  }, React.createElement("div", null, React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, "Student Dues ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400,
      fontSize: "0.8rem"
    }
  }, " · pending fees, class by class")), React.createElement("select", {
    value: sel,
    onChange: e => pick(e.target.value),
    style: {
      maxWidth: 360
    }
  }, React.createElement("option", {
    value: ""
  }, "Select a student…"), students.map(s => React.createElement("option", {
    key: s.id,
    value: s.id
  }, s.name, s.grade ? " · Grade " + s.grade : "")))), overall && React.createElement("div", {
    className: "dues-overall"
  }, React.createElement("div", {
    className: "dues-overall-label"
  }, "Total due (all students)"), React.createElement("div", {
    className: "dues-overall-amt"
  }, money(overall.totalAmount)), React.createElement("div", {
    className: "muted"
  }, overall.totalDays, " pending day", overall.totalDays === 1 ? "" : "s", " · ", overall.studentsOwing, " student", overall.studentsOwing === 1 ? "" : "s"))), !sel ? null : loading ? React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 14
    }
  }, "Loading…") : classes.length === 0 ? React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 14
    }
  }, chosen && chosen.name, " is not enrolled in any class.") : React.createElement("div", {
    style: {
      marginTop: 16
    }
  }, React.createElement("div", {
    className: "dues-summary"
  }, React.createElement("span", null, "Total pending for ", React.createElement("b", null, chosen && chosen.name), ":"), React.createElement("span", {
    className: "dues-grand"
  }, money(grandTotal)), React.createElement("span", {
    className: "muted"
  }, "· ", grandDays, " day", grandDays === 1 ? "" : "s", " across ", perClass.filter(c => c.pendingCount > 0).length, " class", perClass.filter(c => c.pendingCount > 0).length === 1 ? "" : "es")), perClass.map(c => React.createElement("div", {
    className: "dues-class",
    key: c.classId
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("h4", {
    style: {
      margin: 0
    }
  }, c.className, React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400,
      fontSize: "0.8rem"
    }
  }, " ", "· ", [c.subject, c.dayOfWeek, money(c.monthlyFee) + "/day"].filter(Boolean).join(" · "))), React.createElement("span", {
    className: c.pendingCount > 0 ? "dues-amt" : "muted"
  }, c.pendingCount > 0 ? money(c.pendingTotal) + " · " + c.pendingCount + " day" + (c.pendingCount === 1 ? "" : "s") : "No dues ✓")), c.pendingCount > 0 && React.createElement("div", {
    className: "dues-days"
  }, c.pendingDays.map((d, i) => React.createElement("span", {
    className: "dues-chip",
    key: i
  }, "🔴 ", fmtDate(d.date))))))));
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
    setLoading(true);
    setErr("");
    try {
      const [ls, ns] = await Promise.all([api.lessons.list(grade), api.resources.list(grade, "NOTE")]);
      setLessons(ls);
      setNotes(ns);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [grade]);
  async function addLesson(e) {
    e.preventDefault();
    try {
      await api.lessons.create({
        title,
        description: desc,
        grade,
        lessonNo: lessonNo ? Number(lessonNo) : null
      });
      setTitle("");
      setLessonNo("");
      setDesc("");
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  async function delLesson(id) {
    if (!confirm("Delete this lesson and all its notes?")) return;
    try {
      await api.lessons.remove(id);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", null, React.createElement(GradeTabs, {
    grade: grade,
    setGrade: setGrade
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Add a lesson"), React.createElement("form", {
    onSubmit: addLesson,
    className: "form-grid"
  }, React.createElement("input", {
    placeholder: "No.",
    type: "number",
    value: lessonNo,
    onChange: e => setLessonNo(e.target.value),
    style: {
      maxWidth: 90
    }
  }), React.createElement("input", {
    placeholder: "Title (e.g. Number Systems)",
    value: title,
    onChange: e => setTitle(e.target.value),
    required: true
  }), React.createElement("input", {
    placeholder: "Short description (optional)",
    value: desc,
    onChange: e => setDesc(e.target.value)
  }), React.createElement("button", {
    className: "btn-inline"
  }, "Add lesson"))), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : err ? React.createElement("p", {
    className: "message error"
  }, err) : lessons.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No lessons yet for Grade ", grade, ".") : lessons.map(l => React.createElement(LessonCard, {
    key: l.id,
    lesson: l,
    grade: grade,
    notes: notes.filter(n => n.lessonId === l.id),
    onChange: load,
    onDelete: () => delLesson(l.id)
  })));
}
function LessonCard({
  lesson,
  notes,
  onChange,
  onDelete,
  grade
}) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  async function upload(e) {
    e.preventDefault();
    if (!file) {
      alert("Choose a file first");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title || file.name);
      fd.append("category", "NOTE");
      fd.append("grade", grade);
      fd.append("lessonId", lesson.id);
      await api.resources.upload(fd);
      setTitle("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      onChange();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function delNote(id) {
    if (!confirm("Delete this note?")) return;
    try {
      await api.resources.remove(id);
      onChange();
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, lesson.lessonNo ? "Lesson " + lesson.lessonNo + ": " : "", lesson.title), React.createElement("button", {
    className: "link-btn danger",
    onClick: onDelete
  }, "Delete lesson")), lesson.description && React.createElement("p", {
    className: "muted"
  }, lesson.description), notes.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No notes uploaded yet.") : React.createElement("ul", {
    className: "file-list"
  }, notes.map(n => React.createElement("li", {
    key: n.id
  }, React.createElement("span", null, "📄 ", n.title, " ", React.createElement("span", {
    className: "muted"
  }, "(", n.originalName, ")")), React.createElement("span", {
    className: "actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => api.downloadFile(api.resources.downloadUrl(n.id), n.originalName)
  }, "Download"), React.createElement("button", {
    className: "link-btn danger",
    onClick: () => delNote(n.id)
  }, "Delete"))))), React.createElement("form", {
    onSubmit: upload,
    className: "form-inline"
  }, React.createElement("input", {
    type: "file",
    ref: fileRef,
    onChange: e => setFile(e.target.files[0])
  }), React.createElement("input", {
    placeholder: "Note title (optional)",
    value: title,
    onChange: e => setTitle(e.target.value)
  }), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Uploading…" : "Upload note")));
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
    try {
      setPapers(await api.resources.list(grade, "PAPER"));
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [grade]);
  async function upload(e) {
    e.preventDefault();
    if (!file) {
      alert("Choose a file first");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title || file.name);
      fd.append("category", "PAPER");
      fd.append("grade", grade);
      await api.resources.upload(fd);
      setTitle("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del(id) {
    if (!confirm("Delete this paper?")) return;
    try {
      await api.resources.remove(id);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", null, React.createElement(GradeTabs, {
    grade: grade,
    setGrade: setGrade
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Upload a paper (Grade ", grade, ")"), React.createElement("form", {
    onSubmit: upload,
    className: "form-inline"
  }, React.createElement("input", {
    type: "file",
    ref: fileRef,
    onChange: e => setFile(e.target.files[0])
  }), React.createElement("input", {
    placeholder: "Paper title (e.g. 2024 Model Paper)",
    value: title,
    onChange: e => setTitle(e.target.value)
  }), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Uploading…" : "Upload paper"))), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Papers — Grade ", grade), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : papers.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No papers yet.") : React.createElement("ul", {
    className: "file-list"
  }, papers.map(p => React.createElement("li", {
    key: p.id
  }, React.createElement("span", null, "📝 ", p.title, " ", React.createElement("span", {
    className: "muted"
  }, "(", p.originalName, ")")), React.createElement("span", {
    className: "actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => api.downloadFile(api.resources.downloadUrl(p.id), p.originalName)
  }, "Download"), React.createElement("button", {
    className: "link-btn danger",
    onClick: () => del(p.id)
  }, "Delete")))))));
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
    try {
      setItems(await api.assignments.list(grade));
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [grade]);
  async function create(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", desc);
      fd.append("grade", grade);
      if (dueDate) fd.append("dueDate", dueDate);
      if (file) fd.append("questionFile", file);
      await api.assignments.create(fd);
      setTitle("");
      setDesc("");
      setDueDate("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del(id) {
    if (!confirm("Delete this assignment and all its submissions?")) return;
    try {
      await api.assignments.remove(id);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", null, React.createElement(GradeTabs, {
    grade: grade,
    setGrade: setGrade
  }), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Create assignment (Grade ", grade, ")"), React.createElement("form", {
    onSubmit: create,
    className: "form-grid"
  }, React.createElement("input", {
    placeholder: "Title",
    value: title,
    onChange: e => setTitle(e.target.value),
    required: true
  }), React.createElement("input", {
    placeholder: "Description (optional)",
    value: desc,
    onChange: e => setDesc(e.target.value)
  }), React.createElement("label", {
    className: "mini"
  }, "Due date", React.createElement("input", {
    type: "date",
    value: dueDate,
    onChange: e => setDueDate(e.target.value)
  })), React.createElement("label", {
    className: "mini"
  }, "Question file (optional)", React.createElement("input", {
    type: "file",
    ref: fileRef,
    onChange: e => setFile(e.target.files[0])
  })), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Saving…" : "Create assignment"))), React.createElement("h3", {
    style: {
      margin: "18px 0 10px"
    }
  }, "Assignments — Grade ", grade), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : items.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No assignments yet.") : items.map(a => React.createElement(TeacherAssignmentRow, {
    key: a.id,
    a: a,
    onDelete: () => del(a.id)
  })));
}
function TeacherAssignmentRow({
  a,
  onDelete
}) {
  const [showSubs, setShowSubs] = useState(false);
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("span", null, "🗒️ ", React.createElement("b", null, a.title), a.dueDate ? React.createElement("span", {
    className: "muted"
  }, " · due ", a.dueDate) : "", a.description ? React.createElement("div", {
    className: "muted"
  }, a.description) : null), React.createElement("span", {
    className: "actions"
  }, a.hasQuestionFile && React.createElement("button", {
    className: "link-btn",
    onClick: () => api.downloadFile(api.assignments.questionUrl(a.id), a.questionOriginalName)
  }, "Question"), React.createElement("button", {
    className: "link-btn",
    onClick: () => setShowSubs(s => !s)
  }, showSubs ? "Hide submissions" : "Submissions"), React.createElement("button", {
    className: "link-btn danger",
    onClick: onDelete
  }, "Delete"))), showSubs && React.createElement(TeacherSubmissions, {
    assignmentId: a.id
  }));
}
function TeacherSubmissions({
  assignmentId
}) {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    try {
      setSubs(await api.submissions.forAssignment(assignmentId));
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [assignmentId]);
  if (loading) return React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 10
    }
  }, "Loading submissions…");
  if (subs.length === 0) return React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 10
    }
  }, "No submissions yet.");
  return React.createElement("div", {
    className: "subs"
  }, subs.map(s => React.createElement(GradeRow, {
    key: s.id,
    s: s,
    onGraded: load
  })));
}
function GradeRow({
  s,
  onGraded
}) {
  const [marks, setMarks] = useState(s.marks != null ? s.marks : "");
  const [feedback, setFeedback] = useState(s.feedback || "");
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.submissions.grade(s.id, {
        marks: marks === "" ? null : Number(marks),
        feedback
      });
      onGraded();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  return React.createElement("div", {
    className: "sub-row"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("span", null, "👩‍🎓 ", React.createElement("b", null, s.studentName), " ", React.createElement("span", {
    className: "muted"
  }, "· ", new Date(s.submittedAt).toLocaleString())), React.createElement("button", {
    className: "link-btn",
    onClick: () => api.downloadFile(api.submissions.downloadUrl(s.id), s.originalName)
  }, "Download (", s.originalName, ")")), React.createElement("form", {
    onSubmit: save,
    className: "form-inline",
    style: {
      marginTop: 8
    }
  }, React.createElement("input", {
    type: "number",
    placeholder: "Marks",
    value: marks,
    onChange: e => setMarks(e.target.value),
    style: {
      maxWidth: 100
    }
  }), React.createElement("input", {
    placeholder: "Feedback",
    value: feedback,
    onChange: e => setFeedback(e.target.value)
  }), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Saving…" : s.marks != null ? "Update" : "Save marks"), s.gradedAt && React.createElement("span", {
    className: "muted"
  }, "✓ graded")));
}
function StudentsPanel({
  prefill,
  onPrefillUsed
}) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [grade, setGrade] = useState(10);
  const [password, setPassword] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!prefill) return;
    setFullName(prefill.fullName);
    setEmail(prefill.email);
    setGrade(prefill.grade);
    setMsg("Pre-filled from a registration. Type a temporary password, then click Add student.");
    onPrefillUsed && onPrefillUsed();
  }, [prefill]);
  async function load() {
    setLoading(true);
    try {
      setStudents(await api.students.list());
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await api.students.create({
        fullName,
        email,
        grade: Number(grade),
        password,
        parentPhone: parentPhone.trim() || null
      });
      setMsg("✓ Student added: " + email);
      setFullName("");
      setEmail("");
      setPassword("");
      setParentPhone("");
      setGrade(10);
      load();
    } catch (e) {
      setMsg("⚠ " + e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del(id) {
    if (!confirm("Delete this student account?")) return;
    try {
      await api.students.remove(id);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  const [editId, setEditId] = useState(null);
  const [ed, setEd] = useState({
    fullName: "",
    email: "",
    grade: 10,
    password: "",
    parentPhone: ""
  });
  const [saving, setSaving] = useState(false);
  function startEdit(s) {
    setEditId(s.id);
    setEd({
      fullName: s.name,
      email: s.email,
      grade: s.grade || 10,
      password: "",
      parentPhone: s.parentPhone || ""
    });
  }
  async function saveEdit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.students.update(editId, {
        fullName: ed.fullName,
        email: ed.email,
        grade: Number(ed.grade),
        password: ed.password.trim() === "" ? null : ed.password,
        parentPhone: ed.parentPhone.trim() || null
      });
      setEditId(null);
      setMsg("✓ Student updated");
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  }
  useEffect(() => {
    if (editId == null) return;
    const onKey = e => {
      if (e.key === "Escape") setEditId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editId]);
  return React.createElement("div", null, editId != null && React.createElement("div", {
    className: "modal-overlay",
    onClick: () => setEditId(null)
  }, React.createElement("form", {
    className: "modal-card modal-form",
    onClick: e => e.stopPropagation(),
    onSubmit: saveEdit
  }, React.createElement("h3", {
    style: {
      margin: "0 0 14px"
    }
  }, "Edit student"), React.createElement("label", null, "Full name"), React.createElement("input", {
    value: ed.fullName,
    onChange: e => setEd({
      ...ed,
      fullName: e.target.value
    }),
    required: true,
    autoFocus: true
  }), React.createElement("label", null, "Email (their login)"), React.createElement("input", {
    type: "email",
    value: ed.email,
    onChange: e => setEd({
      ...ed,
      email: e.target.value
    }),
    required: true
  }), React.createElement("label", null, "Grade"), React.createElement("select", {
    value: ed.grade,
    onChange: e => setEd({
      ...ed,
      grade: e.target.value
    })
  }, STUDENT_GRADES.map(g => React.createElement("option", {
    key: g,
    value: g
  }, "Grade ", g))), React.createElement("label", null, "Parent mobile ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400
    }
  }, "(for the monthly summary on WhatsApp)")), React.createElement("input", {
    value: ed.parentPhone,
    onChange: e => setEd({
      ...ed,
      parentPhone: e.target.value
    }),
    placeholder: "07XXXXXXXX",
    inputMode: "tel"
  }), React.createElement("label", null, "New password ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400
    }
  }, "(leave blank to keep the current one)")), React.createElement("input", {
    value: ed.password,
    onChange: e => setEd({
      ...ed,
      password: e.target.value
    }),
    placeholder: "••••••••"
  }), React.createElement("div", {
    className: "modal-actions",
    style: {
      justifyContent: "flex-end"
    }
  }, React.createElement("button", {
    type: "button",
    className: "link-btn",
    onClick: () => setEditId(null)
  }, "Cancel"), React.createElement("button", {
    className: "btn-inline",
    disabled: saving
  }, saving ? "Saving…" : "Save changes")))), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Add a student"), React.createElement("form", {
    onSubmit: create,
    className: "form-grid"
  }, React.createElement("input", {
    placeholder: "Full name",
    value: fullName,
    onChange: e => setFullName(e.target.value),
    required: true
  }), React.createElement("input", {
    placeholder: "Email (their login)",
    type: "email",
    value: email,
    onChange: e => setEmail(e.target.value),
    required: true
  }), React.createElement("select", {
    value: grade,
    onChange: e => setGrade(e.target.value)
  }, STUDENT_GRADES.map(g => React.createElement("option", {
    key: g,
    value: g
  }, "Grade ", g))), React.createElement("input", {
    placeholder: "Temporary password",
    value: password,
    onChange: e => setPassword(e.target.value),
    required: true
  }), React.createElement("input", {
    placeholder: "Parent mobile (optional)",
    value: parentPhone,
    onChange: e => setParentPhone(e.target.value),
    inputMode: "tel"
  }), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Adding…" : "Add student")), msg && React.createElement("p", {
    className: "message",
    style: {
      textAlign: "left"
    }
  }, msg)), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Students"), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : students.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No students yet.") : React.createElement("div", {
    className: "table-wrap"
  }, React.createElement("table", {
    className: "table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Name"), React.createElement("th", null, "Email"), React.createElement("th", null, "Grade"), React.createElement("th", null, "Parent mobile"), React.createElement("th", null))), React.createElement("tbody", null, students.map(s => React.createElement("tr", {
    key: s.id
  }, React.createElement("td", null, s.name), React.createElement("td", null, s.email), React.createElement("td", null, s.grade), React.createElement("td", null, s.parentPhone || React.createElement("span", {
    className: "muted"
  }, "—")), React.createElement("td", null, React.createElement("button", {
    className: "link-btn",
    onClick: () => startEdit(s)
  }, "Edit"), React.createElement("button", {
    className: "link-btn danger",
    onClick: () => del(s.id)
  }, "Delete")))))))));
}
function TeachersPanel({
  me
}) {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function load() {
    setLoading(true);
    try {
      setTeachers(await api.teachers.list());
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await api.teachers.create({
        fullName,
        email,
        password
      });
      setMsg("✓ Teacher added: " + email);
      setFullName("");
      setEmail("");
      setPassword("");
      load();
    } catch (e) {
      setMsg("⚠ " + e.message);
    } finally {
      setBusy(false);
    }
  }
  async function del(id) {
    if (!confirm("Remove this teacher account?")) return;
    try {
      await api.teachers.remove(id);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  const [editId, setEditId] = useState(null);
  const [ed, setEd] = useState({
    fullName: "",
    email: "",
    password: ""
  });
  const [saving, setSaving] = useState(false);
  function startEdit(t) {
    setEditId(t.id);
    setEd({
      fullName: t.name,
      email: t.email,
      password: ""
    });
  }
  async function saveEdit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.teachers.update(editId, {
        fullName: ed.fullName,
        email: ed.email,
        password: ed.password.trim() === "" ? null : ed.password
      });
      setEditId(null);
      setMsg("✓ Teacher updated");
      load();
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  }
  useEffect(() => {
    if (editId == null) return;
    const onKey = e => {
      if (e.key === "Escape") setEditId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editId]);
  return React.createElement("div", null, editId != null && React.createElement("div", {
    className: "modal-overlay",
    onClick: () => setEditId(null)
  }, React.createElement("form", {
    className: "modal-card modal-form",
    onClick: e => e.stopPropagation(),
    onSubmit: saveEdit
  }, React.createElement("h3", {
    style: {
      margin: "0 0 14px"
    }
  }, "Edit teacher"), React.createElement("label", null, "Full name"), React.createElement("input", {
    value: ed.fullName,
    onChange: e => setEd({
      ...ed,
      fullName: e.target.value
    }),
    required: true,
    autoFocus: true
  }), React.createElement("label", null, "Email (their login)"), React.createElement("input", {
    type: "email",
    value: ed.email,
    onChange: e => setEd({
      ...ed,
      email: e.target.value
    }),
    required: true
  }), React.createElement("label", null, "New password ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400
    }
  }, "(leave blank to keep the current one)")), React.createElement("input", {
    value: ed.password,
    onChange: e => setEd({
      ...ed,
      password: e.target.value
    }),
    placeholder: "••••••••"
  }), editId === me.id && React.createElement("p", {
    className: "muted",
    style: {
      margin: "12px 0 0",
      fontSize: "0.85rem"
    }
  }, "You're editing your own account. Changes to your name show after you next log in."), React.createElement("div", {
    className: "modal-actions",
    style: {
      justifyContent: "flex-end"
    }
  }, React.createElement("button", {
    type: "button",
    className: "link-btn",
    onClick: () => setEditId(null)
  }, "Cancel"), React.createElement("button", {
    className: "btn-inline",
    disabled: saving
  }, saving ? "Saving…" : "Save changes")))), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Add a teacher"), React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 0
    }
  }, "A new teacher can manage all lessons, papers, assignments, students and marking."), React.createElement("form", {
    onSubmit: create,
    className: "form-grid"
  }, React.createElement("input", {
    placeholder: "Full name",
    value: fullName,
    onChange: e => setFullName(e.target.value),
    required: true
  }), React.createElement("input", {
    placeholder: "Email (their login)",
    type: "email",
    value: email,
    onChange: e => setEmail(e.target.value),
    required: true
  }), React.createElement("input", {
    placeholder: "Temporary password",
    value: password,
    onChange: e => setPassword(e.target.value),
    required: true
  }), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Adding…" : "Add teacher")), msg && React.createElement("p", {
    className: "message",
    style: {
      textAlign: "left"
    }
  }, msg)), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Teachers"), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : React.createElement("div", {
    className: "table-wrap"
  }, React.createElement("table", {
    className: "table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Name"), React.createElement("th", null, "Email"), React.createElement("th", null))), React.createElement("tbody", null, teachers.map(t => React.createElement("tr", {
    key: t.id
  }, React.createElement("td", null, t.name, t.id === me.id ? " (you)" : ""), React.createElement("td", null, t.email), React.createElement("td", null, React.createElement("button", {
    className: "link-btn",
    onClick: () => startEdit(t)
  }, "Edit"), t.id !== me.id && React.createElement("button", {
    className: "link-btn danger",
    onClick: () => del(t.id)
  }, "Remove")))))))));
}
const CLASS_MEDIUMS = ["Sinhala", "English", "Tamil"];
const CLASS_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const STUDENT_GRADES = [6, 7, 8, 9, 10, 11];
const isoToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const isDue = d => String(d.date).slice(0, 10) <= isoToday();
const FEE_OPTIONS = [["PAID", "🟢 Paid"], ["PARTIAL", "🟡 Absent"], ["PENDING", "🔴 Pending"], ["WAIVED", "🔵 Waived"]];
function money(v) {
  return v == null || v === "" ? "—" : "Rs. " + Number(v).toLocaleString();
}
function fmtDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return d + "/" + m + "/" + y;
}
function CalendarPanel() {
  const now = new Date();
  const [ym, setYm] = useState({
    y: now.getFullYear(),
    m: now.getMonth()
  });
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        setEntries(await api.classes.calendar());
      } catch (e) {
        alert(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const todayIso = iso(new Date());
  const MED = {
    english: "EM",
    sinhala: "SM",
    tamil: "TM"
  };
  const label = c => "Grade " + c.grade + (c.medium ? " " + (MED[c.medium.trim().toLowerCase()] || c.medium) : "") + (c.startTime ? " · " + fmtTime(c.startTime) : "");
  const byDate = {};
  entries.forEach(e => {
    (byDate[e.date] = byDate[e.date] || []).push(e);
  });
  const first = new Date(ym.y, ym.m, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(ym.y, ym.m, 1 - offset);
  const daysInMonth = new Date(ym.y, ym.m + 1, 0).getDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const cells = Array.from({
    length: weeks * 7
  }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const monthCount = cells.filter(d => d.getMonth() === ym.m).reduce((n, d) => n + (byDate[iso(d)] || []).length, 0);
  const shift = delta => setYm(({
    y,
    m
  }) => {
    const d = new Date(y, m + delta, 1);
    return {
      y: d.getFullYear(),
      m: d.getMonth()
    };
  });
  const title = new Date(ym.y, ym.m, 1).toLocaleString("en", {
    month: "long",
    year: "numeric"
  });
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "cal-head"
  }, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, "Class calendar"), React.createElement("div", {
    className: "cal-nav"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => shift(-1),
    "aria-label": "Previous month"
  }, "◀"), React.createElement("span", {
    className: "cal-title"
  }, title), React.createElement("button", {
    className: "link-btn",
    onClick: () => shift(1),
    "aria-label": "Next month"
  }, "▶"), React.createElement("button", {
    className: "link-btn",
    onClick: () => setYm({
      y: now.getFullYear(),
      m: now.getMonth()
    })
  }, "Today"))), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : React.createElement("div", {
    className: "cal-scroll"
  }, React.createElement("div", {
    className: "cal-grid"
  }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => React.createElement("div", {
    className: "cal-dow",
    key: d
  }, d)), cells.map(d => {
    const key = iso(d);
    const inMonth = d.getMonth() === ym.m;
    return React.createElement("div", {
      key: key,
      className: "cal-cell" + (inMonth ? "" : " out") + (key === todayIso ? " today" : "")
    }, React.createElement("div", {
      className: "cal-daynum"
    }, d.getDate()), (byDate[key] || []).map((c, i) => React.createElement("div", {
      key: i,
      className: "cal-chip g" + c.grade + (c.status !== "ACTIVE" ? " off" : ""),
      title: c.className
    }, label(c))));
  }))), !loading && monthCount === 0 && React.createElement("p", {
    className: "muted",
    style: {
      marginBottom: 0
    }
  }, "No class dates this month."));
}
function ClassesPanel() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  async function load() {
    setLoading(true);
    try {
      setClasses(await api.classes.list());
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  function onCardDragStart(c) {
    setDragId(c.id);
  }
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
    api.classes.reorder(reordered.map(x => x.id)).catch(e => {
      alert(e.message);
      load();
    });
  }
  function onCardDragEnd() {
    setDragId(null);
    setOverId(null);
  }
  const selected = classes.find(c => c.id === selectedId) || null;
  async function saveClass(data, id) {
    if (id) await api.classes.update(id, data);else await api.classes.create(data);
    setEditing(null);
    await load();
  }
  async function quick(c, patch) {
    try {
      await api.classes.update(c.id, {
        name: c.name,
        subject: c.subject,
        grade: c.grade,
        medium: c.medium,
        monthlyFee: c.monthlyFee,
        dayOfWeek: c.dayOfWeek,
        status: c.status,
        startTime: c.startTime,
        endTime: c.endTime,
        showOnTimetable: c.showOnTimetable,
        autoDates: c.autoDates,
        ...patch
      });
      await load();
    } catch (e) {
      alert(e.message);
    }
  }
  async function delClass(c) {
    if (!confirm('Delete class "' + c.name + '" and all its dates & fee records?')) return;
    try {
      await api.classes.remove(c.id);
      if (selectedId === c.id) setSelectedId(null);
      await load();
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", null, React.createElement("div", {
    className: "row-between",
    style: {
      marginBottom: 14
    }
  }, React.createElement("h2", {
    style: {
      margin: 0
    }
  }, "Classes & Fees"), !editing && React.createElement("button", {
    className: "btn-inline",
    onClick: () => setEditing({})
  }, "+ New class")), editing && React.createElement(ClassForm, {
    initial: editing,
    onSave: saveClass,
    onCancel: () => setEditing(null)
  }), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : classes.length === 0 ? !editing && React.createElement("div", {
    className: "card"
  }, React.createElement("p", {
    className: "muted",
    style: {
      margin: 0
    }
  }, "No classes yet. Click “+ New class” to add one.")) : React.createElement("div", {
    className: "class-grid"
  }, classes.map(c => React.createElement(ClassCard, {
    key: c.id,
    c: c,
    selected: selectedId === c.id,
    onSelect: () => setSelectedId(selectedId === c.id ? null : c.id),
    onEdit: () => setEditing(c),
    onDelete: () => delClass(c),
    onQuick: patch => quick(c, patch),
    dragging: dragId === c.id,
    dragOver: overId === c.id,
    onDragStart: () => onCardDragStart(c),
    onDragOver: e => onCardDragOver(e, c),
    onDrop: () => onCardDrop(c),
    onDragEnd: onCardDragEnd
  }))), selected && React.createElement("div", {
    className: "class-detail"
  }, React.createElement("h3", {
    className: "detail-title"
  }, selected.name, selected.grade ? " · Grade " + selected.grade : ""), React.createElement("div", {
    className: "detail-grid"
  }, React.createElement(ClassSessions, {
    classId: selected.id
  }), React.createElement(ClassFees, {
    classId: selected.id,
    monthlyFee: selected.monthlyFee
  }))));
}
function ClassCard({
  c,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onQuick,
  dragging,
  dragOver,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd
}) {
  return React.createElement("div", {
    className: "class-card" + (selected ? " selected" : "") + (dragging ? " dragging" : "") + (dragOver ? " drag-over" : ""),
    onClick: onSelect,
    draggable: true,
    onDragStart: onDragStart,
    onDragOver: onDragOver,
    onDrop: onDrop,
    onDragEnd: onDragEnd
  }, React.createElement("div", {
    className: "cc-top"
  }, React.createElement("span", {
    className: "cc-left-group"
  }, React.createElement("span", {
    className: "cc-drag-handle",
    title: "Drag to reorder",
    onClick: e => e.stopPropagation()
  }, "⠿"), React.createElement("span", {
    className: "cc-switches",
    onClick: e => e.stopPropagation()
  }, React.createElement("button", {
    type: "button",
    className: "status-badge cc-toggle " + (c.status === "ACTIVE" ? "st-active" : "st-inactive"),
    title: "Tap to switch Active / Inactive",
    onClick: () => onQuick({
      status: c.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
    })
  }, c.status === "ACTIVE" ? "Active" : "Inactive"), React.createElement("button", {
    type: "button",
    className: "cc-toggle tt-toggle" + (c.showOnTimetable ? " on" : ""),
    title: "Tap to show / hide on the home-page timetable",
    onClick: () => onQuick({
      showOnTimetable: !c.showOnTimetable
    })
  }, c.showOnTimetable ? "✓ On timetable" : "Hidden"))), React.createElement("span", {
    className: "cc-actions",
    onClick: e => e.stopPropagation()
  }, React.createElement("button", {
    className: "link-btn",
    onClick: onEdit
  }, "Edit"), React.createElement("button", {
    className: "link-btn danger",
    onClick: onDelete
  }, "Delete"))), React.createElement("h3", {
    className: "cc-name"
  }, c.name), React.createElement("p", {
    className: "cc-sub muted"
  }, [c.subject, c.grade ? "Grade " + c.grade : null, c.medium].filter(Boolean).join(" · ") || "—"), React.createElement("div", {
    className: "cc-meta"
  }, React.createElement("span", null, "📅 ", c.dayOfWeek || "—", c.startTime ? " · " + fmtRange(c.startTime, c.endTime) : "", c.autoDates && React.createElement("span", {
    className: "auto-tag",
    title: "Class dates are added automatically"
  }, "⟳ Auto dates")), React.createElement("span", {
    className: "cc-fee"
  }, money(c.monthlyFee), "/mo")), React.createElement("div", {
    className: "cc-hint muted"
  }, selected ? "▲ Selected — details below" : "Tap to manage dates & fees"));
}
function ClassForm({
  initial,
  onSave,
  onCancel
}) {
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
    if (!name.trim()) {
      alert("Class name is required");
      return;
    }
    if (startTime && endTime && endTime <= startTime) {
      alert("End time must be after the start time");
      return;
    }
    setBusy(true);
    try {
      await onSave({
        name,
        subject,
        grade: Number(grade),
        medium,
        monthlyFee: monthlyFee === "" ? null : Number(monthlyFee),
        dayOfWeek,
        status,
        startTime: startTime || null,
        endTime: endTime || null,
        showOnTimetable,
        autoDates
      }, initial.id);
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  return React.createElement("div", {
    className: "card class-form"
  }, React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, isEdit ? "Edit class" : "New class"), React.createElement("form", {
    onSubmit: submit,
    className: "cf-grid"
  }, React.createElement("label", null, "Class name", React.createElement("input", {
    value: name,
    onChange: e => setName(e.target.value),
    placeholder: "e.g. Mathematics - Grade 11",
    required: true
  })), React.createElement("label", null, "Subject", React.createElement("input", {
    value: subject,
    onChange: e => setSubject(e.target.value),
    placeholder: "e.g. Mathematics"
  })), React.createElement("label", null, "Grade", React.createElement("select", {
    value: grade,
    onChange: e => setGrade(e.target.value)
  }, STUDENT_GRADES.map(g => React.createElement("option", {
    key: g,
    value: g
  }, "Grade ", g)))), React.createElement("label", null, "Medium", React.createElement("select", {
    value: medium,
    onChange: e => setMedium(e.target.value)
  }, CLASS_MEDIUMS.map(m => React.createElement("option", {
    key: m,
    value: m
  }, m)))), React.createElement("label", null, "Monthly fee (Rs.)", React.createElement("input", {
    type: "number",
    min: "0",
    value: monthlyFee,
    onChange: e => setMonthlyFee(e.target.value),
    placeholder: "e.g. 2500"
  })), React.createElement("label", null, "Day of week", React.createElement("select", {
    value: dayOfWeek,
    onChange: e => setDayOfWeek(e.target.value)
  }, CLASS_DAYS.map(d => React.createElement("option", {
    key: d,
    value: d
  }, d)))), React.createElement("label", null, "Start time", React.createElement("input", {
    type: "time",
    value: startTime,
    onChange: e => setStartTime(e.target.value)
  })), React.createElement("label", null, "End time", React.createElement("input", {
    type: "time",
    value: endTime,
    onChange: e => setEndTime(e.target.value)
  })), React.createElement("label", null, "Status", React.createElement("select", {
    value: status,
    onChange: e => setStatus(e.target.value)
  }, React.createElement("option", {
    value: "ACTIVE"
  }, "Active"), React.createElement("option", {
    value: "INACTIVE"
  }, "Inactive"))), React.createElement("label", {
    className: "cf-check"
  }, React.createElement("input", {
    type: "checkbox",
    checked: autoDates,
    onChange: e => setAutoDates(e.target.checked)
  }), React.createElement("span", null, "Auto-add class dates ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400
    }
  }, "(every ", dayOfWeek, ", 2 months at a time — you can still add or delete dates by hand)"))), React.createElement("label", {
    className: "cf-check"
  }, React.createElement("input", {
    type: "checkbox",
    checked: showOnTimetable,
    onChange: e => setShowOnTimetable(e.target.checked)
  }), React.createElement("span", null, "Show on the home-page timetable ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400
    }
  }, "(untick for private classes)"))), React.createElement("div", {
    className: "cf-actions"
  }, React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Saving…" : isEdit ? "Save changes" : "Create class"), React.createElement("button", {
    type: "button",
    className: "link-btn",
    onClick: onCancel
  }, "Cancel"))));
}
function ClassSessions({
  classId
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newDate, setNewDate] = useState("");
  const [editId, setEditId] = useState(null);
  const [editDate, setEditDate] = useState("");
  async function load() {
    setLoading(true);
    try {
      setItems(await api.classes.sessions(classId));
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [classId]);
  async function add(e) {
    e.preventDefault();
    if (!newDate) return;
    try {
      await api.classes.addSession(classId, newDate);
      setNewDate("");
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  async function saveEdit(id) {
    if (!editDate) return;
    try {
      await api.classes.editSession(classId, id, editDate);
      setEditId(null);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  async function del(id) {
    if (!confirm("Delete this class date?")) return;
    try {
      await api.classes.deleteSession(classId, id);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  return React.createElement("div", {
    className: "card"
  }, React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, "Class Sessions"), React.createElement("form", {
    onSubmit: add,
    className: "form-inline",
    style: {
      marginBottom: 12
    }
  }, React.createElement("input", {
    type: "date",
    value: newDate,
    onChange: e => setNewDate(e.target.value)
  }), React.createElement("button", {
    className: "btn-inline"
  }, "Add date")), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : items.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No dates yet.") : React.createElement("ul", {
    className: "date-list"
  }, items.map(s => React.createElement("li", {
    key: s.id
  }, editId === s.id ? React.createElement(React.Fragment, null, React.createElement("input", {
    type: "date",
    value: editDate,
    onChange: e => setEditDate(e.target.value)
  }), React.createElement("span", {
    className: "date-actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => saveEdit(s.id)
  }, "Save"), React.createElement("button", {
    className: "link-btn",
    onClick: () => setEditId(null)
  }, "Cancel"))) : React.createElement(React.Fragment, null, React.createElement("span", null, "📅 ", fmtDate(s.date)), React.createElement("span", {
    className: "date-actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => {
      setEditId(s.id);
      setEditDate(s.date);
    }
  }, "Edit"), React.createElement("button", {
    className: "link-btn danger",
    onClick: () => del(s.id)
  }, "Delete")))))));
}
function ClassFees({
  classId,
  monthlyFee
}) {
  const [students, setStudents] = useState([]);
  const [dates, setDates] = useState([]);
  const [entries, setEntries] = useState({});
  const [avail, setAvail] = useState([]);
  const [pick, setPick] = useState("");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const todayISO = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const keyOf = (sid, stid) => sid + "_" + stid;
  const entryOf = (sid, stid) => entries[keyOf(sid, stid)] || {
    status: "PENDING",
    amount: null,
    paidOn: null
  };
  async function load() {
    setLoading(true);
    try {
      const [fs, ss, sp, av] = await Promise.all([api.classes.fees(classId), api.classes.sessions(classId), api.classes.sessionPayments(classId), api.classes.available(classId)]);
      setStudents(fs);
      setDates(ss);
      setAvail(av);
      setPick("");
      const map = {};
      sp.forEach(p => {
        map[keyOf(p.sessionId, p.studentId)] = {
          status: p.status,
          amount: p.amount,
          paidOn: p.paidOn
        };
      });
      setEntries(map);
      setSelected(prev => prev && fs.some(f => f.studentId === prev) ? prev : fs[0] ? fs[0].studentId : null);
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [classId]);
  async function save(sessionId, studentId, entry) {
    setEntries(m => ({
      ...m,
      [keyOf(sessionId, studentId)]: entry
    }));
    try {
      await api.classes.setSessionPayment(classId, sessionId, studentId, entry.status, entry.amount, entry.paidOn);
    } catch (e) {
      alert(e.message);
      load();
    }
  }
  function changeStatus(sessionId, studentId, status) {
    const prev = entryOf(sessionId, studentId);
    const entry = status === "PAID" ? {
      status,
      amount: prev.amount != null ? prev.amount : monthlyFee ?? null,
      paidOn: prev.paidOn || todayISO()
    } : {
      status,
      amount: null,
      paidOn: null
    };
    save(sessionId, studentId, entry);
  }
  async function addStudent(e) {
    e.preventDefault();
    if (!pick) return;
    try {
      await api.classes.enroll(classId, Number(pick));
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  async function remove(studentId, name) {
    if (!confirm("Remove " + name + " from this class?")) return;
    try {
      await api.classes.unenroll(classId, studentId);
      load();
    } catch (e) {
      alert(e.message);
    }
  }
  const current = students.find(s => s.studentId === selected);
  const history = dates.map(d => ({
    date: d.date,
    ...entryOf(d.id, selected)
  })).filter(x => x.status === "PAID" && x.paidOn).sort((a, b) => a.paidOn < b.paidOn ? 1 : -1);
  const totalReceived = history.reduce((n, h) => n + (h.amount || 0), 0);
  return React.createElement("div", {
    className: "card"
  }, React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, "Student Fees", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: 400,
      fontSize: "0.8rem"
    }
  }, " · ", money(monthlyFee), "/mo · status per date")), React.createElement("form", {
    onSubmit: addStudent,
    className: "form-inline",
    style: {
      marginBottom: 12
    }
  }, React.createElement("select", {
    value: pick,
    onChange: e => setPick(e.target.value)
  }, React.createElement("option", {
    value: ""
  }, avail.length ? "Select a student to add…" : "No more students to add"), avail.map(s => React.createElement("option", {
    key: s.id,
    value: s.id
  }, s.name, s.grade ? " · Grade " + s.grade : ""))), React.createElement("button", {
    className: "btn-inline",
    disabled: !pick
  }, "+ Add student")), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : students.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No students added yet — use the dropdown above to add students to this class.") : React.createElement("div", null, React.createElement("div", {
    className: "stu-bars"
  }, students.map(s => {
    const pend = dates.filter(d => isDue(d) && entryOf(d.id, s.studentId).status === "PENDING").length;
    return React.createElement("button", {
      key: s.studentId,
      type: "button",
      className: "stu-bar" + (selected === s.studentId ? " on" : ""),
      onClick: () => setSelected(s.studentId)
    }, React.createElement("span", {
      className: "stu-name"
    }, s.studentName), dates.length > 0 && React.createElement("span", {
      className: "stu-pend" + (pend ? " has" : "")
    }, pend ? pend + " pending" : "All clear"));
  })), current && React.createElement("div", {
    style: {
      textAlign: "right",
      marginBottom: 8
    }
  }, React.createElement("button", {
    className: "link-btn danger",
    onClick: () => remove(current.studentId, current.studentName)
  }, "Remove ", current.studentName, " from class")), dates.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "Add class dates on the left to record day-wise fees.") : React.createElement("div", {
    className: "table-wrap"
  }, React.createElement("table", {
    className: "table fee-table"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Date"), React.createElement("th", null, "Payment Status"), React.createElement("th", null, "Amount"), React.createElement("th", null, "Received on"))), React.createElement("tbody", null, dates.map(d => {
    const e = entryOf(d.id, selected);
    const paid = e.status === "PAID";
    return React.createElement("tr", {
      key: d.id
    }, React.createElement("td", null, fmtDate(d.date)), React.createElement("td", null, React.createElement("select", {
      className: "fee-badge fee-" + e.status.toLowerCase(),
      value: e.status,
      onChange: ev => changeStatus(d.id, selected, ev.target.value)
    }, FEE_OPTIONS.map(([v, l]) => React.createElement("option", {
      key: v,
      value: v
    }, l)))), React.createElement("td", null, paid ? React.createElement("input", {
      type: "number",
      className: "pay-amt",
      min: "0",
      placeholder: monthlyFee || "0",
      value: e.amount ?? "",
      onChange: ev => setEntries(m => ({
        ...m,
        [keyOf(d.id, selected)]: {
          ...e,
          amount: ev.target.value === "" ? null : Number(ev.target.value)
        }
      })),
      onBlur: ev => save(d.id, selected, {
        status: "PAID",
        amount: ev.target.value === "" ? null : Number(ev.target.value),
        paidOn: e.paidOn
      })
    }) : React.createElement("span", {
      className: "muted"
    }, "—")), React.createElement("td", null, paid ? React.createElement("input", {
      type: "date",
      className: "pay-date",
      value: e.paidOn || "",
      onChange: ev => save(d.id, selected, {
        status: "PAID",
        amount: e.amount,
        paidOn: ev.target.value || null
      })
    }) : React.createElement("span", {
      className: "muted"
    }, "—")));
  })))), history.length > 0 && React.createElement("div", {
    className: "pay-history"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("h4", {
    style: {
      margin: "0 0 6px"
    }
  }, "Payment history — ", current && current.studentName), React.createElement("span", {
    className: "muted"
  }, "Total received: ", money(totalReceived))), React.createElement("ul", {
    className: "file-list",
    style: {
      margin: 0
    }
  }, history.map((h, i) => React.createElement("li", {
    key: i
  }, React.createElement("span", null, "💰 Received ", React.createElement("b", null, fmtDate(h.paidOn)), " ", React.createElement("span", {
    className: "muted"
  }, "· ", money(h.amount))), React.createElement("span", {
    className: "muted"
  }, "for class on ", fmtDate(h.date))))))));
}
function KungFuGame() {
  const canvasRef = useRef(null);
  const engine = useRef(null);
  const [phase, setPhase] = useState("menu");
  const [level, setLevel] = useState(1);
  const [q, setQ] = useState(null);
  const [used, setUsed] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const levelRef = useRef(1);
  useEffect(() => {
    if (!window.KungFu) return;
    engine.current = window.KungFu.create(canvasRef.current, {
      onWin: n => loadQuestion(n, []),
      onLose: () => setPhase("lost")
    });
    return () => {
      engine.current && engine.current.stop();
    };
  }, []);
  async function loadQuestion(n, usedIds) {
    try {
      const tier = Math.min(4, Math.ceil(n / 5));
      const next = await api.game.question(tier, usedIds);
      setQ(next);
      setUsed(usedIds.concat(next.id));
      setPhase("question");
    } catch (e) {
      alert(e.message);
      setPhase("menu");
    }
  }
  function fight(n) {
    levelRef.current = n;
    setLevel(n);
    setMsg("");
    setQ(null);
    setPhase("playing");
    engine.current.startLevel(n);
  }
  async function choose(i) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await api.game.answer(q.id, i);
      if (r.correct) {
        const n = levelRef.current;
        if (n >= 20) {
          setPhase("victory");
          engine.current.celebrate();
        } else fight(n + 1);
      } else {
        setMsg("Not quite — try this one!");
        await loadQuestion(levelRef.current, used);
      }
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  const press = (k, down) => e => {
    e.preventDefault();
    engine.current && engine.current.press(k, down);
  };
  const btn = (k, label, cls) => React.createElement("button", {
    type: "button",
    className: "kf-btn " + (cls || ""),
    onPointerDown: press(k, true),
    onPointerUp: press(k, false),
    onPointerLeave: press(k, false),
    onPointerCancel: press(k, false),
    onContextMenu: e => e.preventDefault()
  }, label);
  const tier = ["Easy", "Medium", "Hard", "Expert"][Math.min(3, Math.ceil(level / 5) - 1)];
  return React.createElement("div", {
    className: "card kf-card"
  }, React.createElement("div", {
    className: "kf-head"
  }, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, "🥋 Kung Fu Challenge"), React.createElement("span", {
    className: "muted"
  }, "Win the fight, then answer the question to unlock the next of 20 levels")), React.createElement("div", {
    className: "kf-layout"
  }, React.createElement("div", {
    className: "kf-stage"
  }, React.createElement("canvas", {
    ref: canvasRef,
    className: "kf-canvas"
  }), phase === "menu" && React.createElement("div", {
    className: "kf-overlay"
  }, React.createElement("div", {
    className: "kf-panel"
  }, React.createElement("div", {
    className: "kf-big"
  }, "🥋"), React.createElement("h2", {
    style: {
      margin: "0 0 6px"
    }
  }, "Kung Fu Challenge"), React.createElement("p", {
    className: "muted",
    style: {
      margin: "0 0 12px"
    }
  }, "20 levels · beat the fighter · answer the ICT question to move on"), React.createElement("p", {
    className: "kf-keys"
  }, React.createElement("b", null, "← →"), " move \xA0 ", React.createElement("b", null, "↑ / Space"), " jump \xA0 ", React.createElement("b", null, "J"), " punch \xA0 ", React.createElement("b", null, "K"), " kick \xA0 ", React.createElement("b", null, "L"), " block"), React.createElement("button", {
    className: "btn-inline kf-go",
    onClick: () => fight(1),
    disabled: !window.KungFu
  }, "Start Level 1"))), phase === "lost" && React.createElement("div", {
    className: "kf-overlay"
  }, React.createElement("div", {
    className: "kf-panel"
  }, React.createElement("div", {
    className: "kf-big"
  }, "💥"), React.createElement("h2", {
    style: {
      margin: "0 0 6px"
    }
  }, "You were defeated"), React.createElement("p", {
    className: "muted"
  }, "Tip: jump over attacks, block with L, and hit when the enemy's swing ends."), React.createElement("button", {
    className: "btn-inline kf-go",
    onClick: () => fight(level)
  }, "Try Level ", level, " again"))), phase === "victory" && React.createElement("div", {
    className: "kf-overlay"
  }, React.createElement("div", {
    className: "kf-panel"
  }, React.createElement("div", {
    className: "kf-big"
  }, "🏆"), React.createElement("h2", {
    style: {
      margin: "0 0 6px"
    }
  }, "Grand Master!"), React.createElement("p", {
    className: "muted"
  }, "You cleared all 20 levels and answered every question. Amazing!"), React.createElement("button", {
    className: "btn-inline kf-go",
    onClick: () => fight(1)
  }, "Play again"))), phase === "question" && q && React.createElement("div", {
    className: "kf-overlay"
  }, React.createElement("div", {
    className: "kf-panel kf-q"
  }, React.createElement("div", {
    className: "kf-badge"
  }, "Level ", level, " cleared! 🎉 · ", tier), React.createElement("h3", {
    style: {
      margin: "8px 0 12px"
    }
  }, "Answer correctly to unlock Level ", level + 1), msg && React.createElement("div", {
    className: "kf-wrong"
  }, msg), React.createElement("p", {
    className: "kf-qtext"
  }, q.question), React.createElement("div", {
    className: "kf-options"
  }, q.options.map((o, i) => React.createElement("button", {
    key: i,
    className: "kf-opt kf-opt" + i,
    disabled: busy,
    onClick: () => choose(i)
  }, React.createElement("b", null, "ABCD"[i]), " ", o)))))), React.createElement("aside", {
    className: "kf-help"
  }, React.createElement("h4", null, "🎮 Controls"), React.createElement("ul", null, React.createElement("li", null, React.createElement("span", {
    className: "kf-keys2"
  }, React.createElement("kbd", null, "←"), React.createElement("kbd", null, "→")), " Move"), React.createElement("li", null, React.createElement("span", {
    className: "kf-keys2"
  }, React.createElement("kbd", null, "↑"), " / ", React.createElement("kbd", null, "Space")), " Jump (dodges hits)"), React.createElement("li", null, React.createElement("span", {
    className: "kf-keys2"
  }, React.createElement("kbd", null, "J")), " Punch (fast)"), React.createElement("li", null, React.createElement("span", {
    className: "kf-keys2"
  }, React.createElement("kbd", null, "K")), " Kick (strong)"), React.createElement("li", null, React.createElement("span", {
    className: "kf-keys2"
  }, React.createElement("kbd", null, "L")), " Block (takes less damage)")), React.createElement("h4", null, "💡 Tips"), React.createElement("ul", {
    className: "kf-tips"
  }, React.createElement("li", null, "A yellow ", React.createElement("b", null, "!"), " means the enemy is about to strike."), React.createElement("li", null, "Win the fight, then answer the question to unlock the next level.")))), React.createElement("div", {
    className: "kf-touch"
  }, React.createElement("div", {
    className: "kf-pad"
  }, btn("left", "◀"), btn("right", "▶"), btn("jump", "⤒", "kf-jump")), React.createElement("div", {
    className: "kf-pad"
  }, btn("block", "🛡", "kf-block"), btn("punch", "👊", "kf-punch"), btn("kick", "🦵", "kf-kick"))));
}
function Mascot({
  size = 64,
  state = "idle"
}) {
  return React.createElement("svg", {
    className: "mascot ms-" + state,
    width: size,
    height: size * 1.08,
    viewBox: "0 0 120 130",
    role: "img",
    "aria-label": "Study buddy robot"
  }, React.createElement("defs", null, React.createElement("linearGradient", {
    id: "msHead",
    x1: "0",
    y1: "0",
    x2: "1",
    y2: "1"
  }, React.createElement("stop", {
    offset: "0",
    stopColor: "#818cf8"
  }), React.createElement("stop", {
    offset: "1",
    stopColor: "#4f46e5"
  }))), React.createElement("g", {
    className: "ms-body"
  }, React.createElement("line", {
    x1: "60",
    y1: "24",
    x2: "60",
    y2: "12",
    stroke: "#a5b4fc",
    strokeWidth: "4",
    strokeLinecap: "round"
  }), React.createElement("circle", {
    className: "ms-ant",
    cx: "60",
    cy: "9",
    r: "6",
    fill: "#fbbf24"
  }), React.createElement("rect", {
    x: "34",
    y: "88",
    width: "52",
    height: "30",
    rx: "12",
    fill: "#4338ca"
  }), React.createElement("circle", {
    cx: "60",
    cy: "103",
    r: "6",
    fill: "#fbbf24",
    opacity: "0.9"
  }), React.createElement("rect", {
    x: "24",
    y: "92",
    width: "10",
    height: "22",
    rx: "5",
    fill: "#6366f1"
  }), React.createElement("g", {
    className: "ms-arm"
  }, React.createElement("rect", {
    x: "86",
    y: "92",
    width: "10",
    height: "22",
    rx: "5",
    fill: "#6366f1"
  })), React.createElement("circle", {
    cx: "18",
    cy: "55",
    r: "7",
    fill: "#a5b4fc"
  }), React.createElement("circle", {
    cx: "102",
    cy: "55",
    r: "7",
    fill: "#a5b4fc"
  }), React.createElement("rect", {
    x: "20",
    y: "24",
    width: "80",
    height: "64",
    rx: "24",
    fill: "url(#msHead)"
  }), React.createElement("rect", {
    x: "30",
    y: "35",
    width: "60",
    height: "40",
    rx: "17",
    fill: "#0f172a"
  }), React.createElement("g", {
    className: "ms-eyes"
  }, React.createElement("ellipse", {
    className: "ms-eye",
    cx: "47",
    cy: "53",
    rx: "6",
    ry: "8",
    fill: "#67e8f9"
  }), React.createElement("ellipse", {
    className: "ms-eye",
    cx: "73",
    cy: "53",
    rx: "6",
    ry: "8",
    fill: "#67e8f9"
  })), React.createElement("circle", {
    cx: "38",
    cy: "66",
    r: "4",
    fill: "#f9a8d4",
    opacity: "0.55"
  }), React.createElement("circle", {
    cx: "82",
    cy: "66",
    r: "4",
    fill: "#f9a8d4",
    opacity: "0.55"
  }), React.createElement("ellipse", {
    className: "ms-mouth",
    cx: "60",
    cy: "67",
    rx: "8",
    ry: "2.6",
    fill: "#67e8f9"
  })));
}
function AiQuiz({
  info,
  setInfo,
  setBot
}) {
  const [unit, setUnit] = useState("");
  const [qs, setQs] = useState(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [wrong, setWrong] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const units = info && info.units || [];
  const done = qs && idx >= qs.length;
  useEffect(() => {
    setBot(busy ? "think" : done && wrong.length <= 1 ? "talk" : "idle");
  }, [busy, done]);
  async function start(u) {
    const topic = u || unit;
    if (!topic || busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await api.ai.quiz(topic);
      setUnit(topic);
      setQs(r.questions);
      setIdx(0);
      setPicked(null);
      setWrong([]);
      setInfo(i => Object.assign({}, i, {
        remaining: r.remaining
      }));
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }
  function choose(i) {
    if (picked !== null) return;
    setPicked(i);
    if (i !== qs[idx].answer) setWrong(w => w.concat({
      q: qs[idx],
      mine: i
    }));
  }
  function next() {
    setPicked(null);
    setIdx(idx + 1);
  }
  function reset() {
    setQs(null);
    setErr("");
  }
  const noLeft = info && info.enabled && info.remaining <= 0;
  if (!qs) return React.createElement("div", {
    className: "aic-body"
  }, React.createElement("div", {
    className: "aic-welcome"
  }, React.createElement("h3", null, "📝 Quiz me"), React.createElement("p", null, "Pick a unit and I'll make a 5-question quiz. Each quiz uses 1 of your daily AI questions."), React.createElement("div", {
    className: "aiq-pick"
  }, React.createElement("select", {
    value: unit,
    onChange: e => setUnit(e.target.value),
    disabled: busy
  }, React.createElement("option", {
    value: ""
  }, "Choose a unit…"), units.map(u => React.createElement("option", {
    key: u,
    value: u
  }, u))), React.createElement("button", {
    className: "btn-inline",
    disabled: !unit || busy || noLeft,
    onClick: () => start()
  }, busy ? "Making your quiz…" : "Start quiz")), noLeft && React.createElement("div", {
    className: "aic-err"
  }, "You have used all your AI questions for today."), err && React.createElement("div", {
    className: "aic-err"
  }, err)));
  if (done) {
    const score = qs.length - wrong.length;
    const msg = score === qs.length ? "Perfect! 🏆" : score >= 3 ? "Great job! 🎉" : "Keep practising 💪";
    return React.createElement("div", {
      className: "aic-body"
    }, React.createElement("div", {
      className: "aiq-result"
    }, React.createElement("div", {
      className: "aiq-ring" + (score >= 3 ? " good" : "")
    }, React.createElement("b", null, score), "/", qs.length), React.createElement("h3", null, msg), React.createElement("p", {
      className: "aiq-unit"
    }, unit), wrong.length > 0 && React.createElement("div", {
      className: "aiq-review"
    }, React.createElement("h4", null, "Review your mistakes"), wrong.map((w, i) => React.createElement("div", {
      key: i,
      className: "aiq-card"
    }, React.createElement("p", {
      className: "aiq-q"
    }, w.q.question), React.createElement("p", {
      className: "aiq-bad"
    }, "✗ Your answer: ", w.q.options[w.mine]), React.createElement("p", {
      className: "aiq-ok"
    }, "✓ Correct: ", w.q.options[w.q.answer]), React.createElement("p", {
      className: "aiq-exp"
    }, w.q.explanation)))), err && React.createElement("div", {
      className: "aic-err"
    }, err), React.createElement("div", {
      className: "aiq-actions"
    }, React.createElement("button", {
      className: "btn-inline",
      disabled: busy || noLeft,
      onClick: () => start(unit)
    }, busy ? "Making…" : "Another quiz on this unit"), React.createElement("button", {
      className: "btn-inline aiq-sec",
      onClick: reset
    }, "Pick another unit"))));
  }
  const q = qs[idx];
  return React.createElement("div", {
    className: "aic-body"
  }, React.createElement("div", {
    className: "aiq-top"
  }, React.createElement("span", null, unit), React.createElement("span", null, "Question ", idx + 1, " of ", qs.length)), React.createElement("div", {
    className: "aiq-bar"
  }, React.createElement("i", {
    style: {
      width: (idx + (picked !== null ? 1 : 0)) / qs.length * 100 + "%"
    }
  })), React.createElement("p", {
    className: "aiq-qtext"
  }, q.question), React.createElement("div", {
    className: "aiq-opts"
  }, q.options.map((o, i) => {
    const cls = picked === null ? "" : i === q.answer ? " ok" : i === picked ? " bad" : " dim";
    return React.createElement("button", {
      key: i,
      className: "aiq-opt" + cls,
      disabled: picked !== null,
      onClick: () => choose(i)
    }, React.createElement("b", null, "ABCD"[i]), React.createElement("span", null, o));
  })), picked !== null && React.createElement("div", {
    className: "aiq-fb " + (picked === q.answer ? "ok" : "bad")
  }, React.createElement("b", null, picked === q.answer ? "Correct! ✅" : "Not quite ❌"), " ", q.explanation, React.createElement("button", {
    className: "btn-inline",
    onClick: next
  }, idx + 1 < qs.length ? "Next ➜" : "See results")));
}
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
  useEffect(() => {
    api.ai.status().then(setInfo).catch(() => setInfo({
      enabled: false,
      remaining: 0
    }));
  }, []);
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [msgs, busy]);
  useEffect(() => {
    clearTimeout(idleRef.current);
    if (msgs.length) idleRef.current = setTimeout(() => {
      setMsgs([]);
      setErr("");
    }, IDLE_MS);
    return () => clearTimeout(idleRef.current);
  }, [msgs]);
  function newChat() {
    setMsgs([]);
    setText("");
    setErr("");
  }
  async function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    const next = msgs.concat({
      role: "user",
      content: q
    });
    setMsgs(next);
    setText("");
    setErr("");
    setBusy(true);
    try {
      const r = await api.ai.ask(next);
      setMsgs(next.concat({
        role: "assistant",
        content: r.answer
      }));
      setInfo(i => Object.assign({}, i, {
        remaining: r.remaining
      }));
      setTalking(true);
      setTimeout(() => setTalking(false), Math.min(6000, 1500 + r.answer.length * 18));
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }
  function onKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask(text);
    }
  }
  const off = info && !info.enabled;
  const left = info && info.enabled ? info.remaining : null;
  return React.createElement("div", {
    className: "aic"
  }, React.createElement("div", {
    className: "aic-head"
  }, React.createElement(Mascot, {
    size: 44,
    state: busy ? "think" : talking ? "talk" : "idle"
  }), React.createElement("div", {
    className: "aic-title"
  }, React.createElement("b", null, "ICT Study Buddy"), React.createElement("span", null, React.createElement("i", {
    className: "aic-dot" + (off ? " off" : "")
  }), off ? "Not set up" : busy ? "Thinking…" : "Online")), left !== null && React.createElement("span", {
    className: "aic-left",
    title: "Questions left today"
  }, left, " left today"), React.createElement("button", {
    type: "button",
    className: "aic-new",
    onClick: newChat,
    disabled: !msgs.length,
    title: "Delete this chat"
  }, "🗑 New chat")), React.createElement("div", {
    className: "aic-body",
    ref: chatRef
  }, msgs.length === 0 && !off && React.createElement("div", {
    className: "aic-welcome"
  }, React.createElement(Mascot, {
    size: 92,
    state: "idle"
  }), React.createElement("h3", null, "Hi! How can I help you study?"), React.createElement("p", null, "Ask about your O/L ICT lessons — in English or Sinhala."), React.createElement("div", {
    className: "aic-chips"
  }, tips.map(t => React.createElement("button", {
    key: t,
    type: "button",
    className: "aic-chip",
    onClick: () => ask(t)
  }, t)))), off && React.createElement("div", {
    className: "aic-welcome"
  }, React.createElement("p", null, "The AI helper is not set up yet. Please ask your teacher.")), msgs.map((m, i) => React.createElement("div", {
    key: i,
    className: "aic-row aic-" + m.role
  }, m.role === "assistant" && React.createElement("span", {
    className: "aic-av"
  }, "🤖"), React.createElement("div", {
    className: "aic-bubble"
  }, m.content))), busy && React.createElement("div", {
    className: "aic-row aic-assistant"
  }, React.createElement("span", {
    className: "aic-av"
  }, "🤖"), React.createElement("div", {
    className: "aic-bubble aic-typing"
  }, React.createElement("i", null), React.createElement("i", null), React.createElement("i", null)))), err && React.createElement("div", {
    className: "aic-err"
  }, err), React.createElement("form", {
    className: "aic-form",
    onSubmit: e => {
      e.preventDefault();
      ask(text);
    }
  }, React.createElement("textarea", {
    rows: 1,
    value: text,
    maxLength: 500,
    onChange: e => setText(e.target.value),
    onKeyDown: onKey,
    placeholder: "Type your question… (Enter to send)",
    disabled: off
  }), React.createElement("button", {
    className: "aic-send",
    disabled: busy || off || !text.trim(),
    "aria-label": "Send"
  }, "➤")), React.createElement("p", {
    className: "aic-note"
  }, "🔒 Chats are never saved — they're deleted when you leave this tab or after 10 idle minutes. AI can make mistakes; check with your teacher."));
}
function QuizPage() {
  const [info, setInfo] = useState(null);
  const [bot, setBot] = useState("idle");
  useEffect(() => {
    api.ai.status().then(setInfo).catch(() => setInfo({
      enabled: false,
      remaining: 0
    }));
  }, []);
  const off = info && !info.enabled;
  return React.createElement("div", {
    className: "aic"
  }, React.createElement("div", {
    className: "aic-head"
  }, React.createElement(Mascot, {
    size: 44,
    state: bot
  }), React.createElement("div", {
    className: "aic-title"
  }, React.createElement("b", null, "Quiz me"), React.createElement("span", null, React.createElement("i", {
    className: "aic-dot" + (off ? " off" : "")
  }), off ? "Not set up" : "5 questions · pick a unit")), info && info.enabled && React.createElement("span", {
    className: "aic-left",
    title: "Questions left today"
  }, info.remaining, " left today")), off ? React.createElement("div", {
    className: "aic-body"
  }, React.createElement("div", {
    className: "aic-welcome"
  }, React.createElement("p", null, "The AI helper is not set up yet. Please ask your teacher."))) : React.createElement(AiQuiz, {
    info: info,
    setInfo: setInfo,
    setBot: setBot
  }), React.createElement("p", {
    className: "aic-note"
  }, "🔒 Quizzes are never saved. Each quiz uses 1 of your daily AI questions. AI can make mistakes; check with your teacher."));
}
function StudentHome({
  user
}) {
  const [tab, setTab] = useState("notes");
  const [pendingDays, setPendingDays] = useState(0);
  const [showPay, setShowPay] = useState(false);
  const tabs = [["notes", "Notes"], ["papers", "Papers"], ["assignments", "Assignments"], ["progress", "My Progress"], ["fees", "My Fees"], ["ai", "Ask AI 🤖"], ["quiz", "Quiz me 📝"], ["kungfu", "Kung Fu 🥋"]];
  useEffect(() => {
    (async () => {
      try {
        const cls = await api.myFees();
        const pending = cls.reduce((n, c) => n + c.days.filter(d => d.status === "PENDING" && isDue(d)).length, 0);
        if (pending >= 4) {
          setPendingDays(pending);
          setShowPay(true);
        }
      } catch (e) {}
    })();
  }, []);
  return React.createElement("div", null, showPay && React.createElement("div", {
    className: "modal-overlay",
    onClick: () => setShowPay(false)
  }, React.createElement("div", {
    className: "modal-card",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "modal-icon"
  }, "🔴"), React.createElement("h3", {
    style: {
      margin: "0 0 6px"
    }
  }, "Payment reminder"), React.createElement("p", {
    className: "muted",
    style: {
      marginTop: 0
    }
  }, "You have ", React.createElement("b", null, pendingDays), " pending payment ", pendingDays === 1 ? "day" : "days", "."), React.createElement("div", {
    className: "modal-actions"
  }, React.createElement("button", {
    className: "link-btn",
    onClick: () => setShowPay(false)
  }, "Dismiss"), React.createElement("button", {
    className: "btn-inline",
    onClick: () => {
      setShowPay(false);
      setTab("fees");
    }
  }, "View my fees")))), React.createElement("div", {
    className: "tabs"
  }, tabs.map(([k, l]) => React.createElement("button", {
    key: k,
    className: "tab" + (tab === k ? " active" : ""),
    onClick: () => setTab(k)
  }, l))), tab === "notes" && React.createElement(StudentNotes, null), tab === "papers" && React.createElement(StudentPapers, null), tab === "assignments" && React.createElement(StudentAssignments, null), tab === "progress" && React.createElement(StudentProgress, null), tab === "fees" && React.createElement(StudentFees, null), tab === "ai" && React.createElement(AiHelper, null), tab === "quiz" && React.createElement(QuizPage, null), tab === "kungfu" && React.createElement(KungFuGame, null), tab !== "ai" && React.createElement("button", {
    className: "mascot-fab",
    onClick: () => setTab("ai"),
    title: "Ask the ICT helper",
    "aria-label": "Ask the ICT helper"
  }, React.createElement("span", {
    className: "mascot-bubble"
  }, "Need help? Ask me! 💬"), React.createElement(Mascot, {
    size: 62
  })));
}
function TrendChart({
  weeks
}) {
  const W = 960,
    H = 250,
    L = 38,
    R = 34,
    T = 14,
    B = 30;
  const iw = W - L - R,
    ih = H - T - B;
  const x = i => L + (weeks.length === 1 ? iw / 2 : i * iw / (weeks.length - 1));
  const y = v => T + (1 - v / 100) * ih;
  const runs = key => {
    const out = [];
    let cur = [];
    weeks.forEach((w, i) => {
      if (w[key] == null) {
        if (cur.length) out.push(cur);
        cur = [];
      } else cur.push([x(i), y(w[key])]);
    });
    if (cur.length) out.push(cur);
    return out;
  };
  const path = pts => pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return React.createElement("svg", {
    viewBox: "0 0 " + W + " " + H,
    role: "img",
    "aria-label": "Average marks per week"
  }, [0, 25, 50, 75, 100].map(v => React.createElement("g", {
    key: v
  }, React.createElement("line", {
    x1: L,
    x2: W - R,
    y1: y(v),
    y2: y(v),
    className: "tc-grid"
  }), React.createElement("text", {
    x: L - 8,
    y: y(v) + 4,
    textAnchor: "end",
    className: "tc-label"
  }, v))), runs("cohort").map((r, i) => React.createElement("path", {
    key: "c" + i,
    d: path(r),
    className: "tc-class"
  })), runs("mine").map((r, i) => React.createElement("path", {
    key: "m" + i,
    d: path(r),
    className: "tc-mine"
  })), weeks.map((w, i) => w.mine != null && React.createElement("circle", {
    key: "d" + i,
    cx: x(i),
    cy: y(w.mine),
    r: "5",
    className: "tc-dot"
  }, React.createElement("title", null, w.label, ": ", w.mine, "%"))), weeks.map((w, i) => React.createElement("text", {
    key: "l" + i,
    x: x(i),
    y: H - 8,
    textAnchor: "middle",
    className: "tc-label"
  }, w.label)));
}
function StudentProgress() {
  const [p, setP] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.progress.me().then(setP).catch(e => setErr(e.message));
  }, []);
  if (err) return React.createElement("p", {
    className: "message"
  }, "⚠ ", err);
  if (!p) return React.createElement("p", {
    className: "muted"
  }, "Loading…");
  const delta = p.monthAverage != null && p.prevMonthAverage != null ? Math.round((p.monthAverage - p.prevMonthAverage) * 10) / 10 : null;
  const vsClass = p.average != null && p.cohortAverage != null ? Math.round((p.average - p.cohortAverage) * 10) / 10 : null;
  const sign = n => (n > 0 ? "+" : "") + n;
  const medal = r => r === 1 ? "🥇" : r === 2 ? "🥈" : r === 3 ? "🥉" : r;
  const hasWeeks = p.weeks.some(w => w.mine != null);
  return React.createElement("div", null, React.createElement("section", {
    className: "pg-hero"
  }, p.hasData ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "pg-rank"
  }, React.createElement("span", {
    className: "pg-eyebrow"
  }, "Your class rank"), React.createElement("b", null, "#", p.rank), React.createElement("span", null, "of ", p.rankedCount, " ", p.rankedCount === 1 ? "student" : "students", " in Grade ", p.grade), React.createElement("em", {
    className: "pg-chip"
  }, p.rank === 1 ? "🏆 You're leading the class!" : "Top " + p.topPercent + "%")), React.createElement("div", {
    className: "pg-stats"
  }, React.createElement("div", null, React.createElement("span", null, "My average"), React.createElement("b", null, p.average, "%"), React.createElement("small", null, p.gradedCount, " marked ", p.gradedCount === 1 ? "assignment" : "assignments")), React.createElement("div", null, React.createElement("span", null, "Class average"), React.createElement("b", null, p.cohortAverage, "%"), React.createElement("small", null, vsClass === 0 ? "Right on the average" : vsClass > 0 ? "You're " + vsClass + " points above" : "You're " + Math.abs(vsClass) + " points below")), React.createElement("div", null, React.createElement("span", null, "This month vs last"), React.createElement("b", {
    className: delta == null ? "" : delta >= 0 ? "pg-up" : "pg-down"
  }, delta == null ? "—" : (delta > 0 ? "▲ " : delta < 0 ? "▼ " : "") + sign(delta) + "%"), React.createElement("small", null, delta == null ? p.monthAverage == null ? "No marks yet this month" : "Needs a month of history" : "Month average " + p.monthAverage + "%")))) : React.createElement("div", {
    className: "pg-empty"
  }, React.createElement("b", null, "🏁 Your ranking starts with your first marked assignment"), React.createElement("span", null, "Submit an assignment — once it's marked, you'll see where you stand in Grade ", p.grade, " and how you improve week by week."))), React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, "📈 Week by week"), React.createElement("div", {
    className: "pg-legend"
  }, React.createElement("i", {
    className: "lg-mine"
  }), " Me ", React.createElement("i", {
    className: "lg-class"
  }), " Class average")), hasWeeks ? React.createElement("div", {
    className: "pg-chart"
  }, React.createElement(TrendChart, {
    weeks: p.weeks
  })) : React.createElement("p", {
    className: "muted"
  }, "Your weekly line appears once you have marked assignments. Weeks without marks are left blank.")), React.createElement("div", {
    className: "card"
  }, React.createElement("h3", {
    style: {
      marginTop: 0
    }
  }, "🏅 Class leaderboard"), p.leaderboard.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No marked assignments in your grade yet.") : React.createElement("ol", {
    className: "lb-list"
  }, p.leaderboard.map(r => React.createElement("li", {
    key: r.rank + r.name + r.me,
    className: "lb-row" + (r.me ? " me" : "")
  }, React.createElement("span", {
    className: "lb-pos"
  }, medal(r.rank)), React.createElement("span", {
    className: "lb-name"
  }, r.me ? "You" : r.name, r.me && React.createElement("em", {
    className: "lb-you"
  }, "me")), React.createElement("div", {
    className: "lb-bar"
  }, React.createElement("div", {
    className: "lb-fill",
    style: {
      width: Math.min(100, r.average) + "%"
    }
  })), React.createElement("b", {
    className: "lb-score"
  }, r.average, "%")))), React.createElement("p", {
    className: "muted",
    style: {
      fontSize: "0.8rem",
      marginBottom: 0
    }
  }, "Ranked by average assignment marks in your grade. Classmates' names are shortened.")));
}
const monthStr = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
const monthLabel = m => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1, 1).toLocaleString("en", {
  month: "long",
  year: "numeric"
});
const shiftMonth = (m, n) => monthStr(new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1));
const monthOptions = selected => {
  const now = monthStr(new Date());
  const list = Array.from({
    length: 36
  }, (_, i) => shiftMonth(now, -i));
  return list.includes(selected) ? list : [...list, selected].sort().reverse();
};
function ParentSummariesPanel({
  goStudents
}) {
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
    try {
      setSent(JSON.parse(localStorage.getItem(sentKey) || "[]"));
    } catch (e) {
      setSent([]);
    }
  }, [month]);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr("");
    api.parentSummaries.list(month).then(r => {
      if (alive) setRows(r);
    }).catch(e => {
      if (alive) setErr(e.message);
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [month]);
  const text = r => lang === "si" ? r.messageSi : r.messageEn;
  function markSent(id) {
    const next = sent.includes(id) ? sent : [...sent, id];
    setSent(next);
    try {
      localStorage.setItem(sentKey, JSON.stringify(next));
    } catch (e) {}
  }
  function send(r) {
    if (!r.whatsappNumber) return;
    window.open("https://wa.me/" + r.whatsappNumber + "?text=" + encodeURIComponent(text(r)), "_blank", "noopener");
    markSent(r.studentId);
  }
  async function copy(r) {
    try {
      await navigator.clipboard.writeText(text(r));
      setCopied(r.studentId);
      setTimeout(() => setCopied(null), 1500);
    } catch (e) {
      alert("Couldn't copy — open the preview and copy it manually.");
    }
  }
  const reachable = rows.filter(r => r.whatsappNumber);
  const next = reachable.find(r => !sent.includes(r.studentId));
  const noPhone = rows.length - reachable.length;
  const sentCount = rows.filter(r => sent.includes(r.studentId)).length;
  return React.createElement("div", null, React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("div", null, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, "📨 Parent summaries"), React.createElement("p", {
    className: "muted",
    style: {
      margin: "4px 0 0"
    }
  }, "A short progress report for each student, ready to send to their parent on WhatsApp.")), React.createElement("div", {
    className: "ps-controls"
  }, React.createElement("div", {
    className: "ps-month"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "Previous month",
    onClick: () => setMonth(shiftMonth(month, -1))
  }, "‹"), React.createElement("select", {
    value: month,
    onChange: e => setMonth(e.target.value),
    "aria-label": "Month"
  }, monthOptions(month).map(m => React.createElement("option", {
    key: m,
    value: m
  }, monthLabel(m)))), React.createElement("button", {
    type: "button",
    "aria-label": "Next month",
    onClick: () => setMonth(shiftMonth(month, 1)),
    disabled: month >= monthStr(new Date())
  }, "›")), React.createElement("div", {
    className: "ps-lang",
    role: "tablist"
  }, React.createElement("button", {
    className: lang === "en" ? "on" : "",
    onClick: () => setLang("en")
  }, "English"), React.createElement("button", {
    className: lang === "si" ? "on" : "",
    onClick: () => setLang("si")
  }, "සිංහල")))), !loading && rows.length > 0 && React.createElement("div", {
    className: "ps-bar"
  }, React.createElement("span", null, React.createElement("b", null, rows.length), " students"), React.createElement("span", null, React.createElement("b", null, sentCount), " sent"), noPhone > 0 && React.createElement("span", {
    className: "ps-warn"
  }, React.createElement("b", null, noPhone), " without a parent number"), React.createElement("button", {
    className: "btn-inline",
    disabled: !next,
    onClick: () => next && send(next)
  }, next ? "Send next → " + next.name : "All sent ✓"))), err && React.createElement("p", {
    className: "message"
  }, "⚠ ", err), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : rows.length === 0 ? React.createElement("div", {
    className: "card"
  }, React.createElement("p", {
    className: "muted",
    style: {
      margin: 0
    }
  }, "No students yet.")) : React.createElement("div", {
    className: "ps-list"
  }, rows.map(r => {
    const done = sent.includes(r.studentId);
    const delta = r.average != null && r.prevMonthAverage != null ? Math.round((r.average - r.prevMonthAverage) * 10) / 10 : null;
    return React.createElement("div", {
      key: r.studentId,
      className: "ps-item" + (done ? " done" : "")
    }, React.createElement("div", {
      className: "ps-head"
    }, React.createElement("div", {
      className: "ps-who"
    }, React.createElement("b", null, r.name), React.createElement("span", {
      className: "muted"
    }, "Grade ", r.grade, " · ", r.parentPhone ? r.parentPhone : "no parent number")), React.createElement("div", {
      className: "ps-chips"
    }, React.createElement("span", {
      className: "ps-chip"
    }, "📊 ", r.average != null ? r.average + "%" : "no marks"), r.rank != null && React.createElement("span", {
      className: "ps-chip"
    }, "🏅 ", r.rank, "/", r.rankedCount), React.createElement("span", {
      className: "ps-chip"
    }, "📝 ", r.submitted, r.assignmentsTotal > 0 ? "/" + r.assignmentsTotal : ""), delta != null && React.createElement("span", {
      className: "ps-chip " + (delta >= 0 ? "up" : "down")
    }, delta >= 0 ? "▲ +" : "▼ ", delta, "%"), r.hasFees && React.createElement("span", {
      className: "ps-chip " + (r.unpaidDays ? "down" : "up")
    }, "💰 ", r.unpaidDays ? r.unpaidDays + " unpaid" : "paid")), React.createElement("div", {
      className: "ps-actions"
    }, r.whatsappNumber ? React.createElement("button", {
      className: "btn-inline wa",
      onClick: () => send(r)
    }, done ? "✓ Sent · resend" : "Send on WhatsApp") : React.createElement("button", {
      className: "link-btn",
      onClick: goStudents
    }, "Add parent number →"), React.createElement("button", {
      className: "link-btn",
      onClick: () => copy(r)
    }, copied === r.studentId ? "Copied ✓" : "Copy"), React.createElement("button", {
      className: "link-btn",
      onClick: () => setOpen(open === r.studentId ? null : r.studentId)
    }, open === r.studentId ? "Hide" : "Preview"))), open === r.studentId && React.createElement("div", {
      className: "wa-bubble"
    }, text(r)));
  })), React.createElement("p", {
    className: "muted",
    style: {
      fontSize: "0.8rem"
    }
  }, monthLabel(month), " · Marks are the assignment marks you entered (as percentages). \"Sent\" ticks are remembered on this device only."));
}
function StudentFees() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        setClasses(await api.myFees());
      } catch (e) {
        alert(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  const FEE_LABELS = Object.fromEntries(FEE_OPTIONS);
  const pendingCount = classes.reduce((n, c) => n + c.days.filter(d => d.status === "PENDING" && isDue(d)).length, 0);
  if (loading) return React.createElement("p", {
    className: "muted"
  }, "Loading…");
  if (classes.length === 0) return React.createElement("div", {
    className: "card"
  }, React.createElement("p", {
    className: "muted",
    style: {
      margin: 0
    }
  }, "You are not added to any class yet."));
  return React.createElement("div", null, pendingCount > 0 && React.createElement("div", {
    className: "fee-alert"
  }, React.createElement("span", null, "🔴"), React.createElement("span", null, "You have ", React.createElement("b", null, pendingCount), " pending payment ", pendingCount === 1 ? "day" : "days", ".")), classes.map(c => {
    const paid = c.days.filter(d => d.status === "PAID" || d.status === "WAIVED").length;
    return React.createElement("div", {
      className: "card",
      key: c.classId
    }, React.createElement("div", {
      className: "row-between"
    }, React.createElement("h3", {
      style: {
        margin: 0
      }
    }, c.className, React.createElement("span", {
      className: "muted",
      style: {
        fontWeight: "normal",
        fontSize: "0.8em"
      }
    }, " ", "· ", [c.subject, c.dayOfWeek, money(c.monthlyFee) + "/mo"].filter(Boolean).join(" · "))), c.days.length > 0 && React.createElement("span", {
      className: "muted"
    }, paid, "/", c.days.length, " settled")), c.days.length === 0 ? React.createElement("p", {
      className: "muted"
    }, "No class dates yet.") : React.createElement("div", {
      className: "table-wrap"
    }, React.createElement("table", {
      className: "table fee-table"
    }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "Date"), React.createElement("th", null, "Payment Status"))), React.createElement("tbody", null, c.days.map((d, i) => React.createElement("tr", {
      key: i
    }, React.createElement("td", null, fmtDate(d.date)), React.createElement("td", null, React.createElement("span", {
      className: "fee-pill fee-" + d.status.toLowerCase()
    }, FEE_LABELS[d.status] || d.status))))))));
  }));
}
function StudentNotes() {
  const [lessons, setLessons] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterGrade, setFilterGrade] = useState(null);
  useEffect(() => {
    (async () => {
      try {
        const [ls, ns] = await Promise.all([api.lessons.list(), api.resources.list(null, "NOTE")]);
        setLessons(ls);
        setNotes(ns);
      } catch (e) {
        alert(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  if (loading) return React.createElement("p", {
    className: "muted"
  }, "Loading…");
  if (lessons.length === 0) return React.createElement("div", {
    className: "card"
  }, React.createElement("p", {
    className: "muted"
  }, "No lessons yet."));
  const grades = [...new Set(lessons.map(l => l.grade))].sort();
  const shown = filterGrade === null ? lessons : lessons.filter(l => l.grade === filterGrade);
  return React.createElement("div", null, grades.length > 1 && React.createElement("div", {
    className: "grade-tabs"
  }, React.createElement("button", {
    className: "pill" + (filterGrade === null ? " active" : ""),
    onClick: () => setFilterGrade(null)
  }, "All"), grades.map(g => React.createElement("button", {
    key: g,
    className: "pill" + (filterGrade === g ? " active" : ""),
    onClick: () => setFilterGrade(g)
  }, "Grade ", g))), shown.map(l => {
    const ln = notes.filter(n => n.lessonId === l.id);
    return React.createElement("div", {
      className: "card",
      key: l.id
    }, React.createElement("h3", null, l.lessonNo ? "Lesson " + l.lessonNo + ": " : "", l.title, " ", React.createElement("span", {
      className: "muted",
      style: {
        fontWeight: "normal",
        fontSize: "0.8em"
      }
    }, "· Grade ", l.grade)), l.description && React.createElement("p", {
      className: "muted"
    }, l.description), ln.length === 0 ? React.createElement("p", {
      className: "muted"
    }, "No notes yet.") : React.createElement("ul", {
      className: "file-list"
    }, ln.map(n => React.createElement("li", {
      key: n.id
    }, React.createElement("span", null, "📄 ", n.title, " ", React.createElement("span", {
      className: "muted"
    }, "(", n.originalName, ")")), React.createElement("button", {
      className: "link-btn",
      onClick: () => api.downloadFile(api.resources.downloadUrl(n.id), n.originalName)
    }, "Download")))));
  }));
}
function StudentPapers() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        setPapers(await api.resources.list(null, "PAPER"));
      } catch (e) {
        alert(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  return React.createElement("div", {
    className: "card"
  }, React.createElement("h3", null, "Papers"), loading ? React.createElement("p", {
    className: "muted"
  }, "Loading…") : papers.length === 0 ? React.createElement("p", {
    className: "muted"
  }, "No papers yet.") : React.createElement("ul", {
    className: "file-list"
  }, papers.map(p => React.createElement("li", {
    key: p.id
  }, React.createElement("span", null, "📝 ", p.title, " ", React.createElement("span", {
    className: "muted"
  }, "· Grade ", p.grade, " · ", p.originalName)), React.createElement("button", {
    className: "link-btn",
    onClick: () => api.downloadFile(api.resources.downloadUrl(p.id), p.originalName)
  }, "Download")))));
}
function StudentAssignments() {
  const [items, setItems] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    try {
      const [as, ms] = await Promise.all([api.assignments.list(), api.submissions.mine()]);
      setItems(as);
      setSubs(ms);
    } catch (e) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  if (loading) return React.createElement("p", {
    className: "muted"
  }, "Loading…");
  if (items.length === 0) return React.createElement("div", {
    className: "card"
  }, React.createElement("p", {
    className: "muted"
  }, "No assignments yet."));
  return React.createElement("div", null, items.map(a => React.createElement(StudentAssignmentItem, {
    key: a.id,
    a: a,
    sub: subs.find(s => s.assignmentId === a.id),
    onChange: load
  })));
}
function StudentAssignmentItem({
  a,
  sub,
  onChange
}) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();
  async function submit(e) {
    e.preventDefault();
    if (!file) {
      alert("Choose your answer file first");
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("assignmentId", a.id);
      fd.append("file", file);
      await api.submissions.submit(fd);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      onChange();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }
  return React.createElement("div", {
    className: "card"
  }, React.createElement("div", {
    className: "row-between"
  }, React.createElement("h3", {
    style: {
      margin: 0
    }
  }, a.title, " ", React.createElement("span", {
    className: "muted",
    style: {
      fontWeight: "normal",
      fontSize: "0.8em"
    }
  }, "· Grade ", a.grade)), a.dueDate && React.createElement("span", {
    className: "muted"
  }, "Due ", a.dueDate)), a.description && React.createElement("p", {
    className: "muted"
  }, a.description), a.hasQuestionFile && React.createElement("button", {
    className: "link-btn",
    style: {
      marginLeft: 0
    },
    onClick: () => api.downloadFile(api.assignments.questionUrl(a.id), a.questionOriginalName)
  }, "Download question"), React.createElement("hr", {
    className: "sep"
  }), sub ? React.createElement("div", null, React.createElement("p", {
    style: {
      margin: "6px 0"
    }
  }, "✅ Submitted: ", React.createElement("b", null, sub.originalName), " ", React.createElement("span", {
    className: "muted"
  }, "on ", new Date(sub.submittedAt).toLocaleString())), sub.marks != null ? React.createElement("div", {
    className: "graded"
  }, React.createElement("b", null, "Marks: ", sub.marks), sub.feedback && React.createElement("p", {
    style: {
      margin: "6px 0 0"
    }
  }, React.createElement("span", {
    className: "muted"
  }, "Feedback:"), " ", sub.feedback)) : React.createElement("p", {
    className: "muted"
  }, "Not marked yet.")) : React.createElement("p", {
    className: "muted"
  }, "Not submitted yet."), React.createElement("form", {
    onSubmit: submit,
    className: "form-inline",
    style: {
      marginTop: 10
    }
  }, React.createElement("input", {
    type: "file",
    ref: fileRef,
    onChange: e => setFile(e.target.files[0])
  }), React.createElement("button", {
    className: "btn-inline",
    disabled: busy
  }, busy ? "Uploading…" : sub ? "Re-submit" : "Submit answer")));
}
ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App, null));
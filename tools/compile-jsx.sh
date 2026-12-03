#!/bin/sh
# Re-compiles src/main/resources/jsx/app.jsx -> static/js/app.js using Babel inside headless Edge
# (no Node needed). Start the app first (mvn spring-boot:run), then run this from the project root.
# The page loads the compiled js/app.js, so Babel no longer runs in every visitor's browser.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STATIC="$ROOT/target/classes/static"
TMP="$ROOT/target/lms-jsx.out"
cp "$ROOT/src/main/resources/jsx/app.jsx" "$STATIC/tmp_app.jsx"
cat > "$STATIC/tmp_compile.html" <<'HTML'
<!doctype html><html><body><pre id="out">PENDING</pre>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<script>
fetch('/tmp_app.jsx').then(r=>r.text()).then(src=>{
  try { document.getElementById('out').textContent = 'OK\n' + Babel.transform(src,{presets:[['react',{runtime:'classic'}]],comments:false}).code; }
  catch(e){ document.getElementById('out').textContent = 'ERR ' + e.message; }
});
</script></body></html>
HTML
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; [ -f "$EDGE" ] || EDGE="/c/Program Files/Microsoft/Edge/Application/msedge.exe"
"$EDGE" --headless=new --disable-gpu --user-data-dir="$ROOT/target/edge-profile" --virtual-time-budget=40000 --dump-dom http://localhost:8080/tmp_compile.html > "$TMP.html" 2>/dev/null || true
rm -f "$STATIC/tmp_compile.html" "$STATIC/tmp_app.jsx"
python - "$TMP.html" "$ROOT/src/main/resources/static/js/app.js" <<'PY'
import re, html, sys
t = html.unescape(re.search(r'<pre id="out">(.*?)</pre>', open(sys.argv[1], encoding="utf-8").read(), re.S).group(1))
assert t.startswith("OK\n"), t[:300]
open(sys.argv[2], "w", encoding="utf-8").write("/* Compiled from src/main/resources/jsx/app.jsx - run tools/compile-jsx.sh after editing the JSX. */\n" + t[3:])
print("compiled", len(t), "chars")
PY
rm -f "$TMP.html"

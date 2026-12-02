/* Kung Fu mini-game engine (plain canvas, no libraries).
   window.KungFu.create(canvas, { onWin(level), onLose(level) }) -> controller
   controller: startLevel(n), press(key, down), celebrate(), stop()
   keys: left right jump punch kick block */
(function () {
  "use strict";
  var W = 800, H = 400, GROUND = 330, FPS = 60;

  var THEMES = [
    { name: "Sunrise Dojo",   sky: ["#ffd166", "#ff9770"], far: "#e76f51", near: "#9c4a2f", ground: "#c9884a", line: "#7a4a22" },
    { name: "Bamboo Forest",  sky: ["#a8e6a1", "#3fb68b"], far: "#2f9e6e", near: "#1f7a52", ground: "#7fc06a", line: "#3d7a35" },
    { name: "Temple Sunset",  sky: ["#ff7eb3", "#ff758c"], far: "#b5446e", near: "#7a2d52", ground: "#d98a9a", line: "#8a3b5a" },
    { name: "Moonlit Roof",   sky: ["#2b2d6e", "#6a4c93"], far: "#3a3d8f", near: "#23255f", ground: "#5b5a9a", line: "#2f2d63" },
    { name: "Volcano Arena",  sky: ["#ff512f", "#f09819"], far: "#8b1e1e", near: "#5a1212", ground: "#9c4a2a", line: "#5a2a14" }
  ];
  var NAMES = ["Rookie Ninja", "Street Monk", "Bamboo Bandit", "Dojo Rival", "MASTER CHEN",
               "Iron Fist", "Jade Viper", "Storm Crane", "Night Tiger", "MASTER LEE",
               "Red Dragon", "Shadow Blade", "Thunder Palm", "Ghost Monk", "MASTER WU",
               "Steel Phoenix", "Sky Breaker", "Ice Tiger", "Fury Panda", "GRAND MASTER"];

  function cfg(n) {
    var boss = n % 5 === 0;
    return {
      n: n, boss: boss, name: NAMES[n - 1] || "Fighter",
      theme: THEMES[(n - 1) % THEMES.length],
      hp: Math.round((30 + n * 6) * (boss ? 1.5 : 1)),
      speed: 0.9 + n * 0.075 + (boss ? 0.2 : 0),
      cooldown: Math.max(34, Math.round(100 - n * 3.2)),
      windup: Math.max(9, Math.round(22 - n * 0.7)),
      dmg: Math.round((4 + n * 0.55) * (boss ? 1.25 : 1)),
      block: Math.max(0, (n - 6) * 0.03),
      scale: boss ? 1.28 : 1,
      color: "hsl(" + ((n * 47 + 200) % 360) + ",75%,52%)",
      belt: "hsl(" + ((n * 47 + 60) % 360) + ",85%,55%)"
    };
  }

  function create(canvas, cb) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var keys = { left: 0, right: 0, jump: 0, punch: 0, kick: 0, block: 0 };
    var prevPunch = 0, prevKick = 0, prevJump = 0;
    var map = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right",
                ArrowUp: "jump", w: "jump", W: "jump", " ": "jump",
                j: "punch", J: "punch", z: "punch", Z: "punch",
                k: "kick", K: "kick", x: "kick", X: "kick",
                l: "block", L: "block", c: "block", C: "block" };
    function onKey(down) {
      return function (e) {
        var k = map[e.key];
        if (!k) return;
        e.preventDefault();
        keys[k] = down ? 1 : 0;
      };
    }
    var kd = onKey(true), ku = onKey(false);
    function clearKeys() { for (var k in keys) keys[k] = 0; }
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", clearKeys);

    var level = cfg(1), state = "idle", stateT = 0, introT = 0, shake = 0, frame = 0;
    var particles = [], player, enemy;

    function fighter(x, face, hp, c) {
      return { x: x, y: GROUND, vy: 0, face: face, hp: hp, max: hp, atk: null, cd: 0, hurt: 0, blk: 0,
               wp: 0, ko: 0, c: c, belt: "#f5f5f5", scale: 1, walking: 0, retreat: 0 };
    }
    function startLevel(n) {
      level = cfg(n);
      player = fighter(210, 1, 100, "#f8f9fa");
      player.belt = "#ffd60a"; player.band = "#ef233c";
      enemy = fighter(590, -1, level.hp, level.color);
      enemy.belt = level.belt; enemy.band = "#111"; enemy.scale = level.scale;
      enemy.cd = 50;
      particles = []; state = "intro"; introT = 70;
    }

    function spark(x, y, color, n) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4;
        particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, life: 22 + Math.random() * 16,
                         c: color || ["#ffd60a", "#ff4d6d", "#4cc9f0", "#80ed99"][(Math.random() * 4) | 0], g: 0.18 });
      }
    }
    function celebrate() {
      for (var i = 0; i < 160; i++) {
        particles.push({ x: Math.random() * W, y: -10 - Math.random() * 200, vx: (Math.random() - 0.5) * 2,
                         vy: 1 + Math.random() * 3, life: 160 + Math.random() * 80, g: 0.02,
                         c: "hsl(" + ((Math.random() * 360) | 0) + ",90%,60%)", big: 1 });
      }
    }

    // ---- combat ----
    function startAttack(f, type) {
      if (f.atk || f.cd > 0 || f.ko) return;
      var isPunch = type === "punch";
      f.atk = { type: type, t: 0, dur: isPunch ? 16 : 26, active: isPunch ? 5 : 9, done: false,
                windup: f.isEnemy ? level.windup : 0 };
      if (f.isEnemy) { f.atk.dur += level.windup; f.atk.active += level.windup; }
    }
    function reach(f, type) { return (type === "punch" ? 62 : 80) * f.scale; }
    function damageOf(f, type) {
      if (f.isEnemy) return level.dmg * (type === "kick" ? 1.3 : 1);
      return type === "punch" ? 7 : 12;
    }
    function tryHit(att, def) {
      var a = att.atk;
      var dx = (def.x - att.x) * att.face;
      if (dx < -10 || dx > reach(att, a.type) + 20) return;     // out of range / behind
      if (def.y < GROUND - 34) return;                          // target is jumping: dodges
      if (def.hurt > 0 || def.ko) return;
      var d = damageOf(att, a.type);
      var blocked = def.blk > 0 && ((def.x - att.x) * def.face < 0);   // blocking while facing attacker
      if (blocked) { d *= 0.2; spark(def.x - def.face * 14, def.y - 70, "#4cc9f0", 6); }
      else { def.hurt = 14; def.x += att.face * 14; shake = Math.max(shake, a.type === "kick" ? 7 : 4); spark(def.x, def.y - 70, null, 12); }
      def.hp = Math.max(0, def.hp - d);
      if (def.hp <= 0) def.ko = 1;
    }

    function update() {
      frame++;
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--;
        if (p.life <= 0) particles.splice(i, 1);
      }
      if (shake > 0) shake *= 0.85;
      if (state === "idle" || !player) return;

      if (state === "intro") { if (--introT <= 0) state = "fight"; return; }

      if (state === "won" || state === "lost") {
        stateT++;
        if (stateT === 70) { if (state === "won") cb.onWin(level.n); else cb.onLose(level.n); }
        return;
      }

      // ---- player input ----
      var p = player, e = enemy;
      p.blk = keys.block && !p.atk && p.y >= GROUND ? 1 : 0;
      p.walking = 0;
      if (!p.atk && !p.blk && p.hurt <= 0) {
        if (keys.left) { p.x -= 3.2; p.walking = 1; }
        if (keys.right) { p.x += 3.2; p.walking = 1; }
      }
      if (keys.jump && !prevJump && p.y >= GROUND && !p.atk && p.hurt <= 0) p.vy = -11;
      prevJump = keys.jump;
      if (keys.punch && !prevPunch) startAttack(p, "punch");
      if (keys.kick && !prevKick) startAttack(p, "kick");
      prevPunch = keys.punch; prevKick = keys.kick;

      // ---- enemy AI ----
      e.isEnemy = true;
      var dist = Math.abs(p.x - e.x);
      e.face = p.x < e.x ? -1 : 1;
      e.walking = 0;
      if (!e.atk && e.hurt <= 0 && !e.ko && !p.ko) {
        if (e.retreat > 0) { e.x -= e.face * level.speed * 1.2; e.retreat--; e.walking = 1; }
        else if (dist > reach(e, "punch") * 0.8) { e.x += e.face * level.speed; e.walking = 1; }
        else if (e.cd <= 0) {
          startAttack(e, Math.random() < 0.25 + level.n * 0.01 ? "kick" : "punch");
          if (Math.random() < 0.4) e.retreat = 22;
        }
        // sometimes block when the player attacks
        if (p.atk && dist < 110 && e.blk <= 0 && Math.random() < level.block / 18) e.blk = 18;
      }
      if (e.blk > 0) e.blk--;

      // ---- attacks, gravity, timers ----
      [p, e].forEach(function (f) {
        if (f.atk) {
          f.atk.t++;
          if (!f.atk.done && f.atk.t === f.atk.active) { f.atk.done = true; tryHit(f, f === p ? e : p); }
          if (f.atk.t >= f.atk.dur) { f.atk = null; f.cd = f.isEnemy ? Math.max(8, level.cooldown - 20) : (f.lastType === "kick" ? 14 : 8); }
        }
        if (f.atk) f.lastType = f.atk.type;
        if (f.cd > 0 && !f.atk) f.cd--;
        if (f.hurt > 0) f.hurt--;
        f.vy += 0.6; f.y += f.vy;
        if (f.y >= GROUND) { f.y = GROUND; f.vy = 0; }
        f.x = Math.max(60, Math.min(W - 60, f.x));
        if (f.walking) f.wp += 0.22;
      });
      // keep fighters from overlapping
      var gap = 34 * e.scale;
      if (Math.abs(p.x - e.x) < gap && p.y >= GROUND - 30) {
        var push = (gap - Math.abs(p.x - e.x)) / 2;
        if (p.x <= e.x) { p.x -= push; e.x += push; } else { p.x += push; e.x -= push; }
      }
      p.face = e.x >= p.x ? 1 : -1;

      if (e.ko) { state = "won"; stateT = 0; spark(e.x, e.y - 60, null, 40); }
      else if (p.ko) { state = "lost"; stateT = 0; }
    }

    // ---- drawing ----
    function drawBackground() {
      var th = level.theme;
      var g = ctx.createLinearGradient(0, 0, 0, GROUND);
      g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // sun / moon
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(640, 80, 34, 0, 7); ctx.fill();
      // far mountains
      ctx.fillStyle = th.far;
      ctx.beginPath(); ctx.moveTo(0, GROUND);
      for (var x = 0; x <= W; x += 80) ctx.lineTo(x, GROUND - 70 - ((x * 37) % 60));
      ctx.lineTo(W, GROUND); ctx.fill();
      // near hills with bamboo / pillars
      ctx.fillStyle = th.near;
      ctx.beginPath(); ctx.moveTo(0, GROUND);
      for (x = 0; x <= W; x += 100) ctx.lineTo(x, GROUND - 30 - ((x * 53) % 40));
      ctx.lineTo(W, GROUND); ctx.fill();
      ctx.strokeStyle = th.line; ctx.lineWidth = 7; ctx.lineCap = "round";
      for (x = 40; x < W; x += 130) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x + 6, GROUND - 120 - ((x * 7) % 50)); ctx.stroke(); }
      // ground
      ctx.fillStyle = th.ground; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (x = 0; x < W; x += 60) ctx.fillRect(x, GROUND + 14, 34, 4);
    }

    function limb(x1, y1, x2, y2, w, c) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function drawFighter(f) {
      ctx.save();
      // shadow
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      var air = Math.max(0, (GROUND - f.y) / 120);
      ctx.beginPath(); ctx.ellipse(f.x, GROUND + 6, 30 * f.scale * (1 - air * 0.4), 7, 0, 0, 7); ctx.fill();
      ctx.translate(f.x, f.y);
      ctx.scale(f.face * f.scale, f.scale);
      if (f.ko) { ctx.rotate(-Math.min(1, (stateT || 0) / 14) * 1.35 + (f.ko ? -0.1 : 0)); ctx.translate(0, 0); }
      var skin = "#f1c27d", gi = f.c, dark = "rgba(0,0,0,0.25)";
      var a = f.atk, prog = a ? Math.min(1, a.t / a.dur) : 0;
      var punch = a && a.type === "punch", kick = a && a.type === "kick";
      var ext = a ? Math.sin(Math.min(1, Math.max(0, (a.t - (f.isEnemy ? level.windup : 0)) / (a.dur - (f.isEnemy ? level.windup : 0)))) * Math.PI) : 0;
      var air2 = f.y < GROUND - 4;
      var sw = Math.sin(f.wp) * 14;
      // back leg
      if (air2) limb(0, -40, -14, -18, 11, dark); else limb(0, -40, -8 - sw, 0, 11, dark);
      // headband tails
      limb(-6, -99, -26, -92 + Math.sin(frame / 5) * 3, 4, f.band || "#ef233c");
      // back arm
      limb(-2, -80, f.blk ? 14 : 8, f.blk ? -96 : -66, 9, dark);
      // torso
      limb(0, -42, 0, -82, 20, gi);
      limb(0, -50, 0, -50, 22, f.belt); ctx.fillStyle = f.belt; ctx.fillRect(-11, -52, 22, 6);
      // front leg
      if (kick) limb(0, -40, 14 + ext * 52, -40 - ext * 12 + (1 - ext) * 20, 12, gi);
      else if (air2) limb(0, -40, 20, -24, 12, gi);
      else limb(0, -40, 8 + sw, 0, 12, gi);
      ctx.fillStyle = skin;
      if (kick) { ctx.beginPath(); ctx.arc(18 + ext * 52, -40 - ext * 12 + (1 - ext) * 20, 6, 0, 7); ctx.fill(); }
      // head
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(3, -98, 13, 0, 7); ctx.fill();
      ctx.fillStyle = f.band || "#ef233c"; ctx.fillRect(-9, -106, 24, 6);
      ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(9, -97, 2, 0, 7); ctx.fill();
      if (f.hurt > 0) { ctx.strokeStyle = "#222"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(5, -101); ctx.lineTo(12, -94); ctx.moveTo(12, -101); ctx.lineTo(5, -94); ctx.stroke(); }
      // front arm
      var fx, fy;
      if (f.blk) { fx = 20; fy = -92; }
      else if (punch) { fx = 14 + ext * 50; fy = -80; }
      else { fx = 20; fy = -70 + Math.sin(frame / 9) * 2; }
      limb(2, -80, fx, fy, 11, gi);
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(fx, fy, 7, 0, 7); ctx.fill();
      // block shield glow
      if (f.blk > 0) {
        ctx.strokeStyle = "rgba(76,201,240,0.9)"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(14, -80, 40, -1.2, 1.2); ctx.stroke();
      }
      // enemy wind-up warning
      if (f.isEnemy && a && a.t < level.windup) {
        ctx.fillStyle = "#ffd60a"; ctx.font = "bold 22px sans-serif"; ctx.fillText("!", 6, -122);
      }
      ctx.restore();
    }

    function bar(x, y, w, v, max, color, label, right) {
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(x - 3, y - 3, w + 6, 22);
      ctx.fillStyle = "#3a3a3a"; ctx.fillRect(x, y, w, 16);
      var pw = Math.max(0, v / max) * w;
      ctx.fillStyle = color; ctx.fillRect(right ? x + w - pw : x, y, pw, 16);
      ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif";
      ctx.textAlign = right ? "right" : "left";
      ctx.fillText(label, right ? x + w : x, y - 8);
      ctx.textAlign = "left";
    }

    function draw() {
      ctx.save();
      if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawBackground();
      if (player && state !== "idle") {
        drawFighter(enemy); drawFighter(player);
      } else {
        // idle title scene: two fighters waiting
        var d1 = fighter(250, 1, 1, "#f8f9fa"); d1.belt = "#ffd60a"; d1.band = "#ef233c";
        var d2 = fighter(550, -1, 1, "#ff6b6b"); d2.belt = "#ffd60a"; d2.band = "#111";
        drawFighter(d2); drawFighter(d1);
      }
      particles.forEach(function (p) {
        ctx.fillStyle = p.c; var s = p.big ? 7 : 4;
        ctx.fillRect(p.x, p.y, s, s);
      });
      ctx.restore();
      // HUD
      if (player && state !== "idle") {
        bar(24, 34, 300, player.hp, player.max, "#80ed99", "YOU", false);
        bar(W - 324, 34, 300, enemy.hp, enemy.max, level.boss ? "#c026d3" : "#ff595e", level.name, true);
        ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(W / 2 - 62, 8, 124, 28);
        ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("LEVEL " + level.n + (level.boss ? " · BOSS" : ""), W / 2, 28);
        ctx.font = "12px sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillText(level.theme.name, W / 2, 56);
        ctx.textAlign = "left";
        if (state === "intro") banner(level.boss ? "BOSS FIGHT!" : "FIGHT!", level.boss ? "#ff4d6d" : "#ffd60a");
        if (state === "won") banner("K.O.!", "#80ed99");
        if (state === "lost") banner("DEFEATED", "#ff4d6d");
      }
    }
    function banner(text, color) {
      ctx.font = "900 64px sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 8; ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.strokeText(text, W / 2, 190);
      ctx.fillStyle = color; ctx.fillText(text, W / 2, 190); ctx.textAlign = "left";
    }

    // ---- fixed-timestep loop (same speed on 60/120/144 Hz screens) ----
    var raf = 0, last = 0, acc = 0, running = true;
    function loop(ts) {
      if (!running) return;
      if (!last) last = ts;
      acc += Math.min(100, ts - last); last = ts;
      var step = 1000 / FPS;
      while (acc >= step) { update(); acc -= step; }
      draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return {
      startLevel: startLevel,
      press: function (k, down) { if (k in keys) keys[k] = down ? 1 : 0; },
      celebrate: celebrate,
      step: function () { update(); },
      peek: function () { return { player: player, enemy: enemy, state: state }; },
      idle: function () { state = "idle"; },
      stop: function () {
        running = false; cancelAnimationFrame(raf);
        window.removeEventListener("keydown", kd);
        window.removeEventListener("keyup", ku);
        window.removeEventListener("blur", clearKeys);
      }
    };
  }

  window.KungFu = { create: create, config: cfg };
})();

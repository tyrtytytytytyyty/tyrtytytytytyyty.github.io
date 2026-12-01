(function () {
  var API = "https://jrotc-board.thecoolwolfguy09.workers.dev";
  var Q = window.JROTC_QUESTIONS, JL = window.JL;
  var $ = function (id) { return document.getElementById(id); };
  var KEY_NAME = "jrotc:name", state = { name: "", day: null, drill: null, stage: 0, practice: false, locked: false };

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function dayKey(name) { return "jrotc:day:" + name.toLowerCase(); }
  function loadDay() {
    var s = null; try { s = JSON.parse(lsGet(dayKey(state.name))); } catch (e) {}
    state.day = JL.loadDay(s, state.name, JL.today());
  }
  function saveDay() { lsSet(dayKey(state.name), JSON.stringify(state.day)); }

  function show(id) { ["vName", "vHome", "vQuiz", "vDone"].forEach(function (v) { $(v).classList.toggle("hide", v !== id); }); }
  function post(stage, done) {
    if (state.practice) return;
    fetch(API + "/progress", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: state.name, stage: stage, done: done, date: state.day.date }) })
      .then(loadBoard).catch(function () {});
  }

  function home() {
    loadDay(); state.practice = false;
    var d = state.day, g = JL.stageGate(d);
    $("whoName").textContent = state.name;
    $("s1b").style.width = d.stage1 ? "100%" : "0"; $("s1t").textContent = d.stage1 ? "done" : "to do";
    $("s2b").style.width = d.stage2 ? "100%" : "0"; $("s2t").textContent = d.stage2 ? "done" : d.stage1 ? "to do" : "locked";
    if (g === 3) { show("vDone"); return; }
    $("resume").textContent = g === 1 ? "Start stage 1" : "Start stage 2";
    show("vHome");
  }

  function startStage(n) {
    state.stage = n; state.drill = JL.makeDrill(Q.length);
    post(n, false); show("vQuiz"); render();
  }

  function render() {
    var dr = state.drill, i = dr.current();
    $("fb").innerHTML = ""; $("next").classList.add("hide"); state.locked = false;
    $("qStage").textContent = state.stage === 1 ? "Stage 1: multiple choice" : "Stage 2: type the answer";
    $("qCount").textContent = dr.correctCount() + " / " + dr.total();
    $("qBar").style.width = (100 * dr.correctCount() / dr.total()) + "%";
    if (i < 0) return finishStage();
    var item = Q[i];
    $("qText").textContent = item.q;
    var box = $("choices"); box.innerHTML = "";
    if (state.stage === 1) {
      $("typeForm").classList.add("hide");
      JL.buildChoices(item, Q).forEach(function (c) {
        var b = document.createElement("button"); b.className = "btn"; b.textContent = c;
        b.onclick = function () { answer(JL.norm(c) === JL.norm(item.a), item, b); };
        box.appendChild(b);
      });
    } else {
      $("typeForm").classList.remove("hide"); $("ans").value = ""; $("submit").disabled = false; $("ans").focus();
    }
  }

  function answer(ok, item, btn) {
    if (state.locked) return; state.locked = true;
    state.drill.answer(ok);
    if (state.stage === 1) {
      Array.prototype.forEach.call($("choices").children, function (b) {
        b.disabled = true;
        if (JL.norm(b.textContent) === JL.norm(item.a)) b.classList.add("ok");
      });
      if (!ok && btn) btn.classList.add("bad");
    } else { $("submit").disabled = true; }
    $("fb").innerHTML = '<div class="fb ' + (ok ? "ok" : "bad") + '"></div>';
    $("fb").firstChild.textContent = ok ? "Correct." : "Not quite. Answer: " + item.a + " (it will come back)";
    $("qCount").textContent = state.drill.correctCount() + " / " + state.drill.total();
    $("qBar").style.width = (100 * state.drill.correctCount() / state.drill.total()) + "%";
    $("next").classList.remove("hide"); $("next").focus();
  }

  function finishStage() {
    if (!state.practice) {
      if (state.stage === 1) state.day.stage1 = true; else { state.day.stage1 = true; state.day.stage2 = true; }
      saveDay(); post(state.stage, true);
    }
    if (state.stage === 1 && !state.practice) { home(); } else { state.practice = false; home(); }
  }

  $("go").onclick = function () {
    var n = $("nm").value.replace(/\s+/g, " ").trim();
    if (!n || n.length > 30) { $("nm").focus(); return; }
    state.name = n; lsSet(KEY_NAME, n); home(); loadBoard();
  };
  $("nm").addEventListener("keydown", function (e) { if (e.key === "Enter") $("go").click(); });
  $("switch").onclick = function () { show("vName"); $("nm").value = state.name; };
  $("resume").onclick = function () { startStage(JL.stageGate(state.day)); };
  $("again").onclick = function () { state.practice = true; startStage(1); };
  $("next").onclick = render;
  $("typeForm").onsubmit = function (e) {
    e.preventDefault(); if (state.locked) return;
    var item = Q[state.drill.current()];
    answer(JL.isMatch($("ans").value, item.a), item);
  };

  function loadBoard() {
    fetch(API + "/board?date=" + JL.today()).then(function (r) { return r.json(); }).then(function (b) {
      if (!b.people) throw 0;
      $("bCount").textContent = b.complete + " of " + b.total + " complete today";
      $("bErr").textContent = b.total ? "" : "Nobody yet today.";
      var ul = $("bList"); ul.innerHTML = "";
      b.people.forEach(function (p) {
        var li = document.createElement("li"), n = document.createElement("span"), t = document.createElement("span");
        n.textContent = p.name; t.className = "tag" + (p.status === "complete" ? " done" : "");
        t.textContent = p.status === "complete" ? "complete" : "in progress (stage " + p.stage + ")";
        li.appendChild(n); li.appendChild(t); ul.appendChild(li);
      });
    }).catch(function () { $("bErr").textContent = "Board unavailable right now. Your drill still works."; });
  }

  var saved = lsGet(KEY_NAME);
  if (saved) { state.name = saved; home(); } else show("vName");
  loadBoard(); setInterval(loadBoard, 20000);
})();

// outputs/pitstop-owner/dist/daily-access-ui.js
async function unlockCalculator(call, auth, sdk, { endpoint = "calculatorAccess", names } = {}) {
  const panel = document.getElementById("calculator-login"), form = panel.querySelector("form"), password = panel.querySelector("input[type=password]"), remember = panel.querySelector("input[type=checkbox]"), error = panel.querySelector("[role=alert]"), button = panel.querySelector("button");
  const actor = document.createElement("select");
  actor.required = true;
  actor.setAttribute("aria-label", "Tu nombre");
  actor.append(new Option("Selecciona tu nombre", ""));
  const label = document.createElement("label");
  label.textContent = "Tu nombre";
  label.append(actor);
  password.parentNode.insertBefore(label, password.previousElementSibling);
  try {
    const people = names || (await call("ownerSellers")({ action: "list" })).data.names;
    for (const name of people) actor.add(new Option(name, name));
    try {
      actor.value = localStorage.getItem(endpoint + "-actor") || "";
    } catch {
    }
  } catch {
    error.textContent = "No se pudo cargar el equipo. Recarga la p\xE1gina.";
  }
  let expires = 0, pending2;
  const lock2 = () => {
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    document.documentElement.classList.add("calculator-locked");
    panel.hidden = false;
    password.focus();
  };
  const accept = (data2) => {
    expires = Date.now() + data2.expiresAt - data2.serverNow;
    panel.hidden = true;
    document.documentElement.classList.remove("calculator-locked");
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    error.textContent = "";
    try {
      const { data: data2 } = await call(endpoint)({ action: "login", password: password.value, actor: actor.value });
      await sdk.setPersistence(auth, remember.checked ? sdk.browserLocalPersistence : sdk.browserSessionPersistence);
      try {
        localStorage.setItem(endpoint + "-actor", actor.value);
      } catch {
      }
      password.value = "";
      accept(data2);
      pending2?.();
      pending2 = null;
    } catch (e2) {
      error.textContent = e2.code === "functions/permission-denied" ? "Contrase\xF1a incorrecta." : e2.code === "functions/resource-exhausted" ? "Demasiados intentos. Espera 15 minutos." : "No se pudo ingresar. Revisa tu conexi\xF3n e intenta nuevamente.";
    } finally {
      button.disabled = false;
    }
  });
  const wait = () => new Promise((resolve) => {
    pending2 = resolve;
    lock2();
  });
  try {
    const { data: data2 } = await call(endpoint)({ action: "status" });
    if (data2.valid) accept(data2);
    else await wait();
  } catch {
    error.textContent = "No se pudo verificar el acceso. Ingresa nuevamente.";
    await wait();
  }
  const check = () => {
    if (Date.now() >= expires) lock2();
  };
  setInterval(check, 15e3);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  return async (name, data2) => {
    if (Date.now() >= expires) {
      lock2();
      throw Error("Ingresa la contrase\xF1a de hoy.");
    }
    try {
      return await call(name)(data2);
    } catch (e) {
      if (e.code === "functions/permission-denied") {
        const { data: status2 } = await call(endpoint)({ action: "status" });
        if (!status2.valid) lock2();
      }
      throw e;
    }
  };
}

// outputs/pitstop-owner/dist/config.js
var firebaseConfig = {
  apiKey: "AIzaSyATSzfKdW4KHc5IRsZh5rDJoOQyqroojQ4",
  authDomain: "pitstop-cbe24.firebaseapp.com",
  projectId: "pitstop-cbe24",
  appId: "1:90657894963:web:9f7ae390f8c679a7c46946"
};
var region = "us-central1";
var appCheckSiteKey = "6LeDqMotAAAAAJ_CNs1-e59S8--oW2IQP43-1n1O";

// outputs/pitstop-owner/dist/change-key.js
function requestChangeKey(deletion = false) {
  return new Promise((resolve, reject) => {
    const dialog = document.createElement("dialog");
    dialog.className = "change-key-dialog";
    dialog.innerHTML = '<form><h2>Autorizar cambio</h2><p>Introduce la clave del administrador para realizar esta acci\xF3n.</p><label>Clave del administrador<input type="password" required maxlength="128" autocomplete="off" autofocus></label><div class="management-actions"><button type="button">Cancelar</button><button type="submit" class="primary">Confirmar cambio</button></div></form>';
    if (deletion) {
      dialog.querySelector("h2").textContent = "Autorizar eliminaci\xF3n";
      dialog.querySelector("p").textContent = "Introduce la clave del administrador para eliminar este movimiento.";
      dialog.querySelector("label").firstChild.textContent = "Clave del administrador";
      dialog.querySelector("button[type=submit]").textContent = "Autorizar eliminaci\xF3n";
    }
    const finish = (value) => {
      dialog.querySelector("input").value = "";
      dialog.close();
      dialog.remove();
      value ? resolve(value) : reject(new Error("Cambio cancelado."));
    };
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      finish(dialog.querySelector("input").value);
    };
    dialog.querySelector("button[type=button]").onclick = () => finish(null);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      finish(null);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

// outputs/pitstop-owner/dist/salary-model.js
function salaryRange(from, to) {
  const valid = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= "2020-01-01" && d <= "2100-12-31" && (/* @__PURE__ */ new Date(d + "T12:00:00Z")).toISOString().slice(0, 10) === d;
  if (!valid(from) || !valid(to) || from > to) throw Error("Revisa las fechas inicial y final.");
  const n = Math.round((Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / 864e5) + 1;
  if (n > 366) throw Error("Selecciona un m\xE1ximo de 366 d\xEDas.");
  return Array.from({ length: n }, (_, i) => new Date(Date.parse(from + "T12:00:00Z") + i * 864e5).toISOString().slice(0, 10));
}
function salaryPeriod(month, frequency, half) {
  if (!/^\d{4}-\d{2}$/.test(month || "") || month < "2020-01" || month > "2100-12" || !["month", "half"].includes(frequency) || !["1", "2"].includes(String(half))) throw Error("Per\xEDodo inv\xE1lido.");
  const [y, m] = month.split("-").map(Number);
  if (m < 1 || m > 12) throw Error("Mes inv\xE1lido.");
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate(), first = frequency === "half" && String(half) === "2" ? 16 : 1, end = frequency === "half" && String(half) === "1" ? 15 : last;
  return Array.from({ length: end - first + 1 }, (_, i) => month + "-" + String(first + i).padStart(2, "0"));
}

// outputs/pitstop-owner/dist/salaries.js
var $ = (id) => document.getElementById(id);
var money = (n) => new Intl.NumberFormat("es-CR", { style: "currency", currency: "CRC" }).format(n / 100);
var date = (d) => d.split("-").reverse().join("/");
var api;
var data;
var selected = /* @__PURE__ */ new Set();
var busy = false;
var timer;
var sequence = 0;
var pending = null;
var requestId = crypto.randomUUID();
var input = () => ({ seller: $("seller").value, from: $("salary-from").value, to: $("salary-to").value, rateMinor: Math.round(Number($("rate").value) * 100), days: [...selected].sort(), recordedBy: $("manager").value });
function status(s) {
  clearTimeout(timer);
  $("state").textContent = s;
  timer = setTimeout(() => $("state").textContent = "", 7e3);
}
function lock(v) {
  busy = v;
  $("refresh-salaries").disabled = v;
  $("salary-controls").disabled = v;
  for (const b of $("salary-history").querySelectorAll("button")) b.disabled = v;
}
function reset() {
  requestId = crypto.randomUUID();
}
function defaults() {
  selected = new Set(salaryRange($("salary-from").value, $("salary-to").value).filter((d) => ![0, 6].includes((/* @__PURE__ */ new Date(d + "T12:00:00Z")).getUTCDay()) && !data.paidDays.includes(d)));
  reset();
  render();
}
function render() {
  const days = salaryRange($("salary-from").value, $("salary-to").value);
  $("calendar").replaceChildren();
  const groups = Map.groupBy ? Map.groupBy(days, (d) => d.slice(0, 7)) : days.reduce((m, d) => m.set(d.slice(0, 7), [...m.get(d.slice(0, 7)) || [], d]), /* @__PURE__ */ new Map());
  for (const [month, list] of groups) {
    const group = document.createElement("div");
    group.className = "salary-month";
    const title = document.createElement("strong");
    title.className = "salary-month-title";
    title.textContent = (/* @__PURE__ */ new Date(month + "-01T12:00:00Z")).toLocaleDateString("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
    group.append(title);
    for (const name of ["L", "M", "M", "J", "V", "S", "D"]) {
      const el = document.createElement("span");
      el.textContent = name;
      group.append(el);
    }
    const offset = ((/* @__PURE__ */ new Date(list[0] + "T12:00:00Z")).getUTCDay() + 6) % 7;
    for (let i = 0; i < offset; i++) group.append(document.createElement("span"));
    for (const day of list) {
      const b = document.createElement("button");
      b.type = "button";
      const paid = data.paidDays.includes(day);
      b.textContent = Number(day.slice(-2)) + (paid ? " \u2713" : "");
      b.disabled = paid;
      b.setAttribute("aria-label", date(day) + (paid ? " ya pagado" : ""));
      b.setAttribute("aria-pressed", String(selected.has(day)));
      b.onclick = () => {
        selected.has(day) ? selected.delete(day) : selected.add(day);
        reset();
        render();
      };
      group.append(b);
    }
    $("calendar").append(group);
  }
  const rate = input().rateMinor, total = Number.isSafeInteger(rate) && rate > 0 ? selected.size * 8 * rate : 0;
  $("breakdown").textContent = selected.size + " d\xEDas \xD7 8 horas = " + selected.size * 8 + " horas \xB7 " + money(rate || 0) + " por hora";
  $("salary-total").textContent = money(total);
  $("pay").disabled = !total || !$("manager").value;
  $("comparison").replaceChildren();
  for (const [label, value] of [["Ganancia del per\xEDodo", data.netProfit?.missing ?? data.profit.missing ? "Datos incompletos" : money(data.netProfit?.profitMinor ?? data.profit.profit)], ["Salario de este c\xE1lculo", money(total)], ["Ganancia tras este pago \xB7 estimaci\xF3n", data.profit.missing ? "Datos incompletos" : money((data.netProfit?.profitMinor ?? data.profit.profit) - total)]]) {
    const card = document.createElement("div"), s = document.createElement("span"), b = document.createElement("strong");
    s.textContent = label;
    b.textContent = value;
    card.append(s, b);
    $("comparison").append(card);
  }
}
function history() {
  $("salary-history").replaceChildren();
  if (!data.rows.length) {
    $("salary-history").textContent = "Todav\xEDa no hay pagos para este vendedor.";
    return;
  }
  for (const row of data.rows) {
    const d = document.createElement("details"), s = document.createElement("summary"), p = document.createElement("p"), b = document.createElement("button");
    s.textContent = new Date(row.createdAt).toLocaleDateString("es-CR", { timeZone: "America/Costa_Rica" }) + " \xB7 " + money(row.draft.amountMinor) + " \xB7 " + (row.voidedAt ? "Revertido" : "Pagado") + " \xB7 " + date(row.draft.from || row.draft.days[0]) + " \u2013 " + date(row.draft.to || row.draft.days.at(-1));
    p.textContent = row.draft.days.length + " d\xEDas \xD7 8 h \xD7 " + money(row.draft.rateMinor) + " = " + money(row.draft.amountMinor) + ". Registrado por " + row.recordedBy + ". D\xEDas: " + row.draft.days.map(date).join(", ");
    d.append(s, p);
    if (!row.voidedAt) {
      b.textContent = "Revertir y corregir";
      b.onclick = () => confirmAction({ action: "reverse", requestId: row.id }, "Revertir salario", "Se devolver\xE1n " + money(row.draft.amountMinor) + " al presupuesto y se recuperar\xE1 el c\xE1lculo de " + row.seller + ".");
      d.append(b);
    }
    $("salary-history").append(d);
  }
}
async function load(draft) {
  try {
    salaryRange($("salary-from").value, $("salary-to").value);
  } catch (e) {
    status(e.message);
    return;
  }
  const n = ++sequence;
  lock(true);
  try {
    const result = await api({ ...input(), action: "list" });
    if (n !== sequence) return;
    data = result;
    $("rate").value = draft?.rateMinor ?? data.rateMinor ? ((draft?.rateMinor ?? data.rateMinor) / 100).toFixed(2) : "";
    $("rate-note").textContent = data.rateMinor ? "Tarifa guardada: " + money(data.rateMinor) + " / hora" : "Guarda la tarifa para las pr\xF3ximas visitas.";
    if (draft) {
      selected = new Set(draft.days);
      reset();
      render();
    } else defaults();
    history();
  } catch (e) {
    status(e.message);
    data = null;
  } finally {
    if (n === sequence) {
      if (data) lock(false);
      else {
        busy = false;
        $("refresh-salaries").disabled = false;
      }
    }
  }
}
function confirmAction(payload, title, description) {
  pending = payload;
  $("confirm-title").textContent = title;
  $("confirm-description").textContent = description;
  $("salary-confirm").showModal();
}
$("refresh-salaries").onclick = () => load();
for (const id of ["seller", "salary-from", "salary-to"]) $(id).onchange = () => {
  if ($("salary-from").value && $("salary-to").value) load();
};
$("weekdays").onclick = defaults;
$("rate").oninput = () => {
  reset();
  render();
};
$("manager").onchange = render;
$("save-rate").onclick = async () => {
  lock(true);
  try {
    await api({ ...input(), action: "rate" }, true);
    $("rate-note").textContent = "Tarifa guardada: " + money(input().rateMinor) + " / hora";
    status("Tarifa guardada.");
  } catch (e) {
    status(e.message);
  } finally {
    lock(false);
  }
};
$("pay").onclick = () => {
  const v = input();
  confirmAction({ ...v, action: "pay", requestId }, "Pagar salario a " + v.seller, v.days.length + " d\xEDas \xD7 8 h \xD7 " + money(v.rateMinor) + " = " + money(v.days.length * 8 * v.rateMinor) + ". Este importe se descontar\xE1 del presupuesto. Confirma solo si realizaste el pago.");
};
$("cancel").onclick = () => $("salary-confirm").close();
$("salary-confirm").addEventListener("cancel", (e) => {
  if (busy) e.preventDefault();
});
$("confirm").onclick = async () => {
  if (busy) return;
  lock(true);
  $("confirm").disabled = true;
  $("cancel").disabled = true;
  try {
    const result = await api(pending, true);
    $("salary-confirm").close();
    if (pending.action === "reverse") {
      $("seller").value = result.seller;
      const period = result.draft.from ? [result.draft.from, result.draft.to] : salaryPeriod(result.draft.month, result.draft.frequency, result.draft.half);
      $("salary-from").value = period[0];
      $("salary-to").value = period.at(-1);
      await load(result.draft);
      status("Pago revertido. Presupuesto devuelto y c\xE1lculo recuperado.");
    } else {
      reset();
      await load();
      status("Salario registrado y descontado del presupuesto.");
    }
  } catch (e) {
    $("salary-confirm").close();
    status(e.message);
  } finally {
    lock(false);
    $("confirm").disabled = false;
    $("cancel").disabled = false;
  }
};
async function start() {
  try {
    const base = "https://www.gstatic.com/firebasejs/12.19.0/";
    const [a, b, c, d] = await Promise.all(["app", "auth", "functions", "app-check"].map((n) => import(base + "firebase-" + n + ".js")));
    const app = a.initializeApp(firebaseConfig);
    d.initializeAppCheck(app, { provider: new d.ReCaptchaEnterpriseProvider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    const auth = b.getAuth(app);
    await auth.authStateReady();
    if (!auth.currentUser) await b.signInAnonymously(auth);
    const raw = (name) => c.httpsCallable(c.getFunctions(app, region), name), secured = await unlockCalculator(raw, auth, b, { endpoint: "ownerSession", names: ["Isaac", "Jean", "Esteban"] });
    const team = (await secured("ownerSellers", { action: "list" })).data.allNames;
    $("seller").replaceChildren(...team.map((n) => new Option(n, n)));
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica", year: "numeric", month: "2-digit", day: "2-digit" }).format(/* @__PURE__ */ new Date());
    $("salary-from").value = today.slice(0, 7) + "-01";
    $("salary-to").value = today;
    api = async (payload, write = false) => {
      const key = payload.action === "reverse" ? "deleteKey" : "changeKey", v = { ...payload };
      if (write) v[key] = await requestChangeKey(payload.action === "reverse");
      try {
        return (await secured("ownerSalaries", v)).data;
      } finally {
        delete v[key];
      }
    };
    await load();
  } catch (e) {
    status(e.message);
  }
}
start();

(() => {
  const cfg = window.HABITVERSE_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("PASTE_") && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  const $ = id => document.getElementById(id);
  let supabaseClient, currentUser, habits=[], logs=[], expenses=[], settings={monthly_budget:5000,reminder_time:"20:00"};
  let authMode="login", activeTab="overview", reminderTimer=null;
  const today = () => new Date().toLocaleDateString("en-CA");
  const monthKey = () => $("month-picker").value || today().slice(0,7);
  const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => "₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
  function toast(msg){const el=$("notice");el.textContent=msg;el.style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display="none",2800)}
  function errorMessage(e){return e?.message || "Something went wrong. Please try again."}
  function showAuth(){ $("auth-view").classList.remove("hidden");$("app-view").classList.add("hidden");$("logout-btn").classList.add("hidden");$("user-label").textContent=""; }
  function showApp(){ $("auth-view").classList.add("hidden");$("app-view").classList.remove("hidden");$("logout-btn").classList.remove("hidden");$("user-label").textContent=currentUser.email||"Signed in";$("profile-email").textContent=currentUser.email||"Your account";$("profile-avatar").textContent=(currentUser.email||"H").slice(0,1).toUpperCase(); }
  function switchAuth(){authMode=authMode==="login"?"signup":"login";$("auth-title").textContent=authMode==="login"?"Welcome back.":"Create your account."; $("auth-copy").textContent=authMode==="login"?"Sign in to continue your journey.":"Start building better habits today."; $("auth-submit").textContent=authMode==="login"?"Log in":"Create account";$("switch-copy").textContent=authMode==="login"?"New to Habitverse?":"Already have an account?";$("auth-switch").textContent=authMode==="login"?"Create an account":"Log in";$("auth-password").autocomplete=authMode==="login"?"current-password":"new-password";}
  async function loadData(){
    const uid=currentUser.id;
    const results=await Promise.all([
      supabaseClient.from("habits").select("*").eq("user_id",uid).order("created_at"),
      supabaseClient.from("habit_logs").select("*").eq("user_id",uid),
      supabaseClient.from("expenses").select("*").eq("user_id",uid).order("spent_on",{ascending:false}),
      supabaseClient.from("user_settings").select("*").eq("user_id",uid).maybeSingle()
    ]);
    for(const r of results)if(r.error)throw r.error;
    habits=results[0].data||[];logs=results[1].data||[];expenses=results[2].data||[];
    if(results[3].data)settings=results[3].data;
    else {const ins=await supabaseClient.from("user_settings").insert({user_id:uid}).select().single();if(ins.error)throw ins.error;settings=ins.data;}
    render();
  }
  const completed=(hid,date)=>logs.some(x=>x.habit_id===hid&&x.completed_on===date);
  const habitXP=h=>Number(h.xp||10);
  function totalXP(){return logs.reduce((n,l)=>n+habitXP(habits.find(h=>h.id===l.habit_id)||{xp:10}),0)}
  function currentStreak(){let n=0,d=new Date();for(let i=0;i<366;i++){let k=d.toLocaleDateString("en-CA");if(logs.some(x=>x.completed_on===k))n++;else if(i>0)break;d.setDate(d.getDate()-1)}return n}
  function monthLogs(){return logs.filter(l=>l.completed_on.startsWith(monthKey()))}
  function render(){
    const t=today(),todayDone=habits.filter(h=>completed(h.id,t)).length,p=habits.length?Math.round(todayDone/habits.length*100):0,xp=totalXP(),level=Math.floor(xp/200)+1;
    $("today-label").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"}).toUpperCase();
    $("today-percent").textContent=p+"%";$("today-count").textContent=`${todayDone} of ${habits.length} habits completed`;$("today-bar").style.width=p+"%";
    $("xp-value").textContent=xp;$("level-value").textContent=level;$("level-stat").textContent=level;$("next-level").textContent=(200-xp%200)+" XP to next level";$("streak-value").textContent=currentStreak()+" 🔥";
    const month=monthKey(),spent=expenses.filter(e=>e.spent_on.startsWith(month)).reduce((n,e)=>n+Number(e.amount),0);
    $("spent-value").textContent=money(spent);$("money-spent").textContent=money(spent);$("budget-value").textContent=money(settings.monthly_budget);$("budget-input").value=settings.monthly_budget;
    $("budget-left").textContent=money(Math.max(0,settings.monthly_budget-spent))+" remaining";$("budget-bar").style.width=Math.min(100,spent/Math.max(1,settings.monthly_budget)*100)+"%";
    $("habit-total").textContent=habits.length+" ACTIVE";$("habit-date").textContent=t;$("overview-habits").innerHTML=habitRows(true);$("habit-list").innerHTML=habitRows(false);
    $("month-picker").value=month;$("reminder-time").value=settings.reminder_time||"20:00";renderMonth();renderExpenses();
  }
  function habitRows(compact){if(!habits.length)return '<p class="muted">No habits yet. Add your first habit to get started.</p>';return habits.map(h=>{let done=completed(h.id,today());return `<div class="habit-row"><button class="check ${done?"done":""}" data-toggle="${h.id}" aria-label="Toggle ${esc(h.name)}">${done?"✓":""}</button><div class="habit-info"><div class="habit-name">${esc(h.icon)} ${esc(h.name)}</div><div class="habit-sub">${h.xp} XP reward</div></div><span class="xp">${done?"DONE":"+"+h.xp+" XP"}</span>${compact?"":`<button class="btn ghost small-btn" data-delete="${h.id}">Delete</button>`}</div>`}).join("")}
  function renderMonth(){
    const [y,m]=monthKey().split("-").map(Number),days=new Date(y,m,0).getDate();
    let html="<thead><tr><th>MY HABITS</th>"+Array.from({length:days},(_,i)=>`<th>${i+1}</th>`).join("")+"<th>%</th></tr></thead><tbody>";
    let total=0,doneTotal=0;
    habits.forEach(h=>{let done=0;html+=`<tr><td>${esc(h.icon)} ${esc(h.name)}</td>`;for(let d=1;d<=days;d++){let date=`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`,checked=completed(h.id,date);if(checked)done++;html+=`<td><input type="checkbox" data-month-toggle="${h.id}" data-date="${date}" ${checked?"checked":""} aria-label="${esc(h.name)} day ${d}"></td>`}let percent=Math.round(done/days*100);total+=days;doneTotal+=done;html+=`<td class="green">${percent}%</td></tr>`});
    if(!habits.length)html+='<tr><td colspan="'+(days+2)+'">Add habits in My habits first.</td></tr>';
    $("month-table").innerHTML=html+"</tbody>";$("month-percent").textContent=(total?Math.round(doneTotal/total*100):0)+"% complete";
    $("month-summary").innerHTML=habits.map(h=>{let c=monthLogs().filter(l=>l.habit_id===h.id).length,p=Math.round(c/days*100);return `<div class="summary-row"><div class="summary-label"><span>${esc(h.icon)} ${esc(h.name)}</span><b>${c}/${days} · ${p}%</b></div><div class="progress"><span style="width:${p}%"></span></div></div>`}).join("")||'<p class="muted">Your habit progress will appear here.</p>';
  }
  function renderExpenses(){const month=monthKey();let list=expenses.filter(e=>e.spent_on.startsWith(month));$("expense-list").innerHTML=list.length?list.map(e=>`<div class="expense-row"><div><b>${esc(e.name)}</b><div class="expense-meta">${esc(e.category)} · ${esc(e.spent_on)}</div></div><b>${money(e.amount)}</b></div>`).join(""):'<p class="muted">No expenses recorded for this month.</p>'}
  async function toggleHabit(id,date=today(),checked=null){
    const exists=completed(id,date),should=checked===null?!exists:checked;
    if(should===exists)return;
    if(should){const r=await supabaseClient.from("habit_logs").insert({user_id:currentUser.id,habit_id:id,completed_on:date});if(r.error&&r.error.code!=="23505")throw r.error;}
    else {const r=await supabaseClient.from("habit_logs").delete().eq("user_id",currentUser.id).eq("habit_id",id).eq("completed_on",date);if(r.error)throw r.error;}
    await loadData();toast(should?"Habit completed · XP earned ✨":"Check-in removed");
  }
  function openTab(tab){activeTab=tab;document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));$("page-"+tab).classList.remove("hidden");}
  async function init(){
    if(!configured||!window.supabase){showAuth();$("auth-copy").textContent="Setup needed: add your Supabase URL and anon key in config.js, then refresh.";return;}
    supabaseClient=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    const {data:{session}}=await supabaseClient.auth.getSession();
    if(session){currentUser=session.user;showApp();try{await loadData()}catch(e){toast(errorMessage(e))}}else showAuth();
    supabaseClient.auth.onAuthStateChange(async(_event,session)=>{if(session){currentUser=session.user;showApp();try{await loadData()}catch(e){toast(errorMessage(e))}}else{currentUser=null;showAuth()}});
  }
  $("auth-switch").addEventListener("click",switchAuth);
  $("auth-form").addEventListener("submit", async e => {
  e.preventDefault();

  if (!supabaseClient) {
    $("auth-copy").textContent =
      "Supabase connection missing. Check config.js";
    return;
  }

  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;

  $("auth-submit").disabled = true;
  $("auth-submit").textContent = "Please wait...";

  try {
    let result;

    if (authMode === "login") {
      result = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
    } else {
      result = await supabaseClient.auth.signUp({
        email,
        password
      });
    }

    if (result.error) throw result.error;

    if (authMode === "signup" && !result.data.session) {
      $("auth-copy").textContent =
        "Account created! Please check your email and confirm your account.";
    } else {
      $("auth-copy").textContent =
        "Success! Welcome to Habitverse.";
    }

  } catch (err) {
    console.error("Authentication error:", err);

    $("auth-copy").textContent =
      "Error: " + (err.message || "Please try again.");

  } finally {
    $("auth-submit").disabled = false;
    $("auth-submit").textContent =
      authMode === "login" ? "Log in" : "Create account";
  }
});
  $("logout-btn").addEventListener("click",async()=>{await supabaseClient.auth.signOut();});
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>openTab(b.dataset.tab)));
  document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openTab(b.dataset.open)));
  $("habit-form").addEventListener("submit",async e=>{e.preventDefault();let name=$("habit-name").value.trim();if(!name)return;try{const r=await supabaseClient.from("habits").insert({user_id:currentUser.id,name,icon:$("habit-icon").value.trim()||"⭐",xp:Number($("habit-xp").value)});if(r.error)throw r.error;$("habit-name").value="";await loadData();toast("Habit added!")}catch(err){toast(errorMessage(err))}});
  $("habit-list").addEventListener("click",async e=>{let toggle=e.target.closest("[data-toggle]"),del=e.target.closest("[data-delete]");try{if(toggle)await toggleHabit(Number(toggle.dataset.toggle));if(del&&confirm("Delete this habit and its check-ins?")){let r=await supabaseClient.from("habits").delete().eq("id",Number(del.dataset.delete)).eq("user_id",currentUser.id);if(r.error)throw r.error;await loadData();toast("Habit deleted")}}catch(err){toast(errorMessage(err))}});
  $("overview-habits").addEventListener("click",async e=>{let b=e.target.closest("[data-toggle]");if(b)try{await toggleHabit(Number(b.dataset.toggle))}catch(err){toast(errorMessage(err))}});
  $("month-table").addEventListener("change",async e=>{let el=e.target;if(!el.matches("[data-month-toggle]"))return;try{await toggleHabit(Number(el.dataset.monthToggle),el.dataset.date,el.checked)}catch(err){toast(errorMessage(err));el.checked=!el.checked}});
  $("month-picker").addEventListener("change",()=>{renderMonth();renderExpenses()});
  $("expense-date").value=today();
  $("expense-form").addEventListener("submit",async e=>{e.preventDefault();try{let r=await supabaseClient.from("expenses").insert({user_id:currentUser.id,name:$("expense-name").value.trim(),amount:Number($("expense-amount").value),category:$("expense-category").value,spent_on:$("expense-date").value});if(r.error)throw r.error;$("expense-form").reset();$("expense-date").value=today();await loadData();toast("Expense saved")}catch(err){toast(errorMessage(err))}});
  $("budget-form").addEventListener("submit",async e=>{e.preventDefault();try{let value=Number($("budget-input").value);if(value<=0)throw new Error("Budget must be greater than zero.");let r=await supabaseClient.from("user_settings").upsert({user_id:currentUser.id,monthly_budget:value,reminder_time:settings.reminder_time||"20:00"});if(r.error)throw r.error;await loadData();toast("Budget updated")}catch(err){toast(errorMessage(err))}});
  $("reminder-form").addEventListener("submit",async e=>{e.preventDefault();try{let time=$("reminder-time").value;let r=await supabaseClient.from("user_settings").upsert({user_id:currentUser.id,monthly_budget:settings.monthly_budget||5000,reminder_time:time});if(r.error)throw r.error;settings.reminder_time=time;$("reminder-status").textContent="Reminder preference saved. Keep the site open for browser reminders.";toast("Reminder saved");startReminder()}catch(err){toast(errorMessage(err))}});
  $("refresh-btn").addEventListener("click",async()=>{try{await loadData();toast("Data refreshed")}catch(e){toast(errorMessage(e))}});
  function startReminder(){clearInterval(reminderTimer);reminderTimer=setInterval(()=>{if(!settings.reminder_time)return;let d=new Date(),t=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");let marker=today()+t;if(t===settings.reminder_time&&localStorage.getItem("hv-reminded")!==marker){localStorage.setItem("hv-reminded",marker);if("Notification"in window&&Notification.permission==="granted")new Notification("Habitverse reminder",{body:"Take a moment to check your habits today."});else toast("Habitverse reminder: check your habits today!")}},30000)}
  init().then(startReminder).catch(e=>toast(errorMessage(e)));
})();
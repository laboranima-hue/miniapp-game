// Core game logic: simple clicker with upgrades, daily bonus, rewarded ad, and monetization hooks
const App = (function(){
  const API_ROOT = (location.origin.endsWith('3000')? location.origin : (location.origin));
  let state = {
    userId: null,
    coins: 0,
    clicks: 0,
    level:1,
    multiplier:1,
    upgrades:{},
    lastDaily:0,
    isPremium:false,
    starsActiveUntil:0
  };

  // Anti-cheat: min interval between taps (ms)
  const TAP_INTERVAL = 80; let lastTap = 0;

  const strings = {
    en: {title:'Tap Coins', daily:'Daily Bonus', watchAd:'Watch Ad → Reward', buyStars:'Buy Stars Pack (Telegram)', subscribe:'Subscribe Premium'},
    ru: {title:'Нажми Монету', daily:'Ежедневный бонус', watchAd:'Посмотреть рекламу → Бонус', buyStars:'Купить Stars (Telegram)', subscribe:'Подписаться'}
  };
  const lang = (navigator.language||'en').startsWith('ru')? 'ru':'en';

  function $(id){return document.getElementById(id)}

  async function init(){
    const tg = window.TG?.init();
    const u = window.TG?.user();
    if(u && u.id) state.userId = String(u.id);
    state.isPremium = window.TG?.isPremium() || false;

    // UI text
    $('title').innerText = strings[lang].title;
    $('dailyBtn').innerText = strings[lang].daily;
    $('adBtn').innerText = strings[lang].watchAd;
    $('starsBtn').innerText = strings[lang].buyStars;
    $('subBtn').innerText = strings[lang].subscribe;

    bind();
    if(state.userId) await loadFromServer();
    render();
  }

  function bind(){
    $('tapButton').addEventListener('click', onTap);
    $('upgradeBtn').addEventListener('click', buyUpgrade);
    $('dailyBtn').addEventListener('click', claimDaily);
    $('adBtn').addEventListener('click', watchAd);
    $('starsBtn').addEventListener('click', buyStars);
    $('subBtn').addEventListener('click', buySubscription);
  }

  function onTap(){
    const now = Date.now();
    if(now - lastTap < TAP_INTERVAL) return; // simple anti-cheat
    lastTap = now;
    const gain = Math.floor(1 * state.multiplier * (state.isPremium?1.2:1));
    state.coins += gain; state.clicks++;
    flashTap();
    render();
    saveDebounced();
  }

  function flashTap(){
    const anim = $('tapAnim');
    anim.classList.add('show');
    setTimeout(()=>anim.classList.remove('show'),220);
  }

  function buyUpgrade(){
    const cost = Number($('upgradeCost').innerText||50);
    if(state.coins >= cost){ state.coins -= cost; state.multiplier *= 2; state.level++; $('upgradeCost').innerText = Math.floor(cost*2.5); render(); saveDebounced(); }
  }

  function claimDaily(){
    const day = new Date().toDateString();
    if(state.lastDaily === day) { alert('Already claimed'); return }
    state.lastDaily = day; const bonus = 100; state.coins += bonus; render(); saveDebounced();
  }

  async function watchAd(){
    // Fake rewarded ad flow: show modal, wait, then call backend to grant reward
    const ok = confirm('Watch a short rewarded ad? (fake)');
    if(!ok) return;
    // simulate ad duration
    await new Promise(r=>setTimeout(r, 2000));
    // request reward
    const res = await fetch('/api/rewarded', {method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify({userId:state.userId})});
    const data = await res.json();
    if(data.granted){ state.coins += data.coins; alert('You received '+data.coins+' coins'); render(); saveDebounced(); }
  }

  async function buyStars(){
    // Telegram Stars purchase should be implemented via Payments API on the bot.
    // Here we call backend to create a payment session (stub).
    const res = await fetch('/api/purchase/stars', {method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify({userId:state.userId})});
    const data = await res.json();
    if(data.success){ state.coins += data.coins; if(data.disableAds) {/* handle disable ads flag */} alert('Stars pack applied: +'+data.coins+' coins'); render(); saveDebounced(); }
  }

  async function buySubscription(){
    // Premium subscription via bot/payments; use backend stub
    const res = await fetch('/api/purchase/subscription', {method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify({userId:state.userId})});
    const data = await res.json();
    if(data.success){ state.isPremium = true; alert('Subscribed to Premium'); render(); saveDebounced(); }
  }

  async function loadFromServer(){
    try{
      const res = await fetch(`/api/user/${state.userId}`);
      if(!res.ok) return;
      const d = await res.json();
      Object.assign(state, d);
    }catch(e){console.warn(e)}
  }

  let saveTimer = null;
  function saveDebounced(){
    if(!state.userId) return; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow,800);
  }

  async function saveNow(){
    if(!state.userId) return;
    const payload = {userId:state.userId, coins:state.coins, clicks:state.clicks, level:state.level, multiplier:state.multiplier, upgrades:state.upgrades, lastDaily:state.lastDaily, isPremium:state.isPremium};
    try{ await fetch(`/api/user/${state.userId}/save`, {method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify(payload)}); }catch(e){console.warn(e)}
  }

  function render(){
    $('balance').innerText = Math.floor(state.coins);
    $('clicks').innerText = state.clicks;
    $('level').innerText = state.level;
  }

  // Initialize on load
  window.addEventListener('DOMContentLoaded', ()=>{ init().catch(e=>console.error(e)); });

  return {state};
})();

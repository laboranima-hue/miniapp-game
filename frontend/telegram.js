// Minimal wrapper for Telegram Web App API usage
// Uses `Telegram.WebApp` global provided by Telegram in Mini Apps
const TG = (function(){
  function init(){
    if(window.Telegram && window.Telegram.WebApp){
      window.Telegram.WebApp.expand();
      return window.Telegram.WebApp;
    }
    return null;
  }

  function isPremium(){
    try{
      const t = window.Telegram?.WebApp?.initDataUnsafe?.user;
      return !!t?.is_premium;
    }catch(e){return false}
  }

  function user(){
    return window.Telegram?.WebApp?.initDataUnsafe?.user || null;
  }

  function mainButton(){
    return window.Telegram?.WebApp?.MainButton || null;
  }

  return {init,isPremium,user,mainButton};
})();

window.TG = TG;

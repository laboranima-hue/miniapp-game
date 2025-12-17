const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/user/:id', async (req,res)=>{
  const id = String(req.params.id);
  try{
    let u = await db.getUser(id);
    if(!u) { await db.createUser(id); u = await db.getUser(id); }
    res.json({userId:u.user_id, coins:u.coins, clicks:u.clicks, level:u.level, multiplier:u.multiplier, upgrades:u.upgrades, lastDaily:u.lastDaily, isPremium:!!u.isPremium, starsActiveUntil:u.starsActiveUntil});
  }catch(e){res.status(500).json({error:e.message})}
});

router.post('/user/:id/save', async (req,res)=>{
  const id = String(req.params.id);
  const payload = req.body;
  try{
    await db.saveUser({userId:id, coins:payload.coins||0, clicks:payload.clicks||0, level:payload.level||1, multiplier:payload.multiplier||1, upgrades:payload.upgrades||{}, lastDaily:payload.lastDaily||'', isPremium:payload.isPremium?1:0});
    res.json({ok:true});
  }catch(e){res.status(500).json({error:e.message})}
});

// Rewarded ad: grant small reward
router.post('/rewarded', async (req,res)=>{
  const {userId} = req.body;
  if(!userId) return res.status(400).json({error:'userId required'});
  try{
    // anti-abuse checks could be added here
    const reward = 50;
    const u = await db.getUser(userId) || {coins:0};
    u.coins = (u.coins||0) + reward;
    await db.saveUser({userId:userId, coins:u.coins, clicks:u.clicks||0, level:u.level||1, multiplier:u.multiplier||1, upgrades:u.upgrades||{}, lastDaily:u.lastDaily||'', isPremium:u.isPremium?1:0});
    await db.addPurchase(userId,'rewarded',{coins:reward});
    res.json({granted:true,coins:reward});
  }catch(e){res.status(500).json({error:e.message})}
});

// Stars purchase stub: in real flow use Telegram Payments/Stars. Backend should verify payment from bot.
router.post('/purchase/stars', async (req,res)=>{
  const {userId} = req.body;
  if(!userId) return res.status(400).json({error:'userId required'});
  try{
    const bonus = 1000;
    const disableAds = true;
    const u = await db.getUser(userId) || {coins:0};
    u.coins = (u.coins||0) + bonus;
    await db.saveUser({userId:userId, coins:u.coins, clicks:u.clicks||0, level:u.level||1, multiplier:u.multiplier||1, upgrades:u.upgrades||{}, lastDaily:u.lastDaily||'', isPremium:u.isPremium?1:0});
    await db.addPurchase(userId,'stars',{coins:bonus,disableAds});
    res.json({success:true,coins:bonus,disableAds});
  }catch(e){res.status(500).json({error:e.message})}
});

// Subscription / Premium purchase stub
router.post('/purchase/subscription', async (req,res)=>{
  const {userId} = req.body;
  if(!userId) return res.status(400).json({error:'userId required'});
  try{
    const u = await db.getUser(userId) || {coins:0};
    u.isPremium = 1; // mark premium
    await db.saveUser({userId:userId, coins:u.coins||0, clicks:u.clicks||0, level:u.level||1, multiplier:u.multiplier||1, upgrades:u.upgrades||{}, lastDaily:u.lastDaily||'', isPremium:1});
    await db.addPurchase(userId,'subscription',{});
    res.json({success:true});
  }catch(e){res.status(500).json({error:e.message})}
});

module.exports = router;

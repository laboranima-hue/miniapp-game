const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, '..', 'data.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize schema
db.serialize(()=>{
  db.run(`CREATE TABLE IF NOT EXISTS users(
    user_id TEXT PRIMARY KEY,
    coins INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    multiplier REAL DEFAULT 1,
    upgrades TEXT DEFAULT '{}',
    lastDaily TEXT DEFAULT '',
    isPremium INTEGER DEFAULT 0,
    starsActiveUntil INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS purchases(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    type TEXT,
    meta TEXT,
    created_at INTEGER
  )`);
});

function getUser(userId){
  return new Promise((res,rej)=>{
    db.get('SELECT * FROM users WHERE user_id = ?', [userId], (err,row)=>{
      if(err) return rej(err);
      if(!row) return res(null);
      row.upgrades = JSON.parse(row.upgrades || '{}');
      row.isPremium = !!row.isPremium;
      res(row);
    });
  });
}

function createUser(userId){
  return new Promise((res,rej)=>{
    db.run('INSERT OR IGNORE INTO users(user_id) VALUES (?)', [userId], function(err){
      if(err) return rej(err);
      getUser(userId).then(res).catch(rej);
    })
  });
}

function saveUser(u){
  return new Promise((res,rej)=>{
    const sql = `INSERT OR REPLACE INTO users(user_id, coins, clicks, level, multiplier, upgrades, lastDaily, isPremium, starsActiveUntil)
      VALUES(?,?,?,?,?,?,?,?,?)`;
    db.run(sql, [u.userId, u.coins, u.clicks, u.level, u.multiplier, JSON.stringify(u.upgrades||{}), u.lastDaily||'', u.isPremium?1:0, u.starsActiveUntil||0], function(err){
      if(err) return rej(err); res(true);
    });
  });
}

function addPurchase(userId, type, meta){
  return new Promise((res,rej)=>{
    db.run('INSERT INTO purchases(user_id,type,meta,created_at) VALUES(?,?,?,?)',[userId,type,JSON.stringify(meta||{}),Date.now()], function(err){
      if(err) return rej(err); res(true);
    });
  });
}

module.exports = {getUser,createUser,saveUser,addPurchase};

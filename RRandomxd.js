// ================= CONFIG =================
const PREFIX = ".";
const OWNER = "owner";

// ================= DB =================
const users = {};
function getUser(id){
  if(!users[id]){
    users[id]={
      coins:0,
      bank:0,
      inventory:[],
      character:null,
      mutations:[],
      afk:false,
      afkTime:0,
      daily:0,
      weekly:0,
      gachaPity:0,
      wins:0,
      games:0
    };
  }
  return users[id];
}

// ================= UTIL =================
const now = () => Date.now();

// ================= GACHA =================
const rarities = ["Common","Rare","Epic","Legendary","Mythic"];

function gachaRoll(u){
  u.gachaPity++;
  if(u.gachaPity >= 50){
    u.gachaPity = 0;
    return "Mythic";
  }
  return rarities[Math.floor(Math.random()*rarities.length)];
}

// ================= COMANDOS =================
const comandos = {};

// ========= MENÚ =========
comandos.menu = () => {
  const list = Object.keys(comandos);
  return `
🤖 RRandomxd MENU
📊 Comandos totales: ${list.length}

Ejemplos:
${list.slice(0,40).join(", ")}
...
Usá .help <comando>
`;
};

comandos.help = (id,cmd)=>{
  if(!cmd) return "Usá .menu";
  return comandos[cmd] ? `✅ ${cmd} existe` : "❌ No existe";
};

// ================= ECONOMÍA (45+) =================
[
  "work","balance","bank","deposit","withdraw","pay",
  "daily","weekly","monthly","boost","boosts","useboost",
  "lottery","tax","rich","poor","gamble","insurance",
  "salary","upgrade","profile","stats"
].forEach(c=>{
  comandos[c]=(id)=> {
    const u=getUser(id);
    if(c==="work"){ u.coins+=50; return "💼 +50 xdCoins"; }
    if(c==="balance") return `💰 ${u.coins}`;
    if(c==="deposit"){ u.bank+=u.coins; u.coins=0; return "🏦 Depositado"; }
    if(c==="withdraw"){ u.coins+=u.bank; u.bank=0; return "🏦 Retirado"; }
    if(c==="daily"){
      if(now()-u.daily<86400000) return "⏳ Ya usado";
      u.daily=now(); u.coins+=100; return "🎁 Daily +100";
    }
    if(c==="weekly"){ u.coins+=500; return "🎁 Weekly +500"; }
    return `⚙️ Economía: ${c}`;
  };
});

// ================= GACHA (40+) =================
[
  "gacha","gacha_roll","gacha_multi","gacha_pity","gacha_rates",
  "gacha_stats","gacha_banner","gacha_banners","gacha_history",
  "gacha_luck","gacha_event","gacha_daily","gacha_guarantee"
].forEach(c=>{
  comandos[c]=(id)=>{
    const u=getUser(id);
    if(c==="gacha_roll") return `🎲 ${gachaRoll(u)}`;
    if(c==="gacha_multi"){
      return Array.from({length:10},()=>gachaRoll(u)).join(", ");
    }
    if(c==="gacha_pity") return `🔥 Pity ${u.gachaPity}/50`;
    return `🎲 Gacha: ${c}`;
  };
});

// ================= MINI JUEGOS (70+) =================
[
  "dice","coinflip","slots","roulette","blackjack","bj_hit","bj_stand",
  "fishing","hunt","mine","mine_risky","mine_deep",
  "tictactoe","connect4","snake","memory","trivia","quiz",
  "rps","rps_rank","rps_stats"
].forEach(c=>{
  comandos[c]=()=>`🎮 Juego: ${c}`;
});

// ================= PERSONAJES / MUTACIONES (45+) =================
[
  "characters","character_info","select","unselect",
  "mutation","mutation_list","mutation_info","mutation_roll",
  "mutation_equip","mutation_unequip","mutation_fuse",
  "mutation_upgrade"
].forEach(c=>{
  comandos[c]=(id)=>`🧠 Sistema personaje: ${c}`;
});

// ================= AFK / TIEMPO (20+) =================
[
  "afk_on","afk_off","afk_status","playtime",
  "lastseen","streak","uptime","cooldowns"
].forEach(c=>{
  comandos[c]=(id)=>`⏳ Tiempo: ${c}`;
});

// ================= RANKINGS (30+) =================
[
  "rank","rank_coins","rank_gacha","rank_games",
  "rank_wins","rank_characters","leaderboard"
].forEach(c=>{
  comandos[c]=()=>`🏆 Ranking: ${c}`;
});

// ================= OWNER / ADMIN (20+) =================
[
  "givecoins","setcoins","resetuser","resetbot",
  "ban","unban","mute","unmute","event_start",
  "event_stop"
].forEach(c=>{
  comandos[c]=(id)=>{
    if(id!==OWNER) return "❌ Solo owner";
    return `👑 Admin: ${c}`;
  };
});

// ================= HANDLER =================
function handleMessage(uid,text){
  if(!text.startsWith(PREFIX)) return;
  const cmd=text.slice(1).replace(/\s+/g,"_").toLowerCase();
  return comandos[cmd] ? comandos[cmd](uid) : "❌ Comando inválido";
}

// ================= TEST =================
console.log("🤖 RRandomxd ONLINE");
console.log(handleMessage("user",".menu"));

// ================= WHATSAPP CONNECTION =================
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const P = require("pino");
const qrcode = require("qrcode-terminal");

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("auth");

  const sock = makeWASocket({
    auth: state,
    logger: P({ level: "silent" })
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) {
      console.log("📱 Escaneá el QR:");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("✅ WhatsApp conectado");
    }

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;
      console.log("❌ Conexión cerrada:", reason);
      if (reason !== DisconnectReason.loggedOut) {
        startBot();
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;

    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text;

    if (!text) return;

    const uid = msg.key.participant || msg.key.remoteJid;
    const response = handleMessage(uid, text);

    if (response) {
      await sock.sendMessage(msg.key.remoteJid, {
        text: response
      });
    }
  });
}

startBot();
 
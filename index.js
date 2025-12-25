const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys")

const qrcode = require("qrcode-terminal")

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth")

  const sock = makeWASocket({
    auth: state
  })

  // 👉 GUARDAR SESIÓN
  sock.ev.on("creds.update", saveCreds)

  // 👉 CONEXIÓN + QR
  sock.ev.on("connection.update", (update) => {
    const { connection, qr } = update

    if (qr) {
      qrcode.generate(qr, { small: true })
      console.log("📱 Escaneá este QR con WhatsApp")
    }

    if (connection === "open") {
      console.log("✅ WhatsApp conectado correctamente")
    }
  })

  // 👉 MENSAJES (hola / bye)
  sock.ev.on("messages.upsert", async (msg) => {
    const m = msg.messages[0]
    if (!m.message || m.key.fromMe) return

    const texto =
      m.message.conversation ||
      m.message.extendedTextMessage?.text

    const from = m.key.remoteJid

    if (!texto) return

    if (texto.toLowerCase() === ".hola") {
      await sock.sendMessage(from, { text: "👋 Hola! Soy tu bot 🤖" })
    }

    if (texto.toLowerCase() === ".bye") {
      await sock.sendMessage(from, { text: "👋 Chau! Nos vemos 😎" })
    }
  })
}

startBot()

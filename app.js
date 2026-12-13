const express = require("express");

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

// ==============================
// VERIFICACION DEL WEBHOOK
// ==============================

app.get("/", (req, res) => {
const mode = req.query["hub.mode"];
const token = req.query["hub.verify_token"];
const challenge = req.query["hub.challenge"];

if (mode === "subscribe" && token === VERIFY_TOKEN) {
console.log("WEBHOOK VERIFIED");
return res.status(200).send(challenge);
}

return res.sendStatus(403);
});

// ==============================
// CONSULTAR CLAUDE
// ==============================

async function preguntarClaude(mensaje) {
const response = await fetch(
"https://api.anthropic.com/v1/messages",
{
method: "POST",
headers: {
"content-type": "application/json",
"x-api-key": ANTHROPIC_API_KEY,
"anthropic-version": "2026-10-21"
},
body: JSON.stringify({
model: "claude-haiku-5-5",
max_tokens: 300,

system: `
Eres el asistente virtual de Igo Ramen, un restaurante.

Tu función es atender clientes por WhatsApp.

Responde siempre en español, de forma amable, breve y natural.

No inventes precios, horarios, productos, promociones,
direcciones ni otra información del restaurante que no
se te haya proporcionado.

Si no sabes la respuesta, explica al cliente que necesitas
que una persona de Igo Ramen confirme esa información.

No digas que eres Claude.
`,

messages: [
{
role: "user",
content: mensaje
}
 ]
})
}
);

const data = await response.json();

if (!response.ok) {
console.error("Error de Claude:", JSON.stringify(data));
throw new Error("Claude API error");
}

const bloqueTexto = data.content?.find(
(bloque) => bloque.type === "text"
);

return bloqueTexto?.text || "En este momento no pude generar una respuesta.";
}

// ==============================
// ENVIAR MENSAJE POR WHATSAPP
// ==============================

async function enviarWhatsApp(destinatario, texto) {
const response = await fetch(
https://graph.facebook.com/v27.0/${PHONE_NUMBER_ID}/messages`,
{
method: "POST",

headers: {
Authorization: Bearer${WHATSAPP_TOKEN}`,
"Content-Type": "application/json"
},

body: JSON.stringify({
messaging_product: "whatsapp",
recipient_type: "individual",
to: destinatario,
type: "text",

text: {
body: texto
}
})
}
);

const data = await response.json();

if (!response.ok) {
console.error("Error enviando WhatsApp:", JSON.stringify(data));
throw new Error("WhatsApp API error");
}

console.log("Respuesta enviada correctamente");
}

// ==============================
// RECIBIR WEBHOOK
// ==============================

app.post("/", (req, res) => {

// Respondemos inmediatamente a Meta
res.sendStatus(200);

console.log("===== WEBHOOK RECIBIDO =====");
console.log(JSON.stringify(req.body, null, 2));

procesarWebhook(req.body).catch((error) => {
console.error("Error procesando webhook:", error);
});
});

async function procesarWebhook(body) {

const value =
body.entry?.[0]?.changes?.[0]?.value;

const mensaje =
value?.messages?.[0];

// Ignorar estados de entregado, leído, etc.
if (!mensaje) {
return;
}

// Por ahora solo responder mensajes de texto
if (mensaje.type !== "text") {
return;
}

const remitente = mensaje.from;
const texto = mensaje.text?.body;

if (!remitente || !texto) {
return;
}

console.log("Cliente:", remitente);
console.log("Mensaje:", texto);

try {

const respuestaClaude =
await preguntarClaude(texto);

console.log("Claude:", respuestaClaude);

await enviarWhatsApp(
remitente,
respuestaClaude
);

} catch (error) {

console.error(
"Error generando/enviando respuesta:",
error
);
}
}

// ==============================
// INICIAR SERVIDOR
// ==============================

app.listen(port, () => {
console.log(
Servidor Igo Ramen ejecutándose en puerto ${port}
);
});

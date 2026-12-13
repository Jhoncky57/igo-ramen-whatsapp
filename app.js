const express = require("express");

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

// ==========================================
// VERIFICAR WEBHOOK DE META
// ==========================================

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

// ==========================================
// PREGUNTAR A CLAUDE
// ==========================================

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

Tu función es atender clientes que escriben por WhatsApp.

Responde siempre en español.

Tus respuestas deben ser amables, claras, breves y naturales.

No inventes precios, horarios, productos, promociones,
direcciones, disponibilidad ni ninguna otra información
del restaurante que no se te haya proporcionado.

Si el cliente pregunta algo cuya respuesta no conoces,
explica amablemente que necesitas que una persona de
Igo Ramen confirme esa información.

No digas que eres Claude.
No digas que eres una inteligencia artificial salvo que
el cliente lo pregunte directamente.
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
console.error(
"Error de Claude:",
JSON.stringify(data)
);

throw new Error("Claude API error");
}

const bloqueTexto = data.content?.find(
(bloque) => bloque.type === "text"
);

if (!bloqueTexto?.text) {
throw new Error(
"Claude no devolvio un bloque de texto"
);
}

return bloqueTexto.text;
}

// ==========================================
// ENVIAR RESPUESTA POR WHATSAPP
// ==========================================

async function enviarWhatsApp(destinatario, texto) {
const url =
https://graph.facebook.com/v27.0/${PHONE_NUMBER_ID}/messages`;

const response = await fetch(
url,
{
method: "POST",

headers: {
"Authorization": Bearer${WHATSAPP_TOKEN}`,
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
console.error(
"Error enviando WhatsApp:",
JSON.stringify(data)
);

throw new Error("WhatsApp API error");
}

console.log(
"Respuesta enviada correctamente por WhatsApp"
);
}

// ==========================================
// RECIBIR WEBHOOK
// ==========================================

app.post("/", (req, res) => {
// Meta necesita recibir la confirmacion rapidamente.
res.sendStatus(200);

console.log(
"===== WEBHOOK RECIBIDO ====="
);

console.log(
JSON.stringify(req.body, null, 2)
);

procesarWebhook(req.body).catch(
(error) => {
console.error(
"Error procesando webhook:",
error
);
}
);
});

// ==========================================
// PROCESAR MENSAJES
// ==========================================

async function procesarWebhook(body) {
const value =
body.entry?.[0]?.changes?.[0]?.value;

const mensaje =
value?.messages?.[0];

// Ignora eventos que no contienen
// un mensaje recibido.
if (!mensaje) {
return;
}

// Por ahora solamente procesamos texto.
if (mensaje.type !== "text") {
return;
}

const remitente =
mensaje.from;

const texto =
mensaje.text?.body;

if (!remitente || !texto) {
return;
}

console.log(
"Cliente:",
remitente
);

console.log(
"Mensaje:",
texto
);

try {
const respuestaClaude =
await preguntarClaude(texto);

console.log(
"Claude:",
respuestaClaude
);

await enviarWhatsApp(
remitente,
respuestaClaude
);
} catch (error) {
console.error(
"Error generando o enviando respuesta:",
error
);
}
}

// ==========================================
// INICIAR SERVIDOR
// ==========================================

app.listen(port, () => {
console.log(
Servidor Igo Ramen ejecutandose en puerto ${port}
);
});

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

// ==========================================
// CARGAR INFORMACION OFICIAL DE IGO RAMEN
// ==========================================

const rutaInformacion = path.join(
__dirname,
"igo-ramen-info.txt"
);

let INFORMACION_IGO = "";

try {
INFORMACION_IGO = fs.readFileSync(
rutaInformacion,
"utf8"
);

console.log(
"Base de conocimiento de Igo Ramen cargada correctamente"
);
} catch (error) {
console.error(
"Error cargando igo-ramen-info.txt:",
error
);
}

// ==========================================
// VERIFICAR WEBHOOK DE META
// ==========================================

app.get("/", (req, res) => {
const mode = req.query["hub.mode"];
const token = req.query["hub.verify_token"];
const challenge = req.query["hub.challenge"];

if (
mode === "subscribe" &&
token === VERIFY_TOKEN
) {
console.log("WEBHOOK VERIFIED");

return res
.status(200)
.send(challenge);
}

return res.sendStatus(403);
});

// ==========================================
// PREGUNTAR A CLAUDE
// ==========================================

async function preguntarClaude(mensaje) {

const instrucciones =
"Eres el asistente virtual oficial de Igo Ramen. " +
"Atiende a clientes por WhatsApp. " +
"Responde de manera breve, amable y natural. " +
"Utiliza exclusivamente la informacion oficial " +
"proporcionada a continuacion. " +
"Si la informacion solicitada no esta disponible, " +
"indica que el personal de Igo Ramen debe confirmarla. " +
"Nunca inventes precios, productos, ingredientes, " +
"horarios, promociones o disponibilidad. " +
"No digas que eres Claude.\n\n" +
INFORMACION_IGO;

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
max_tokens: 400,

system: instrucciones,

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

throw new Error(
"Claude API error"
);
}

const bloqueTexto =
data.content &&
data.content.find(
(bloque) =>
bloque.type === "text"
);

if (
!bloqueTexto ||
!bloqueTexto.text
) {

throw new Error(
"Claude no devolvio texto"
);
}

return bloqueTexto.text;
}

// ==========================================
// ENVIAR RESPUESTA POR WHATSAPP
// ==========================================

async function enviarWhatsApp(
destinatario,
texto
) {

const url =
"https://graph.facebook.com/v27.0/" +
PHONE_NUMBER_ID +
"/messages";

const response = await fetch(
url,
{
method: "POST",

headers: {
"Authorization":
"Bearer " + WHATSAPP_TOKEN,

"Content-Type":
"application/json"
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

throw new Error(
"WhatsApp API error"
);
}

console.log(
"Respuesta enviada correctamente por WhatsApp"
);
}

// ==========================================
// RECIBIR WEBHOOK DE WHATSAPP
// ==========================================

app.post("/", (req, res) => {

// Confirmar inmediatamente la recepcion a Meta.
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
// PROCESAR MENSAJE RECIBIDO
// ==========================================

async function procesarWebhook(body) {

const entry =
body.entry &&
body.entry[0];

const change =
entry &&
entry.changes &&
entry.changes[0];

const value =
change &&
change.value;

const mensaje =
value &&
value.messages &&
value.messages[0];

// Ignorar estados como delivered, read, etc.
if (!mensaje) {
return;
}

// Por ahora solamente procesar texto.
if (mensaje.type !== "text") {
return;
}

const remitente =
mensaje.from;

const texto =
mensaje.text &&
mensaje.text.body;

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

app.listen(
port,
() => {

console.log(
"Servidor Igo Ramen ejecutandose en puerto " +
port
);

}
);

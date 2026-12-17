const express = require("express");

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

// Verificacion del webhook existente de Meta.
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

// Recibir y confirmar eventos sin responder a los clientes.
// Meta Business Agent se configura y activa por separado en Meta.
app.post("/", (req, res) => {
  res.sendStatus(200);
  console.log("Webhook recibido. Respuestas del bot anterior desactivadas.");
});

app.listen(port, () => {
  console.log("Servidor Igo Ramen ejecutandose en puerto " + port);
  console.log("Respuestas automaticas de Claude desactivadas.");
});

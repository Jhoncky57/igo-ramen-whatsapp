const express = require("express");
 
const app = express();
app.use(express.json());
 
const PORT = process.env.PORT || 3000;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
 
// Verificacion del webhook de Meta
app.get("/", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
 
  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verificado correctamente");
    return res.status(200).send(challenge);
  }
 
  // Permite comprobar desde el navegador que el servidor esta activo
  if (!mode && !token && !challenge) {
    return res.status(200).send("Igo Ramen WhatsApp webhook activo");
  }
 
  return res.sendStatus(403);
});
 
// Recibir eventos de WhatsApp
app.post("/", (req, res) => {
  console.log("===== WEBHOOK RECIBIDO =====");
  console.log(JSON.stringify(req.body, null, 2));
  console.log("============================");
 
  return res.sendStatus(200);
});
 
app.listen(PORT, () => {
  console.log(`Servidor Igo Ramen ejecutandose en puerto ${PORT}`);
});

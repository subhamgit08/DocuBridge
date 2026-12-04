import app from "./src/app.js";
import config from "./src/config/config.js";
import { connectDatabase } from "./src/config/database.js";

const startServer = async () => {
  await connectDatabase();

  app.listen(config.port, () => {
    console.log(`
=================================
 ${config.appName} API
=================================
 Environment : ${config.nodeEnv}
 Port        : ${config.port}
 URL         : http://localhost:${config.port}
 API keys    : ${config.apiKeyAuthEnabled ? "required" : "not enforced"}
 Google OAuth: ${
   config.google.clientId && config.google.clientSecret
     ? "enabled"
     : "not configured"
 }
=================================
    `);
  });
};

startServer();

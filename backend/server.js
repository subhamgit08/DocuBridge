import app from "./src/app.js";
import config from "./src/config/config.js";

const startServer = () => {
  app.listen(config.port, () => {
    console.log(`
=================================
 ${config.appName} API
=================================
 Environment : ${config.nodeEnv}
 Port        : ${config.port}
 URL         : http://localhost:${config.port}
=================================
    `);
  });
};

startServer();

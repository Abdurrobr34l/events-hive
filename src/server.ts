import app from "./app";
import { initializeDatabase } from "./config/db";
import config from "./config/env";

const main = async () => {
  try {
    await initializeDatabase();

    app.listen(config.port, () => {
      console.log(`Server is running on port: ${config.port}`);
    });
  } 
  catch (error) {
    console.error(`Application startup failed: ${error}`);
    process.exit(1);
  }
};

main();

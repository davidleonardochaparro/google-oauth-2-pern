// Custom modules
import { app, db } from "./src/app.ts";
import { common } from "./src/config/index.ts";

const PORT = Number(common.PORT);
const HOST = process.env.HOST ?? "localhost";

await db.authenticate();
await db.sync({ force: false });

app.listen(PORT, HOST, () => {
  console.log(`[server] running on ${HOST}:${PORT}`);
});

// Handles graceful server shutdown on termination signals
const serverTermination = async (signal: NodeJS.Signals): Promise<void> => {
  try {
    // Disconnect from pgAdmin database

    // Log a warning indicating the server is shutting down
    console.info("Server shutdown", signal);

    // Exit the process cleanly
    process.exit(0);
  } catch (err) {
    // Log any errors that occur during the shutdown process
    console.error("Error during server shutdown", err);

    // Exit with a non-zero code so the failure is surfaced to the
    // process manager instead of leaving the process hanging.
    process.exit(1);
  }
};

// Listen for termination signal and trigger graceful shutdown
process.on("SIGTERM", serverTermination);
process.on("SIGINT", serverTermination);

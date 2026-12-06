import { app } from "./app/app.js";
import { config } from "./app/config.js";
import { refreshLibrary } from "./services/library.js";

app.listen(config.port, () => {
  console.log(`Listening on ${config.port}`);
  refreshLibrary().catch((e) =>
    console.error("Initial refresh failed:", e.message),
  );
});

import { app } from "./app";
import { env } from "./config/env";

app.listen(env.port, () => {
  console.log(`CareerTrack API listening on http://localhost:${env.port}`);
});

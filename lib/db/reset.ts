// Deletes the SQLite DB files so `drizzle-kit push` can recreate them cleanly.
import fs from "node:fs";
import path from "node:path";

const base = path.join(process.cwd(), "helpdesk.db");
for (const file of [base, `${base}-wal`, `${base}-shm`]) {
  if (fs.existsSync(file)) {
    fs.rmSync(file);
    console.log("removed", path.basename(file));
  }
}

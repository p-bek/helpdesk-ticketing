// Finds the lowest free TCP port (>= BASE_PORT, default 3000) and runs the
// given command with PORT set to it. Works for `next dev`, `next start`, and
// any tool that honors the PORT environment variable.
//
// Usage:  node scripts/with-free-port.mjs next dev
//         BASE_PORT=4000 node scripts/with-free-port.mjs next start
import net from "node:net";
import { spawn } from "node:child_process";

function isFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    // Bind with no host so Node uses the IPv6 unspecified address (::) with
    // dual-stack enabled — the same as `next dev`/`next start`. Binding to a
    // specific IPv4 host would miss servers listening on IPv6.
    server.listen(port);
  });
}

async function findFreePort(start, attempts = 200) {
  for (let p = start; p < start + attempts; p++) {
    // Skip ports outside the valid range.
    if (p > 65535) break;
    if (await isFree(p)) return p;
  }
  // Fall back to an OS-assigned ephemeral port.
  return 0;
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/with-free-port.mjs <command> [args...]");
  process.exit(1);
}

const base = Number(process.env.BASE_PORT) || 3000;
const port = await findFreePort(base);
const env = { ...process.env, PORT: String(port) };

console.log(`\u001b[36m> launching on free port ${port}\u001b[0m`);

// Pass the whole command as a single shell string (instead of an args array
// with shell:true) to avoid Node's DEP0190 warning.
const child = spawn(args.join(" "), {
  stdio: "inherit",
  env,
  shell: true,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});

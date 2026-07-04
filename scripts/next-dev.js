const { execSync, spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const projectRoot = path.join(__dirname, "..");
const swcBinary = path.join(
  projectRoot,
  "node_modules",
  "@next",
  "swc-win32-x64-msvc",
  "next-swc.win32-x64-msvc.node"
);

if (process.platform === "win32" && fs.existsSync(swcBinary)) {
  try {
    const escaped = swcBinary.replace(/'/g, "''");
    execSync(
      `powershell -NoProfile -Command "Unblock-File -LiteralPath '${escaped}'"`,
      { stdio: "ignore" }
    );
    console.log("Unblocked Next.js SWC binary for local development.");
  } catch {
    console.warn(
      "Could not unblock the SWC binary automatically. If `next dev` fails, run this in PowerShell:"
    );
    console.warn(`  Unblock-File -LiteralPath "${swcBinary}"`);
    console.warn(
      "Or disable Smart App Control under Windows Security > App & browser control."
    );
  }
}

const result = spawnSync("next", process.argv.slice(2), {
  cwd: projectRoot,
  stdio: "inherit",
  shell: true,
});

process.exit(result.status ?? 1);

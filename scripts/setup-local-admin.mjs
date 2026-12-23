import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const ENV_PATH = path.join(process.cwd(), ".env");

async function main() {
  const email = process.argv[2] || "mustafa@kamshka.studio";
  const password =
    process.argv[3] || `MK-Studio-${crypto.randomBytes(4).toString("hex")}`;

  const authSecret = crypto.randomBytes(32).toString("hex");
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");

  const lines = [
    "# Local Development Environment (Auto-generated — gitignored)",
    'NEXT_PUBLIC_SITE_URL="http://localhost:3000"',
    'NEXT_PUBLIC_DEFAULT_LOCALE="en"',
    `AUTH_SECRET="${authSecret}"`,
    `ADMIN_EMAIL="${email}"`,
    `ADMIN_PASSWORD_SALT="${salt}"`,
    `ADMIN_PASSWORD_HASH="${hash}"`,
    'STORAGE_DRIVER="local"',
    "",
  ];

  await fs.writeFile(ENV_PATH, lines.join("\n"), "utf8");
  console.log("[setup-local-admin] .env configured successfully.");
  console.log(`ADMIN_EMAIL=${email}`);
  console.log(`ADMIN_PASSWORD=${password}`);
}

main().catch((err) => {
  console.error("[setup-local-admin] Error:", err);
  process.exit(1);
});

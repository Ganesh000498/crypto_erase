// ~/crypto-api/server.js
const express = require("express");
const cors = require("cors");
const { execFile } = require("child_process");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const rustBinary = path.join(
  __dirname,
  "../crypto_erase/target/release/crypto_erase"
);

// Health check
app.get("/", (req, res) => res.send("✅ Crypto Erase API running"));

// Unified endpoint
app.post("/api/crypto-erase", (req, res) => {
  const { disk, action, method, passphrase } = req.body;

  if (!disk) return res.status(400).json({ error: "disk is required" });

  // Safety check: never allow /dev/sda
  if (disk === "/dev/sda") {
    return res
      .status(400)
      .json({ error: "Operation on /dev/sda is blocked for safety" });
  }

  // 🔹 Action: Encrypt disk
  if (action === "encrypt") {
    console.log(`🔐 Encrypting disk ${disk} with LUKS...`);
    const encrypt = execFile(
      "sudo",
      ["cryptsetup", "luksFormat", disk, "-q"],
      (err, stdout, stderr) => {
        if (err) {
          console.error("Encrypt error:", err);
          return res.status(500).json({ error: stderr || err.message });
        }
        return res.json({
          stdout: "✅ Disk encrypted with passphrase.",
          stderr: stderr?.toString() || "",
        });
      }
    );
    // Passphrase provided by user → sent to stdin
    encrypt.stdin?.end(passphrase + "\n");

    return;
  }

  // 🔹 Action: Crypto erase (via Rust binary)
  if (action === "erase") {
  console.log(`💥 Erasing disk ${disk} using method: ${method}`);
  const args = [ "erase", disk ];
  if (method) args.push(method);

  const proc = execFile("sudo", [rustBinary, ...args], (err, stdout, stderr) => {
    if (err) {
      console.error("Erase error:", err);
      return res
        .status(500)
        .json({ error: stderr?.toString() || err.message });
    }
    return res.json({
      stdout: stdout?.toString() || "",
      stderr: stderr?.toString() || "",
    });
  });
  return;
}

  // If invalid action
  res.status(400).json({ error: "Invalid action. Use 'encrypt' or 'erase'." });
});

const PORT = 3001;
app.listen(PORT, () =>
  console.log(`✅ Crypto Erase API running at http://localhost:${PORT}`)
);


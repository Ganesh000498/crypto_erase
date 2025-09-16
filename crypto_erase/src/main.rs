use std::env;
use std::io::{self, Write};
use std::process::{Command, Stdio};

fn main() -> io::Result<()> {
    let args: Vec<String> = env::args().collect();
    if args.len() < 4 {
        eprintln!("Usage: crypto_erase <encrypt|erase> <disk> <delete-key|overwrite> [passphrase]");
        std::process::exit(1);
    }

    let action = &args[1];
    let disk = &args[2];
    let method = &args[3];
    let passphrase = args.get(4).cloned().unwrap_or_default();

    println!("🔐 Starting Crypto Erase on {}", disk);

    // Step 1: Check if disk is LUKS
    let luks_check = Command::new("cryptsetup")
        .arg("isLuks")
        .arg(disk)
        .status()?;

    if !luks_check.success() {
        eprintln!("❌ Error: {} is not a LUKS-encrypted volume.", disk);
        return Ok(());
    }
    println!("✅ LUKS-encrypted disk detected.");

    // ----------------------------------------------------
    // ENCRYPT
    // ----------------------------------------------------
    if action == "encrypt" {
        if passphrase.is_empty() {
            eprintln!("❌ Passphrase required for encryption.");
            return Ok(());
        }

        println!("🔒 Adding new key to {} ...", disk);

        let mut child = Command::new("cryptsetup")
            .arg("luksAddKey")
            .arg(disk)
            .stdin(Stdio::piped())
            .spawn()?; // start process

        if let Some(stdin) = child.stdin.as_mut() {
            stdin.write_all(passphrase.as_bytes())?;
            stdin.write_all(b"\n")?;
        }

        let status = child.wait()?; // wait for process

        if status.success() {
            println!("✅ Encryption key added successfully.");
        } else {
            eprintln!("❌ Failed to add encryption key.");
        }
    }
    // ----------------------------------------------------
    // ERASE
    // ----------------------------------------------------
    else if action == "erase" {
        println!("📋 Checking keyslots...");
        let luks_dump = Command::new("cryptsetup")
            .arg("--batch-mode")
            .arg("luksDump")
            .arg(disk)
            .output()?;

	if !luks_dump.status.success() {
	    eprintln!("❌ Failed to dump LUKS header for {}", disk);
	    return Ok(());
	}

	let dump_output = String::from_utf8_lossy(&luks_dump.stdout);
	println!("📋 Checking keyslots...");

        // Parse keyslots
        let keyslots: Vec<usize> = dump_output
    .lines()
    .filter_map(|line| {
        // LUKS1 format: "Key Slot 0: ENABLED"
        if line.contains("Key Slot") && line.contains("ENABLED") {
            line.split_whitespace()
                .nth(2)
                .and_then(|s| s.parse::<usize>().ok())
        }
        // LUKS2 format: "  0: luks2"
        else if line.trim_start().chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false)
                 && line.contains("luks2")
        {
            line.split(':')
                .next()
                .and_then(|s| s.trim().parse::<usize>().ok())
        } else {
            None
        }
    })
    .collect();


        if keyslots.is_empty() {
            eprintln!("⚠️ No enabled keyslots found. Disk may already be erased.");
            return Ok(());
        }

        println!("🔑 Found enabled keyslots: {:?}", keyslots);

        for slot in keyslots {
            println!("🟡 Deleting keyslot {}...", slot);
            let status = Command::new("cryptsetup")
                .arg("--batch-mode")
                .arg("luksKillSlot")
                .arg(disk)
                .arg(slot.to_string())
                .stdin(Stdio::null()) // ✅ don’t wait for input
                .status()?;

            if status.success() {
                println!("✅ Keyslot {} deleted.", slot);
            } else {
                eprintln!("❌ Failed to delete keyslot {}.", slot);
            }
        }

        if method == "overwrite" {
            println!("💥 Overwriting first 10 MB of the disk header...");
            let status = Command::new("dd")
                .arg("if=/dev/zero")
                .arg(format!("of={}", disk))
                .arg("bs=1M")
                .arg("count=10")
                .arg("status=none")
                .stdin(Stdio::null())
                .status()?;

            if status.success() {
                println!("✅ Disk header overwritten.");
            } else {
                eprintln!("❌ Header overwrite failed!");
            }
        }

        println!("🎉 Crypto Erase complete on {}.", disk);
    }
    // ----------------------------------------------------
    // INVALID ACTION
    // ----------------------------------------------------
    else {
        eprintln!("❌ Invalid action. Use 'encrypt' or 'erase'.");
    }

    Ok(())
}


import React, { useState } from "react";

function App() {
  const [disk, setDisk] = useState("/dev/sdb");
  const [passphrase, setPassphrase] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [actionType, setActionType] = useState("");
  const [method, setMethod] = useState("delete-key");
  const [confirmText, setConfirmText] = useState("");
  const [status, setStatus] = useState("");

  const handleAction = (type) => {
    setActionType(type);
    setShowConfirm(true);
    setConfirmText("");
    setStatus("");
  };

  const callApi = async (payload) => {
    setStatus("⏳ Running...");
    try {
      const res = await fetch("http://localhost:3001/api/crypto-erase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus(`❌ Error: ${json.error || JSON.stringify(json)}`);
      } else {
        setStatus(`✅ Done:\n${(json.stdout || "").slice(0, 2000)}`);
      }
    } catch (err) {
      setStatus("⚠️ API error: " + err.message);
    }
  };

  const confirmAction = () => {
    if (actionType === "erase" && confirmText !== "ERASE") {
      setStatus("Type ERASE in the box to proceed.");
      return;
    }
    if (actionType === "encrypt" && !passphrase) {
      setStatus("Enter a passphrase to encrypt.");
      return;
    }

    setShowConfirm(false);

    if (disk === "/dev/sda") {
      setStatus("Operation on /dev/sda is blocked.");
      return;
    }

    callApi({ disk, action: actionType, method, passphrase });
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
      <div className="bg-gray-800 shadow-xl rounded-2xl p-8 w-full max-w-md border border-gray-700">
        <h1 className="text-2xl font-bold text-white text-center mb-6">
          🔐 Crypto Erase Dashboard
        </h1>

        <label className="block text-gray-300 mb-2">Select Disk</label>
        <select
          className="w-full p-3 mb-4 rounded-lg bg-gray-700 text-gray-200 border border-gray-600"
          value={disk}
          onChange={(e) => setDisk(e.target.value)}
        >
          <option value="/dev/sdb">/dev/sdb (dummy test disk)</option>
          <option value="/dev/sdc">/dev/sdc</option>
          <option value="/dev/sda">/dev/sda (disabled)</option>
        </select>

        <label className="block text-gray-300 mb-2">Passphrase (for encryption)</label>
        <input
          type="password"
          placeholder="Enter passphrase"
          className="w-full p-3 mb-6 rounded-lg bg-gray-700 text-gray-200 border border-gray-600"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
        />

        <div className="flex gap-4">
          <button
            onClick={() => handleAction("encrypt")}
            className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg"
          >
            Encrypt Disk
          </button>
          <button
            onClick={() => handleAction("erase")}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg"
          >
            Crypto Erase
          </button>
        </div>

        <div className="flex gap-4 mt-4">
          <label className="text-gray-200">
            <input
              type="radio"
              checked={method === "delete-key"}
              onChange={() => setMethod("delete-key")}
            />
            Delete Key
          </label>
          <label className="text-gray-200">
            <input
              type="radio"
              checked={method === "overwrite"}
              onChange={() => setMethod("overwrite")}
            />
            Overwrite
          </label>
        </div>

        {status && (
          <pre className="bg-black mt-4 p-3 rounded text-sm text-green-300 whitespace-pre-wrap">
            {status}
          </pre>
        )}

        {showConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="bg-gray-800 rounded-xl p-6 w-full max-w-sm text-center">
              {actionType === "erase" ? (
                <>
                  <p className="text-gray-200 mb-4">
                    Type <b>ERASE</b> to confirm action on {disk}.
                  </p>
                  <input
                    className="w-full p-3 mb-3 rounded bg-gray-700 text-gray-200 border border-gray-600"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="Type ERASE"
                  />
                </>
              ) : (
                <p className="text-gray-200 mb-4">
                  Confirm encryption on {disk} with provided passphrase.
                </p>
              )}
              <div className="flex gap-4 justify-center">
                <button
                  onClick={confirmAction}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  className="text-gray-400 hover:text-gray-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;


import { useEffect, useState } from "react";
import { usePin } from "@/contexts/pinContext";

const PinGate = ({ children }: { children: JSX.Element }) => {
  const { pinVerified, verifyPin, resetPin } = usePin();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  // 🔐 Reset PIN every time this page is visited
  useEffect(() => {
    resetPin();
  }, []);

  const handleSubmit = () => {
    if (!verifyPin(pin)) {
      setError("Invalid PIN");
    }
  };

  return (
    <>
      {children}

      {!pinVerified && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-lg">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-xl">
            <h2 className="text-lg font-semibold mb-4 text-center">
              Enter PIN to continue
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
              }}
            >
              <input
                type="password"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError("");
                }}
                className="border w-full p-2 rounded mb-3 text-center tracking-widest"
                placeholder="••••"
                autoFocus
              />

              {error && (
                <p className="text-red-500 text-sm mb-2 text-center">{error}</p>
              )}

              <button
                type="submit"
                className="w-full bg-black text-white py-2 rounded"
              >
                Verify
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default PinGate;

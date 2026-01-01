import { createContext, useContext, useState } from "react";
import axios from "axios";

type PinContextType = {
  pinVerified: boolean;
  verifyPin: (pin: string) => Promise<boolean>;
  resetPin: () => void;
};

const PinContext = createContext<PinContextType | null>(null);

export const PinProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [pinVerified, setPinVerified] = useState(false);

  // 🔐 Verify pin against backend
  const verifyPin = async (enteredPin: string) => {
    try {
      const token = localStorage.getItem("token");

      const res = await axios.get("https://tahatradersbackend.vercel.app/api/pin", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.pin === enteredPin) {
        setPinVerified(true);
        return true;
      }

      return false;
    } catch {
      return false;
    }
  };

  const resetPin = () => {
    setPinVerified(false);
  };

  return (
    <PinContext.Provider
      value={{
        pinVerified,
        verifyPin,
        resetPin,
      }}
    >
      {children}
    </PinContext.Provider>
  );
};

export const usePin = () => {
  const context = useContext(PinContext);
  if (!context) {
    throw new Error("usePin must be used within PinProvider");
  }
  return context;
};

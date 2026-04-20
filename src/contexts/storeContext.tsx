import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

interface StoreInfo {
  name: string;
  subName?: string;
  logo?: string;
  billInfo?: string;
  phone?: string;
}

interface StoreContextType {
  store: StoreInfo | null;
  loading: boolean;
}

const StoreContext = createContext<StoreContextType>({
  store: null,
  loading: true,
});

export const StoreProvider = ({ children }: { children: React.ReactNode }) => {
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStore = async () => {
      try {
        const res = await axios.get(
          "https://tahatradersbackend.vercel.app/api/store",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setStore(res.data);
      } catch (err) {
        console.error("Failed to load store info", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStore();
  }, []);

  return (
    <StoreContext.Provider value={{ store, loading }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);

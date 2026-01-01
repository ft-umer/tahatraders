import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { CategorySidebar } from "@/components/pos/CategorySidebar";

const Pins = () => {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(true);

  const [openDialog, setOpenDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasPin, setHasPin] = useState(false);

  // 🔹 Fetch the ONLY pin
  const fetchPin = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("https://tahatradersbackend.vercel.app/api/pin", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setPin(res.data.pin);
      setHasPin(true);
    } catch {
      // No pin yet is OK
      setHasPin(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPin();
  }, []);

  // 🔹 Create or Update pin
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pin.trim()) return toast.error("Pin is required");

    setSaving(true);
    const token = localStorage.getItem("token");

    try {
      if (hasPin) {
        await axios.put(
          "https://tahatradersbackend.vercel.app/api/pin",
          { pin },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Pin updated");
      } else {
        await axios.post(
          "https://tahatradersbackend.vercel.app/api/pin",
          { pin },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success("Pin created");
        setHasPin(true);
      }

      setOpenDialog(false);
      fetchPin();
    } catch {
      toast.error("Failed to save pin");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen pos-grid bg-background">
      <CategorySidebar />

      <main className="flex-1 p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">
            Financial Analytics Pin
          </h1>

          <Button onClick={() => setOpenDialog(true)}>
            <Pencil className="w-4 h-4 mr-2" />
            {hasPin ? "Edit Pin" : "Set Pin"}
          </Button>
        </div>

        {/* Card */}
        <Card className="rounded-xl p-6">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : hasPin ? (
            <div className="text-sm">
              <span className="text-muted-foreground">Current Pin:</span>
              <div className="mt-2 text-lg font-semibold tracking-widest">
                {pin}
              </div>
            </div>
          ) : (
            <div className="text-muted-foreground">No pin set yet</div>
          )}
        </Card>

        {/* Dialog */}
        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{hasPin ? "Update Pin" : "Create Pin"}</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Pin</label>
                <Input
                  className="mt-1"
                  placeholder="Enter pin"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default Pins;

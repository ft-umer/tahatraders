import { OrderTaker } from '@/types/pos';
import { Button } from '@/components/ui/button';
import { User } from 'lucide-react';

interface OrderTakerSelectProps {
  orderTakers: OrderTaker[];
  onSelect: (orderTaker: OrderTaker) => void;
  selectedOrderTaker: OrderTaker | null;
  onLogout: () => void;
}

export const OrderTakerSelect = ({
  orderTakers,
  onSelect,
  selectedOrderTaker,
  onLogout,
}: OrderTakerSelectProps) => {

  const activeOrderTakers = orderTakers.filter(ot => ot.active);

  // If someone is already selected → show small bar with switch button
  if (selectedOrderTaker) {
    return (
      <div className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <User className="w-4 h-4 text-primary" />
          </div>
          <span className="text-sm font-medium">{selectedOrderTaker.name}</span>
        </div>
        <Button variant="outline" size="sm" onClick={onLogout}>
          Switch
        </Button>
      </div>
    );
  }

  // Selection UI
  return (
    <div className="p-4 bg-card rounded-lg border border-border space-y-4">
      <h3 className="text-sm font-semibold flex items-center gap-2">
        <User className="w-4 h-4" />
        Select Order Taker
      </h3>

      <div className="grid grid-cols-3 gap-2">
        {activeOrderTakers.map((ot) => (
          <Button
            key={ot.id}
            variant="outline"
            size="sm"
            onClick={() => onSelect(ot)} // ← Direct select
          >
            {ot.name}
          </Button>
        ))}
      </div>
    </div>
  );
};

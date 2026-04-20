import { Inbox } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
}

export function EmptyState({
  message,
  actions,
}: {
  message: string;
  actions?: EmptyStateAction[];
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
        <div className="size-10 rounded-full bg-muted grid place-items-center">
          <Inbox className="size-5 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground max-w-sm">{message}</p>
        {actions && actions.length > 0 ? (
          <div className="flex flex-wrap gap-2 justify-center">
            {actions.map((a) => (
              <Button
                key={a.label}
                size="sm"
                variant="outline"
                onClick={a.onClick}
              >
                {a.label}
              </Button>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

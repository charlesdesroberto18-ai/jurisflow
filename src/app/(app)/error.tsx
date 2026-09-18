"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/states";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card>
      <ErrorState
        title="Algo deu errado ao abrir esta página"
        description="Tente novamente. Se o erro continuar, recarregue o navegador."
        action={<Button onClick={reset}>Tentar novamente</Button>}
      />
    </Card>
  );
}

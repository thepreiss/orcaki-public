import React from 'react';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export const PaymentMethodsPage: React.FC = () => {
  return (
    <div>
      <PageHeader 
        title="Formas de Pagamento" 
        description="Configure as formas e condições que aparecerão no final do seu orçamento."
        actions={<Button variant="primary">+ Nova Forma</Button>}
      />
      
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {/* Este bloco depois será extraído de um snapshot em tempo real do Firestore */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-3)', border: '1px solid var(--clr-border-subtle)', borderRadius: 'var(--radius-md)' }}>
            <span>PIX (À Vista - 50% Sinal / 50% Entrega)</span>
            <Button variant="ghost" size="sm">Editar</Button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-3)', border: '1px solid var(--clr-border-subtle)', borderRadius: 'var(--radius-md)' }}>
            <span>Cartão de Crédito (Até 3x sem juros)</span>
            <Button variant="ghost" size="sm">Editar</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

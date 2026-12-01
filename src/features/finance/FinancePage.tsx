import React, { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Table, Thead, Tbody, Tr, Th, Td } from '../../components/ui/Table';
import { PencilSimple, Trash, CheckCircle } from '@phosphor-icons/react';
import { useAuthStore } from '../../stores/authStore';
import { financeService } from '../../services/financeService';
import { FinanceModal } from './FinanceModal';
import { Timestamp } from 'firebase/firestore';
import type { FinancialTransaction } from '../../types/finance';
import { maskCurrency } from '../../utils/masks';
import { useToastStore } from '../../stores/toastStore';

export const FinancePage: React.FC = () => {
  const { tenant } = useAuthStore();
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [transactionToEdit, setTransactionToEdit] = useState<FinancialTransaction | null>(null);
  
  const [filterMonth, setFilterMonth] = useState('current');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubscribe = financeService.subscribeToTransactions(tenant.tenantId, (data) => {
      setTransactions(data.sort((a, b) => {
        const dateA = a.dueDate ? a.dueDate.seconds : 0;
        const dateB = b.dueDate ? b.dueDate.seconds : 0;
        return dateB - dateA;
      }));
    });
    return () => unsubscribe();
  }, [tenant?.tenantId]);

  const filteredTransactions = useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    return transactions.filter(t => {
      // Type filter
      if (filterType === 'income' && t.type !== 'income') return false;
      if (filterType === 'expense' && t.type !== 'expense') return false;

      // Month filter
      if (t.dueDate) {
        const tDate = new Date(t.dueDate.seconds * 1000);
        if (filterMonth === 'current') {
          if (tDate.getMonth() !== currentMonth || tDate.getFullYear() !== currentYear) return false;
        } else if (filterMonth === 'last') {
          let prevMonth = currentMonth - 1;
          let prevYear = currentYear;
          if (prevMonth < 0) {
            prevMonth = 11;
            prevYear--;
          }
          if (tDate.getMonth() !== prevMonth || tDate.getFullYear() !== prevYear) return false;
        }
      }

      return true;
    });
  }, [transactions, filterType, filterMonth]);

  const handleOpenModal = (transaction?: FinancialTransaction) => {
    if (transaction) {
      setTransactionToEdit(transaction);
    } else {
      setTransactionToEdit(null);
      // Aqui teríamos que forçar o valor default no Modal... O reset cuida disso mas não de forma dinâmica pelo props ainda.
      // Poderiamos passar defaultType pro modal, mas pra simplificar vamos abrir e o usuário clica.
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (transactionId: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta transação?')) {
      await financeService.deleteTransaction(transactionId);
    }
  };

  const handleMarkAsPaid = async (transaction: FinancialTransaction) => {
    try {
      await financeService.updateTransaction(transaction.id!, {
        status: 'paid',
        paidDate: Timestamp.fromDate(new Date())
      });
      useToastStore.getState().addToast(transaction.type === 'income' ? 'Recebimento confirmado!' : 'Pagamento confirmado!', 'success');
    } catch (e) {
      useToastStore.getState().addToast('Erro ao atualizar pagamento.', 'error');
    }
  };

  return (
    <div>
      <PageHeader 
        title="Financeiro" 
        description="Contas a receber, recebidas e registro de compras e saídas."
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Button variant="secondary" style={{ color: 'var(--clr-danger-400)' }} onClick={() => handleOpenModal()}>
              - Lançar Despesa
            </Button>
            <Button variant="primary" style={{ backgroundColor: 'var(--clr-success-500)', borderColor: 'var(--clr-success-600)' }} onClick={() => handleOpenModal()}>
              + Lançar Receita
            </Button>
          </div>
        }
      />
      
      <Card style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
          <select 
            value={filterMonth}
            onChange={e => setFilterMonth(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border-subtle)', background: 'var(--clr-bg-elevated-3)', color: 'var(--clr-text-primary)' }}
          >
            <option value="all">Todo o período</option>
            <option value="current">Mês Atual</option>
            <option value="last">Mês Passado</option>
          </select>
          <select 
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border-subtle)', background: 'var(--clr-bg-elevated-3)', color: 'var(--clr-text-primary)' }}
          >
            <option value="all">Todas as Movimentações</option>
            <option value="income">Apenas Receitas</option>
            <option value="expense">Apenas Despesas</option>
          </select>
        </div>
      </Card>

      <Table>
        <Thead>
          <Tr>
            <Th>Data Venc.</Th>
            <Th>Descrição</Th>
            <Th>Categoria</Th>
            <Th>Status</Th>
            <Th>Valor</Th>
            <Th>Ações</Th>
          </Tr>
        </Thead>
        <Tbody>
          {filteredTransactions.length === 0 ? (
            <Tr>
              <Td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-4)' }}>Nenhuma movimentação encontrada para os filtros selecionados.</p>
              </Td>
            </Tr>
          ) : (
            filteredTransactions.map(transaction => {
              const isIncome = transaction.type === 'income';
              const isPaid = transaction.status === 'paid';
              const isCancelled = transaction.status === 'cancelled';
              
              return (
                <Tr key={transaction.id}>
                  <Td>{transaction.dueDate ? new Date(transaction.dueDate.seconds * 1000).toLocaleDateString('pt-BR') : '-'}</Td>
                  <Td>
                    <strong>{transaction.description}</strong>
                    {transaction.budgetId && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)' }}>Ref. Orçamento</div>}
                  </Td>
                  <Td>{transaction.category}</Td>
                  <Td>
                    {isCancelled ? (
                      <span style={{ color: 'var(--clr-danger-500)' }}>Cancelado</span>
                    ) : isPaid ? (
                      <span style={{ color: isIncome ? 'var(--clr-success-400)' : 'var(--clr-text-secondary)' }}>
                        {isIncome ? 'Recebido' : 'Pago'}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--clr-accent-400)' }}>
                        {isIncome ? 'A Receber' : 'A Pagar'}
                      </span>
                    )}
                  </Td>
                  <Td style={{ 
                    color: isCancelled ? 'var(--clr-text-muted)' : (isIncome ? 'var(--clr-success-400)' : 'var(--clr-danger-400)'), 
                    fontWeight: 600,
                    textDecoration: isCancelled ? 'line-through' : 'none'
                  }}>
                    {isIncome ? '+' : '-'} {maskCurrency(transaction.amount)}
                  </Td>
                  <Td>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      {!isPaid && !isCancelled && (
                        <Button variant="ghost" size="sm" onClick={() => handleMarkAsPaid(transaction)} title={isIncome ? 'Marcar como Recebido' : 'Marcar como Pago'} style={{ color: 'var(--clr-success-500)' }}>
                          <CheckCircle size={16} />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleOpenModal(transaction)} aria-label="Editar" title="Editar">
                        <PencilSimple size={16} />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => transaction.id && handleDelete(transaction.id)} aria-label="Excluir" title="Excluir" style={{ color: 'var(--clr-danger-400)' }}>
                        <Trash size={16} />
                      </Button>
                    </div>
                  </Td>
                </Tr>
              );
            })
          )}
        </Tbody>
      </Table>

      <FinanceModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        transactionToEdit={transactionToEdit}
      />
    </div>
  );
};

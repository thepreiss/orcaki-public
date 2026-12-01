import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Table, Thead, Tbody, Tr, Th, Td } from '../../components/ui/Table';
import { Plus, MagnifyingGlass, FilePdf, CheckCircle, XCircle, PaperPlaneRight } from '@phosphor-icons/react';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { budgetService } from '../../services/budgetService';
import { clientService } from '../../services/clientService';
import type { Budget } from '../../types/budget';
import { maskCurrency } from '../../utils/masks';
import { useToastStore } from '../../stores/toastStore';
import { generateBudgetPDF } from '../../utils/generatePdf';

export const BudgetsPage: React.FC = () => {
  const { tenant } = useAuthStore();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  
  const setSearchQuery = (newVal: string) => {
    if (newVal) {
      setSearchParams({ q: newVal }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubscribe = budgetService.subscribeToBudgets(tenant.tenantId, (data) => {
      // Ordernar por mais recente primeiro
      setBudgets(data.sort((a, b) => b.budgetNumber - a.budgetNumber));
    });
    return () => unsubscribe();
  }, [tenant?.tenantId]);

  const filteredBudgets = useMemo(() => {
    return budgets.filter(b => {
      const q = searchQuery.toLowerCase();
      return (
        b.clientName.toLowerCase().includes(q) ||
        b.budgetNumber.toString().includes(q)
      );
    });
  }, [budgets, searchQuery]);

  const totalAprovadosNoMes = useMemo(() => {
    const hoje = new Date();
    return budgets
      .filter(b => b.status === 'approved' || b.status === 'completed')
      .filter(b => b.createdAt && new Date(b.createdAt.seconds * 1000).getMonth() === hoje.getMonth())
      .reduce((acc, curr) => acc + curr.total, 0);
  }, [budgets]);

  const aguardandoRetorno = useMemo(() => {
    return budgets.filter(b => b.status === 'sent' || b.status === 'draft').length;
  }, [budgets]);

  const getStatusLabel = (status: Budget['status']) => {
    switch (status) {
      case 'draft': return <span style={{ padding: '4px 8px', borderRadius: '4px', background: 'var(--clr-bg-elevated-3)', color: 'var(--clr-text-secondary)', fontSize: 'var(--text-xs)' }}>Rascunho</span>;
      case 'sent': return <span style={{ padding: '4px 8px', borderRadius: '4px', background: 'hsla(39, 100%, 50%, 0.15)', color: 'var(--clr-accent-400)', fontSize: 'var(--text-xs)' }}>Enviado</span>;
      case 'approved': return <span style={{ padding: '4px 8px', borderRadius: '4px', background: 'hsla(142, 71%, 45%, 0.15)', color: 'var(--clr-success-500)', fontSize: 'var(--text-xs)' }}>Aprovado</span>;
      case 'rejected': return <span style={{ padding: '4px 8px', borderRadius: '4px', background: 'hsla(0, 84%, 60%, 0.15)', color: 'var(--clr-danger-500)', fontSize: 'var(--text-xs)' }}>Rejeitado</span>;
      case 'completed': return <span style={{ padding: '4px 8px', borderRadius: '4px', background: 'var(--clr-primary-500)', color: 'white', fontSize: 'var(--text-xs)' }}>Concluído</span>;
      default: return null;
    }
  };

  const handleStatusChange = async (budgetId: string, newStatus: Budget['status']) => {
    try {
      await budgetService.updateBudgetStatus(budgetId, newStatus);
      let message = 'Status atualizado com sucesso.';
      if (newStatus === 'approved') message = 'Orçamento aprovado!';
      if (newStatus === 'rejected') message = 'Orçamento rejeitado.';
      if (newStatus === 'sent') message = 'Marcado como enviado.';
      if (newStatus === 'completed') message = 'Orçamento concluído!';
      useToastStore.getState().addToast(message, 'success');
    } catch (error) {
      useToastStore.getState().addToast('Erro ao atualizar status.', 'error');
    }
  };

  const handleGeneratePDF = async (budget: Budget) => {
    if (!tenant) return;
    try {
      // Buscar cliente para dados extras
      const client = await clientService.getClientById(budget.clientId);
      generateBudgetPDF(budget, tenant, client);
      useToastStore.getState().addToast('PDF gerado com sucesso!', 'success');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      useToastStore.getState().addToast('Erro ao gerar PDF.', 'error');
    }
  };

  return (
    <div>
      <PageHeader 
        title="Orçamentos" 
        description="Acompanhe o status e crie novos orçamentos para seus clientes."
        actions={
          <NavLink to="/budgets/new" style={{ textDecoration: 'none' }}>
            <Button variant="primary">
              <Plus size={20} weight="bold" /> Novo Orçamento
            </Button>
          </NavLink>
        }
      />
      
      <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
        <Card style={{ flex: '1', minWidth: '150px' }}>
          <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)' }}>Aprovados no Mês</p>
          <h2 style={{ fontSize: 'var(--text-3xl)', color: 'var(--clr-success-400)' }}>{maskCurrency(totalAprovadosNoMes)}</h2>
        </Card>
        <Card style={{ flex: '1', minWidth: '150px' }}>
          <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)' }}>Aguardando Retorno</p>
          <h2 style={{ fontSize: 'var(--text-3xl)', color: 'var(--clr-accent-400)' }}>{aguardandoRetorno}</h2>
        </Card>
      </div>

      <Card style={{ marginBottom: 'var(--space-6)' }}>
        <form onSubmit={(e) => e.preventDefault()} style={{ margin: 0 }}>
          <Input 
            leftIcon={<MagnifyingGlass size={20} />} 
            placeholder="Buscar orçamentos por cliente ou número..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </Card>

      <Table>
        <Thead>
          <Tr>
            <Th>Nº</Th>
            <Th>Cliente</Th>
            <Th>Data Base</Th>
            <Th>Valor Total</Th>
            <Th>Status</Th>
            <Th>Ações Rápidas</Th>
          </Tr>
        </Thead>
        <Tbody>
          {filteredBudgets.length === 0 ? (
            <Tr>
              <Td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-4)' }}>
                  {searchQuery ? 'Nenhum orçamento encontrado.' : 'Nenhum orçamento criado ainda.'}
                </p>
                {!searchQuery && (
                  <NavLink to="/budgets/new" style={{ textDecoration: 'none' }}>
                    <Button variant="primary">Criar Orçamento</Button>
                  </NavLink>
                )}
              </Td>
            </Tr>
          ) : (
            filteredBudgets.map(budget => (
              <Tr key={budget.id}>
                <Td><strong>#{String(budget.budgetNumber).padStart(4, '0')}</strong></Td>
                <Td>{budget.clientName}</Td>
                <Td>{budget.createdAt ? new Date(budget.createdAt.seconds * 1000).toLocaleDateString('pt-BR') : 'Hoje'}</Td>
                <Td>{maskCurrency(budget.total)}</Td>
                <Td>{getStatusLabel(budget.status)}</Td>
                <Td>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    {budget.status === 'draft' && (
                      <Button variant="ghost" size="sm" onClick={() => budget.id && handleStatusChange(budget.id, 'sent')} title="Marcar como Enviado" style={{ color: 'var(--clr-accent-500)' }}>
                        <PaperPlaneRight size={18} />
                      </Button>
                    )}
                    {budget.status === 'sent' && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => budget.id && handleStatusChange(budget.id, 'approved')} title="Aprovar" style={{ color: 'var(--clr-success-500)' }}>
                          <CheckCircle size={18} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => budget.id && handleStatusChange(budget.id, 'rejected')} title="Rejeitar" style={{ color: 'var(--clr-danger-500)' }}>
                          <XCircle size={18} />
                        </Button>
                      </>
                    )}
                    {budget.status === 'approved' && (
                      <Button variant="ghost" size="sm" onClick={() => budget.id && handleStatusChange(budget.id, 'completed')} title="Marcar como Concluído" style={{ color: 'var(--clr-primary-500)' }}>
                        <CheckCircle size={18} weight="fill" />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => handleGeneratePDF(budget)} leftIcon={<FilePdf size={16} />} title="Gerar PDF" />
                    {(budget.status === 'draft' || budget.status === 'sent') && (
                      <NavLink to={`/budgets/${budget.id}/edit`} style={{ textDecoration: 'none' }}>
                        <Button variant="ghost" size="sm" title="Editar">
                          Editar
                        </Button>
                      </NavLink>
                    )}
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </Tbody>
      </Table>
    </div>
  );
};

import React, { useEffect, useState, useMemo } from 'react';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { CurrencyDollar, ChartLineUp, CheckCircle, WarningCircle, Clock } from '@phosphor-icons/react';
import { useAuthStore } from '../../stores/authStore';
import { financeService } from '../../services/financeService';
import { budgetService } from '../../services/budgetService';
import type { FinancialTransaction } from '../../types/finance';
import type { Budget } from '../../types/budget';
import { maskCurrency } from '../../utils/masks';

export const DashboardPage: React.FC = () => {
  const { tenant } = useAuthStore();
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);

  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubFinance = financeService.subscribeToTransactions(tenant.tenantId, setTransactions);
    const unsubBudget = budgetService.subscribeToBudgets(tenant.tenantId, setBudgets);
    return () => {
      unsubFinance();
      unsubBudget();
    };
  }, [tenant?.tenantId]);

  const getStatusBadge = (status: Budget['status']) => {
    switch (status) {
      case 'draft': return <span style={{ padding: '2px 6px', borderRadius: '3px', background: 'var(--clr-bg-elevated-3)', color: 'var(--clr-text-secondary)', fontSize: '10px' }}>Rascunho</span>;
      case 'sent': return <span style={{ padding: '2px 6px', borderRadius: '3px', background: 'hsla(39, 100%, 50%, 0.15)', color: 'var(--clr-accent-400)', fontSize: '10px' }}>Enviado</span>;
      case 'approved': return <span style={{ padding: '2px 6px', borderRadius: '3px', background: 'hsla(142, 71%, 45%, 0.15)', color: 'var(--clr-success-500)', fontSize: '10px' }}>Aprovado</span>;
      case 'rejected': return <span style={{ padding: '2px 6px', borderRadius: '3px', background: 'hsla(0, 84%, 60%, 0.15)', color: 'var(--clr-danger-500)', fontSize: '10px' }}>Rejeitado</span>;
      case 'completed': return <span style={{ padding: '2px 6px', borderRadius: '3px', background: 'var(--clr-primary-500)', color: 'white', fontSize: '10px' }}>Concluído</span>;
      default: return null;
    }
  };

  const metrics = useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    let receitaMes = 0;
    let despesaMes = 0;
    let pagamentosPendentes = 0;

    transactions.forEach(t => {
      if (t.dueDate) {
        const tDate = new Date(t.dueDate.seconds * 1000);
        
        // Pendentes (vencidos ou a vencer, mas que não estão pagos)
        if (t.status === 'pending' && t.type === 'expense') {
          pagamentosPendentes++;
        }

        // Soma do mês atual (apenas realizados/pagos, ou pode ser regime de competência. Faremos regime de caixa: pagos no mês)
        // Mas para simplificar, se for do mês atual de dueDate, vamos somar como estimativa, ou apenas pagos:
        if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
          if (t.type === 'income') receitaMes += t.amount;
          if (t.type === 'expense') despesaMes += t.amount;
        }
      }
    });

    const orcamentosAprovados = budgets.filter(b => 
      b.status === 'approved' && 
      b.createdAt && 
      new Date(b.createdAt.seconds * 1000).getMonth() === currentMonth
    ).length;

    const orcamentosConcluidos = budgets.filter(b => 
      b.status === 'completed' && 
      b.createdAt && 
      new Date(b.createdAt.seconds * 1000).getMonth() === currentMonth
    ).length;

    return {
      receitaMes,
      lucroLiquido: receitaMes - despesaMes,
      orcamentosAprovados,
      orcamentosConcluidos,
      pagamentosPendentes
    };
  }, [transactions, budgets]);

  // Gráfico de Barras SVG (Últimos 6 meses)
  const chartData = useMemo(() => {
    const today = new Date();
    const months: { month: number; year: number; label: string }[] = [];
    const chartDataResult: { label: string; income: number; expense: number }[] = [];

    // Gerar os últimos 6 meses (labels)
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push({ month: d.getMonth(), year: d.getFullYear(), label: d.toLocaleDateString('pt-BR', { month: 'short' }) });
      chartDataResult.push({ label: d.toLocaleDateString('pt-BR', { month: 'short' }), income: 0, expense: 0 });
    }

    transactions.forEach(t => {
      if (!t.dueDate || t.status !== 'paid') return; // Vamos grafar apenas realizados para fluxo de caixa
      const tDate = new Date(t.paidDate ? t.paidDate.seconds * 1000 : t.dueDate.seconds * 1000);
      
      const monthIdx = months.findIndex(m => m.month === tDate.getMonth() && m.year === tDate.getFullYear());
      if (monthIdx !== -1) {
        if (t.type === 'income') chartDataResult[monthIdx].income += t.amount;
        if (t.type === 'expense') chartDataResult[monthIdx].expense += t.amount;
      }
    });

    return chartDataResult;
  }, [transactions]);

  // Calcula valores maximos para escalar o grafico SVG
  const maxChartValue = Math.max(...chartData.map(d => Math.max(d.income, d.expense)), 1000);

  return (
    <div>
      <PageHeader 
        title="Dashboard" 
        description="Acompanhe a saúde financeira e o desempenho dos seus serviços."
      />
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
        
        {/* Receita Bruta */}
        <Card style={{ borderLeft: '4px solid var(--clr-primary-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>Receita Bruta (Mês)</p>
              <h2 style={{ fontSize: 'var(--text-2xl)', color: 'var(--clr-text-primary)' }}>{maskCurrency(metrics.receitaMes)}</h2>
            </div>
            <CurrencyDollar size={32} color="var(--clr-primary-400)" weight="duotone" />
          </div>
        </Card>

        {/* Lucro Líquido */}
        <Card style={{ borderLeft: '4px solid var(--clr-success-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>Lucro Líquido (Mês)</p>
              <h2 style={{ fontSize: 'var(--text-2xl)', color: metrics.lucroLiquido < 0 ? 'var(--clr-danger-400)' : 'var(--clr-success-400)' }}>
                {maskCurrency(metrics.lucroLiquido)}
              </h2>
            </div>
            <ChartLineUp size={32} color="var(--clr-success-400)" weight="duotone" />
          </div>
        </Card>

        {/* Orçamentos Aprovados */}
        <Card style={{ borderLeft: '4px solid var(--clr-accent-400)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>Orçamentos Aprovados</p>
              <h2 style={{ fontSize: 'var(--text-2xl)', color: 'var(--clr-text-primary)' }}>{metrics.orcamentosAprovados}</h2>
            </div>
            <Clock size={32} color="var(--clr-accent-400)" weight="duotone" />
          </div>
        </Card>

        {/* Orçamentos Concluídos */}
        <Card style={{ borderLeft: '4px solid var(--clr-primary-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>Orçamentos Concluídos</p>
              <h2 style={{ fontSize: 'var(--text-2xl)', color: 'var(--clr-text-primary)' }}>{metrics.orcamentosConcluidos}</h2>
            </div>
            <CheckCircle size={32} color="var(--clr-primary-400)" weight="duotone" />
          </div>
        </Card>

        {/* Em Atraso / Pendentes */}
        <Card style={{ borderLeft: '4px solid var(--clr-danger-500)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>Pagtos Pendentes</p>
              <h2 style={{ fontSize: 'var(--text-2xl)', color: 'var(--clr-text-primary)' }}>{metrics.pagamentosPendentes}</h2>
            </div>
            <WarningCircle size={32} color="var(--clr-danger-400)" weight="duotone" />
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 'var(--space-4)' }}>
        <Card style={{ minHeight: '300px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Fluxo de Caixa (Últimos 6 meses) - Realizado</h3>
          <div style={{ flex: 1, position: 'relative', marginTop: '1rem' }}>
            {/* Gráfico SVG Simples */}
            <svg width="100%" height="100%" viewBox="0 0 600 250" preserveAspectRatio="none">
              {/* Linhas de grade horizontais */}
              {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                const y = 200 - (ratio * 180);
                return (
                  <g key={ratio}>
                    <line x1="40" y1={y} x2="600" y2={y} stroke="var(--clr-border-subtle)" strokeWidth="1" strokeDasharray="4 4" />
                    <text x="35" y={y + 4} fontSize="10" fill="var(--clr-text-muted)" textAnchor="end">
                      {maskCurrency(maxChartValue * ratio).replace(',00', '')}
                    </text>
                  </g>
                );
              })}
              
              {/* Barras */}
              {chartData.map((data, index) => {
                const xPos = 60 + (index * 90);
                const incomeHeight = (data.income / maxChartValue) * 180;
                const expenseHeight = (data.expense / maxChartValue) * 180;
                
                return (
                  <g key={index}>
                    {/* Barra de Despesa */}
                    <rect x={xPos} y={200 - expenseHeight} width="25" height={expenseHeight} fill="var(--clr-danger-400)" rx="2" />
                    {/* Barra de Receita */}
                    <rect x={xPos + 30} y={200 - incomeHeight} width="25" height={incomeHeight} fill="var(--clr-success-400)" rx="2" />
                    
                    {/* Label do Mês */}
                    <text x={xPos + 27} y="225" fontSize="12" fill="var(--clr-text-secondary)" textAnchor="middle" style={{ textTransform: 'capitalize' }}>
                      {data.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '0.5rem', fontSize: 'var(--text-xs)', color: 'var(--clr-text-secondary)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <div style={{ width: '12px', height: '12px', background: 'var(--clr-success-400)', borderRadius: '2px' }}></div> Receitas
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <div style={{ width: '12px', height: '12px', background: 'var(--clr-danger-400)', borderRadius: '2px' }}></div> Despesas
              </span>
            </div>
          </div>
        </Card>
        
        <Card style={{ minHeight: '300px' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Últimos Orçamentos Aprovados</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {budgets.filter(b => b.status === 'approved' || b.status === 'completed').slice(0, 5).map(b => (
              <div key={b.id || Math.random().toString()} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--clr-border-subtle)', paddingBottom: 'var(--space-2)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span>#{String(b.budgetNumber).padStart(4, '0')} - {b.clientName}</span>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {getStatusBadge(b.status)}
                  </div>
                </div>
                <strong style={{ color: 'var(--clr-success-400)' }}>{maskCurrency(b.total)}</strong>
              </div>
            ))}
            {budgets.filter(b => b.status === 'approved' || b.status === 'completed').length === 0 && (
              <p style={{ color: 'var(--clr-text-secondary)', textAlign: 'center', marginTop: 'var(--space-6)' }}>Nenhum orçamento aprovado recentemente.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../../components/ui/Table';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { catalogService } from '../../services/catalogService';
import type { CatalogItem } from '../../types/catalog';
import { maskCurrency } from '../../utils/masks';
import { CatalogModal } from './CatalogModal';
import { Plus, PencilSimple, MagnifyingGlass, Funnel } from '@phosphor-icons/react';
import { useToastStore } from '../../stores/toastStore';

export const InventoryPage: React.FC = () => {
  const { tenant } = useAuthStore();
  const [items, setItems] = useState<CatalogItem[]>([]);
  
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  
  const setSearchQuery = (newVal: string) => {
    if (newVal) {
      setSearchParams({ q: newVal }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<CatalogItem | null>(null);
  
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'ok'>('all');
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'qty-asc' | 'qty-desc' | 'price-asc' | 'price-desc'>('name-asc');

  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubscribe = catalogService.subscribeToCatalogItems(tenant.tenantId, (data) => {
      // Filtrar apenas peças (que possuem estoque), e excluir serviços
      setItems(data.filter(item => item.type === 'part'));
    });
    return () => unsubscribe();
  }, [tenant?.tenantId]);

  const filteredItems = useMemo(() => {
    let result = items.filter(item => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = (
        item.name.toLowerCase().includes(q) ||
        (item.sku && item.sku.toLowerCase().includes(q))
      );

      const matchesStatus = 
        statusFilter === 'all' || 
        (statusFilter === 'active' && item.active) || 
        (statusFilter === 'inactive' && !item.active);

      const isLowStock = item.stockQuantity <= 5;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'low' && isLowStock) ||
        (stockFilter === 'ok' && !isLowStock);

      return matchesSearch && matchesStatus && matchesStock;
    });

    result.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.name.localeCompare(b.name);
      } else if (sortBy === 'name-desc') {
        return b.name.localeCompare(a.name);
      } else if (sortBy === 'qty-asc') {
        return a.stockQuantity - b.stockQuantity;
      } else if (sortBy === 'qty-desc') {
        return b.stockQuantity - a.stockQuantity;
      } else if (sortBy === 'price-asc') {
        return a.costPrice - b.costPrice;
      } else if (sortBy === 'price-desc') {
        return b.costPrice - a.costPrice;
      }
      return 0;
    });

    return result;
  }, [items, searchQuery, statusFilter, stockFilter, sortBy]);

  const handleOpenModal = (item?: CatalogItem) => {
    setItemToEdit(item || null);
    setIsModalOpen(true);
  };

  const handleToggleActive = async (item: CatalogItem) => {
    if (!item.id) return;
    try {
      await catalogService.toggleCatalogItemStatus(item.id, !item.active);
      useToastStore.getState().addToast(`Peça ${!item.active ? 'ativada' : 'desativada'}!`, 'success');
    } catch (e) {
      useToastStore.getState().addToast('Erro ao alterar status.', 'error');
    }
  };

  const lowStockItemsCount = items.filter(i => i.stockQuantity <= 5).length;
  const totalImmobilizedValue = items.reduce((acc, curr) => acc + (curr.costPrice * curr.stockQuantity), 0);

  return (
    <div>
      <PageHeader 
        title="Estoque" 
        description="Controle as entradas e saídas de peças."
        actions={
          <Button variant="primary" onClick={() => handleOpenModal()}>
            <Plus size={20} weight="bold" /> Adicionar Peça
          </Button>
        }
      />

      <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
        <Card style={{ flex: '1', minWidth: '200px' }}>
          <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)' }}>Peças em Baixa (&le; 5 un)</p>
          <h2 style={{ fontSize: 'var(--text-3xl)', color: lowStockItemsCount > 0 ? 'var(--clr-danger-400)' : 'var(--clr-text-primary)' }}>
            {lowStockItemsCount}
          </h2>
        </Card>
        <Card style={{ flex: '1', minWidth: '200px' }}>
          <p style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)' }}>Valor Imobilizado (Custo)</p>
          <h2 style={{ fontSize: 'var(--text-3xl)', color: 'var(--clr-success-400)' }}>
            {maskCurrency(totalImmobilizedValue)}
          </h2>
        </Card>
      </div>

      <Card style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <form onSubmit={(e) => e.preventDefault()} style={{ flex: '1 1 300px', margin: 0 }}>
              <Input 
                leftIcon={<MagnifyingGlass size={20} />} 
                placeholder="Buscar por nome ou SKU..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
            <Button 
              variant={showFilters ? "primary" : "secondary"} 
              leftIcon={<Funnel size={20} />}
              onClick={() => setShowFilters(!showFilters)}
            >
              Filtros
            </Button>
          </div>

          {showFilters && (
            <div style={{ 
              display: 'flex', 
              gap: 'var(--space-6)', 
              flexWrap: 'wrap', 
              paddingTop: 'var(--space-4)', 
              borderTop: '1px solid var(--clr-border-subtle)',
              alignItems: 'center'
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</span>
                <select 
                  value={statusFilter} 
                  onChange={(e: any) => setStatusFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--clr-border-subtle)',
                    background: 'var(--clr-bg-elevated-2)',
                    color: 'var(--clr-text-primary)',
                    outline: 'none',
                    minWidth: '150px',
                    fontSize: 'var(--text-sm)',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">Todos</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Estoque</span>
                <select 
                  value={stockFilter} 
                  onChange={(e: any) => setStockFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--clr-border-subtle)',
                    background: 'var(--clr-bg-elevated-2)',
                    color: 'var(--clr-text-primary)',
                    outline: 'none',
                    minWidth: '150px',
                    fontSize: 'var(--text-sm)',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">Todos</option>
                  <option value="low">Baixo estoque (&le; 5 un)</option>
                  <option value="ok">Estoque OK (&gt; 5 un)</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ordenar por</span>
                <select 
                  value={sortBy} 
                  onChange={(e: any) => setSortBy(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--clr-border-subtle)',
                    background: 'var(--clr-bg-elevated-2)',
                    color: 'var(--clr-text-primary)',
                    outline: 'none',
                    minWidth: '180px',
                    fontSize: 'var(--text-sm)',
                    cursor: 'pointer'
                  }}
                >
                  <option value="name-asc">Nome (A-Z)</option>
                  <option value="name-desc">Nome (Z-A)</option>
                  <option value="qty-asc">Menor Estoque</option>
                  <option value="qty-desc">Maior Estoque</option>
                  <option value="price-asc">Menor Preço</option>
                  <option value="price-desc">Maior Preço</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Table>
        <Thead>
          <Tr>
            <Th>Peça / Produto</Th>
            <Th>Qtde em Estoque</Th>
            <Th>Custo Médio Unit.</Th>
            <Th>Custo Total</Th>
            <Th>Situação</Th>
            <Th>Ativo</Th>
            <Th>Ações</Th>
          </Tr>
        </Thead>
        <Tbody>
          {filteredItems.length === 0 ? (
            <Tr>
              <Td colSpan={7} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-4)' }}>
                  {searchQuery || statusFilter !== 'all' || stockFilter !== 'all' ? 'Nenhuma peça encontrada na busca.' : 'Nenhuma peça cadastrada no estoque.'}
                </p>
              </Td>
            </Tr>
          ) : (
            filteredItems.map(item => {
              const isLowStock = item.stockQuantity <= 5;
              return (
                <Tr key={item.id}>
                  <Td>
                    {item.name}
                    {item.sku && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)' }}>SKU: {item.sku}</div>}
                  </Td>
                  <Td><strong>{item.stockQuantity} {item.unit}</strong></Td>
                  <Td>{maskCurrency(item.costPrice)}</Td>
                  <Td>{maskCurrency(item.costPrice * item.stockQuantity)}</Td>
                  <Td>
                    {isLowStock ? (
                      <span style={{ color: 'var(--clr-danger-400)', fontWeight: 600 }}>Comprar</span>
                    ) : (
                      <span style={{ color: 'var(--clr-success-400)' }}>OK</span>
                    )}
                  </Td>
                  <Td>
                    <div 
                      onClick={() => handleToggleActive(item)}
                      style={{ 
                        width: '36px', 
                        height: '20px', 
                        borderRadius: '10px', 
                        background: item.active ? 'var(--clr-success-500)' : 'var(--clr-bg-elevated-3)',
                        border: item.active ? 'none' : '1px solid var(--clr-border-subtle)',
                        position: 'relative',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      title={item.active ? 'Desativar' : 'Ativar'}
                    >
                      <div style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        background: item.active ? 'white' : 'var(--clr-text-secondary)',
                        position: 'absolute',
                        top: item.active ? '2px' : '1px',
                        left: item.active ? '18px' : '2px',
                        transition: 'all 0.2s ease',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                      }} />
                    </div>
                  </Td>
                  <Td>
                    <Button variant="ghost" size="sm" onClick={() => handleOpenModal(item)} aria-label="Editar" title="Editar">
                      <PencilSimple size={16} />
                    </Button>
                  </Td>
                </Tr>
              );
            })
          )}
        </Tbody>
      </Table>

      <CatalogModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        itemToEdit={itemToEdit} 
        mode="part"
      />
    </div>
  );
};

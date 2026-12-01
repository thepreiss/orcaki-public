import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Table, Thead, Tbody, Tr, Th, Td } from '../../components/ui/Table';
import { MagnifyingGlass, Funnel, Plus, PencilSimple, Trash } from '@phosphor-icons/react';
import { useAuthStore } from '../../stores/authStore';
import { catalogService } from '../../services/catalogService';
import { CatalogModal } from './CatalogModal';
import type { CatalogItem } from '../../types/catalog';
import { useToastStore } from '../../stores/toastStore';
import { maskCurrency } from '../../utils/masks';

export const CatalogPage: React.FC = () => {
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
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'price-asc' | 'price-desc'>('name-asc');

  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubscribe = catalogService.subscribeToCatalogItems(tenant.tenantId, (data) => {
      setItems(data);
    });
    return () => unsubscribe();
  }, [tenant?.tenantId]);

  const filteredItems = useMemo(() => {
    let result = items.filter(i => {
      if (i.type !== 'service') return false;
      const q = searchQuery.toLowerCase();
      const matchesSearch = (
        i.name.toLowerCase().includes(q) ||
        (i.sku && i.sku.toLowerCase().includes(q))
      );

      const matchesStatus = 
        statusFilter === 'all' || 
        (statusFilter === 'active' && i.active) || 
        (statusFilter === 'inactive' && !i.active);

      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.name.localeCompare(b.name);
      } else if (sortBy === 'name-desc') {
        return b.name.localeCompare(a.name);
      } else if (sortBy === 'price-asc') {
        return a.salePrice - b.salePrice;
      } else if (sortBy === 'price-desc') {
        return b.salePrice - a.salePrice;
      }
      return 0;
    });

    return result;
  }, [items, searchQuery, statusFilter, sortBy]);

  const handleOpenModal = (item?: CatalogItem) => {
    setItemToEdit(item || null);
    setIsModalOpen(true);
  };

  const handleDelete = async (itemId: string) => {
    if (window.confirm('Tem certeza que deseja excluir este serviço do catálogo?')) {
      await catalogService.deleteCatalogItem(itemId);
    }
  };

  const handleToggleActive = async (item: CatalogItem) => {
    if (!item.id) return;
    try {
      await catalogService.toggleCatalogItemStatus(item.id, !item.active);
      useToastStore.getState().addToast(`Serviço ${!item.active ? 'ativado' : 'desativado'}!`, 'success');
    } catch (e) {
      useToastStore.getState().addToast('Erro ao alterar status.', 'error');
    }
  };

  return (
    <div>
      <PageHeader 
        title="Catálogo de Serviços" 
        description="Gerencie os serviços e mão de obra que você utiliza para montar seus orçamentos."
        actions={
          <Button variant="primary" onClick={() => handleOpenModal()}>
            <Plus size={20} weight="bold" /> Novo Item
          </Button>
        }
      />
      
      <Card style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <form onSubmit={(e) => e.preventDefault()} style={{ flex: '1 1 300px', margin: 0 }}>
              <Input 
                leftIcon={<MagnifyingGlass size={20} />} 
                placeholder="Buscar por nome ou código..." 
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
                    minWidth: '150px',
                    fontSize: 'var(--text-sm)',
                    cursor: 'pointer'
                  }}
                >
                  <option value="name-asc">Nome (A-Z)</option>
                  <option value="name-desc">Nome (Z-A)</option>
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
            <Th>Nome do Serviço</Th>
            <Th>Custo Unit.</Th>
            <Th>Venda Unit.</Th>
            <Th>Margem Bruta</Th>
            <Th>Status</Th>
            <Th>Ações</Th>
          </Tr>
        </Thead>
        <Tbody>
          {filteredItems.length === 0 ? (
            <Tr>
              <Td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-4)' }}>
                  {searchQuery ? 'Nenhum serviço encontrado na busca.' : 'Nenhum serviço cadastrado no catálogo.'}
                </p>
                {!searchQuery && (
                  <Button variant="primary" onClick={() => handleOpenModal()}>Cadastrar Item</Button>
                )}
              </Td>
            </Tr>
          ) : (
            filteredItems.map(item => {
              const marginValue = item.salePrice - item.costPrice;
              const marginPercent = item.costPrice > 0 ? (marginValue / item.costPrice) * 100 : (item.salePrice > 0 ? 100 : 0);
              
              return (
                <Tr key={item.id}>
                  <Td>
                    <strong>{item.name}</strong>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)' }}>
                      {item.sku ? `SKU: ${item.sku}` : `Cobrado por ${item.unit}`}
                    </div>
                  </Td>
                  <Td>{maskCurrency(item.costPrice)}</Td>
                  <Td>{maskCurrency(item.salePrice)}</Td>
                  <Td>
                    <span style={{ color: marginValue > 0 ? 'var(--clr-success-400)' : marginValue < 0 ? 'var(--clr-danger-400)' : 'var(--clr-text-secondary)' }}>
                      {marginPercent.toFixed(1)}%
                    </span>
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
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <Button variant="ghost" size="sm" onClick={() => handleOpenModal(item)} aria-label="Editar" title="Editar">
                        <PencilSimple size={16} />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => item.id && handleDelete(item.id)} aria-label="Excluir" title="Excluir" style={{ color: 'var(--clr-danger-400)' }}>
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

      <CatalogModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        itemToEdit={itemToEdit}
        mode="service"
      />
    </div>
  );
};

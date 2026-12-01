import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Table, Thead, Tbody, Tr, Th, Td } from '../../components/ui/Table';
import { MagnifyingGlass, UserPlus, Funnel, PencilSimple, Trash } from '@phosphor-icons/react';
import { useAuthStore } from '../../stores/authStore';
import { clientService } from '../../services/clientService';
import { ClientModal } from './ClientModal';
import type { Client } from '../../types/client';
import { useToastStore } from '../../stores/toastStore';

export const ClientsPage: React.FC = () => {
  const { tenant } = useAuthStore();
  const [clients, setClients] = useState<Client[]>([]);
  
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
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
  
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc'>('name-asc');

  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubscribe = clientService.subscribeToClients(tenant.tenantId, (data) => {
      setClients(data);
    });
    return () => unsubscribe();
  }, [tenant?.tenantId]);

  const filteredClients = useMemo(() => {
    let result = clients.filter(c => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = (
        c.name.toLowerCase().includes(q) ||
        (c.tradeName && c.tradeName.toLowerCase().includes(q)) ||
        (c.document && c.document.includes(q)) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(q)
      );

      const matchesStatus = 
        statusFilter === 'all' || 
        (statusFilter === 'active' && c.active) || 
        (statusFilter === 'inactive' && !c.active);

      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.name.localeCompare(b.name);
      } else if (sortBy === 'name-desc') {
        return b.name.localeCompare(a.name);
      }
      return 0;
    });

    return result;
  }, [clients, searchQuery, statusFilter, sortBy]);

  const handleOpenModal = (client?: Client) => {
    setClientToEdit(client || null);
    setIsModalOpen(true);
  };

  const handleDelete = async (clientId: string) => {
    if (window.confirm('Tem certeza que deseja excluir este cliente?')) {
      await clientService.deleteClient(clientId);
    }
  };

  const handleToggleActive = async (client: Client) => {
    if (!client.id) return;
    try {
      await clientService.toggleClientStatus(client.id, !client.active);
      useToastStore.getState().addToast(`Cliente ${!client.active ? 'ativado' : 'desativado'}!`, 'success');
    } catch (e) {
      useToastStore.getState().addToast('Erro ao alterar status do cliente.', 'error');
    }
  };

  return (
    <div>
      <PageHeader 
        title="Clientes" 
        description="Gerencie as pessoas físicas e empresas para as quais você emite orçamentos."
        actions={
          <Button variant="primary" onClick={() => handleOpenModal()}>
            <UserPlus size={20} weight="bold" /> Novo Cliente
          </Button>
        }
      />
      
      <Card style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <form onSubmit={(e) => e.preventDefault()} style={{ flex: '1 1 300px', margin: 0 }}>
              <Input 
                leftIcon={<MagnifyingGlass size={20} />} 
                placeholder="Buscar por nome, CPF/CNPJ ou e-mail..." 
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
                </select>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Table>
        <Thead>
          <Tr>
            <Th>Nome / Razão Social</Th>
            <Th>Documento</Th>
            <Th>Contato principal</Th>
            <Th>Status</Th>
            <Th>Ações</Th>
          </Tr>
        </Thead>
        <Tbody>
          {filteredClients.length === 0 ? (
            <Tr>
              <Td colSpan={5} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-4)' }}>
                  {searchQuery ? 'Nenhum cliente encontrado na busca.' : 'Nenhum cliente cadastrado.'}
                </p>
                {!searchQuery && (
                  <Button variant="primary" onClick={() => handleOpenModal()}>Cadastrar Cliente</Button>
                )}
              </Td>
            </Tr>
          ) : (
            filteredClients.map(client => (
              <Tr key={client.id}>
                <Td>
                  <strong>{client.name}</strong>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)' }}>
                    {client.type === 'fisica' ? 'Pessoa Física' : `Pessoa Jurídica ${client.tradeName ? ` - ${client.tradeName}` : ''}`}
                  </div>
                </Td>
                <Td>{client.document || '-'}</Td>
                <Td>
                  {client.phone}<br/>
                  {client.email && <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-muted)' }}>{client.email}</span>}
                </Td>
                <Td>
                  <div 
                    onClick={() => handleToggleActive(client)}
                    style={{ 
                      width: '36px', 
                      height: '20px', 
                      borderRadius: '10px', 
                      background: client.active ? 'var(--clr-success-500)' : 'var(--clr-bg-elevated-3)',
                      border: client.active ? 'none' : '1px solid var(--clr-border-subtle)',
                      position: 'relative',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    title={client.active ? 'Desativar' : 'Ativar'}
                  >
                    <div style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: client.active ? 'white' : 'var(--clr-text-secondary)',
                      position: 'absolute',
                      top: client.active ? '2px' : '1px',
                      left: client.active ? '18px' : '2px',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                    }} />
                  </div>
                </Td>
                <Td>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <Button variant="ghost" size="sm" onClick={() => handleOpenModal(client)} aria-label="Editar" title="Editar">
                      <PencilSimple size={16} />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => client.id && handleDelete(client.id)} aria-label="Excluir" title="Excluir" style={{ color: 'var(--clr-danger-400)' }}>
                      <Trash size={16} />
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </Tbody>
      </Table>

      <ClientModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        clientToEdit={clientToEdit} 
      />
    </div>
  );
};

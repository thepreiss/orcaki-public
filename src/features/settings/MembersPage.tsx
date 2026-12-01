import React, { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuthStore } from '../../stores/authStore';
import { userService } from '../../services/userService';
import { useToastStore } from '../../stores/toastStore';
import type { UserProfile } from '../../types/models';
import { Copy, ShieldCheck, Trash } from '@phosphor-icons/react';

export const MembersPage: React.FC = () => {
  const { user, tenant } = useAuthStore();
  const addToast = useToastStore(state => state.addToast);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMembers = async () => {
      if (!tenant?.tenantId) return;
      try {
        const users = await userService.getUsersByTenant(tenant.tenantId);
        setMembers(users);
      } catch (error) {
        addToast('Erro ao carregar membros da equipe.', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    fetchMembers();
  }, [tenant?.tenantId, addToast]);

  const handleCopyCode = () => {
    if (tenant?.inviteCode) {
      navigator.clipboard.writeText(tenant.inviteCode);
      addToast('Código de convite copiado!', 'success');
    }
  };

  const handleRoleChange = async (targetUserId: string, newRole: 'admin' | 'manager' | 'technician') => {
    if (user?.role !== 'admin') {
      addToast('Apenas administradores podem alterar permissões.', 'error');
      return;
    }
    
    try {
      await userService.updateUserRole(targetUserId, newRole);
      setMembers(members.map(m => m.uid === targetUserId ? { ...m, role: newRole } : m));
      addToast('Permissão atualizada com sucesso!', 'success');
    } catch (error) {
      addToast('Erro ao atualizar permissão.', 'error');
    }
  };

  const handleRemoveUser = async (targetUserId: string) => {
    if (user?.role !== 'admin') return;
    
    if (window.confirm("Tem certeza que deseja remover este usuário da empresa? Ele perderá acesso a todos os dados imediatamente.")) {
      try {
        await userService.removeUserFromTenant(targetUserId);
        setMembers(members.filter(m => m.uid !== targetUserId));
        addToast('Usuário removido da empresa com sucesso.', 'success');
      } catch (error) {
        addToast('Erro ao remover usuário.', 'error');
      }
    }
  };

  return (
    <div>
      <PageHeader 
        title="Equipe e Membros" 
        description="Gerencie quem tem acesso à sua empresa."
      />
      
      <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
        
        {/* Lado Esquerdo: Convite */}
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              <ShieldCheck size={32} color="var(--clr-primary-500)" />
              <h3 style={{ margin: 0 }}>Código de Convite</h3>
            </div>
            <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
              Compartilhe este código único com os membros da sua equipe para que eles possam se juntar à sua empresa durante o cadastro.
            </p>
            
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <Input 
                value={tenant?.inviteCode || 'NÃO GERADO'} 
                readOnly 
                style={{ flex: 1, textTransform: 'uppercase', fontWeight: 'bold', letterSpacing: '2px', textAlign: 'center' }} 
              />
              <Button onClick={handleCopyCode} variant="primary">
                <Copy size={20} />
              </Button>
            </div>
          </Card>

          <Card>
            <h3 style={{ marginBottom: 'var(--space-4)' }}>Níveis de Acesso</h3>
            <ul style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', paddingLeft: '1.2rem' }}>
              <li><strong>Admin:</strong> Acesso total. Pode alterar configurações da empresa, excluir dados e gerenciar membros.</li>
              <li><strong>Manager:</strong> Pode gerenciar orçamentos, clientes e visualizar painéis financeiros. Não gerencia a empresa.</li>
              <li><strong>Technician:</strong> (Convidado padrão) Pode criar e visualizar apenas os orçamentos atribuidos a ele.</li>
            </ul>
          </Card>
        </div>

        {/* Lado Direito: Lista de Membros */}
        <Card style={{ flex: '2 1 400px' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Membros Ativos ({members.length})</h3>
          
          {isLoading ? (
            <p style={{ color: 'var(--clr-text-muted)' }}>Carregando membros...</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {members.map((member) => (
                <div key={member.uid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-3)', backgroundColor: 'var(--clr-bg-elevated-3)', borderRadius: 'var(--radius-md)' }}>
                  <div>
                    <strong style={{ display: 'block' }}>
                      {member.displayName || 'Usuário Sem Nome'} {member.uid === user?.uid && '(Você)'}
                    </strong>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)' }}>{member.email}</span>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    {user?.role === 'admin' && member.uid !== user?.uid ? (
                      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        <select 
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.uid, e.target.value as any)}
                          style={{ padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--clr-border)', backgroundColor: 'var(--clr-bg-elevated)', color: 'var(--clr-text-primary)' }}
                        >
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="technician">Technician</option>
                        </select>
                        <button 
                          onClick={() => handleRemoveUser(member.uid)}
                          style={{ padding: '0.25rem', color: 'var(--clr-danger-500)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                          title="Remover da Empresa"
                        >
                          <Trash size={20} />
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-accent-400)', fontWeight: 600, textTransform: 'capitalize' }}>
                        {member.role}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

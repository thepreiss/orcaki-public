import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { doc, setDoc, updateDoc, serverTimestamp, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase/config';
import { useAuthStore } from '../../stores/authStore';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { tenantService } from '../../services/tenantService';
import { useToastStore } from '../../stores/toastStore';

export const OnboardingPage: React.FC = () => {
  const user = useAuthStore(state => state.user);
  const navigate = useNavigate();
  const addToast = useToastStore(state => state.addToast);
  
  const [isSaving, setIsSaving] = useState(false);
  const [mode, setMode] = useState<'create' | 'join'>('create');
  
  // Variáveis para criação do Tenant
  const [tradeName, setTradeName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [phone, setPhone] = useState('');

  // Variável para entrar em empresa existente
  const [inviteCode, setInviteCode] = useState('');

  // Segurança de Rota
  if (!user) return <Navigate to="/login" replace />;
  if (user.tenantId) return <Navigate to="/dashboard" replace />;

  const generateInviteCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeName || !cnpj || !phone) return;
    
    setIsSaving(true);
    try {
      const code = generateInviteCode();
      const tenantRef = doc(collection(db, 'tenants'));
      
      await setDoc(tenantRef, {
        tenantId: tenantRef.id,
        tradeName,
        companyName: tradeName, 
        cnpj,
        phone,
        email: user.email,
        address: { cep: '', street: '', number: '', neighborhood: '', city: '', state: '' },
        inviteCode: code,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        budgetCounter: 0
      });

      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        tenantId: tenantRef.id,
        role: 'admin',
        updatedAt: serverTimestamp()
      });

      // 3. Cria o código de convite na coleção `invites` (segurança)
      const inviteRef = doc(db, 'invites', code);
      await setDoc(inviteRef, {
        tenantId: tenantRef.id,
        createdAt: serverTimestamp()
      });

      addToast('Empresa criada com sucesso!', 'success');
      navigate('/dashboard');
    } catch (err) {
      console.error('Erro na criação da empresa:', err);
      addToast('Erro ao criar empresa.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleJoinCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode) return;

    setIsSaving(true);
    try {
      const tenant = await tenantService.getTenantByInviteCode(inviteCode.toUpperCase());
      
      if (!tenant) {
        addToast('Código de convite inválido ou empresa não encontrada.', 'error');
        setIsSaving(false);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        tenantId: tenant.tenantId,
        role: 'technician', // Entra como membro básico
        updatedAt: serverTimestamp()
      });

      addToast(`Você entrou na empresa: ${tenant.tradeName}`, 'success');
      navigate('/dashboard');
    } catch (err) {
      console.error('Erro ao entrar na empresa:', err);
      addToast('Erro ao entrar na empresa.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <Card style={{ maxWidth: 500, width: '100%' }}>
        <h2 style={{ fontSize: 'var(--text-2xl)', color: 'var(--clr-text-primary)', marginBottom: 'var(--space-2)' }}>
          {mode === 'create' ? 'Configure sua empresa' : 'Entrar em uma empresa'}
        </h2>
        <p style={{ color: 'var(--clr-text-secondary)', marginBottom: 'var(--space-6)' }}>
          {mode === 'create' 
            ? 'Essas informações aparecerão no cabeçalho de todos os orçamentos que você enviar aos clientes.'
            : 'Insira o código de convite fornecido pelo administrador da sua empresa.'}
        </p>

        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
          <Button 
            variant={mode === 'create' ? 'primary' : 'secondary'} 
            onClick={() => setMode('create')}
            style={{ flex: 1 }}
          >
            Criar Nova
          </Button>
          <Button 
            variant={mode === 'join' ? 'primary' : 'secondary'} 
            onClick={() => setMode('join')}
            style={{ flex: 1 }}
          >
            Tenho um Código
          </Button>
        </div>
        
        {mode === 'create' ? (
          <form onSubmit={handleCreateCompany} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <Input 
              label="Nome Fantasia *" 
              placeholder="Ex: Elétrica do João"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              required
            />
            <Input 
              label="CNPJ ou CPF *" 
              placeholder="Apenas números"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              required
            />
            <Input 
              label="Telefone Comercial *" 
              placeholder="(11) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            
            <div style={{ marginTop: 'var(--space-6)', display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="primary" size="lg" isLoading={isSaving}>
                Finalizar e Acessar Orçaki
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleJoinCompany} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <Input 
              label="Código de Convite *" 
              placeholder="Ex: ABC123"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              style={{ textTransform: 'uppercase' }}
              required
            />
            
            <div style={{ marginTop: 'var(--space-6)', display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="primary" size="lg" isLoading={isSaving}>
                Entrar na Empresa
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};

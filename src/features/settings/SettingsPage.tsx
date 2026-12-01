import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../../stores/authStore';
import { tenantService } from '../../services/tenantService';
import { User, Buildings, Users } from '@phosphor-icons/react';
import { MembersPage } from './MembersPage';
import { maskCNPJ, maskPhone, maskCEP } from '../../utils/masks';
import { fetchAddressByCep } from '../../services/cepService';
import styles from './Settings.module.css';
import { useToastStore } from '../../stores/toastStore';

// Schemas Zod
const companySchema = z.object({
  tradeName: z.string().min(3, "Nome fantasia deve ter no mínimo 3 caracteres"),
  companyName: z.string().min(3, "Razão social deve ter no mínimo 3 caracteres"),
  cnpj: z.string().min(18, "CNPJ inválido"),
  phone: z.string().min(14, "Telefone inválido"),
  email: z.string().email("E-mail inválido"),
  address: z.object({
    cep: z.string().min(9, "CEP inválido"),
    street: z.string().min(3, "Rua obrigatória"),
    number: z.string().min(1, "Número obrigatório"),
    complement: z.string().optional(),
    neighborhood: z.string().min(2, "Bairro obrigatório"),
    city: z.string().min(2, "Cidade obrigatória"),
    state: z.string().min(2, "Estado obrigatório"),
  })
});

type CompanyFormData = z.infer<typeof companySchema>;

const ProfileTab = () => {
  const { user } = useAuthStore();
  return (
    <div className={styles.tabContent}>
      <h2>Meu Perfil</h2>
      <div className={styles.formGroup}>
        <label>Nome</label>
        <input type="text" value={user?.displayName || ''} disabled className={styles.input} />
      </div>
      <div className={styles.formGroup}>
        <label>E-mail</label>
        <input type="email" value={user?.email || ''} disabled className={styles.input} />
      </div>
      <div className={styles.dangerZone}>
        <h3>Zona de Perigo</h3>
        <p>A exclusão da conta é permanente e não pode ser desfeita.</p>
        <button className={styles.btnDanger}>Excluir Minha Conta</button>
      </div>
    </div>
  );
};

const CompanyTab = () => {
  const { tenant, setTenant } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);
  const [autoFilledFields, setAutoFilledFields] = useState<string[]>([]);
  const [isFetchingCep, setIsFetchingCep] = useState(false);
  const [lastSearchedCep, setLastSearchedCep] = useState('');
  
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      tradeName: tenant?.tradeName || '',
      companyName: tenant?.companyName || '',
      cnpj: tenant?.cnpj || '',
      phone: tenant?.phone || '',
      email: tenant?.email || '',
      address: {
        cep: tenant?.address?.cep || '',
        street: tenant?.address?.street || '',
        number: tenant?.address?.number || '',
        complement: tenant?.address?.complement || '',
        neighborhood: tenant?.address?.neighborhood || '',
        city: tenant?.address?.city || '',
        state: tenant?.address?.state || '',
      }
    }
  });

  const cnpjValue = watch('cnpj');
  const phoneValue = watch('phone');
  const cepValue = watch('address.cep');

  useEffect(() => {
    if (tenant?.address?.cep) {
      const cepClean = tenant.address.cep.replace(/\D/g, '') || '';
      setLastSearchedCep(cepClean);
      if (cepClean.length === 8) {
        const filled: string[] = [];
        if (tenant.address.street) filled.push('street');
        if (tenant.address.neighborhood) filled.push('neighborhood');
        if (tenant.address.city) filled.push('city');
        if (tenant.address.state) filled.push('state');
        setAutoFilledFields(filled);
      }
    }
  }, [tenant]);

  useEffect(() => {
    if (cnpjValue) setValue('cnpj', maskCNPJ(cnpjValue));
  }, [cnpjValue, setValue]);

  useEffect(() => {
    if (phoneValue) setValue('phone', maskPhone(phoneValue));
  }, [phoneValue, setValue]);

  useEffect(() => {
    if (cepValue) {
      setValue('address.cep', maskCEP(cepValue));

      const cleanCep = cepValue.replace(/\D/g, '');
      if (cleanCep.length === 8 && cleanCep !== lastSearchedCep) {
        const triggerFetch = async () => {
          setIsFetchingCep(true);
          try {
            const data = await fetchAddressByCep(cleanCep);
            setLastSearchedCep(cleanCep);

            const filled: string[] = [];
            if (data.street) {
              setValue('address.street', data.street);
              filled.push('street');
            } else {
              setValue('address.street', '');
            }

            if (data.neighborhood) {
              setValue('address.neighborhood', data.neighborhood);
              filled.push('neighborhood');
            } else {
              setValue('address.neighborhood', '');
            }

            if (data.city) {
              setValue('address.city', data.city);
              filled.push('city');
            } else {
              setValue('address.city', '');
            }

            if (data.state) {
              setValue('address.state', data.state.toUpperCase());
              filled.push('state');
            } else {
              setValue('address.state', '');
            }

            setAutoFilledFields(filled);
          } catch (error) {
            console.error(error);
            useToastStore.getState().addToast('CEP não encontrado ou erro de conexão.', 'error');
            setAutoFilledFields([]);
          } finally {
            setIsFetchingCep(false);
          }
        };

        triggerFetch();
      } else if (cleanCep.length < 8) {
        setAutoFilledFields([]);
        setLastSearchedCep('');
      }
    } else {
      setAutoFilledFields([]);
      setLastSearchedCep('');
    }
  }, [cepValue, lastSearchedCep, setValue]);

  const onSubmit = async (data: CompanyFormData) => {
    if (!tenant?.tenantId) return;
    try {
      setIsSaving(true);
      await tenantService.updateTenant(tenant.tenantId, data);
      setTenant({ ...tenant, ...data });
      useToastStore.getState().addToast('Dados da empresa atualizados com sucesso!', 'success');
    } catch (error) {
      useToastStore.getState().addToast('Erro ao atualizar dados da empresa.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={styles.tabContent}>
      <h2>Dados da Empresa</h2>
      <form onSubmit={handleSubmit(onSubmit)} className={styles.formGrid}>
        
        <div className={styles.formGroup}>
          <label>Nome Fantasia *</label>
          <input type="text" {...register('tradeName')} className={styles.input} />
          {errors.tradeName && <span className={styles.errorText}>{errors.tradeName.message}</span>}
        </div>
        
        <div className={styles.formGroup}>
          <label>Razão Social *</label>
          <input type="text" {...register('companyName')} className={styles.input} />
          {errors.companyName && <span className={styles.errorText}>{errors.companyName.message}</span>}
        </div>
        
        <div className={styles.formGroup}>
          <label>CNPJ *</label>
          <input type="text" {...register('cnpj')} className={styles.input} />
          {errors.cnpj && <span className={styles.errorText}>{errors.cnpj.message}</span>}
        </div>

        <div className={styles.formGroup}>
          <label>Telefone / WhatsApp *</label>
          <input type="text" {...register('phone')} className={styles.input} />
          {errors.phone && <span className={styles.errorText}>{errors.phone.message}</span>}
        </div>

        <div className={styles.formGroup}>
          <label>E-mail Corporativo *</label>
          <input type="email" {...register('email')} className={styles.input} />
          {errors.email && <span className={styles.errorText}>{errors.email.message}</span>}
        </div>

        <h3 className={styles.sectionTitle}>Endereço</h3>
        
        <div className={styles.formGroup}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label>CEP *</label>
            {isFetchingCep && <span style={{ fontSize: '0.8rem', color: 'var(--clr-primary-400)' }}>Buscando CEP...</span>}
          </div>
          <input type="text" {...register('address.cep')} className={styles.input} placeholder="00000-000" />
          {errors.address?.cep && <span className={styles.errorText}>{errors.address.cep.message}</span>}
        </div>

        <div className={styles.formGroup}>
          <label>Rua / Logradouro *</label>
          <input 
            type="text" 
            {...register('address.street')} 
            className={styles.input} 
            readOnly={autoFilledFields.includes('street')}
          />
          {errors.address?.street && <span className={styles.errorText}>{errors.address.street.message}</span>}
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Número *</label>
            <input type="text" {...register('address.number')} className={styles.input} />
            {errors.address?.number && <span className={styles.errorText}>{errors.address.number.message}</span>}
          </div>
          
          <div className={styles.formGroup} style={{ flex: 2 }}>
            <label>Complemento</label>
            <input type="text" {...register('address.complement')} className={styles.input} />
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>Bairro *</label>
          <input 
            type="text" 
            {...register('address.neighborhood')} 
            className={styles.input} 
            readOnly={autoFilledFields.includes('neighborhood')}
          />
          {errors.address?.neighborhood && <span className={styles.errorText}>{errors.address.neighborhood.message}</span>}
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 2 }}>
            <label>Cidade *</label>
            <input 
              type="text" 
              {...register('address.city')} 
              className={styles.input} 
              readOnly={autoFilledFields.includes('city')}
            />
            {errors.address?.city && <span className={styles.errorText}>{errors.address.city.message}</span>}
          </div>
          
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>UF *</label>
            <input 
              type="text" 
              {...register('address.state')} 
              className={styles.input} 
              maxLength={2} 
              style={{ textTransform: 'uppercase' }} 
              readOnly={autoFilledFields.includes('state')}
            />
            {errors.address?.state && <span className={styles.errorText}>{errors.address.state.message}</span>}
          </div>
        </div>

        <button type="submit" disabled={isSaving} className={styles.btnSave}>
          {isSaving ? 'Salvando...' : 'Salvar Dados da Empresa'}
        </button>
      </form>

      <div className={styles.dangerZone}>
        <h3>Zona de Perigo (Apenas Admin)</h3>
        <p>A exclusão da empresa apagará TODOS os orçamentos, clientes e dados financeiros permanentemente.</p>
        <button className={styles.btnDanger}>Excluir Empresa</button>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const location = useLocation();
  const { user } = useAuthStore();
  
  // Decide active tab based on hash or default to profile
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    if (location.hash === '#/settings' || location.hash === '#/settings/profile') {
      setActiveTab('profile');
    } else if (location.hash === '#/settings/company') {
      setActiveTab('company');
    } else if (location.hash === '#/settings/users') {
      setActiveTab('users');
    }
  }, [location.hash]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    window.location.hash = `#/settings/${tab === 'profile' ? '' : tab}`;
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Configurações</h1>
        <p className={styles.subtitle}>Gerencie suas preferências, dados da empresa e acessos da equipe.</p>
      </header>

      <div className={styles.settingsLayout}>
        <aside className={styles.sidebar}>
          <nav className={styles.nav}>
            <button 
              className={`${styles.navItem} ${activeTab === 'profile' ? styles.active : ''}`}
              onClick={() => handleTabChange('profile')}
            >
              <User size={20} />
              Meu Perfil
            </button>
            {user?.role === 'admin' && (
              <button 
                className={`${styles.navItem} ${activeTab === 'company' ? styles.active : ''}`}
                onClick={() => handleTabChange('company')}
              >
                <Buildings size={20} />
                Empresa
              </button>
            )}
            <button 
              className={`${styles.navItem} ${activeTab === 'users' ? styles.active : ''}`}
              onClick={() => handleTabChange('users')}
            >
              <Users size={20} />
              Equipe e Acessos
            </button>
          </nav>
        </aside>

        <main className={styles.mainContent}>
          {activeTab === 'profile' && <ProfileTab />}
          {activeTab === 'company' && user?.role === 'admin' && <CompanyTab />}
          {activeTab === 'users' && <MembersPage />}
        </main>
      </div>
    </div>
  );
};

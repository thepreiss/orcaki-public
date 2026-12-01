import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../stores/authStore';
import { clientService } from '../../services/clientService';
import type { Client } from '../../types/client';
import { maskCPF, maskCNPJ, maskPhone, maskCEP } from '../../utils/masks';
import { isValidCPF, isValidCNPJ } from '../../utils/validators';
import { fetchAddressByCep } from '../../services/cepService';
import { useToastStore } from '../../stores/toastStore';
import styles from '../settings/Settings.module.css';

const clientSchema = z.object({
  type: z.enum(['fisica', 'juridica']),
  name: z.string().min(3, "Nome obrigatório"),
  tradeName: z.string().optional(),
  document: z.string().optional(),
  email: z.string().email("E-mail inválido").or(z.literal('')),
  phone: z.string().min(14, "Telefone inválido"),
  mobile: z.string().optional(),
  active: z.boolean(),
  notes: z.string().optional(),
  address: z.object({
    cep: z.string().optional(),
    street: z.string().optional(),
    number: z.string().optional(),
    complement: z.string().optional(),
    neighborhood: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
  })
}).superRefine((data, ctx) => {
  if (data.document && data.document.trim() !== '') {
    if (data.type === 'fisica') {
      if (!isValidCPF(data.document)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "CPF inválido",
          path: ['document']
        });
      }
    } else if (data.type === 'juridica') {
      if (!isValidCNPJ(data.document)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "CNPJ inválido",
          path: ['document']
        });
      }
    }
  }
});

type ClientFormData = z.infer<typeof clientSchema>;

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientToEdit?: Client | null;
}

export const ClientModal: React.FC<ClientModalProps> = ({ isOpen, onClose, clientToEdit }) => {
  const { tenant } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);
  const [autoFilledFields, setAutoFilledFields] = useState<string[]>([]);
  const [isFetchingCep, setIsFetchingCep] = useState(false);
  const [lastSearchedCep, setLastSearchedCep] = useState('');

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      type: 'fisica',
      name: '',
      tradeName: '',
      document: '',
      email: '',
      phone: '',
      mobile: '',
      active: true,
      notes: '',
      address: {
        cep: '',
        street: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        state: '',
      }
    }
  });

  const clientType = watch('type');
  const documentValue = watch('document');
  const phoneValue = watch('phone');
  const cepValue = watch('address.cep');

  useEffect(() => {
    if (clientToEdit) {
      reset({
        type: clientToEdit.type,
        name: clientToEdit.name,
        tradeName: clientToEdit.tradeName || '',
        document: clientToEdit.document,
        email: clientToEdit.email,
        phone: clientToEdit.phone,
        mobile: clientToEdit.mobile || '',
        active: clientToEdit.active,
        notes: clientToEdit.notes || '',
        address: clientToEdit.address || {}
      });
      const cepClean = clientToEdit.address?.cep?.replace(/\D/g, '') || '';
      setLastSearchedCep(cepClean);
      if (cepClean.length === 8) {
        const filled: string[] = [];
        if (clientToEdit.address?.street) filled.push('street');
        if (clientToEdit.address?.neighborhood) filled.push('neighborhood');
        if (clientToEdit.address?.city) filled.push('city');
        if (clientToEdit.address?.state) filled.push('state');
        setAutoFilledFields(filled);
      } else {
        setAutoFilledFields([]);
      }
    } else {
      reset({
        type: 'fisica',
        name: '',
        tradeName: '',
        document: '',
        email: '',
        phone: '',
        mobile: '',
        active: true,
        notes: '',
        address: { cep: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' }
      });
      setAutoFilledFields([]);
      setLastSearchedCep('');
    }
  }, [clientToEdit, reset, isOpen]);

  useEffect(() => {
    if (documentValue) {
      if (clientType === 'fisica') setValue('document', maskCPF(documentValue));
      else setValue('document', maskCNPJ(documentValue));
    }
  }, [documentValue, clientType, setValue]);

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

  const onSubmit = async (data: ClientFormData) => {
    if (!tenant?.tenantId) return;
    try {
      setIsSaving(true);
      const addressPayload = {
        cep: data.address?.cep || '',
        street: data.address?.street || '',
        number: data.address?.number || '',
        complement: data.address?.complement || '',
        neighborhood: data.address?.neighborhood || '',
        city: data.address?.city || '',
        state: data.address?.state || '',
      };

      const payload = {
        ...data,
        address: addressPayload,
      };

      if (clientToEdit && clientToEdit.id) {
        await clientService.updateClient(clientToEdit.id, payload);
        useToastStore.getState().addToast('Cliente atualizado com sucesso!', 'success');
      } else {
        await clientService.createClient({ ...payload, tenantId: tenant.tenantId });
        useToastStore.getState().addToast('Cliente criado com sucesso!', 'success');
      }
      onClose();
    } catch (error) {
      useToastStore.getState().addToast('Erro ao salvar cliente.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={clientToEdit ? 'Editar Cliente' : 'Novo Cliente'} maxWidth="600px">
      <form onSubmit={handleSubmit(onSubmit)} className={styles.formGrid}>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input type="radio" value="fisica" {...register('type')} />
            Pessoa Física
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input type="radio" value="juridica" {...register('type')} />
            Pessoa Jurídica
          </label>
        </div>

        <div className={styles.formGroup}>
          <label>{clientType === 'fisica' ? 'Nome Completo *' : 'Razão Social *'}</label>
          <input type="text" {...register('name')} className={styles.input} />
          {errors.name && <span className={styles.errorText}>{errors.name.message}</span>}
        </div>

        {clientType === 'juridica' && (
          <div className={styles.formGroup}>
            <label>Nome Fantasia</label>
            <input type="text" {...register('tradeName')} className={styles.input} />
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>{clientType === 'fisica' ? 'CPF' : 'CNPJ'}</label>
            <input type="text" {...register('document')} className={styles.input} />
            {errors.document && <span className={styles.errorText}>{errors.document.message}</span>}
          </div>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Telefone / WhatsApp *</label>
            <input type="text" {...register('phone')} className={styles.input} />
            {errors.phone && <span className={styles.errorText}>{errors.phone.message}</span>}
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>E-mail</label>
          <input type="email" {...register('email')} className={styles.input} />
          {errors.email && <span className={styles.errorText}>{errors.email.message}</span>}
        </div>

        <h3 className={styles.sectionTitle} style={{ marginTop: '1rem', marginBottom: '1rem', fontSize: '1rem' }}>Endereço (Opcional)</h3>
        
        <div className={styles.formGroup}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label>CEP</label>
            {isFetchingCep && <span style={{ fontSize: '0.8rem', color: 'var(--clr-primary-400)' }}>Buscando CEP...</span>}
          </div>
          <input type="text" {...register('address.cep')} className={styles.input} placeholder="00000-000" />
        </div>

        <div className={styles.formGroup}>
          <label>Rua / Logradouro</label>
          <input 
            type="text" 
            {...register('address.street')} 
            className={styles.input} 
            readOnly={autoFilledFields.includes('street')}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Número</label>
            <input type="text" {...register('address.number')} className={styles.input} />
          </div>
          <div className={styles.formGroup} style={{ flex: 2 }}>
            <label>Bairro</label>
            <input 
              type="text" 
              {...register('address.neighborhood')} 
              className={styles.input} 
              readOnly={autoFilledFields.includes('neighborhood')}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 2 }}>
            <label>Cidade</label>
            <input 
              type="text" 
              {...register('address.city')} 
              className={styles.input} 
              readOnly={autoFilledFields.includes('city')}
            />
          </div>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>UF</label>
            <input 
              type="text" 
              {...register('address.state')} 
              className={styles.input} 
              maxLength={2} 
              style={{ textTransform: 'uppercase' }} 
              readOnly={autoFilledFields.includes('state')}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
          <Button variant="ghost" onClick={onClose} type="button">Cancelar</Button>
          <Button variant="primary" type="submit" disabled={isSaving}>
            {isSaving ? 'Salvando...' : 'Salvar Cliente'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

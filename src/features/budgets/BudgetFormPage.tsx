import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader } from '../../components/layout/PageHeader/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Plus, Trash, Check } from '@phosphor-icons/react';
import { useAuthStore } from '../../stores/authStore';
import { budgetService } from '../../services/budgetService';
import { clientService } from '../../services/clientService';
import { catalogService } from '../../services/catalogService';
import type { Client } from '../../types/client';
import type { CatalogItem } from '../../types/catalog';
import { useToastStore } from '../../stores/toastStore';
import { maskCurrency, parseCurrencyToNumber } from '../../utils/masks';
import styles from '../settings/Settings.module.css';
import { Timestamp } from 'firebase/firestore';

const budgetSchema = z.object({
  clientId: z.string().min(1, "Cliente obrigatório"),
  clientName: z.string(),
  notes: z.string().optional(),
  items: z.array(z.object({
    catalogItemId: z.string().optional(),
    name: z.string().min(1, "Nome do item obrigatório"),
    quantity: z.number().min(0.01, "Quantidade inválida"),
    unitPrice: z.string().min(1, "Preço obrigatório"),
    unit: z.string().optional(),
  })).min(1, "Adicione pelo menos um item"),
  discount: z.string().optional()
});

type BudgetFormData = z.infer<typeof budgetSchema>;

export const BudgetFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { tenant } = useAuthStore();
  
  const [clients, setClients] = useState<Client[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<BudgetFormData>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      clientId: '',
      clientName: '',
      notes: '',
      items: [{ name: '', quantity: 1, unitPrice: '0,00', unit: '' }],
      discount: '0,00'
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items'
  });

  const watchItems = watch('items');
  const watchDiscount = watch('discount');
  const watchClientId = watch('clientId');

  // Load basic data
  useEffect(() => {
    if (!tenant?.tenantId) return;
    const unsubClients = clientService.subscribeToClients(tenant.tenantId, setClients);
    const unsubCatalog = catalogService.subscribeToCatalogItems(tenant.tenantId, setCatalog);
    return () => {
      unsubClients();
      unsubCatalog();
    };
  }, [tenant?.tenantId]);

  // Load existing budget if Editing
  useEffect(() => {
    if (id) {
      setIsLoading(true);
      budgetService.getBudgetById(id)
        .then(budget => {
          if (budget) {
            reset({
              clientId: budget.clientId,
              clientName: budget.clientName,
              notes: budget.notes || '',
              discount: maskCurrency(budget.discount || 0),
              items: budget.items.map(i => ({
                catalogItemId: i.catalogId,
                name: i.name,
                quantity: i.quantity,
                unitPrice: maskCurrency(i.unitPrice),
                unit: i.unit || ''
              }))
            });
          }
        })
        .catch(() => useToastStore.getState().addToast('Erro ao carregar orçamento.', 'error'))
        .finally(() => setIsLoading(false));
    }
  }, [id, reset]);

  // Update client name when selecting ID
  useEffect(() => {
    if (watchClientId && !id) {
      const selectedClient = clients.find(c => c.id === watchClientId);
      if (selectedClient) {
        setValue('clientName', selectedClient.name);
      }
    }
  }, [watchClientId, clients, setValue, id]);

  const handlePriceChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(`items.${index}.unitPrice`, maskCurrency(e.target.value));
  };

  const handleDiscountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue('discount', maskCurrency(e.target.value));
  };

  const handleCatalogSelect = (index: number, catalogId: string) => {
    if (!catalogId) return;
    const item = catalog.find(c => c.id === catalogId);
    if (item) {
      setValue(`items.${index}.name`, item.name);
      setValue(`items.${index}.unitPrice`, maskCurrency(item.salePrice));
      setValue(`items.${index}.catalogItemId`, item.id);
      setValue(`items.${index}.unit`, item.unit || '');
    }
  };

  const subtotal = watchItems.reduce((acc, item) => {
    const price = parseCurrencyToNumber(item.unitPrice || '0');
    return acc + (price * (item.quantity || 0));
  }, 0);

  const discountVal = parseCurrencyToNumber(watchDiscount || '0');
  const total = subtotal - discountVal;

  const onSubmit = async (data: BudgetFormData) => {
    if (!tenant?.tenantId) return;
    try {
      setIsSaving(true);
      
      const itemsPayload = data.items.map(item => {
        const catItem = catalog.find(c => c.id === item.catalogItemId);
        return {
          catalogId: item.catalogItemId || '',
          name: item.name,
          type: catItem?.type || 'part' as const,
          unitCost: catItem?.costPrice || 0,
          quantity: item.quantity,
          unit: item.unit || catItem?.unit || '',
          unitPrice: parseCurrencyToNumber(item.unitPrice),
          totalPrice: parseCurrencyToNumber(item.unitPrice) * item.quantity
        };
      });

      const payload = {
        tenantId: tenant.tenantId,
        clientId: data.clientId,
        clientName: data.clientName,
        status: id ? undefined : 'draft' as const, // Mantém status se editando
        items: itemsPayload,
        subtotal: subtotal,
        discount: discountVal,
        total: total,
        notes: data.notes || '',
        validUntil: Timestamp.fromDate(new Date(Date.now() + 15 * 24 * 60 * 60 * 1000))
      };

      if (id) {
        await budgetService.updateBudget(id, payload);
        useToastStore.getState().addToast('Orçamento atualizado com sucesso!', 'success');
      } else {
        const { tenantId, ...budgetData } = payload;
        await budgetService.createBudget(tenantId, budgetData as any);
        useToastStore.getState().addToast('Orçamento criado com sucesso!', 'success');
      }
      navigate('/budgets');
    } catch (error) {
      useToastStore.getState().addToast('Erro ao salvar orçamento.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <p style={{ padding: 'var(--space-8)' }}>Carregando orçamento...</p>;

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <PageHeader 
        title={id ? "Editar Orçamento" : "Novo Orçamento"} 
        actions={
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button variant="ghost" type="button" onClick={() => navigate('/budgets')}>Cancelar</Button>
            <Button variant="primary" type="submit" disabled={isSaving} leftIcon={<Check size={20} />}>
              {isSaving ? 'Salvando...' : 'Salvar Orçamento'}
            </Button>
          </div>
        }
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        <Card>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Dados Gerais</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 'var(--space-4)' }}>
            <div className={styles.formGroup}>
              <label>Cliente *</label>
              <select {...register('clientId')} className={styles.input}>
                <option value="">Selecione um cliente...</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.clientId && <span className={styles.errorText}>{errors.clientId.message}</span>}
            </div>

            <div className={styles.formGroup}>
              <label>Observações</label>
              <Input {...register('notes')} placeholder="Ex: Cliente pediu urgência..." />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3>Itens e Serviços</h3>
            <Button variant="secondary" type="button" size="sm" leftIcon={<Plus size={16} />} onClick={() => append({ name: '', quantity: 1, unitPrice: '0,00', unit: '' })}>
              Adicionar Linha
            </Button>
          </div>
          
          {errors.items && <span className={styles.errorText}>{errors.items.message}</span>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', overflowX: 'auto' }}>
            {fields.map((field, idx) => {
              const currentPriceStr = watchItems[idx]?.unitPrice || '0';
              const currentQty = watchItems[idx]?.quantity || 0;
              const lineTotal = parseCurrencyToNumber(currentPriceStr) * currentQty;

              return (
                <div key={field.id} style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', background: 'var(--clr-bg-elevated-3)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', minWidth: '800px' }}>
                  
                  <div style={{ flex: 1 }}>
                    <select 
                      className={styles.input} 
                      onChange={(e) => handleCatalogSelect(idx, e.target.value)}
                      value={watchItems[idx]?.catalogItemId || ''}
                    >
                      <option value="">(Item Avulso)</option>
                      {catalog.map(c => (
                        <option key={c.id} value={c.id}>{c.name} - {maskCurrency(c.salePrice)}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ flex: 2 }}>
                    <input {...register(`items.${idx}.name`)} className={styles.input} placeholder="Nome do Item/Serviço *" />
                    {errors.items?.[idx]?.name && <span className={styles.errorText}>{errors.items[idx]?.name?.message}</span>}
                  </div>

                  <div style={{ flex: 0.8, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <div style={{ flex: 1 }}>
                      <input 
                        type="number" 
                        min="0.01" 
                        step="0.01" 
                        {...register(`items.${idx}.quantity`, { valueAsNumber: true })} 
                        onKeyDown={(e) => {
                          if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
                            e.preventDefault();
                          }
                        }}
                        className={styles.input} 
                        placeholder="Qtd" 
                      />
                      {errors.items?.[idx]?.quantity && (
                        <span className={styles.errorText} style={{ fontSize: '0.75rem', marginTop: '2px', display: 'block' }}>
                          {errors.items[idx]?.quantity?.message}
                        </span>
                      )}
                    </div>
                    {watchItems[idx]?.unit && (
                      <span style={{ color: 'var(--clr-text-secondary)', fontSize: 'var(--text-sm)' }}>
                        {watchItems[idx].unit}
                      </span>
                    )}
                  </div>

                  <div style={{ flex: 1 }}>
                    <input 
                      value={currentPriceStr} 
                      onChange={(e) => handlePriceChange(idx, e)}
                      className={styles.input} 
                      placeholder="Valor Unit." 
                    />
                  </div>

                  <div style={{ flex: 1, textAlign: 'right', fontWeight: 600 }}>
                    {maskCurrency(lineTotal)}
                  </div>

                  <Button type="button" variant="ghost" size="sm" onClick={() => remove(idx)} aria-label="Remover" style={{ color: 'var(--clr-danger-400)' }}>
                    <Trash size={20} />
                  </Button>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 'var(--space-6)', display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--clr-border-subtle)', paddingTop: 'var(--space-4)' }}>
            <div style={{ width: '100%', maxWidth: '300px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                <span style={{ color: 'var(--clr-text-secondary)' }}>Subtotal:</span>
                <span>{maskCurrency(subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)', alignItems: 'center' }}>
                <span style={{ color: 'var(--clr-text-secondary)' }}>Desconto (R$):</span>
                <input 
                  value={watchDiscount} 
                  onChange={handleDiscountChange} 
                  className={styles.input} 
                  style={{ width: '120px', textAlign: 'right' }} 
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 'var(--text-2xl)', marginTop: 'var(--space-4)', color: 'var(--clr-primary-400)' }}>
                <span>Total:</span>
                <span>{maskCurrency(total)}</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </form>
  );
};

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../stores/authStore';
import { catalogService } from '../../services/catalogService';
import type { CatalogItem } from '../../types/catalog';
import { maskCurrency, parseCurrencyToNumber } from '../../utils/masks';
import { useToastStore } from '../../stores/toastStore';
import styles from '../settings/Settings.module.css';

const catalogSchema = z.object({
  type: z.enum(['part', 'service']),
  name: z.string().min(3, "Nome obrigatório"),
  description: z.string().optional(),
  costPrice: z.string().min(1, "Preço de custo obrigatório"),
  salePrice: z.string().min(1, "Preço de venda obrigatório"),
  stockQuantity: z.number().min(0, "Estoque não pode ser negativo"),
  unit: z.string().min(1, "Unidade de medida obrigatória"),
  sku: z.string().optional(),
  active: z.boolean()
});

type CatalogFormData = z.infer<typeof catalogSchema>;

interface CatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemToEdit?: CatalogItem | null;
  mode: 'part' | 'service';
}

export const CatalogModal: React.FC<CatalogModalProps> = ({ isOpen, onClose, itemToEdit, mode }) => {
  const { tenant } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<CatalogFormData>({
    resolver: zodResolver(catalogSchema),
    defaultValues: {
      type: mode,
      name: '',
      description: '',
      costPrice: '',
      salePrice: '',
      stockQuantity: 0,
      unit: mode === 'part' ? 'un' : 'h',
      sku: '',
      active: true
    }
  });

  const costPriceValue = watch('costPrice');
  const salePriceValue = watch('salePrice');
  const itemType = watch('type');
  const unitValue = watch('unit');

  useEffect(() => {
    if (itemType === 'service') {
      if (!['un', 'h', 'servico'].includes(unitValue)) {
        setValue('unit', 'h');
      }
    } else {
      if (!['un', 'kg', 'm', 'cx'].includes(unitValue)) {
        setValue('unit', 'un');
      }
    }
  }, [itemType, unitValue, setValue]);

  useEffect(() => {
    if (itemToEdit) {
      reset({
        type: itemToEdit.type,
        name: itemToEdit.name,
        description: itemToEdit.description || '',
        costPrice: maskCurrency(itemToEdit.costPrice),
        salePrice: maskCurrency(itemToEdit.salePrice),
        stockQuantity: itemToEdit.stockQuantity,
        unit: itemToEdit.unit,
        sku: itemToEdit.sku || '',
        active: itemToEdit.active
      });
    } else {
      reset({
        type: mode,
        name: '',
        description: '',
        costPrice: '',
        salePrice: '',
        stockQuantity: 0,
        unit: mode === 'part' ? 'un' : 'h',
        sku: '',
        active: true
      });
    }
  }, [itemToEdit, reset, isOpen, mode]);

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'costPrice' | 'salePrice') => {
    const value = e.target.value;
    setValue(fieldName, maskCurrency(value), { shouldValidate: true });
  };

  const onSubmit = async (data: CatalogFormData) => {
    if (!tenant?.tenantId) return;
    try {
      setIsSaving(true);
      
      const payload: Omit<CatalogItem, 'id' | 'createdAt' | 'updatedAt'> = {
        tenantId: tenant.tenantId,
        type: data.type,
        name: data.name,
        description: data.description || '',
        costPrice: parseCurrencyToNumber(data.costPrice),
        salePrice: parseCurrencyToNumber(data.salePrice),
        stockQuantity: data.type === 'service' ? 0 : data.stockQuantity, // Serviços não tem estoque real
        unit: data.unit,
        sku: data.sku || '',
        active: data.active
      };

      if (itemToEdit && itemToEdit.id) {
        await catalogService.updateCatalogItem(itemToEdit.id, payload);
        useToastStore.getState().addToast('Item atualizado com sucesso!', 'success');
      } else {
        await catalogService.createCatalogItem(payload);
        useToastStore.getState().addToast('Item criado com sucesso!', 'success');
      }
      onClose();
    } catch (error) {
      useToastStore.getState().addToast('Erro ao salvar item no catálogo.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={itemToEdit ? 'Editar Item' : 'Novo Item'} maxWidth="500px">
      <form onSubmit={handleSubmit(onSubmit)} className={styles.formGrid}>

        <div className={styles.formGroup}>
          <label>Nome do {mode === 'part' ? 'Produto / Peça' : 'Serviço'} *</label>
          <input type="text" {...register('name')} className={styles.input} />
          {errors.name && <span className={styles.errorText}>{errors.name.message}</span>}
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          {mode === 'part' && (
            <div className={styles.formGroup} style={{ flex: 1 }}>
              <label>Código / SKU</label>
              <input type="text" {...register('sku')} className={styles.input} />
            </div>
          )}
          
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Unidade de Medida *</label>
            <select {...register('unit')} className={styles.input} style={{ appearance: 'auto' }}>
              <option value="un">Unidade (un)</option>
              {itemType === 'part' && (
                <>
                  <option value="kg">Quilo (kg)</option>
                  <option value="m">Metro (m)</option>
                  <option value="cx">Caixa (cx)</option>
                </>
              )}
              {itemType === 'service' && (
                <>
                  <option value="h">Hora (h)</option>
                  <option value="servico">Serviço</option>
                </>
              )}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Preço de Custo *</label>
            <input 
              type="text" 
              value={costPriceValue} 
              onChange={(e) => handlePriceChange(e, 'costPrice')} 
              className={styles.input} 
            />
            {errors.costPrice && <span className={styles.errorText}>{errors.costPrice.message}</span>}
          </div>
          
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Preço de Venda *</label>
            <input 
              type="text" 
              value={salePriceValue} 
              onChange={(e) => handlePriceChange(e, 'salePrice')} 
              className={styles.input} 
            />
            {errors.salePrice && <span className={styles.errorText}>{errors.salePrice.message}</span>}
          </div>
        </div>

        {itemType === 'part' && (
          <div className={styles.formGroup} style={{ width: '50%' }}>
            <label>Estoque Inicial</label>
            <input 
              type="number" 
              min="0" 
              {...register('stockQuantity', { valueAsNumber: true })} 
              onKeyDown={(e) => {
                if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
                  e.preventDefault();
                }
              }}
              className={styles.input} 
            />
            {errors.stockQuantity && <span className={styles.errorText}>{errors.stockQuantity.message}</span>}
          </div>
        )}

        <div className={styles.formGroup}>
          <label>Descrição</label>
          <textarea {...register('description')} className={styles.input} style={{ height: '80px', padding: '0.5rem', resize: 'vertical' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
          <Button variant="ghost" onClick={onClose} type="button">Cancelar</Button>
          <Button variant="primary" type="submit" disabled={isSaving}>
            {isSaving ? 'Salvando...' : 'Salvar Item'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

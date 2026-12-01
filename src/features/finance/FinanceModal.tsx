import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../stores/authStore';
import { financeService } from '../../services/financeService';
import type { FinancialTransaction } from '../../types/finance';
import { maskCurrency, parseCurrencyToNumber } from '../../utils/masks';
import { useToastStore } from '../../stores/toastStore';
import styles from '../settings/Settings.module.css';

const financeSchema = z.object({
  type: z.enum(['income', 'expense']),
  description: z.string().min(3, "Descrição obrigatória"),
  category: z.string().min(1, "Categoria obrigatória"),
  amount: z.string().min(1, "Valor obrigatório"),
  status: z.enum(['pending', 'paid', 'cancelled']),
  dueDate: z.string().min(1, "Data de Vencimento obrigatória"),
  paidDate: z.string().optional(),
  paymentMethod: z.string().optional()
});

type FinanceFormData = z.infer<typeof financeSchema>;

interface FinanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactionToEdit?: FinancialTransaction | null;
}

const CATEGORIES = {
  income: ['Orçamentos', 'Serviços Avulsos', 'Venda de Peças', 'Outras Receitas'],
  expense: ['Impostos', 'Materiais', 'Ferramentas', 'Combustível', 'Marketing', 'Softwares', 'Outras Despesas']
};

export const FinanceModal: React.FC<FinanceModalProps> = ({ isOpen, onClose, transactionToEdit }) => {
  const { tenant } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FinanceFormData>({
    resolver: zodResolver(financeSchema),
    defaultValues: {
      type: 'expense',
      description: '',
      category: 'Outras Despesas',
      amount: '',
      status: 'pending',
      dueDate: new Date().toISOString().split('T')[0],
      paidDate: '',
      paymentMethod: ''
    }
  });

  const transactionType = watch('type');
  const amountValue = watch('amount');
  const statusValue = watch('status');

  useEffect(() => {
    if (transactionToEdit) {
      reset({
        type: transactionToEdit.type,
        description: transactionToEdit.description,
        category: transactionToEdit.category,
        amount: maskCurrency(transactionToEdit.amount),
        status: transactionToEdit.status,
        dueDate: transactionToEdit.dueDate ? new Date(transactionToEdit.dueDate.seconds * 1000).toISOString().split('T')[0] : '',
        paidDate: transactionToEdit.paidDate ? new Date(transactionToEdit.paidDate.seconds * 1000).toISOString().split('T')[0] : '',
        paymentMethod: transactionToEdit.paymentMethod || ''
      });
    } else {
      reset({
        type: 'expense',
        description: '',
        category: 'Outras Despesas',
        amount: '',
        status: 'pending',
        dueDate: new Date().toISOString().split('T')[0],
        paidDate: '',
        paymentMethod: ''
      });
    }
  }, [transactionToEdit, reset, isOpen]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue('amount', maskCurrency(e.target.value), { shouldValidate: true });
  };

  const onSubmit = async (data: FinanceFormData) => {
    if (!tenant?.tenantId) return;
    try {
      setIsSaving(true);
      
      const payload = {
        tenantId: tenant.tenantId,
        type: data.type,
        description: data.description,
        category: data.category,
        amount: parseCurrencyToNumber(data.amount),
        status: data.status,
        dueDate: new Date(data.dueDate + 'T12:00:00Z'),
        paidDate: data.status === 'paid' && data.paidDate ? new Date(data.paidDate + 'T12:00:00Z') : undefined,
        paymentMethod: data.paymentMethod
      };

      if (transactionToEdit && transactionToEdit.id) {
        await financeService.updateTransaction(transactionToEdit.id, payload as any);
        useToastStore.getState().addToast('Transação atualizada!', 'success');
      } else {
        await financeService.createTransaction(payload as any);
        useToastStore.getState().addToast('Transação registrada!', 'success');
      }
      onClose();
    } catch (error) {
      useToastStore.getState().addToast('Erro ao salvar transação.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={transactionToEdit ? 'Editar Transação' : 'Nova Transação'} maxWidth="500px">
      <form onSubmit={handleSubmit(onSubmit)} className={styles.formGrid}>
        
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: 'var(--clr-success-500)', fontWeight: transactionType === 'income' ? 600 : 400 }}>
            <input type="radio" value="income" {...register('type')} />
            Receita (+)
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: 'var(--clr-danger-500)', fontWeight: transactionType === 'expense' ? 600 : 400 }}>
            <input type="radio" value="expense" {...register('type')} />
            Despesa (-)
          </label>
        </div>

        <div className={styles.formGroup}>
          <label>Descrição *</label>
          <input type="text" {...register('description')} className={styles.input} placeholder="Ex: Compra de materiais, Pgto Orçamento #001" />
          {errors.description && <span className={styles.errorText}>{errors.description.message}</span>}
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Valor (R$) *</label>
            <input 
              type="text" 
              value={amountValue} 
              onChange={handleAmountChange} 
              className={styles.input} 
            />
            {errors.amount && <span className={styles.errorText}>{errors.amount.message}</span>}
          </div>
          
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Categoria *</label>
            <select {...register('category')} className={styles.input}>
              {(transactionType === 'income' ? CATEGORIES.income : CATEGORIES.expense).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Status *</label>
            <select {...register('status')} className={styles.input}>
              <option value="pending">{transactionType === 'income' ? 'A Receber' : 'A Pagar'}</option>
              <option value="paid">{transactionType === 'income' ? 'Recebido' : 'Pago'}</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>
          
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Forma de Pgto</label>
            <select {...register('paymentMethod')} className={styles.input}>
              <option value="">Selecione...</option>
              <option value="pix">PIX</option>
              <option value="boleto">Boleto</option>
              <option value="credit_card">Cartão de Crédito</option>
              <option value="debit_card">Cartão de Débito</option>
              <option value="money">Dinheiro</option>
              <option value="transfer">Transferência</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className={styles.formGroup} style={{ flex: 1 }}>
            <label>Data de Vencimento *</label>
            <input type="date" {...register('dueDate')} className={styles.input} />
            {errors.dueDate && <span className={styles.errorText}>{errors.dueDate.message}</span>}
          </div>
          
          {statusValue === 'paid' && (
            <div className={styles.formGroup} style={{ flex: 1 }}>
              <label>Data do Pagamento *</label>
              <input type="date" {...register('paidDate')} className={styles.input} required />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
          <Button variant="ghost" onClick={onClose} type="button">Cancelar</Button>
          <Button variant="primary" type="submit" disabled={isSaving}>
            {isSaving ? 'Salvando...' : 'Salvar Transação'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { Budget } from '../../types/budget';
import type { Tenant } from '../../types/models';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: '#333',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottom: '1px solid #eee',
    paddingBottom: 20,
    marginBottom: 20,
  },
  companyName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  title: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  section: {
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    borderBottom: '1px solid #eee',
    paddingVertical: 5,
  },
  tableHeader: {
    backgroundColor: '#f5f5f5',
    fontWeight: 'bold',
  },
  colName: { flex: 3 },
  colQty: { flex: 1, textAlign: 'center' },
  colPrice: { flex: 1, textAlign: 'right' },
  colTotal: { flex: 1, textAlign: 'right' },
  totalsArea: {
    marginTop: 20,
    alignItems: 'flex-end',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 200,
    paddingVertical: 4,
  },
  totalFinal: {
    fontWeight: 'bold',
    fontSize: 12,
    borderTop: '1px solid #333',
    paddingTop: 4,
    marginTop: 4,
  }
});

interface BudgetPDFProps {
  budget: Budget;
  tenant: Tenant;
}

export const BudgetPDF: React.FC<BudgetPDFProps> = ({ budget, tenant }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View>
          <Text style={styles.companyName}>{tenant.tradeName}</Text>
          <Text>CNPJ: {tenant.cnpj}</Text>
          <Text>Contato: {tenant.phone}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 18, color: '#666' }}>ORÇAMENTO</Text>
          <Text>Nº: #{String(budget.budgetNumber).padStart(4, '0')}</Text>
          <Text>Emissão: {budget.createdAt ? new Date(budget.createdAt.seconds * 1000).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR')}</Text> 
        </View>
      </View>

      {/* Dados do Cliente */}
      <View style={styles.section}>
        <Text style={styles.title}>Cliente</Text>
        <Text>Nome: {budget.clientName}</Text>
      </View>

      {/* Itens */}
      <View style={styles.section}>
        <Text style={styles.title}>Serviços e Peças</Text>
        <View style={[styles.row, styles.tableHeader]}>
          <Text style={styles.colName}>Item</Text>
          <Text style={styles.colQty}>Qtd</Text>
          <Text style={styles.colPrice}>V. Unit</Text>
          <Text style={styles.colTotal}>Total</Text>
        </View>
        
        {budget.items.map((item, idx) => (
          <View key={idx} style={styles.row}>
            <Text style={styles.colName}>{item.name}</Text>
            <Text style={styles.colQty}>{item.quantity} {item.unit || ''}</Text>
            <Text style={styles.colPrice}>R$ {item.unitPrice.toFixed(2)}</Text>
            <Text style={styles.colTotal}>R$ {item.totalPrice.toFixed(2)}</Text>
          </View>
        ))}
      </View>

      {/* Totais */}
      <View style={styles.totalsArea}>
        <View style={styles.totalRow}>
          <Text>Subtotal:</Text>
          <Text>R$ {budget.subtotal.toFixed(2)}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text>Descontos:</Text>
          <Text>R$ {budget.discount.toFixed(2)}</Text>
        </View>
        <View style={[styles.totalRow, styles.totalFinal]}>
          <Text>TOTAL:</Text>
          <Text>R$ {budget.total.toFixed(2)}</Text>
        </View>
      </View>

      <View style={{ marginTop: 40 }}>
        <Text style={styles.title}>Condições de Pagamento</Text>
        <Text>{budget.paymentCondition || 'A combinar'}</Text>
        {budget.notes && (
          <View style={{ marginTop: 10 }}>
            <Text style={styles.title}>Observações</Text>
            <Text>{budget.notes}</Text>
          </View>
        )}
      </View>

    </Page>
  </Document>
);

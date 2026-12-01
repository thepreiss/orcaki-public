import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Budget } from '../types/budget';
import type { Tenant } from '../types/models';
import type { Client } from '../types/client';
import { maskCurrency, maskCPF, maskCNPJ, maskPhone, maskCEP } from './masks';

export const generateBudgetPDF = (budget: Budget, tenant: Tenant, client?: Client | null) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // Colors
  const primaryColor = [22, 163, 74] as [number, number, number]; // var(--clr-primary-500)
  const textColor = [51, 65, 85] as [number, number, number]; // var(--clr-text-primary)
  const mutedColor = [100, 116, 139] as [number, number, number];

  // Header (Tenant Info)
  doc.setFontSize(22);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(tenant?.tradeName || tenant?.companyName || 'Orçamento', 14, 22);

  doc.setFontSize(10);
  doc.setTextColor(textColor[0], textColor[1], textColor[2]);
  if (tenant?.cnpj) {
    doc.text(`CNPJ/CPF: ${tenant.cnpj.length > 14 ? maskCNPJ(tenant.cnpj) : maskCPF(tenant.cnpj)}`, 14, 30);
  }
  if (tenant?.phone) {
    doc.text(`Contato: ${maskPhone(tenant.phone)}`, 14, 36);
  }
  if (tenant?.email) {
    doc.text(`Email: ${tenant.email}`, 14, 42);
  }

  // Budget Info (Right side)
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  const bNumber = budget?.budgetNumber ? String(budget.budgetNumber).padStart(4, '0') : '0000';
  doc.text(`ORÇAMENTO Nº ${bNumber}`, pageWidth - 14, 22, { align: 'right' });
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  let dateStr = new Date().toLocaleDateString('pt-BR');
  if (budget?.createdAt) {
    if ((budget.createdAt as any).seconds) {
      dateStr = new Date((budget.createdAt as any).seconds * 1000).toLocaleDateString('pt-BR');
    } else {
      dateStr = new Date(budget.createdAt as any).toLocaleDateString('pt-BR');
    }
  }
  doc.text(`Data: ${dateStr}`, pageWidth - 14, 30, { align: 'right' });
  
  let statusText = '';
  switch (budget?.status) {
    case 'draft': statusText = 'Rascunho'; break;
    case 'sent': statusText = 'Enviado / Aguardando'; break;
    case 'approved': statusText = 'Aprovado'; break;
    case 'rejected': statusText = 'Rejeitado'; break;
    case 'completed': statusText = 'Concluído'; break;
    default: statusText = 'Desconhecido'; break;
  }
  doc.text(`Status: ${statusText}`, pageWidth - 14, 36, { align: 'right' });

  // Divider
  doc.setDrawColor(226, 232, 240); // var(--clr-border-subtle)
  doc.setLineWidth(0.5);
  doc.line(14, 48, pageWidth - 14, 48);

  // Client Info
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text('Dados do Cliente', 14, 58);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const cName = budget?.clientName || 'Cliente';
  doc.text(`Nome/Razão: ${cName}`, 14, 66);
  if (client) {
    if (client.document) doc.text(`Documento: ${client.type === 'fisica' ? maskCPF(client.document) : maskCNPJ(client.document)}`, 14, 72);
    if (client.phone) doc.text(`Telefone: ${maskPhone(client.phone)}`, 14, 78);
    if (client.email) doc.text(`Email: ${client.email}`, 14, 84);
    
    if (client.address?.street) {
      const address = `${client.address.street}, ${client.address.number || 'S/N'} - ${client.address.neighborhood || ''}`;
      doc.text(`Endereço: ${address}`, 14, 90);
      const cityState = `${client.address.city || ''} / ${client.address.state || ''} - CEP: ${client.address.cep ? maskCEP(client.address.cep) : ''}`;
      doc.text(cityState, 14, 96);
    }
  }

  // Items Table
  const startY = client?.address?.street ? 106 : 96;
  
  const tableData = (budget?.items || []).map(item => [
    item.name || '',
    (item.quantity || 0).toString(),
    maskCurrency(item.unitPrice || 0),
    maskCurrency(item.totalPrice || 0)
  ]);

  autoTable(doc, {
    startY: startY,
    head: [['Descrição', 'Qtd', 'Vlr. Unit.', 'Total']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
      fontStyle: 'bold'
    },
    styles: {
      fontSize: 10,
      cellPadding: 4
    },
    columnStyles: {
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'right', cellWidth: 35 },
      3: { halign: 'right', cellWidth: 35 }
    }
  });

  // Totals
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  doc.setFont("helvetica", "normal");
  doc.text('Subtotal:', pageWidth - 60, finalY);
  doc.text(maskCurrency(budget?.subtotal || 0), pageWidth - 14, finalY, { align: 'right' });

  const discount = budget?.discount || 0;
  if (discount > 0) {
    doc.text('Desconto:', pageWidth - 60, finalY + 8);
    doc.text(`- ${maskCurrency(discount)}`, pageWidth - 14, finalY + 8, { align: 'right' });
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  const totalY = discount > 0 ? finalY + 20 : finalY + 12;
  doc.text('TOTAL:', pageWidth - 60, totalY);
  doc.text(maskCurrency(budget?.total || 0), pageWidth - 14, totalY, { align: 'right' });

  // Footer / Notes
  doc.setFontSize(10);
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
  doc.setFont("helvetica", "normal");
  
  let footerY = totalY + 20;
  if (budget?.notes) {
    doc.setFont("helvetica", "bold");
    doc.text('Observações:', 14, footerY);
    doc.setFont("helvetica", "normal");
    const splitNotes = doc.splitTextToSize(budget.notes, pageWidth - 28);
    doc.text(splitNotes, 14, footerY + 6);
  }

  // Save the PDF
  const safeClientName = cName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
  doc.save(`Orcamento_${bNumber}_${safeClientName}.pdf`);
};

import React, { useRef } from 'react';
import { X, Printer, Download, Share2, Car } from 'lucide-react';
import { formatINR, formatDate } from '../../utils/formatters';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function InvoicePrintModal({ isOpen, onClose, sale, settings }) {
  const invoiceRef = useRef(null);

  if (!isOpen || !sale) return null;

  const shop = settings || {
    shopName: 'New Siddhi Vinayak Car Accessories',
    tagline: 'Premium Car Accessories & Electrical Fitting Specialist',
    address: 'Shop No. 4-5, Near Overbridge, Ring Road, Surat, Gujarat - 395002',
    phone: '+91 98765 43210',
    gstin: '24AAAAA0000A1Z5',
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(shop.shopName || 'New Siddhi Vinayak Car Accessories', 14, 18);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(shop.tagline || '', 14, 24);
    doc.text(`${shop.address} | Phone: ${shop.phone}`, 14, 29);
    doc.text(`GSTIN: ${shop.gstin || 'N/A'}`, 14, 34);

    doc.setDrawColor(200, 200, 200);
    doc.line(14, 37, 196, 37);

    // Invoice Meta
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`TAX INVOICE: ${sale.invoiceNumber}`, 14, 44);
    doc.text(`Date: ${formatDate(sale.transactionDate)}`, 140, 44);

    doc.setFont('helvetica', 'normal');
    doc.text(`Customer: ${sale.customerName} (${sale.customerType})`, 14, 50);
    doc.text(`Phone: ${sale.customerPhone || 'N/A'}`, 14, 55);
    if (sale.vehicleNumber) {
      doc.text(`Vehicle: ${sale.vehicleNumber} ${sale.vehicleBrand || ''} ${sale.vehicleModel || ''}`, 140, 50);
    }
    doc.text(`Payment Status: ${sale.paymentStatus}`, 140, 55);

    // Items table
    const tableData = sale.items.map((item, idx) => [
      idx + 1,
      item.name,
      item.sku,
      item.quantity,
      formatINR(item.sellingPrice, false),
      formatINR(item.labour, false),
      formatINR(item.discount, false),
      `${item.gstPercent}%`,
      formatINR(item.lineTotal, false),
    ]);

    autoTable(doc, {
      startY: 62,
      head: [['#', 'Item Description', 'SKU', 'Qty', 'Rate', 'Labour', 'Disc', 'GST', 'Total (INR)']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 55 },
        2: { cellWidth: 25 },
        3: { halign: 'center' },
        4: { halign: 'right' },
        5: { halign: 'right' },
        6: { halign: 'right' },
        7: { halign: 'center' },
        8: { halign: 'right', fontStyle: 'bold' },
      },
    });

    const finalY = doc.lastAutoTable.finalY + 8;

    // Totals Box
    doc.setFont('helvetica', 'normal');
    doc.text(`Subtotal:`, 130, finalY);
    doc.text(formatINR(sale.subtotal, false), 185, finalY, { align: 'right' });

    doc.text(`Labour Charges:`, 130, finalY + 5);
    doc.text(formatINR(sale.labourTotal, false), 185, finalY + 5, { align: 'right' });

    doc.text(`Discount:`, 130, finalY + 10);
    doc.text(`-${formatINR(sale.discountTotal, false)}`, 185, finalY + 10, { align: 'right' });

    doc.text(`GST Tax:`, 130, finalY + 15);
    doc.text(formatINR(sale.gstTotal, false), 185, finalY + 15, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Grand Total:`, 130, finalY + 22);
    doc.text(formatINR(sale.grandTotal, true), 185, finalY + 22, { align: 'right' });

    doc.setFontSize(9);
    doc.text(`Paid Amount:`, 130, finalY + 28);
    doc.text(formatINR(sale.paidAmount, true), 185, finalY + 28, { align: 'right' });

    doc.text(`Balance Due:`, 130, finalY + 34);
    doc.text(formatINR(sale.balanceAmount, true), 185, finalY + 34, { align: 'right' });

    // Footer Terms
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('Thank you for choosing New Siddhi Vinayak Car Accessories!', 14, finalY + 20);
    doc.text('Goods once sold will not be taken back without invoice. Warranty as per manufacturer.', 14, finalY + 25);
    doc.text('Authorized Signatory: ________________________', 14, finalY + 40);

    doc.save(`${sale.invoiceNumber}.pdf`);
  };

  const handleShareWhatsApp = () => {
    const text = `*Invoice from New Siddhi Vinayak Car Accessories*%0A` +
      `Invoice No: ${sale.invoiceNumber}%0A` +
      `Date: ${formatDate(sale.transactionDate)}%0A` +
      `Customer: ${sale.customerName}%0A` +
      `Grand Total: ${formatINR(sale.grandTotal)}%0A` +
      `Paid: ${formatINR(sale.paidAmount)}%0A` +
      `Pending Balance: ${formatINR(sale.balanceAmount)}%0A` +
      `Thank you for your business!`;
    const url = `https://api.whatsapp.com/send?phone=${sale.customerPhone || ''}&text=${text}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm no-print-bg">
      <div className="bg-white border border-gray-200 w-full max-w-3xl rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Actions Bar (hidden during browser print) */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white no-print">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-bold text-gray-900">Invoice Preview:</span>
            <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-mono font-medium">
              {sale.invoiceNumber}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-medium transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              onClick={handleShareWhatsApp}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors shadow-sm"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div ref={invoiceRef} className="p-8 overflow-y-auto flex-1 bg-white text-slate-900 font-sans">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <Car className="w-7 h-7 text-emerald-600" />
                <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase">
                  {shop.shopName}
                </h1>
              </div>
              <p className="text-xs text-slate-600 mt-1 font-medium">{shop.tagline}</p>
              <p className="text-xs text-slate-500 mt-0.5">{shop.address}</p>
              <div className="flex space-x-4 text-xs text-slate-600 mt-1 font-medium">
                <span>Phone: {shop.phone}</span>
                <span>GSTIN: {shop.gstin}</span>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 font-bold text-xs rounded uppercase tracking-wider">
                TAX INVOICE
              </span>
              <div className="mt-2 text-xs">
                <p className="font-bold text-sm text-slate-900">{sale.invoiceNumber}</p>
                <p className="text-slate-600">Date: {formatDate(sale.transactionDate)}</p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    sale.paymentStatus === 'PAID'
                      ? 'bg-emerald-100 text-emerald-800'
                      : sale.paymentStatus === 'PARTIAL'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {sale.paymentStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Customer & Vehicle Info */}
          <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1">Billed To</span>
              <p className="font-bold text-sm text-slate-900">{sale.customerName}</p>
              <p className="text-slate-600">Type: {sale.customerType}</p>
              <p className="text-slate-600">Mobile: {sale.customerPhone || 'N/A'}</p>
            </div>
            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px] block mb-1">Vehicle Details</span>
              <p className="font-bold text-sm text-slate-900">{sale.vehicleNumber || 'Universal / Over-the-counter'}</p>
              <p className="text-slate-600">
                {sale.vehicleBrand || ''} {sale.vehicleModel || ''}
              </p>
              <p className="text-slate-600">Payment Mode: {sale.paymentMethod}</p>
            </div>
          </div>

          {/* Items Table */}
          <div className="py-4">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-900 text-slate-900">
                  <th className="py-2 text-center w-8">#</th>
                  <th className="py-2">Item Description</th>
                  <th className="py-2">SKU</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Rate</th>
                  <th className="py-2 text-right">Labour</th>
                  <th className="py-2 text-right">Disc</th>
                  <th className="py-2 text-center">GST</th>
                  <th className="py-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sale.items.map((it, idx) => (
                  <tr key={it._id || idx}>
                    <td className="py-2.5 text-center text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 font-medium text-slate-900">{it.name}</td>
                    <td className="py-2.5 text-slate-500 font-mono text-[11px]">{it.sku}</td>
                    <td className="py-2.5 text-center font-medium">{it.quantity}</td>
                    <td className="py-2.5 text-right">{formatINR(it.sellingPrice)}</td>
                    <td className="py-2.5 text-right text-slate-600">{it.labour > 0 ? formatINR(it.labour) : '-'}</td>
                    <td className="py-2.5 text-right text-slate-600">{it.discount > 0 ? `-${formatINR(it.discount)}` : '-'}</td>
                    <td className="py-2.5 text-center text-slate-500">{it.gstPercent}%</td>
                    <td className="py-2.5 text-right font-bold text-slate-900">{formatINR(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div className="border-t-2 border-slate-900 pt-4 grid grid-cols-2 gap-4">
            <div className="text-xs text-slate-600 space-y-2">
              <p className="font-bold text-slate-900">Terms & Conditions:</p>
              <p className="text-[11px] leading-relaxed whitespace-pre-line">
                {shop.invoiceTerms || '1. Goods once sold will not be returned without original bill.\n2. Warranty as per manufacturer terms.\n3. Subject to Surat jurisdiction.'}
              </p>
              <div className="pt-8 text-[11px] text-slate-500">
                Authorized Signatory: ________________________
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-700 font-medium">
              <div className="flex justify-between">
                <span>Items Subtotal:</span>
                <span>{formatINR(sale.subtotal)}</span>
              </div>
              {sale.labourTotal > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Labour Charges:</span>
                  <span>+{formatINR(sale.labourTotal)}</span>
                </div>
              )}
              {sale.discountTotal > 0 && (
                <div className="flex justify-between text-rose-700">
                  <span>Discount:</span>
                  <span>-{formatINR(sale.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>GST Tax:</span>
                <span>+{formatINR(sale.gstTotal)}</span>
              </div>
              <div className="border-t-2 border-slate-900 pt-2 flex justify-between text-base font-black text-slate-950">
                <span>Grand Total:</span>
                <span>{formatINR(sale.grandTotal)}</span>
              </div>
              <div className="flex justify-between pt-1 text-emerald-700 font-semibold">
                <span>Paid Amount:</span>
                <span>{formatINR(sale.paidAmount)}</span>
              </div>
              <div className="flex justify-between pt-1 text-rose-700 font-bold border-t border-dashed border-slate-300">
                <span>Balance Due:</span>
                <span>{formatINR(sale.balanceAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

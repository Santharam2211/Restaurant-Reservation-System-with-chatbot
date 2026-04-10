import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import Reservation from '../models/Reservation.js';
import HallBooking from '../models/HallBooking.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const generatePaymentId = () => {
  return 'PAY' + Date.now() + Math.floor(Math.random() * 1000);
};

export const createPayment = async (req, res) => {
  try {
    const { type, referenceId, amount } = req.body;
    const paymentMethod = req.body.paymentMethod?.toLowerCase() || 'card';

    const paymentId = generatePaymentId();
    const transactionId = 'TXN' + Date.now();

    const user = await req.user;
    if (paymentMethod === 'wallet') {
      const { password } = req.body;
      if (!password) {
        return res.status(400).json({ message: 'Password is required for wallet payment' });
      }
      const user = await req.user.model('User').findById(req.user._id).select('+password');
      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid password for wallet payment' });
      }

      if ((user.walletBalance || 0) < amount) {
        return res.status(400).json({ message: 'Insufficient wallet balance' });
      }
      user.walletBalance -= amount;
      await user.save();
    }

    const payment = await Payment.create({
      user: req.user._id,
      paymentId,
      type,
      referenceId,
      amount,
      paymentMethod,
      status: 'completed',
      transactionId,
    });

    // Mark corresponding resource as paid
    try {
      if (type === 'order') {
        await Order.findOneAndUpdate({ orderId: referenceId }, { isPaid: true, paidAt: new Date() });
      } else if (type === 'reservation') {
        await Reservation.findOneAndUpdate({ reservationId: referenceId }, { isPaid: true, paidAt: new Date() });
      } else if (type === 'hallBooking') {
        await HallBooking.findOneAndUpdate({ bookingId: referenceId }, { isPaid: true, paidAt: new Date() });
      }
    } catch (err) {
      // non-fatal: payment saved, but reference update failed
    }

    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const generateReceipt = async (req, res) => {
  try {
    const { paymentId, items = [], restaurant = {}, totalAmount } = req.body;

    // Load Payment details (if available)
    let payment = null;
    try {
      payment = await Payment.findOne({ paymentId }).populate('user', 'name email');
    } catch { }

    const computedItems = Array.isArray(items) ? items : [];
    const computedTotalFromItems = computedItems.reduce((sum, it) => {
      const qty = Number(it.quantity || 1);
      const price = Number(it.price || 0);
      return sum + qty * price;
    }, 0);

    const finalTotalFromPayment = payment?.amount > 0 ? Number(payment.amount) : 0;
    const finalTotalFromRequest = Number(totalAmount) > 0 ? Number(totalAmount) : 0;

    const finalTotal = finalTotalFromPayment || finalTotalFromRequest || computedTotalFromItems;

    const customerName = payment?.user?.name || req.user?.name || 'Customer';
    const paymentMethod = payment?.paymentMethod || 'N/A';
    const transactionId = payment?.transactionId || 'N/A';

    // --- PDF Setup ---
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const receiptsDir = path.join(__dirname, '..', 'receipts');
    if (!fs.existsSync(receiptsDir)) {
      try {
        fs.mkdirSync(receiptsDir, { recursive: true });
      } catch (err) {
        console.error('Failed to create receipts directory:', err);
      }
    }
    const filename = `receipt-${paymentId}.pdf`;
    const filepath = path.join(receiptsDir, filename);
    const writeStream = fs.createWriteStream(filepath);
    doc.pipe(writeStream);

    writeStream.on('error', (err) => {
      console.error('PDF Stream Error:', err);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Error writing PDF file' });
      }
    });

    // === HEADER SECTION ===
    doc.rect(0, 0, 612, 110).fill('#0f172a'); // Dark navy background

    doc
      .fillColor('#ffffff')
      .fontSize(26)
      .font('Helvetica-Bold')
      .text(restaurant.name || 'Restaurant', 50, 40)
      .fontSize(12)
      .font('Helvetica')
      .text(restaurant.address || restaurant.location || '', 50, 75);

    // --- Logo placeholder ---
    const logoUrl = restaurant.image || restaurant.logoPath;
    if (logoUrl) {
      // If it's a relative path, resolve it relative to backend root
      let resolvedLogoPath = logoUrl;
      if (!path.isAbsolute(logoUrl)) {
        resolvedLogoPath = path.join(__dirname, '..', logoUrl.startsWith('/') ? logoUrl.substring(1) : logoUrl);
      }

      if (fs.existsSync(resolvedLogoPath)) {
        try {
          doc.image(resolvedLogoPath, 460, 30, { width: 90, height: 50 });
        } catch (err) {
          console.error('Error adding image to PDF:', err);
        }
      }
    }

    // === INVOICE TITLE ===
    doc.moveDown(2);
    doc
      .fillColor('#111827')
      .fontSize(22)
      .font('Helvetica-Bold')
      .text('INVOICE', 50, 150)
      .moveDown(0.5);

    // === INFORMATION BLOCK ===
    const leftX = 50;
    const rightX = 330;
    const startY = 190;
    const lineHeight = 22;
    const labelW = 120;
    const valueW = 180;

    // Left Info
    doc
      .fontSize(11)
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .text('Invoice No:', leftX, startY)
      .font('Helvetica')
      .fillColor('#374151')
      .text(paymentId, leftX + labelW, startY, { width: valueW });

    doc
      .font('Helvetica-Bold')
      .fillColor('#1e293b')
      .text('Date:', leftX, startY + lineHeight)
      .font('Helvetica')
      .fillColor('#374151')
      .text(new Date().toLocaleDateString(), leftX + labelW, startY + lineHeight);

    doc
      .font('Helvetica-Bold')
      .fillColor('#1e293b')
      .text('Payment Method:', leftX, startY + lineHeight * 2)
      .font('Helvetica')
      .fillColor('#374151')
      .text(paymentMethod, leftX + labelW, startY + lineHeight * 2, {
        width: valueW,
      });

    // Right Info
    doc
      .font('Helvetica-Bold')
      .fillColor('#1e293b')
      .text('Billed To:', rightX, startY)
      .font('Helvetica')
      .fillColor('#374151')
      .text(customerName, rightX + 90, startY, { width: 200 });

    doc
      .font('Helvetica-Bold')
      .fillColor('#1e293b')
      .text('Transaction ID:', rightX, startY + lineHeight)
      .font('Helvetica')
      .fillColor('#374151')
      .text(transactionId, rightX + 90, startY + lineHeight, { width: 200 });

    // Divider line
    const dividerY = startY + 80;
    doc
      .moveTo(50, dividerY)
      .lineTo(550, dividerY)
      .strokeColor('#d1d5db')
      .lineWidth(1)
      .stroke();

    // === ITEMS TABLE ===
    const tableTop = dividerY + 20;

    // Header
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#ffffff')
      .rect(50, tableTop, 500, 22)
      .fill('#334155')
      .stroke()
      .fillColor('#ffffff');
    doc.text('Item', 60, tableTop + 5);
    doc.text('Qty', 350, tableTop + 5, { width: 50, align: 'right' });
    doc.text('Price', 410, tableTop + 5, { width: 70, align: 'right' });
    doc.text('Total', 490, tableTop + 5, { width: 55, align: 'right' });

    // Body
    let y = tableTop + 30;

    const formatNumber = (n) =>
      new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(n || 0));

    const formatTime = (timeStr) => {
      if (!timeStr) return '';
      const [hours, minutes] = timeStr.split(':').map(Number);
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours % 12 || 12;
      return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
    };

    doc.fontSize(11).fillColor('#111827');

    computedItems.forEach((it) => {
      const qty = Number(it.quantity || 1);
      const price = Number(it.price || 0);
      const total = qty * price;

      // Extract optional time range from item name (format: "Item x HH:MM-HH:MM")
      const timeMatch = (it.name || '').match(/x\s*([\d:]+)-([\d:]+)$/);
      const fromTime = timeMatch ? formatTime(timeMatch[1]) : '';
      const toTime = timeMatch ? formatTime(timeMatch[2]) : '';
      const cleanName = (it.name || 'Item').replace(/\s*x\s*[\d:]+-[\d:]+$/, '').trim();

      // Row content
      doc
        .fillColor('#1f2937')
        .text(cleanName, 60, y, { width: 280 })
        .fillColor('#374151')
        .text(qty, 355, y, { width: 40, align: 'right' })
        .text(formatNumber(price), 420, y, { width: 60, align: 'right' })
        .text(formatNumber(total), 495, y, { width: 55, align: 'right' });

      y += 16;

      // Time info below the item
      if (fromTime && toTime) {
        doc
          .fontSize(9)
          .fillColor('#6b7280')
          .text(`Time: ${fromTime} - ${toTime}`, 60, y, { width: 280 });
        y += 12;
      }

      // Line after each item
      doc
        .moveTo(50, y + 4)
        .lineTo(550, y + 4)
        .strokeColor('#e5e7eb')
        .stroke();

      y += 10;
    });

    // === TOTAL SECTION ===
    y += 10;
    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#111827')
      .text('Grand Total', 415, y, { width: 70, align: 'right' })
      .font('Helvetica-Bold')
      .text(formatNumber(finalTotal), 495, y, { width: 55, align: 'right' });

    // === FOOTER SECTION ===
    doc.moveDown(2);
    const footerY = 760;
    doc
      .fontSize(10)
      .fillColor('#9ca3af')
      .text('Thank you for dining with us!', 50, footerY, { align: 'center' })
      .text(
        'For feedback or support, contact us at ' +
        (restaurant.email || 'support@restaurant.com'),
        50,
        footerY + 14,
        { align: 'center' }
      )
      .text('This is a computer-generated invoice.', 50, footerY + 28, {
        align: 'center',
      });

    writeStream.on('finish', () => {
      if (!res.headersSent) {
        res.json({
          message: 'Receipt generated successfully',
          filename,
          path: `/receipts/${filename}`,
        });
      }
    });

    // === Finalize PDF ===
    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const downloadReceipt = async (req, res) => {
  try {
    const filename = req.params.filename;
    const filepath = path.join(__dirname, '..', 'receipts', filename);

    if (fs.existsSync(filepath)) {
      res.download(filepath);
    } else {
      res.status(404).json({ message: 'Receipt not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

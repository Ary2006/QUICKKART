const PDFDocument = require('pdfkit');

const generateInvoicePDF = (order, user) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50 });
            const buffers = [];
            
            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => {
                const pdfData = Buffer.concat(buffers);
                resolve(pdfData);
            });

            // generate header
            doc.fillColor('#ea2e0e')
               .fontSize(28)
               .text('QuickKart', 50, 45)
               .fillColor('#444444')
               .fontSize(10)
               .text('We ship worldwide - Fast and reliable shipping!', 50, 75)
               .text('+(91) 9173768307', 50, 90)
               .moveDown();

            doc.fillColor('#000000').fontSize(20).text('INVOICE', 50, 130);
            const y = 160;
            doc.fontSize(10).text(`Invoice Number: ${order._id}`, 50, y);
            doc.text(`Date: ${new Date(order.createdAt || Date.now()).toLocaleDateString()}`, 50, y + 15);
            doc.text(`Payment Status: ${order.isPaid ? 'Paid' : 'Pending'}`, 50, y + 30);
            
            // customer info right
            doc.text(`Billed To:`, 300, y);
            const customerName = order.shippingAddress?.lastName 
                 ? `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`
                 : (user?.name || 'Customer');
            doc.text(customerName, 300, y + 15);
            const addr = order.shippingAddress?.address || '';
            if (addr) doc.text(addr, 300, y + 30);
            doc.text(`${order.shippingAddress?.city || ''}, ${order.shippingAddress?.country || ''}`, 300, y + 45);

            // table
            const tableTop = 250;
            doc.font('Helvetica-Bold');
            doc.text('Item', 50, tableTop);
            doc.text('Qty', 280, tableTop);
            doc.text('Unit Price', 350, tableTop);
            doc.text('Line Total', 450, tableTop);
            
            doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

            doc.font('Helvetica');
            let itemY = tableTop + 25;
            if (order.orderItems && Array.isArray(order.orderItems)) {
                order.orderItems.forEach(item => {
                    doc.text(item.name || 'Product', 50, itemY, { width: 200 }); // wrap text
                    doc.text((item.quantity || 1).toString(), 280, itemY);
                    doc.text(`₹${(item.price || 0).toLocaleString('en-IN')}`, 350, itemY);
                    doc.text(`₹${((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}`, 450, itemY);
                    itemY += 20;
                });
            }

            doc.moveTo(50, itemY + 10).lineTo(550, itemY + 10).stroke();
            
            doc.font('Helvetica-Bold');
            doc.text(`Total: ₹${(order.totalPrice || 0).toLocaleString('en-IN')}`, 400, itemY + 25);
            
            doc.font('Helvetica');
            doc.text('Thank you for your business!', 50, itemY + 80, { align: 'center' });
            
            // finalize pdf
            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};

module.exports = { generateInvoicePDF };

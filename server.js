const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const app = express();
const port = 3000;

// Database connection
mongoose.connect('mongodb://localhost:27017/inventory_db', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// Item model
const Item = mongoose.model('Item', {
  itemId: String,
  name: String,
  quantity: Number,
  scannedAt: { type: Date, default: Date.now },
  purchaseOrderId: String,
  scannedBy: String
});

// Purchase Order model
const PurchaseOrder = mongoose.model('PurchaseOrder', {
  poId: String,
  status: String,
  items: Array,
  createdAt: { type: Date, default: Date.now },
  completedAt: Date
});

app.use(bodyParser.json());
app.use(express.static('public'));

// Endpoint for QR scanning
app.get('/scan', async (req, res) => {
  try {
    const itemId = req.query.item;
    const poId = req.query.po || 'default';
    const userId = req.query.user || 'anonymous';
    
    if (!itemId) {
      return res.status(400).send({ error: 'Item ID is required' });
    }
    
    // Log the scan in database
    const newItem = new Item({
      itemId: itemId,
      purchaseOrderId: poId,
      scannedBy: userId
    });
    
    await newItem.save();
    
    // Get item details from your inventory system
    // This is placeholder code - you'd likely have a more complex lookup
    const itemDetails = {
      itemId: itemId,
      name: `Product ${itemId}`,
      quantity: 1
    };
    
    // Return confirmation page with item details
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Item Scanned</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body { font-family: Arial; padding: 20px; text-align: center; }
          .success { color: green; margin: 20px 0; }
          .btn { padding: 10px 20px; margin: 10px; border: none; border-radius: 5px; cursor: pointer; }
          .scan { background-color: #4CAF50; color: white; }
          .complete { background-color: #2196F3; color: white; }
        </style>
      </head>
      <body>
        <h2>Item Successfully Scanned</h2>
        <div class="success">
          <p><strong>Item ID:</strong> ${itemDetails.itemId}</p>
          <p><strong>Name:</strong> ${itemDetails.name}</p>
          <p><strong>Purchase Order:</strong> ${poId}</p>
        </div>
        <button class="btn scan" onclick="window.location.href='/scan-more.html?po=${poId}'">Scan More</button>
        <button class="btn complete" onclick="completePO('${poId}')">Complete PO</button>
        
        <script>
          function completePO(poId) {
            fetch('/complete-po', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ poId: poId })
            })
            .then(response => response.json())
            .then(data => {
              alert('Purchase Order Completed!');
              window.location.href = '/';
            })
            .catch(err => {
              console.error(err);
              alert('Error completing purchase order');
            });
          }
        </script>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('Error processing scan:', error);
    res.status(500).send({ error: 'Failed to process scan' });
  }
});

// Endpoint to complete purchase order
app.post('/complete-po', async (req, res) => {
  try {
    const { poId } = req.body;
    
    // Get all items scanned for this PO
    const items = await Item.find({ purchaseOrderId: poId });
    
    // Update PO status
    await PurchaseOrder.findOneAndUpdate(
      { poId: poId },
      { 
        status: 'completed',
        completedAt: new Date(),
        items: items.map(i => i.itemId)
      },
      { upsert: true }
    );
    
    res.send({ success: true, message: 'Purchase order completed' });
  } catch (error) {
    console.error('Error completing PO:', error);
    res.status(500).send({ error: 'Failed to complete purchase order' });
  }
});

app.listen(port, () => {
  console.log(`Inventory scanning app listening at http://localhost:${port}`);
});

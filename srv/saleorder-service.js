const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {
    const { SaleOrders, SaleOrderItems } = this.entities;

    // Initialize TotalAmount when parent is created
    this.before('CREATE', 'SaleOrders', (req) => {
        req.data.TotalAmount = 0; // parent starts with zero
    });

    // After CREATE of SaleOrderItem, recalc total and assign line numbers
    this.after('CREATE', 'SaleOrderItems', async (req) => {
        // parent can be { OrderID: "1001" } or just the key
        const parentOrderID = typeof req.data.parent === 'object' ? req.data.parent.OrderID : req.data.parent;

        if (!parentOrderID) return;

        // Fetch all items for this parent
        const items = await cds.tx(req).run(
            SELECT.from(SaleOrderItems).where({ parent: parentOrderID }).orderBy('CreatedAt ASC')
        );

        // Assign LineNumbers sequentially
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            await cds.tx(req).run(
                UPDATE(SaleOrderItems)
                .set({ LineNumber: i + 1 })
                .where({ OrderID: parentOrderID, ProductName: item.ProductName }) // assuming combination unique
            );
        }

        // Calculate total
        const total = items.reduce((sum, i) => sum + (i.Quantity * i.Price), 0);

        // Update parent SaleOrder
        await cds.tx(req).run(
            UPDATE(SaleOrders)
            .set({ TotalAmount: total })
            .where({ OrderID: parentOrderID })
        );
    });
});

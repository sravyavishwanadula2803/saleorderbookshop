sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/HBox",
    "sap/m/Input",
    "sap/m/Button"
], function (Controller, JSONModel, MessageToast, HBox, Input, Button) {
    "use strict";

    return Controller.extend("salesui.controller.View1", {

        onInit: function () {
            // Local JSON model for form data
            const oFormModel = new JSONModel({
                OrderID: "", // user must provide, no autoIncrement
                CustomerName: "",
                OrderDate: new Date(),
                items: []
            });

            // Set JSON model as named "form"
            this.getView().setModel(oFormModel, "form");
        },

        // Add a new item row dynamically
        onAddItem: function () {
            const oItemsContainer = this.byId("itemsContainer");

            // HBox for one item row
            const oHBox = new HBox();

            const oProduct = new Input({ placeholder: "Product Name" });
            const oQuantity = new Input({ placeholder: "Quantity", type: "Number" });
            const oPrice = new Input({ placeholder: "Price", type: "Number" });

            oHBox.addItem(oProduct);
            oHBox.addItem(oQuantity);
            oHBox.addItem(oPrice);

            oItemsContainer.addItem(oHBox);

            // Update JSON model whenever inputs change
            const fnUpdateModel = () => {
                const aItems = [];
                oItemsContainer.getItems().forEach(hBox => {
                    const aInputs = hBox.getItems();
                    if (aInputs[0].getValue() !== "") {
                        aItems.push({
                            ProductName: aInputs[0].getValue(),
                            Quantity: parseInt(aInputs[1].getValue() || 0),
                            Price: parseFloat(aInputs[2].getValue() || 0)
                        });
                    }
                });
                this.getView().getModel("form").setProperty("/items", aItems);
            };

            oProduct.attachChange(fnUpdateModel);
            oQuantity.attachChange(fnUpdateModel);
            oPrice.attachChange(fnUpdateModel);
        },

        // Submit form to HANA via CAP OData
        onPlaceOrder: function () {
            const oFormData = this.getView().getModel("form").getData();
            const oODataModel = this.getView().getModel("odata"); // OData V4 model

            if (!oODataModel) {
                MessageToast.show("OData model not found!");
                return;
            }

            if (!oFormData.OrderID || !oFormData.CustomerName) {
                MessageToast.show("OrderID and CustomerName are required!");
                return;
            }

            // Step 1: Create parent SaleOrder
            const oParent = {
                OrderID: oFormData.OrderID,
                CustomerName: oFormData.CustomerName,
                OrderDate: oFormData.OrderDate
            };

            const oSaleOrdersBinding = oODataModel.bindList("/SaleOrders");

            oSaleOrdersBinding.create(oParent, {
                success: () => {
                    // Step 2: Create SaleOrderItems
                    const aItems = oFormData.items.map((item, idx) => ({
                        LineNumber: idx + 1,
                        parent: oFormData.OrderID, // associate with parent
                        ProductName: item.ProductName,
                        Quantity: item.Quantity,
                        Price: item.Price
                    }));

                    // Create each item
                    const oSaleItemsBinding = oODataModel.bindList("/SaleOrderItems");

                    aItems.forEach(item => {
                        oSaleItemsBinding.create(item, {
                            success: () => console.log("Item created"),
                            error: (err) => console.error("Item creation error:", err)
                        });
                    });

                    MessageToast.show("Order placed successfully in HANA!");
                    // Reset form
                    this.getView().getModel("form").setData({
                        OrderID: "",
                        CustomerName: "",
                        OrderDate: new Date(),
                        items: []
                    });
                    this.byId("itemsContainer").removeAllItems();

                },
                error: (err) => {
                    console.error("Parent creation error:", err);
                    MessageToast.show("Error placing order. Check console.");
                }
            });
        }

    });
});

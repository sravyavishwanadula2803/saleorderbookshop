sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/HBox",
    "sap/m/Input",
    "sap/m/Button",
    "sap/m/Text",
    "sap/m/VBox",
    "sap/m/Label"
], function (Controller, JSONModel, MessageToast, HBox, Input, Button, Text, VBox, Label) {
    "use strict";

    return Controller.extend("salesui.controller.View1", {

        onInit: function () {
            const oFormModel = new JSONModel({
                OrderID: "",
                CustomerName: "",
                OrderDate: new Date(),
                items: [],
                TotalAmount: 0
            });
            this.getView().setModel(oFormModel, "form");
        },

        // Add a new item row dynamically
        onAddItem: function () {
            const oItemsContainer = this.byId("itemsContainer");

            const oHBox = new HBox({
                alignItems: "Center",
                justifyContent: "Start",
                renderType: "Bare",
                layoutData: new sap.m.FlexItemData({ minWidth: "auto" })
            });

            // Input fields with fixed widths
            const oProduct = new Input({ placeholder: "Product Name", width: "150px" });
            const oQuantity = new Input({ placeholder: "Quantity", type: "Number", width: "80px" });
            const oPrice = new Input({ placeholder: "Price", type: "Number", width: "80px" });
            
            const oRemove = new Button({
                text: "Remove",
                type: "Reject",
                press: () => {
                    oItemsContainer.removeItem(oHBox);
                    this._updateItemsModel(); // recalc TotalAmount
                }
            });

            oHBox.addItem(oProduct);
            oHBox.addItem(oQuantity);
            oHBox.addItem(oPrice);
            oHBox.addItem(oRemove);
            oItemsContainer.addItem(oHBox);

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

                const oModel = this.getView().getModel("form");
                oModel.setProperty("/items", aItems);

                // Calculate TotalAmount live
                const total = aItems.reduce((sum, item) => sum + (item.Quantity * item.Price), 0);
                oModel.setProperty("/TotalAmount", total);
            };

            oProduct.attachChange(fnUpdateModel);
            oQuantity.attachChange(fnUpdateModel);
            oPrice.attachChange(fnUpdateModel);
        },

        // Remove an item row dynamically
        onRemoveItem: function (oEvent) {
            const oHBox = oEvent.getSource().getParent();
            const oItemsContainer = this.byId("itemsContainer");
            oItemsContainer.removeItem(oHBox);

            // Recalculate TotalAmount after deletion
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

                const oModel = this.getView().getModel("form");
                oModel.setProperty("/items", aItems);
                const total = aItems.reduce((sum, item) => sum + (item.Quantity * item.Price), 0);
                oModel.setProperty("/TotalAmount", total);
            };
            fnUpdateModel();
        },

        // Submit form to HANA via CAP OData
        onPlaceOrder: function () {
            const oFormData = this.getView().getModel("form").getData();
            const oODataModel = this.getView().getModel("odata");

            if (!oODataModel) {
                MessageToast.show("OData model not found!");
                return;
            }

            if (!oFormData.OrderID || !oFormData.CustomerName) {
                MessageToast.show("OrderID and CustomerName are required!");
                return;
            }

            const oParent = {
                OrderID: oFormData.OrderID,
                CustomerName: oFormData.CustomerName,
                OrderDate: oFormData.OrderDate,
                TotalAmount: oFormData.TotalAmount
            };

            const oSaleOrdersBinding = oODataModel.bindList("/SaleOrders");

            oSaleOrdersBinding.create(oParent, {
                success: () => {
                    const aItems = oFormData.items.map((item, idx) => ({
                        LineNumber: idx + 1,
                        parent: oFormData.OrderID,
                        ProductName: item.ProductName,
                        Quantity: item.Quantity,
                        Price: item.Price
                    }));

                    const oSaleItemsBinding = oODataModel.bindList("/SaleOrderItems");

                    let createdCount = 0;
                    aItems.forEach(item => {
                        oSaleItemsBinding.create(item, {
                            success: () => {
                                createdCount++;
                                if (createdCount === aItems.length) {
                                    MessageToast.show("Order submitted successfully! Total: " + oFormData.TotalAmount);
                                    // Reset form
                                    this.getView().getModel("form").setData({
                                        OrderID: "",
                                        CustomerName: "",
                                        OrderDate: new Date(),
                                        items: [],
                                        TotalAmount: 0
                                    });
                                    this.byId("itemsContainer").removeAllItems();
                                }
                            },
                            error: (err) => console.error("Item creation error:", err)
                        });
                    });

                    if (aItems.length === 0) {
                        MessageToast.show("Order submitted successfully! Total: " + oFormData.TotalAmount);
                        this.getView().getModel("form").setData({
                            OrderID: "",
                            CustomerName: "",
                            OrderDate: new Date(),
                            items: [],
                            TotalAmount: 0
                        });
                    }

                },
                error: (err) => {
                    console.error("Parent creation error:", err);
                    MessageToast.show("Error placing order. Check console.");
                }
            });
        }

    });
});

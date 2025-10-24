namespace bookshop;

entity SaleOrder {
    key OrderID      : Integer;
    CustomerName     : String(100);
    OrderDate        : DateTime;
    TotalAmount      : Decimal(10,2);

    items            : Composition of many SaleOrderItem on items.parent = $self;
}

entity SaleOrderItem {
    key LineNumber    : Integer;
    key parent        : Association to SaleOrder;
    ProductName       : String(100);
    Quantity          : Integer;
    Price             : Decimal(10,2);
}

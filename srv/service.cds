using bookshop from '../db/data-model';

service SaleOrderService {
    entity SaleOrders as projection on bookshop.SaleOrder;
    entity SaleOrderItems as projection on bookshop.SaleOrderItem;
}

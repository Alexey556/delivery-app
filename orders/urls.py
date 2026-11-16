from rest_framework.routers import DefaultRouter
from django.urls import path

from .views import OrderViewSet, OrderLogListView, AdminOrderLogListView

router = DefaultRouter()
router.register(r'orders', OrderViewSet, basename='order')

urlpatterns = router.urls + [
    path('orders/<int:order_id>/logs/', OrderLogListView.as_view(), name='order-logs'),
    path('admin-panel/order-logs/', AdminOrderLogListView.as_view(), name='admin-order-logs'),
]
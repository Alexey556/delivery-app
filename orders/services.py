# orders/services.py
from .models import OrderLog


def log_order(*, order, user, action, details=''):
    OrderLog.objects.create(order=order, user=user, action=action, details=details)

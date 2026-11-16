from datetime import date, timedelta

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import viewsets, permissions, status, generics
from rest_framework.response import Response

from accounts.models import BlockedDate, ChangeLog
from .models import Order
from .serializers import OrderSerializer
from rest_framework.decorators import action

ACTION_LABELS = {
    'create': 'создал заказ',
    'update': 'изменил заказ',
    'delete': 'удалил заказ',
}

DETAIL_LABELS = {
    'moved to trash': 'перенёс в корзину',
    'restored': 'восстановил из корзины',
    'purged': 'удалил навсегда',
}


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # удалённые (в корзине) из основного списка исключены
        qs = (Order.objects.filter(deleted_at__isnull=True)
              .select_related('created_by', 'completed_by')
              .order_by('delivery_date', 'id'))
        delivery_date = self.request.query_params.get('delivery_date')
        if delivery_date:
            qs = qs.filter(delivery_date=delivery_date)
        return qs

    def _check_blocked(self, delivery_date):
        """Возвращает Response с подсказкой, если дата заблокирована."""
        if BlockedDate.objects.filter(date=delivery_date).exists():
            d = delivery_date
            for _ in range(60):
                d += timedelta(days=1)
                if not BlockedDate.objects.filter(date=d).exists():
                    break
            return Response({'suggested_date': d.isoformat()},
                            status=status.HTTP_400_BAD_REQUEST)
        return None

    def _check_date(self, raw, instance=None):
        """Парсит дату из запроса и проверяет: корректность, прошлое, блокировку.
        Возвращает (date, None) либо (None, Response с ошибкой)."""
        if raw is None:
            return None, None
        try:
            d = date.fromisoformat(raw)
        except (ValueError, TypeError):
            return None, Response({'delivery_date': ['Некорректная дата']},
                                  status=status.HTTP_400_BAD_REQUEST)
        # дата не меняется — проверки не нужны
        if instance is not None and d == instance.delivery_date:
            return d, None
        # запрет прошедших дат: только сегодня и далее
        if d < timezone.now().date():
            return None, Response(
                {'delivery_date': ['Нельзя выбрать прошедшую дату — только сегодня и далее']},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return d, self._check_blocked(d)

    def create(self, request, *args, **kwargs):
        user = request.user
        # Разрешаем создавать заказы только админам и продавцам
        if not user.is_staff and user.role != 'seller':
            return Response(
                {'detail': 'Только администратор и продавец могут создавать заказы'},
                status=status.HTTP_403_FORBIDDEN
            )

        _, error = self._check_date(request.data.get('delivery_date'))
        if error:
            return error
        return super().create(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        data = {**request.data}
        if request.FILES:
            data.update(request.FILES)
        partial = kwargs.pop('partial', False)
        instance = self.get_object()

        _, error = self._check_date(data.get('delivery_date'), instance=instance)
        if error:
            return error

        # права: выполнять/переносить может курьер и админ; продать — только создатель и админ
        user = request.user
        is_courier = user.role == 'courier'
        is_owner = instance.created_by == user

        if 'completed' in data and not (is_courier or user.is_staff):
            return Response({'detail': 'Только курьер может отмечать выполнение'},
                            status=status.HTTP_403_FORBIDDEN)

        if user.is_staff:
            allowed_fields = None  # админ — всё
        elif is_courier:
            allowed_fields = {'delivery_date', 'completed'}
        elif is_owner:
            allowed_fields = {'delivery_date', 'phone', 'address', 'comment', 'photo'}
        else:
            return Response({'detail': 'Нет прав на изменение заказа'},
                            status=status.HTTP_403_FORBIDDEN)

        if allowed_fields is not None:
            for f in data:
                if f not in allowed_fields:
                    return Response({'detail': f'Поле {f} менять нельзя'},
                                    status=status.HTTP_403_FORBIDDEN)

        will_complete = bool(data.get('completed')) and not instance.completed
        will_reschedule = 'delivery_date' in data and \
            data.get('delivery_date') != instance.delivery_date.isoformat()

        serializer = self.get_serializer(instance, data=data, partial=partial)
        serializer.is_valid(raise_exception=True)
        saved = serializer.save()

        # кто выполнил: при отметке — текущий пользователь, при снятии — сброс
        if 'completed' in data:
            if data.get('completed'):
                saved.completed_by = request.user
            else:
                saved.completed_by = None
                saved.completed_at = None  # сняли выполнение — время тоже чистим

        if will_complete and not saved.completed_at:
            saved.completed_at = timezone.now()

        # одно сохранение вместо нескольких: всё, что изменили, — сразу
        changed = []
        if will_complete and not saved.completed_at:
            changed.append('completed_at')
        if 'completed' in data:
            changed.append('completed_by')
            if not data.get('completed'):
                changed.append('completed_at')
        if will_reschedule:
            saved.rescheduled_at = timezone.now()
            changed.append('rescheduled_at')
        if changed:
            saved.save(update_fields=list(dict.fromkeys(changed)))

        ChangeLog.objects.create(user=user, action='update', model='Order',
                                 object_id=saved.pk)
        return Response(serializer.data)

    def perform_create(self, serializer):
        order = serializer.save(created_by=self.request.user)
        ChangeLog.objects.create(user=self.request.user, action='create',
                                 model='Order', object_id=order.pk)

    def perform_destroy(self, instance):
        # мягкое удаление: заказ уезжает в корзину, а не стирается
        instance.deleted_at = timezone.now()
        instance.save(update_fields=['deleted_at'])
        ChangeLog.objects.create(user=self.request.user, action='delete',
                                 model='Order', object_id=instance.pk,
                                 detail='moved to trash')

    @action(detail=False, methods=['get'])
    def trash(self, request):
        """Корзина удалённых заказов — только админ. GET /api/orders/trash/"""
        if not request.user.is_staff:
            return Response({'detail': 'Доступно только администратору'},
                            status=status.HTTP_403_FORBIDDEN)
        qs = (Order.objects.filter(deleted_at__isnull=False)
              .select_related('created_by', 'completed_by')
              .order_by('-deleted_at'))
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def restore(self, request, pk=None):
        """Восстановить из корзины. POST /api/orders/<id>/restore/ — только админ."""
        if not request.user.is_staff:
            return Response({'detail': 'Доступно только администратору'},
                            status=status.HTTP_403_FORBIDDEN)
        # get_object не годится: базовый queryset отсекает удалённые
        order = get_object_or_404(Order.objects.all(), pk=pk)
        if not order.deleted_at:
            return Response({'detail': 'Заказ не в корзине'},
                            status=status.HTTP_400_BAD_REQUEST)
        order.deleted_at = None
        order.save(update_fields=['deleted_at'])
        ChangeLog.objects.create(user=request.user, action='update', model='Order',
                                 object_id=order.pk, detail='restored')
        return Response({'detail': 'Заказ восстановлен'})

    @action(detail=True, methods=['post'])
    def purge(self, request, pk=None):
        """Удалить навсегда. POST /api/orders/<id>/purge/ — только админ."""
        if not request.user.is_staff:
            return Response({'detail': 'Доступно только администратору'},
                            status=status.HTTP_403_FORBIDDEN)
        order = get_object_or_404(Order.objects.all(), pk=pk)
        if not order.deleted_at:
            return Response({'detail': 'Заказ не в корзине'},
                            status=status.HTTP_400_BAD_REQUEST)
        ChangeLog.objects.create(user=request.user, action='delete', model='Order',
                                 object_id=order.pk, detail='purged')
        order.delete()
        return Response({'detail': 'Заказ удалён навсегда'})


class OrderLogListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (ChangeLog.objects
                .filter(model='Order', object_id=self.kwargs['order_id'],
                        user__isnull=False)
                .select_related('user')
                .order_by('-timestamp')[:200])

    def list(self, request, *args, **kwargs):
        user = request.user
        if not user.is_staff:
            if not Order.objects.filter(pk=kwargs['order_id'],
                                        created_by=user).exists():
                return Response({'detail': 'Нет доступа к этому заказу'},
                                status=status.HTTP_403_FORBIDDEN)
        data = [
            {
                'id': log.id,
                'user_name': str(log.user),
                'action_display': ACTION_LABELS.get(log.action, log.action),
                'detail': DETAIL_LABELS.get(log.detail, log.detail or ''),
                'created_at_local': timezone.localtime(log.timestamp).strftime('%d.%m.%Y %H:%M'),
            }
            for log in self.get_queryset()
        ]
        return Response(data)


class AdminOrderLogListView(generics.ListAPIView):
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        qs = (ChangeLog.objects
              .filter(model='Order', user__isnull=False)
              .select_related('user')
              .order_by('-timestamp'))

        action = self.request.query_params.get('action')
        if action:
            qs = qs.filter(action=action)

        order_id = self.request.query_params.get('order')
        if order_id:
            qs = qs.filter(object_id=order_id)

        return qs[:300]

    def list(self, request, *args, **kwargs):
        data = [
            {
                'id': log.id,
                'user_name': str(log.user),
                'order_id': log.object_id,
                'action': log.action,
                'action_display': ACTION_LABELS.get(log.action, log.action),
                'detail': DETAIL_LABELS.get(log.detail, log.detail or ''),
                'created_at_local': timezone.localtime(log.timestamp).strftime('%d.%m.%Y %H:%M'),
            }
            for log in self.get_queryset()
        ]
        return Response(data)

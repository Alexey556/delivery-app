from django.db import models
from django.conf import settings


class Order(models.Model):
    delivery_date = models.DateField()
    phone = models.CharField(max_length=20)
    address = models.TextField()
    photo = models.ImageField(upload_to='orders/', blank=True, null=True)
    comment = models.TextField(blank=True)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    rescheduled_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                                   related_name='orders')
    completed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='completed_orders',
    )
    deleted_at = models.DateTimeField(null=True, blank=True, verbose_name='Удалён')

    def __str__(self):
        return f'#{self.pk} {self.delivery_date} {self.address}'

class OrderLog(models.Model):
    class Actions(models.TextChoices):
        CREATED = 'created', 'создал заказ'
        UPDATED = 'updated', 'изменил заказ'
        RESCHEDULED = 'rescheduled', 'перенёс дату'
        STATUS = 'status', 'сменил статус'
        DELETED = 'deleted', 'удалил заказ'
        COMMENT = 'comment', 'оставил комментарий'

    order = models.ForeignKey(
        'Order', on_delete=models.CASCADE,
        related_name='logs', verbose_name='Заказ',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, null=True,
        related_name='order_logs', verbose_name='Кто',
    )
    action = models.CharField('Действие', max_length=20, choices=Actions.choices, db_index=True)
    details = models.TextField('Детали', blank=True)
    created_at = models.DateTimeField('Когда', auto_now_add=True, db_index=True)

    class Meta:
        ordering = ('-created_at',)
        verbose_name = 'запись по заказу'
        verbose_name_plural = 'журнал заказов'

    def __str__(self):
        who = self.user or 'система'
        return f'{who} {self.get_action_display()} (заказ #{self.order_id}, {self.created_at:%d.%m.%Y %H:%M})'
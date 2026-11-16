from django.db import models
from django.contrib.auth.models import AbstractUser
import PIL
from django.conf import settings


class User(AbstractUser):
    ROLES = (
        ('seller', 'Продавец'),
        ('courier', 'Курьер'),
    )
    role = models.CharField(max_length=10, choices=ROLES, default='seller')
    phone = models.CharField(max_length=20, blank=True)
    branch = models.CharField(max_length=100, blank=True)
    works_today = models.BooleanField(default=False)
    kicked_at = models.DateTimeField(null=True, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    is_validated = models.BooleanField(
        default=False,
        verbose_name='Подтверждён админом',
    )

    def __str__(self):
        return self.username


class ChangeLog(models.Model):
    ACTIONS = (
        ('create', 'Создание'),
        ('update', 'Изменение'),
        ('delete', 'Удаление'),
    )
    user = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=10, choices=ACTIONS)
    model = models.CharField(max_length=50)
    object_id = models.PositiveIntegerField(null=True)
    detail = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f'{self.user} {self.action} {self.model} #{self.object_id}'


class BlockedDate(models.Model):
    date = models.DateField(unique=True)
    reason = models.CharField(max_length=200, blank=True)
    created_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return str(self.date)

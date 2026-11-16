from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth import get_user_model
from orders.models import ChangeLog

class Command(BaseCommand):
    help = 'Удаляет профили кикнутых пользователей по прошествии 72 часов'

    def handle(self, *args, **options):
        User = get_user_model()
        deadline = timezone.now() - timedelta(hours=72)
        to_delete = User.objects.filter(kicked_at__lt=deadline)
        for user in to_delete:
            ChangeLog.objects.create(model_name='User', object_id=str(user.pk),
                                     action='delete', details=f'Профиль кикнутого удалён: {user.username}')
            user.delete()
        self.stdout.write(self.style.SUCCESS(f'Удалено профилей: {len(to_delete)}'))

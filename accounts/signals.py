from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .models import ChangeLog

LOGGED_MODELS = ['Order']


def write_log(instance, action, user=None, detail=''):
    ChangeLog.objects.create(
        user=user,
        action=action,
        model=instance.__class__.__name__,
        object_id=instance.pk,
        detail=detail,
    )


@receiver(post_save, dispatch_uid='changelog_post_save')
def changelog_post_save(sender, instance, created, **kwargs):
    if sender.__name__ not in LOGGED_MODELS:
        return
    user = getattr(instance, '_log_user', None)
    write_log(instance, 'create' if created else 'update', user=user)


@receiver(post_delete, dispatch_uid='changelog_post_delete')
def changelog_post_delete(sender, instance, **kwargs):
    if sender.__name__ not in LOGGED_MODELS:
        return
    write_log(instance, 'delete', user=getattr(instance, '_log_user', None))

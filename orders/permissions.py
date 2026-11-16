from rest_framework.permissions import BasePermission

class NotKicked(BasePermission):
    """
    Кикнутый пользователь может ТОЛЬКО смотреть список пользователей.
    Всё остальное — запрещено.
    """
    message = 'Ваш аккаунт кикнут. Доступен только просмотр списка пользователей (ещё 72 часа).'

    def has_permission(self, request, view):
        u = request.user
        if not u or not u.is_authenticated:
            return False
        if u.kicked_at is None:
            return True
        # Разрешаем только чтение списка юзеров
        return view.__class__.__name__ == 'UserViewSet' and view.action == 'list' and request.method == 'GET'

from datetime import date

from rest_framework import viewsets, generics, status
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User, ChangeLog, BlockedDate
from .serializers import UserSerializer, RegisterSerializer, ChangeLogSerializer, BlockedDateSerializer


class LoginView(TokenObtainPairView):
    """POST /api/auth/token/ — выдаёт access-токен (SimpleJWT сам отклонит неактивных)."""
    pass


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/ — заявка на регистрацию (неактивный юзер)."""
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({'detail': 'Заявка отправлена — ждите одобрения администратора'},
                        status=status.HTTP_201_CREATED)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('id')
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=False, methods=['get', 'patch'], url_path='me')
    def me(self, request):
        if request.method == 'PATCH':
            serializer = UserSerializer(request.user, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            ChangeLog.objects.create(user=request.user, action='update',
                                     model='User', object_id=request.user.pk,
                                     detail='profile update')
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def validate(self, request, pk=None):
        """Одобрение заявки: админ подтверждает пользователя и активирует его."""
        user = self.get_object()
        if user.is_validated:
            return Response({'detail': 'Пользователь уже подтверждён'},
                            status=status.HTTP_400_BAD_REQUEST)
        user.is_validated = True
        user.is_active = True
        user.save()
        ChangeLog.objects.create(user=request.user, action='update',
                                 model='User', object_id=user.pk, detail='validated')
        return Response({'detail': 'Пользователь подтверждён'})

    @action(detail=True, methods=['post'])
    def kick(self, request, pk=None):
        from django.utils import timezone
        user = self.get_object()
        if user.is_staff:
            return Response({'detail': 'Нельзя кикнуть администратора'}, status=status.HTTP_400_BAD_REQUEST)
        user.is_active = False
        user.kicked_at = timezone.now()
        user.save()
        ChangeLog.objects.create(user=request.user, action='update',
                                 model='User', object_id=user.pk, detail='kick')
        return Response({'detail': 'Пользователь кикнут'})

    @action(detail=True, methods=['post'])
    def unblock(self, request, pk=None):
        user = self.get_object()
        user.is_active = True
        user.kicked_at = None
        user.save()
        ChangeLog.objects.create(user=request.user, action='update',
                                 model='User', object_id=user.pk, detail='unblock')
        return Response({'detail': 'Пользователь разблокирован'})

    def perform_update(self, serializer):
        old_active = self.get_object().is_active
        instance = serializer.save()
        if old_active is False and instance.is_active:
            instance.kicked_at = None
            instance.save()

    def get_permissions(self):
        # карточку пользователя может смотреть любой залогиненный (продавцу это нужно),
        # список/правки/удаление/кик/подтверждение — только админ; /me/ — по умолчанию
        if self.action in ['partial_update', 'update', 'kick', 'unblock',
                           'validate', 'destroy']:
            return [IsAdminUser()]
        return super().get_permissions()

    def perform_destroy(self, instance):
        ChangeLog.objects.create(user=self.request.user, action='delete',
                                 model='User', object_id=instance.pk)
        instance.delete()


class LogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ChangeLog.objects.select_related('user').all()
    serializer_class = ChangeLogSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]


class BlockedDateViewSet(viewsets.ModelViewSet):
    queryset = BlockedDate.objects.all().order_by('date')
    serializer_class = BlockedDateSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAdminUser()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def perform_destroy(self, instance):
        ChangeLog.objects.create(user=self.request.user, action='delete',
                                 model='BlockedDate', object_id=instance.pk)
        instance.delete()

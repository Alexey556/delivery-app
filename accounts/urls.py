from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView

from .views import RegisterView, UserViewSet, LogViewSet, BlockedDateViewSet

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'logs', LogViewSet, basename='log')
router.register(r'blocked-dates', BlockedDateViewSet, basename='blocked-date')

urlpatterns = [
    path('auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('', include(router.urls)),
]

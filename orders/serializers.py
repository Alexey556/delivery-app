from rest_framework import serializers
from .models import Order
from django.utils import timezone


class OrderSerializer(serializers.ModelSerializer):
    created_by = serializers.SerializerMethodField()
    completed_by = serializers.SerializerMethodField()
    delivery_date = serializers.DateField(format='%Y-%m-%d')

    class Meta:
        model = Order
        fields = ['id', 'delivery_date', 'phone', 'address', 'photo',
                  'comment', 'completed', 'completed_at', 'rescheduled_at',
                  'created_by', 'completed_by', 'deleted_at']
        read_only_fields = ['completed_at', 'rescheduled_at', 'completed_by']
        
    def to_representation(self, instance):
        data = super().to_representation(instance)
        user = getattr(self.context.get('request'), 'user', None)
        # продавец не видит чужие телефоны: только админ, курьер и владелец заказа
        if (user and not user.is_staff
                and user.role == 'seller'
                and instance.created_by != user):
            data['phone'] = None
        return data
    
    def get_created_by(self, obj):
        u = obj.created_by
        return {'id': u.id, 'username': u.username,
                'first_name': u.first_name, 'phone': u.phone}

    def get_completed_by(self, obj):
        u = obj.completed_by
        if not u:
            return None
        return {'id': u.id, 'username': u.username, 'first_name': u.first_name}

    def validate_date(self, value):
        if value < timezone.now().date():
            raise serializers.ValidationError(
                'Нельзя выбрать прошедшую дату — только сегодня и далее.'
            )
        return value

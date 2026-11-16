from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from .models import User, ChangeLog, BlockedDate


class UserSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'phone', 'role',
                  'branch', 'works_today', 'is_active', 'is_staff',
                  'kicked_at', 'avatar', 'is_validated']
        read_only_fields = ['username', 'is_staff', 'is_active', 'kicked_at']

    def update(self, instance, validated_data):
        # пустая строка от фронта = снять аватар
        if validated_data.get('avatar') == '':
            instance.avatar = None
            validated_data.pop('avatar', None)
        return super().update(instance, validated_data)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'password', 'first_name', 'phone', 'role', 'branch', 'works_today']

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.is_active = False  # ждёт одобрения админа
        user.set_password(password)
        user.save()
        return user


class ChangeLogSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField()

    class Meta:
        model = ChangeLog
        fields = ['id', 'user', 'action', 'model', 'object_id', 'detail', 'timestamp']


class BlockedDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = BlockedDate
        fields = ['id', 'date', 'reason']

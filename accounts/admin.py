from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User, ChangeLog, BlockedDate


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'first_name', 'role', 'phone', 'branch',
                    'is_active', 'is_staff', 'kicked_at')
    list_filter = ('role', 'is_active', 'is_staff')
    search_fields = ('username', 'first_name', 'phone')
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Дополнительно', {'fields': ('role', 'phone', 'branch', 'works_today', 'kicked_at')}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Дополнительно', {'fields': ('role', 'phone', 'branch')}),
    )


@admin.register(ChangeLog)
class ChangeLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'action', 'model', 'object_id', 'timestamp')
    list_filter = ('action', 'model')
    search_fields = ('user__username',)
    readonly_fields = ('user', 'action', 'model', 'object_id', 'detail', 'timestamp')


@admin.register(BlockedDate)
class BlockedDateAdmin(admin.ModelAdmin):
    list_display = ('date', 'reason', 'created_by')

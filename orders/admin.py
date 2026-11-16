from django.contrib import admin
from .models import Order


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'delivery_date', 'phone', 'address',
                    'completed', 'created_by', 'completed_at', 'rescheduled_at')
    list_filter = ('completed', 'delivery_date')
    search_fields = ('phone', 'address', 'created_by__username')
    date_hierarchy = 'delivery_date'
    raw_id_fields = ('created_by',)

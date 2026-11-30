from django.conf import settings
from django.db import models


class Company(models.Model):
    name = models.CharField(max_length=200)
    nit = models.CharField(max_length=30, unique=True)
    liquidity_threshold = models.DecimalField(max_digits=18, decimal_places=2, default=0)


class CompanyMember(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Propietario"
        ACCOUNTANT = "accountant", "Contador"
        VIEWER = "viewer", "Consulta"

    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.CharField(max_length=16, choices=Role.choices)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["company", "user"], name="unique_membership")
        ]


class AuditLog(models.Model):
    company = models.ForeignKey(Company, on_delete=models.PROTECT)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    action = models.CharField(max_length=80)
    entity = models.CharField(max_length=80)
    entity_id = models.CharField(max_length=80)
    before = models.JSONField(default=dict)
    after = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)


class BackgroundTask(models.Model):
    name = models.CharField(max_length=120)
    args = models.JSONField(default=list)
    kwargs = models.JSONField(default=dict)
    status = models.CharField(max_length=12, default="queued", db_index=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    available_at = models.DateTimeField(db_index=True)
    lease = models.UUIDField(null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True)


class RateLimitBucket(models.Model):
    key = models.CharField(max_length=64, unique=True)
    requests = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)


class Product(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="products")
    name = models.CharField(max_length=120)
    price = models.DecimalField(max_digits=14, decimal_places=2)
    cost = models.DecimalField(max_digits=14, decimal_places=2)
    quantity = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["company", "name"], name="unique_company_product"),
        ]
